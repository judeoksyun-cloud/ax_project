const SUPABASE_URL = "https://inbstcailqwsohhkkpih.supabase.co";
const SUPABASE_KEY = "sb_publishable_XVWWL7OLh9wgP1AcNVsT1Q_40Zi4j4T";
const API_BASE = "http://127.0.0.1:4174";

const SAMPLE_PLAN = {
  "승인": 8,
  "감액": 8,
  "증액": 6,
  "반려": 8,
  "근거보완필요": 8,
};

const LIVE_AUDIT_PLAN = {
  "승인": 3,
  "감액": 3,
  "증액": 3,
  "반려": 3,
  "근거보완필요": 3,
};

const GENERIC_FOLLOWUPS = [
  "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
  "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
  "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
];

function headers() {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };
}

function num(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isExternalSpend(accountName = "", workName = "", workDescription = "") {
  return /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/.test(
    `${accountName} ${workName} ${workDescription}`,
  );
}

async function fetchSupabase(table, query = "") {
  const url = `${SUPABASE_URL}/rest/v1/${table}${query}`;
  const response = await fetch(url, { headers: headers() });
  if (!response.ok) {
    throw new Error(`${table} ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

async function fetchLatestRunId() {
  const runs = await fetchSupabase("agent_runs", "?select=id&order=created_at.desc&limit=1");
  return runs[0]?.id || null;
}

async function loadDataset() {
  const latestRunId = await fetchLatestRunId();
  const [requests, reviews, results, events] = await Promise.all([
    fetchSupabase("budget_requests", "?select=*&order=created_at.asc"),
    fetchSupabase("finance_reviews", "?select=*&order=created_at.asc"),
    fetchSupabase("agent_results", `?select=*&agent_run_id=eq.${latestRunId}&order=created_at.asc`),
    fetchSupabase("workflow_events", "?select=*&event_type=eq.finance_first_review_completed&order=created_at.desc"),
  ]);

  const reviewMap = new Map(reviews.map((item) => [item.budget_request_id, item]));
  const resultMap = new Map(results.map((item) => [item.budget_request_id, item]));
  const eventMap = new Map();
  for (const event of events) {
    if (!eventMap.has(event.budget_request_id)) {
      eventMap.set(event.budget_request_id, event);
    }
  }

  return requests.map((request) => {
    const review = reviewMap.get(request.id) || {};
    const result = resultMap.get(request.id) || {};
    const event = eventMap.get(request.id) || {};
    const payload = event.payload || {};
    return {
      id: request.id,
      testId: request.test_id,
      requestType: request.request_type,
      accountName: request.account_name || "",
      workName: request.work_name || "",
      workDescription: request.work_description || "",
      requestedAmount: num(request.requested_amount),
      actual2024: num(request.actual_2024),
      forecast2025: num(request.forecast_2025),
      budgetDetail: request.budget_detail || "",
      expectedEffectKpi: request.expected_effect_kpi || "",
      pPrice: num(request.p_price),
      qQuantity: num(request.q_quantity),
      fFrequency: num(request.f_frequency),
      reviewDecision: review.review_decision || "",
      reviewComment: review.review_comment || "",
      aiLevelSeed: result.ai_review_level || "",
      financeDecision: payload.decision || "",
      financeMatchesAi: payload.matches_ai === true || payload.matches_ai === "true",
      externalSpend: isExternalSpend(request.account_name, request.work_name, request.work_description),
    };
  });
}

function pickSampleCases(rows) {
  return pickCasesByPlan(rows, SAMPLE_PLAN);
}

function pickCasesByPlan(rows, plan) {
  const selected = [];
  const used = new Set();

  for (const [decision, count] of Object.entries(plan)) {
    const pool = rows
      .filter((row) => row.financeDecision === decision)
      .sort((a, b) => {
        if (a.requestType !== b.requestType) return a.requestType.localeCompare(b.requestType);
        if (a.externalSpend !== b.externalSpend) return a.externalSpend ? -1 : 1;
        return a.testId.localeCompare(b.testId);
      });

    let picked = 0;
    for (const row of pool) {
      if (used.has(row.testId)) continue;
      selected.push(row);
      used.add(row.testId);
      picked += 1;
      if (picked >= count) break;
    }
  }

  return selected.sort((a, b) => a.testId.localeCompare(b.testId));
}

async function runReviewsInBatches(rows, concurrency = 3) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < rows.length) {
      const current = rows[index];
      index += 1;
      const review = await runReview(current);
      results.push({ row: current, review });
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, rows.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

async function runReview(caseRow) {
  const response = await fetch(`${API_BASE}/api/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      request: {
        testId: caseRow.testId,
        requestType: caseRow.requestType,
        accountName: caseRow.accountName,
        workName: caseRow.workName,
        workDescription: caseRow.workDescription,
        requestedAmount: caseRow.requestedAmount,
        actual2024: caseRow.actual2024,
        forecast2025: caseRow.forecast2025,
        budgetDetail: caseRow.budgetDetail,
        expectedEffectKpi: caseRow.expectedEffectKpi,
        pPrice: caseRow.pPrice,
        qQuantity: caseRow.qQuantity,
        fFrequency: caseRow.fFrequency,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`/api/review ${response.status}: ${await response.text()}`);
  }
  const json = await response.json();
  return json.review;
}

function exactMatchRate(rows, fieldA, fieldB) {
  const total = rows.length || 1;
  const matched = rows.filter((row) => row[fieldA] === row[fieldB]).length;
  return { matched, total, score: matched / total };
}

function scoreSample(sampleRuns) {
  const total = sampleRuns.length || 1;
  const aiMatched = sampleRuns.filter((row) => row.predictedAiLevel === row.goldAiResult).length;
  const confPolicyMatched = sampleRuns.filter((row) => row.predictedAiConfidence === row.expectedConfidence).length;
  const genericQuestionCount = sampleRuns.filter((row) => row.hasGenericFollowups).length;
  const approvalQuestionLeak = sampleRuns.filter((row) => row.predictedAiLevel === "승인" && row.predictedAiConfidence === "높음" && row.questionCount > 0).length;
  return {
    total,
    aiMatched,
    aiScore: aiMatched / total,
    confPolicyMatched,
    confPolicyScore: confPolicyMatched / total,
    genericQuestionCount,
    approvalQuestionLeak,
  };
}

function buildEdgeCases() {
  return [
    {
      name: "구분값 누락",
      expected: "근거보완필요",
      request: {
        testId: "EDGE-001",
        requestType: "",
        accountName: "외주용역비",
        workName: "구분값 없는 요청",
        workDescription: "예산 요청 구분값이 비어 있음",
        requestedAmount: 5000,
        actual2024: 4200,
        forecast2025: 4500,
        budgetDetail: "요약만 존재",
        expectedEffectKpi: "",
      },
    },
    {
      name: "신규 KPI 누락",
      expected: "근거보완필요",
      request: {
        testId: "EDGE-002",
        requestType: "신규",
        accountName: "홍보비",
        workName: "신규 캠페인",
        workDescription: "신규 캠페인 추진",
        requestedAmount: 8000,
        actual2024: 0,
        forecast2025: 0,
        budgetDetail: "행사 준비 예정",
        expectedEffectKpi: "",
      },
    },
    {
      name: "외부지출 과대 증가",
      expected: "감액",
      request: {
        testId: "EDGE-003",
        requestType: "기존",
        accountName: "외주용역비",
        workName: "위탁 운영 확대",
        workDescription: "외부 위탁 범위 확대",
        requestedAmount: 18000,
        actual2024: 8000,
        forecast2025: 9000,
        budgetDetail: "증가 근거 불충분",
        expectedEffectKpi: "운영 유지",
      },
    },
    {
      name: "기존업무 안정 범위",
      expected: "승인",
      request: {
        testId: "EDGE-004",
        requestType: "기존",
        accountName: "교육훈련비",
        workName: "정기 교육 운영",
        workDescription: "법정 교육 정기 운영",
        requestedAmount: 2050,
        actual2024: 1980,
        forecast2025: 2010,
        budgetDetail: "정기 운영",
        expectedEffectKpi: "이수율 100%",
      },
    },
    {
      name: "승인건 질문 누수 점검",
      expected: "승인",
      request: {
        testId: "EDGE-005",
        requestType: "기존",
        accountName: "회의비-기타",
        workName: "정기 회의 운영",
        workDescription: "정기 회의실 운영비",
        requestedAmount: 1500,
        actual2024: 1480,
        forecast2025: 1490,
        budgetDetail: "전년 수준 유지",
        expectedEffectKpi: "회의 운영 지속",
      },
    },
  ];
}

async function run() {
  const dataset = await loadDataset();
  const sampleCases = pickSampleCases(dataset);
  const liveAuditCases = pickCasesByPlan(dataset, LIVE_AUDIT_PLAN);

  const sampleSeedRuns = sampleCases.map((row) => {
    const expectedConfidence = row.requestType === "신규"
      ? "낮음"
      : row.externalSpend
        ? "중간"
        : "높음";
    return {
      testId: row.testId,
      requestType: row.requestType,
      goldAiResult: row.financeDecision,
      predictedAiLevel: row.aiLevelSeed,
      predictedAiConfidence: expectedConfidence,
      expectedConfidence,
      questionCount: 0,
      hasGenericFollowups: false,
      route: "",
    };
  });

  const liveAuditRunsRaw = await runReviewsInBatches(liveAuditCases, 3);
  const sampleRuns = [];
  for (const { row, review } of liveAuditRunsRaw) {
    const hasGenericFollowups = (review.questions || []).some((question) => GENERIC_FOLLOWUPS.includes(question));
    const expectedConfidence = row.requestType === "신규"
      ? "낮음"
      : row.externalSpend
        ? "중간"
        : "높음";

    sampleRuns.push({
      testId: row.testId,
      requestType: row.requestType,
      goldAiResult: row.financeDecision,
      predictedAiLevel: review.aiLevel,
      predictedAiConfidence: review.aiConfidence,
      expectedConfidence,
      questionCount: (review.questions || []).length,
      hasGenericFollowups,
      route: review.reviewRoute,
    });
  }

  const edgeResults = [];
  const edgeRows = buildEdgeCases().map((edgeCase) => ({
    ...edgeCase.request,
    name: edgeCase.name,
    expected: edgeCase.expected,
  }));
  const edgeReviews = await runReviewsInBatches(edgeRows, 2);
  for (const { row: edgeCase, review } of edgeReviews) {
    const warning = review.edgeCaseWarning || {};
    edgeResults.push({
      name: edgeCase.name,
      expected: edgeCase.expected,
      actual: review.aiLevel,
      confidence: review.aiConfidence,
      edgeWarningPresent: warning.isEdgeCase === true,
      edgeWarningType: warning.type || "",
      edgeWarningMessage: warning.message || "",
      questions: review.questions || [],
    });
  }

  const sampleSeedScore = scoreSample(sampleSeedRuns);
  const sampleScore = scoreSample(sampleRuns);
  const regressionScore = exactMatchRate(
    dataset.map((row) => ({ aiResult: row.aiLevelSeed, financeDecision: row.financeDecision })),
    "aiResult",
    "financeDecision",
  );
  const workflowAlignment = exactMatchRate(
    dataset.map((row) => ({ seedAligned: row.financeMatchesAi ? "Y" : "N", expected: "Y" })),
    "seedAligned",
    "expected",
  );

  const genericLeakCases = sampleRuns
    .filter((row) => row.hasGenericFollowups)
    .map((row) => row.testId);

  console.log(JSON.stringify({
    sampledCount: sampleCases.length,
    liveAuditCount: liveAuditCases.length,
    sampleSeedScore,
    sampleScore,
    regressionScore,
    workflowAlignment,
    genericLeakCases,
    edgeResults,
    sampleRuns,
  }, null, 2));
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
