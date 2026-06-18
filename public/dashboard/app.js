const CONFIG = {
  supabaseUrl: "https://inbstcailqwsohhkkpih.supabase.co",
  supabasePublishableKey: "sb_publishable_XVWWL7OLh9wgP1AcNVsT1Q_40Zi4j4T",
  corpExecutionRate: 0.025,
  cpiRate: 0.031,
  apiBaseUrl: "",
};

const STATUS_ORDER = ["현업 작성", "AI 검토완료", "재무관리 1차 검토", "현업 보완요청", "답변대기", "확정"];
const BOARD_STATUS_ORDER = ["전체", ...STATUS_ORDER];
const BOARD_STATUS_META = {
  전체: { label: "전체", marker: "", markerType: "none" },
  "현업 작성": { label: "현업 작성", marker: "①", markerType: "number" },
  "AI 검토완료": { label: "AI 1차 검토", marker: "AI", markerType: "ai" },
  "재무관리 1차 검토": { label: "재무관리 1차 검토", marker: "②", markerType: "number" },
  "현업 보완요청": { label: "현업 보완", marker: "③", markerType: "number" },
  답변대기: { label: "재검토", marker: "④", markerType: "number" },
  확정: { label: "확정", marker: "⑤", markerType: "number" },
};
const LEVEL_ORDER = ["전체", "검토전", "반려", "감액", "근거보완필요", "증액", "승인"];
const LEVEL_PRIORITY = {
  검토전: 7,
  반려: 6,
  감액: 5,
  근거보완필요: 4,
  증액: 3,
  승인: 2,
};

const LEVEL_LABEL_CLASS = {
  검토전: "badge badge-gray",
  반려: "badge badge-risk",
  감액: "badge badge-risk",
  근거보완필요: "badge badge-rework",
  증액: "badge badge-caution",
  승인: "badge badge-normal",
};
const {
  getActivityLogsToDisplay,
  shouldShowActivityLogToggle,
  getActivityLogToggleLabel,
} = globalThis.ActivityLogUtils || {};
const {
  screenQuestionsWithAdversarialAgent,
} = globalThis.QuestionGuardUtils || {};
const { normalizeWorkflowStage, matchesWorkflowStage } = globalThis.WorkflowStatusUtils || {};
const { canCompleteFinanceFirstReview, applyFinanceFirstReview } = globalThis.FinanceReviewUtils || {};
const { buildPqfFromInputs } = globalThis.PqfUtils || {};
const { shouldShowFollowupQuestions, humanizeMemoNote } = globalThis.DetailUtils || {};
const {
  normalizeConfidenceScore,
  deriveConfidenceLevel,
  deriveConfidenceBand,
  deriveConfidenceAssessment,
} = globalThis.ConfidenceUtils || {};

function isReductionDecision(value) {
  return value === "삭감지급" || value === "삭감";
}

function isIncreaseDecision(value) {
  return value === "증액";
}

function normalizeSeedAiLevel(aiLevel = "", matchedReviewDecision = "", requestType = "") {
  if (["승인", "감액", "증액", "반려", "근거보완필요"].includes(aiLevel)) {
    return aiLevel;
  }
  if (aiLevel === "정상") return "승인";
  if (aiLevel === "보완필요") return "근거보완필요";
  if (aiLevel === "위험" || aiLevel === "중점검토") return "반려";
  if (aiLevel === "주의" && matchedReviewDecision === "증액") return "증액";
  if (aiLevel === "주의" && matchedReviewDecision === "삭감" && requestType === "신규") return "근거보완필요";
  if (aiLevel === "주의" && matchedReviewDecision === "삭감") return "감액";
  if (matchedReviewDecision === "수용") return "승인";
  if (matchedReviewDecision === "삭감" && requestType === "신규") return "근거보완필요";
  if (matchedReviewDecision === "삭감") return "감액";
  if (matchedReviewDecision === "증액") return "증액";
  if (matchedReviewDecision === "거절") return "반려";
  return aiLevel || "검토전";
}

function deriveSeedAiConfidence({ requestType = "", externalSpend = false, requestExcess = 0, cpiExcess = null, workDescription = "", expectedEffectKpi = "", referenceCount = 0 } = {}) {
  if (deriveConfidenceAssessment) {
    return deriveConfidenceAssessment({
      requestType,
      externalSpend,
      requestExcess,
      cpiExcess,
      workDescription,
      expectedEffectKpi,
      referenceCount,
    });
  }

  const level = requestType === "신규" ? "낮음" : externalSpend ? "중간" : "높음";
  const score = level === "높음" ? 9 : level === "중간" ? 6 : 3;
  return { level, score, reason: "" };
}

function createBulkRunState() {
  return {
    active: false,
    total: 0,
    completed: 0,
    currentLabel: "",
    cancelRequested: false,
    controller: null,
    lastOutcome: "idle",
  };
}

const state = {
  baseRecords: [],
  uploadedRecords: [],
  visibleRecords: [],
  selectedRecordId: null,
  filters: {
    level: "전체",
    confidence: "전체",
    workflowStatus: "전체",
    division: "전체",
    account: "전체",
    requestType: "전체",
    search: "",
  },
  logs: ["대시보드 초기화 대기"],
  runStatus: "대기",
  summaryMetrics: {},
  bulkRun: createBulkRunState(),
  financeDecisionDrafts: {},
  activityLogExpanded: false,
};

const elements = {};

document.addEventListener("DOMContentLoaded", () => {
  captureElements();
  bindEvents();
  initialize();
});

async function initialize() {
  appendLog("AI 검토 API 연결 확인");
  await loadRuntimeConfig();
  appendLog("Supabase 학습데이터 연결 준비");
  await loadSupabaseData();
  renderAll();
}

function captureElements() {
  elements.workspace = document.getElementById("workspace");
  elements.dataSourceChip = document.getElementById("data-source-chip");
  elements.levelFilterList = document.getElementById("level-filter-list");
  elements.confidenceFilterList = document.getElementById("confidence-filter-list");
  elements.divisionFilter = document.getElementById("division-filter");
  elements.accountFilter = document.getElementById("account-filter");
  elements.requestTypeFilter = document.getElementById("request-type-filter");
  elements.searchInput = document.getElementById("search-input");
  elements.tableSubtitle = document.getElementById("table-subtitle");
  elements.requestsTableBody = document.getElementById("requests-table-body");
  elements.workflowBoard = document.getElementById("workflow-board");
  elements.boardSummary = document.getElementById("board-summary");
  elements.boardPanel = document.querySelector(".board-panel");
  elements.tableHeader = document.querySelector(".table-header");
  elements.trendChart = document.getElementById("trend-chart");
  elements.pqfChart = document.getElementById("pqf-chart");
  elements.issueChart = document.getElementById("issue-chart");
  elements.activityLog = document.getElementById("activity-log");
  elements.activityLogToggleButton = document.getElementById("activity-log-toggle-button");
  elements.runStatusChip = document.getElementById("run-status-chip");
  elements.fileInput = document.getElementById("excel-file-input");
  elements.fileSelectButton = document.getElementById("file-select-button");
  elements.selectedFilesLabel = document.getElementById("selected-files-label");
  elements.analyzeButton = document.getElementById("analyze-button");
  elements.resetButton = document.getElementById("reset-button");
  elements.bulkRunPanel = document.getElementById("bulk-run-panel");
  elements.bulkRunTitle = document.getElementById("bulk-run-title");
  elements.bulkRunCount = document.getElementById("bulk-run-count");
  elements.bulkRunText = document.getElementById("bulk-run-text");
  elements.bulkRunProgressFill = document.getElementById("bulk-run-progress-fill");
  elements.cancelBulkRunButton = document.getElementById("cancel-bulk-run-button");
  elements.detailPanel = document.getElementById("detail-panel");
  elements.detailCloseButton = document.getElementById("detail-close-button");
  elements.detailAiRunButton = document.getElementById("detail-ai-run-button");
  elements.detailTitle = document.getElementById("detail-title");
  elements.detailAnalysisChip = document.getElementById("detail-analysis-chip");
  elements.detailConfidenceChip = document.getElementById("detail-confidence-chip");
  elements.detailConfidenceReason = document.getElementById("detail-confidence-reason");
  elements.detailReviewStatusTitle = document.getElementById("detail-review-status-title");
  elements.detailReviewStatusText = document.getElementById("detail-review-status-text");
  elements.detailEdgeWarningCard = document.getElementById("detail-edge-warning-card");
  elements.detailEdgeWarningType = document.getElementById("detail-edge-warning-type");
  elements.detailEdgeWarningMessage = document.getElementById("detail-edge-warning-message");
  elements.detailEdgeWarningReasons = document.getElementById("detail-edge-warning-reasons");
  elements.detailReviewSections = document.getElementById("detail-review-sections");
  elements.detailRouteChip = document.getElementById("detail-route-chip");
  elements.detailSummaryText = document.getElementById("detail-summary-text");
  elements.detailBasisList = document.getElementById("detail-basis-list");
  elements.detailPqfBars = document.getElementById("detail-pqf-bars");
  elements.detailMetricsGrid = document.getElementById("detail-metrics-grid");
  elements.detailMemoList = document.getElementById("detail-memo-list");
  elements.detailQuestionsCard = document.getElementById("detail-questions-card");
  elements.detailQuestionsList = document.getElementById("detail-questions-list");
  elements.detailReferenceList = document.getElementById("detail-reference-list");
  elements.detailAnswerText = document.getElementById("detail-answer-text");
  elements.memoInput = document.getElementById("memo-input");
  elements.memoSaveButton = document.getElementById("memo-save-button");
  elements.financeDecisionSelect = document.getElementById("finance-decision-select");
  elements.financeDecisionNote = document.getElementById("finance-decision-note");
  elements.detailFinanceCompleteButton = document.getElementById("detail-finance-complete-button");
}

async function loadRuntimeConfig() {
  const candidates = getApiBaseCandidates();
  for (const baseUrl of candidates) {
    try {
      const runtimeConfig = await fetchJson(`${baseUrl}/api/config`);
      CONFIG.supabaseUrl = runtimeConfig.supabaseUrl || CONFIG.supabaseUrl;
      CONFIG.supabasePublishableKey = runtimeConfig.supabasePublishableKey || CONFIG.supabasePublishableKey;
      CONFIG.corpExecutionRate = num(runtimeConfig.corpExecutionRate) || CONFIG.corpExecutionRate;
      CONFIG.cpiRate = num(runtimeConfig.cpiRate) || CONFIG.cpiRate;
      CONFIG.apiBaseUrl = runtimeConfig.apiBaseUrl || baseUrl;
      appendLog(`AI 검토 API 연결 완료 (${CONFIG.apiBaseUrl})`);
      return;
    } catch {}
  }

  CONFIG.apiBaseUrl = "";
  appendLog("AI 검토 API 연결 실패, 학습데이터 조회만 우선 사용합니다");
}

function getApiBaseCandidates() {
  const candidates = [window.location.origin, "http://127.0.0.1:4174"];
  return [...new Set(candidates.filter(Boolean))];
}

function bindEvents() {
  elements.divisionFilter.addEventListener("change", () => {
    state.filters.division = elements.divisionFilter.value;
    renderAll();
  });
  elements.accountFilter.addEventListener("change", () => {
    state.filters.account = elements.accountFilter.value;
    renderAll();
  });
  elements.requestTypeFilter.addEventListener("change", () => {
    state.filters.requestType = elements.requestTypeFilter.value;
    renderAll();
  });
  elements.searchInput.addEventListener("input", () => {
    state.filters.search = elements.searchInput.value.trim();
    renderAll();
  });
  elements.fileSelectButton.addEventListener("click", () => {
    elements.fileInput.click();
  });
  elements.fileInput.addEventListener("change", handleFileSelectionChange);
  elements.analyzeButton.addEventListener("click", handleBulkAnalyzeUpload);
  window.addEventListener("resize", syncStickyLayout);
  elements.cancelBulkRunButton.addEventListener("click", handleCancelBulkRun);
  elements.activityLogToggleButton.addEventListener("click", () => {
    state.activityLogExpanded = !state.activityLogExpanded;
    renderLogs();
  });

  const infoBtn = document.getElementById("confidence-info-btn");
  const infoModal = document.getElementById("confidence-info-modal");
  const closeModalBtn = document.getElementById("close-info-modal");

  if (infoBtn && infoModal && closeModalBtn) {
    infoBtn.addEventListener("click", () => {
      infoModal.showModal();
    });
    closeModalBtn.addEventListener("click", () => {
      infoModal.close();
    });
    infoModal.addEventListener("click", (e) => {
      if (e.target === infoModal) {
        infoModal.close();
      }
    });
  }
  elements.resetButton.addEventListener("click", () => {
    state.uploadedRecords = [];
    state.selectedRecordId = null;
    state.filters.level = "전체";
    state.filters.confidence = "전체";
    state.filters.workflowStatus = "전체";
    state.filters.search = "";
    state.financeDecisionDrafts = {};
    elements.searchInput.value = "";
    elements.fileInput.value = "";
    updateSelectedFilesLabel();
    resetBulkRunState();
    appendLog("Supabase 학습데이터 보기로 복귀");
    setRunStatus("대기");
    renderAll();
  });
  elements.memoSaveButton.addEventListener("click", () => {
    const selected = getSelectedRecord();
    const memo = elements.memoInput.value.trim();
    if (!selected || !memo) return;
    selected.memoNotes = selected.memoNotes || [];
    selected.memoNotes.unshift(memo);
    elements.memoInput.value = "";
    appendLog(`메모 저장: ${selected.testId}`);
    renderAll();
  });
  elements.detailCloseButton.addEventListener("click", () => {
    state.selectedRecordId = null;
    renderAll();
  });
  elements.detailAiRunButton.addEventListener("click", handleSingleAnalyzeRun);
  elements.financeDecisionSelect.addEventListener("change", () => {
    const selected = getSelectedRecord();
    if (!selected) return;
    syncFinanceDecisionDraft(selected.id, elements.financeDecisionSelect.value);
    renderDetail(selected);
  });
  elements.detailFinanceCompleteButton.addEventListener("click", handleFinanceFirstReviewComplete);
}

async function loadSupabaseData() {
  try {
    appendLog("Supabase 학습데이터 로딩 중");
    const runs = await fetchSupabase("agent_runs", {
      select: "*",
      order: "created_at.desc",
      limit: "1",
    });
    const latestRunId = runs[0] ? runs[0].id : null;
    const [requests, reviews, metrics, results, workflowEvents] = await Promise.all([
      fetchSupabase("budget_requests", { select: "*", order: "created_at.asc" }),
      fetchSupabase("finance_reviews", { select: "*", order: "created_at.asc" }),
      fetchSupabase("dataset_summary_metrics", { select: "*", order: "created_at.asc" }),
      latestRunId
        ? fetchSupabase("agent_results", {
            select: "*",
            order: "created_at.asc",
            filters: [`agent_run_id=eq.${latestRunId}`],
          })
        : Promise.resolve([]),
      fetchSupabase("workflow_events", {
        select: "*",
        order: "created_at.desc",
        filters: ["event_type=eq.finance_first_review_completed"],
      }).catch(() => []),
    ]);

    const reviewMap = new Map(reviews.map((item) => [item.budget_request_id, item]));
    const resultMap = new Map(results.map((item) => [item.budget_request_id, item]));
    const workflowEventMap = new Map();
    workflowEvents.forEach((event) => {
      if (!workflowEventMap.has(event.budget_request_id)) {
        workflowEventMap.set(event.budget_request_id, event);
      }
    });

    state.summaryMetrics = metrics.reduce((acc, item) => {
      acc[item.metric_name] = item.metric_value_numeric ?? item.metric_value_text ?? "";
      return acc;
    }, {});

    state.baseRecords = requests.map((request, index) => {
      const financeReview = reviewMap.get(request.id) || {};
      const agentResult = resultMap.get(request.id) || {};
      const workflowEvent = workflowEventMap.get(request.id) || {};
      const workflowPayload = workflowEvent.payload && typeof workflowEvent.payload === "object"
        ? workflowEvent.payload
        : {};
      const externalSpend = isExternalSpend(request.account_name, request.work_name, request.work_description);
      const normalizedAiLevel = normalizeSeedAiLevel(
        agentResult.ai_review_level || "",
        agentResult.matched_review_decision || financeReview.review_decision || "",
        request.request_type || "",
      );
      const derivedConfidence = deriveSeedAiConfidence({
        requestType: request.request_type || "",
        externalSpend,
        requestExcess: agentResult.growth_basis?.requestExcess ?? 0,
        cpiExcess: externalSpend
          ? (agentResult.growth_basis?.requestGrowth ?? 0) - CONFIG.cpiRate
          : null,
        workDescription: request.work_description || "",
        expectedEffectKpi: request.expected_effect_kpi || "",
        referenceCount: 0,
      });
      const workflowConfidenceScore = normalizeConfidenceScore
        ? normalizeConfidenceScore(workflowPayload.ai_confidence_score, derivedConfidence.score)
        : (workflowPayload.ai_confidence_score || derivedConfidence.score || 0);
      const workflowConfidenceLevel = workflowPayload.ai_confidence
        || (deriveConfidenceLevel ? deriveConfidenceLevel(workflowConfidenceScore) : derivedConfidence.level);
      return buildRecord(
        {
          testId: request.test_id,
          requestType: request.request_type,
          division: request.headquarters,
          team: request.team_business_unit,
          departmentCode: request.department_code,
          departmentName: request.department_name,
          ownerName: request.owner_name,
          workName: request.work_name,
          workDescription: request.work_description,
          accountCode: request.account_code,
          accountName: request.account_name,
          pPrice: request.p_price,
          qQuantity: request.q_quantity,
          fFrequency: request.f_frequency,
          requestedAmount: request.requested_amount,
          budgetDetail: request.budget_detail,
          expectedEffectKpi: request.expected_effect_kpi,
          actual2024: request.actual_2024,
          planned2025: request.planned_2025,
          planDetail2025: request.plan_detail_2025,
          actualJanAug2025: request.actual_jan_aug_2025,
          actualSepDec2025: request.actual_sep_dec_2025,
          forecast2025: request.forecast_2025,
          reviewPPrice: financeReview.review_p_price,
          reviewQQuantity: financeReview.review_q_quantity,
          reviewFFrequency: financeReview.review_f_frequency,
          deliberatedAmount: financeReview.deliberated_amount,
          notifiedAmount: financeReview.notified_amount,
          reviewComment: financeReview.review_comment,
          reviewDecision: financeReview.review_decision,
          vsPriorBudget: financeReview.vs_prior_budget,
          vsPriorActual: financeReview.vs_prior_actual,
          vsRequestedAmount: financeReview.vs_requested_amount,
          resultReason: financeReview.review_comment,
        },
        {
          index,
          source: "supabase",
          aiLevel: normalizedAiLevel,
          aiConfidence: workflowConfidenceLevel,
          aiConfidenceScore: workflowConfidenceScore,
          aiConfidenceReason: workflowPayload.ai_confidence_reason || derivedConfidence.reason,
          reviewRoute: agentResult.review_route,
          riskScore: agentResult.risk_score,
          decisionBasis: coerceStringList(agentResult.decision_basis),
          growthBasis: agentResult.growth_basis,
          questions: coerceQuestionList(agentResult.generated_questions),
          briefingMarkdown: agentResult.briefing_markdown,
          matchedReviewDecision: agentResult.matched_review_decision,
          financeDecision: workflowPayload.decision || "",
          financeReviewedAt: workflowPayload.reviewed_at || workflowEvent.created_at || "",
          financeMemo: workflowPayload.memo || "",
          agentSource: "supabase_seed",
        },
      );
    });

    if (state.baseRecords.length) {
      appendLog(`학습데이터 ${state.baseRecords.length}건 로드 완료`);
    } else {
      appendLog("Supabase에 적재된 학습데이터가 아직 없습니다");
    }
  } catch (error) {
    appendLog(`Supabase 로딩 실패: ${error.message}`);
  }
}

async function fetchSupabase(table, options = {}) {
  const params = new URLSearchParams();
  params.set("select", options.select || "*");
  if (options.order) params.set("order", options.order);
  if (options.limit) params.set("limit", options.limit);
  (options.filters || []).forEach((filter) => {
    const [key, value] = filter.split("=");
    params.append(key, value);
  });

  const response = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${table}?${params.toString()}`, {
    headers: {
      apikey: CONFIG.supabasePublishableKey,
      Authorization: `Bearer ${CONFIG.supabasePublishableKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${table} ${response.status}: ${text}`);
  }

  return response.json();
}

async function handleFileSelectionChange() {
  updateSelectedFilesLabel();

  if (!elements.fileInput.files.length) {
    state.uploadedRecords = [];
    state.selectedRecordId = null;
    resetBulkRunState();
    appendLog("선택된 파일이 없습니다");
    setRunStatus("대기");
    renderAll();
    return;
  }

  try {
    setRunStatus("실행중");
    appendLog(`${elements.fileInput.files.length}개 파일 입력 준비`);
    const loadedRecords = await parseAndLoadSelectedFiles();
    prepareBulkRun(loadedRecords.length);
    appendLog(`입력 데이터 ${loadedRecords.length}건 로드 완료`);
    appendLog("이제 건별 AI 검토 또는 AI 분석 일괄 실행을 선택할 수 있습니다");
    setRunStatus("대기");
    renderAll();
  } catch (error) {
    appendLog(`파일 입력 실패: ${error.message}`);
    setRunStatus("실패");
    renderAll();
  }
}

function updateSelectedFilesLabel() {
  const files = Array.from(elements.fileInput.files || []);
  if (!files.length) {
    elements.selectedFilesLabel.textContent = "선택된 파일 없음";
    return;
  }
  if (files.length === 1) {
    elements.selectedFilesLabel.textContent = files[0].name;
    return;
  }
  elements.selectedFilesLabel.textContent = `${files.length}개 파일 선택됨`;
}

async function handleBulkAnalyzeUpload() {
  if (!window.XLSX) {
    appendLog("SheetJS 로딩 실패로 일괄 분석을 실행할 수 없습니다");
    return;
  }
  if (state.bulkRun.active) return;

  let targetRecords = state.uploadedRecords;
  if (!targetRecords.length) {
    if (!elements.fileInput.files.length) {
      appendLog("현업 비용신청 파일 입력 버튼으로 파일을 먼저 선택해 주세요");
      return;
    }
    targetRecords = await parseAndLoadSelectedFiles();
  }

  state.logs = [];
  startBulkRun(targetRecords.length);
  setRunStatus("실행중");
  appendLog(`입력 데이터 ${targetRecords.length}건 AI 분석 일괄 실행 시작`);
  renderAll();

  try {
    await runAiReviewForRecords(targetRecords, { mode: "bulk" });
    if (state.bulkRun.cancelRequested) {
      finalizeBulkRun("stopped");
      appendLog(`일괄 AI 분석 중지 (${state.bulkRun.completed}/${state.bulkRun.total}건 반영)`);
      setRunStatus("중지");
    } else {
      finalizeBulkRun("complete");
      appendLog("일괄 AI 분석 완료");
      setRunStatus("완료");
    }
    renderAll();
  } catch (error) {
    finalizeBulkRun("error");
    appendLog(`일괄 AI 분석 실패: ${error.message}`);
    setRunStatus("실패");
    renderAll();
  }
}

async function parseAndLoadSelectedFiles() {
  if (!window.XLSX) {
    throw new Error("SheetJS 로딩 실패");
  }

  const files = Array.from(elements.fileInput.files || []);
  if (!files.length) {
    throw new Error("선택된 파일이 없습니다");
  }

  const loadedRecords = [];
  let globalIndex = 0;

  for (const file of files) {
    appendLog(`${file.name} 파일 파싱 시작`);
    const buffer = await file.arrayBuffer();
    await wait(120);
    const workbook = window.XLSX.read(buffer, { type: "array" });
    const targetSheet = workbook.Sheets["budget_requests_v2"] || workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = window.XLSX.utils.sheet_to_json(targetSheet, { defval: null });
    appendLog(`${file.name} 원본 ${rawRows.length}건 로드`);

    const normalizedRows = rawRows
      .map((row, index) => normalizeUploadedRow(row, globalIndex + index))
      .filter((row) => row.testId);

    const fileRecords = normalizedRows.map((row, index) => buildRecord(row, {
      source: "upload",
      index: globalIndex + index,
      aiReviewState: "pending",
      sourceFileName: file.name,
    }));

    loadedRecords.push(...fileRecords);
    globalIndex += normalizedRows.length;
    await wait(120);
    appendLog(`${file.name} ${fileRecords.length}건 대시보드 입력 완료`);
  }

  state.uploadedRecords = loadedRecords;
  state.selectedRecordId = null;
  state.filters.level = "전체";
  state.filters.confidence = "전체";
  state.filters.division = "전체";
  state.filters.account = "전체";
  state.filters.requestType = "전체";
  renderAll();
  return loadedRecords;
}

async function handleSingleAnalyzeRun() {
  const record = getSelectedRecord();
  if (!record || record.aiReviewState === "running" || state.bulkRun.active) return;

  setRunStatus("실행중");
  appendLog(`${record.testId} 건별 AI 검토 시작`);

  try {
    await runAiReviewForRecords([record], { mode: "single" });
    appendLog(`${record.testId} 건별 AI 검토 완료`);
    setRunStatus("완료");
    renderAll();
  } catch (error) {
    appendLog(`${record.testId} 건별 AI 검토 실패: ${error.message}`);
    setRunStatus("실패");
    renderAll();
  }
}

async function runAiReviewForRecords(records, { mode = "single" } = {}) {
  if (!records.length) return;

  for (const [index, record] of records.entries()) {
    if (mode === "bulk" && state.bulkRun.cancelRequested) break;

    const progressLabel = mode === "bulk" ? `[${index + 1}/${records.length}] ${record.testId}` : record.testId;
    if (mode === "bulk") {
      state.bulkRun.currentLabel = `${record.testId} · ${record.workName}`;
      state.bulkRun.controller = new AbortController();
    }
    record.aiReviewState = "running";
    renderAll();
    appendLog(`${progressLabel} AI 검토 요청`);

    try {
      const review = await requestAiReview(record, mode === "bulk" ? state.bulkRun.controller.signal : undefined);
      applyReviewResult(record, review);
      if (mode === "bulk") state.bulkRun.completed += 1;
      if (review.questionGuardStatus === "revised" || record.questionGuardStatus === "revised") {
        appendLog(`${progressLabel} 질문 검수 완료 (${review.questionGuardRewrittenQuestions?.length || record.questionGuardRewrittenQuestions?.length || 0}건 재작성)`);
      }
      appendLog(`${progressLabel} ${review.aiLevel} 완료 (${review.referenceCases?.length || 0}건 참고)`);
    } catch (error) {
      if (mode === "bulk" && state.bulkRun.cancelRequested && isAbortError(error)) {
        record.aiReviewState = "pending";
        appendLog(`${progressLabel} 중지 요청으로 실행 취소`);
        state.bulkRun.controller = null;
        state.bulkRun.currentLabel = "";
        renderAll();
        break;
      }
      applyFallbackReviewResult(record, error);
      if (mode === "bulk") state.bulkRun.completed += 1;
      appendLog(`${progressLabel} API 실패로 규칙 기반 결과 유지`);
    }

    if (mode === "bulk") {
      state.bulkRun.controller = null;
      state.bulkRun.currentLabel = "";
    }
    renderAll();
    await wait(60);
  }
}

async function requestAiReview(record, signal) {
  if (!CONFIG.apiBaseUrl) {
    await loadRuntimeConfig();
  }
  if (!CONFIG.apiBaseUrl) {
    throw new Error("AI 검토 API 서버에 연결할 수 없습니다");
  }

  const response = await fetch(`${CONFIG.apiBaseUrl}/api/review`, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      request: {
        testId: record.testId,
        requestType: record.requestType,
        division: record.division,
        team: record.team,
        departmentCode: record.departmentCode,
        departmentName: record.departmentName,
        ownerName: record.ownerName,
        workName: record.workName,
        workDescription: record.workDescription,
        accountCode: record.accountCode,
        accountName: record.accountName,
        pPrice: record.pPrice,
        qQuantity: record.qQuantity,
        fFrequency: record.fFrequency,
        requestedAmount: record.requestedAmount,
        budgetDetail: record.budgetDetail,
        expectedEffectKpi: record.expectedEffectKpi,
        actual2024: record.actual2024,
        planned2025: record.forecast2025,
        forecast2025: record.forecast2025,
        reviewDecision: record.reviewDecision,
        reviewComment: record.reviewComment,
        resultReason: record.resultReason,
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`AI 검토 API ${response.status}: ${text}`);
  }

  const payload = await response.json();
  if (!payload?.ok || !payload.review) {
    throw new Error("AI 검토 응답 형식이 올바르지 않습니다");
  }

  return payload.review;
}

function applyReviewResult(record, review) {
  record.aiLevel = review.aiLevel || record.aiLevel;
  record.aiConfidenceScore = normalizeConfidenceScore
    ? normalizeConfidenceScore(review.aiConfidenceScore, record.aiConfidenceScore || 0)
    : num(review.aiConfidenceScore) || record.aiConfidenceScore;
  record.aiConfidence = review.aiConfidence || (deriveConfidenceLevel ? deriveConfidenceLevel(record.aiConfidenceScore) : record.aiConfidence);
  record.aiConfidenceReason = review.aiConfidenceReason || record.aiConfidenceReason;
  record.reviewRoute = review.reviewRoute || record.reviewRoute;
  record.riskScore = num(review.riskScore) || record.riskScore;
  record.summaryText = review.summaryText || record.summaryText;
  record.edgeCaseWarning = normalizeEdgeCaseWarning(review.edgeCaseWarning);
  record.decisionBasis = coerceStringList(review.decisionBasis);
  record.pqf = review.pqf || record.pqf;
  const questionGuard = screenQuestionsWithAdversarialAgent
    ? screenQuestionsWithAdversarialAgent({
      request: record,
      review,
      questions: coerceStringList(review.questions).slice(0, 3),
    })
    : { questions: coerceStringList(review.questions).slice(0, 3), guardStatus: "passed", guardSummary: "" };
  record.questions = questionGuard.questions;
  record.questionGuardStatus = review.questionGuardStatus || questionGuard.guardStatus;
  record.questionGuardSummary = review.questionGuardSummary || questionGuard.guardSummary;
  record.memoNotes = coerceStringList(review.memoNotes).slice(0, 4);
  record.referenceCases = Array.isArray(review.referenceCases) ? review.referenceCases.slice(0, 3) : [];
  record.agentSource = review.agentSource || "bizrouter";
  record.workflowStatus = "AI 검토완료";
  record.nextAction = deriveNextAction(record.workflowStatus, record.aiLevel);
  record.financeDecision = "";
  record.financeReviewedAt = "";
  syncFinanceDecisionDraft(record.id, "");
  record.aiReviewState = "done";
  record.aiReviewedAt = new Date().toISOString();
}

function applyFallbackReviewResult(record, error) {
  record.memoNotes = [
    ...(record.memoNotes || []),
    `AI 검토 API 연결 실패: ${error.message}`,
  ].slice(0, 4);
  record.referenceCases = record.referenceCases || [];
  record.agentSource = "rule_engine_fallback";
  record.workflowStatus = "AI 검토완료";
  record.nextAction = deriveNextAction(record.workflowStatus, record.aiLevel);
  record.financeDecision = "";
  record.financeReviewedAt = "";
  syncFinanceDecisionDraft(record.id, "");
  record.aiReviewState = "done";
  record.aiReviewedAt = new Date().toISOString();
}

function normalizeUploadedRow(row, index) {
  const requestedAmount = num(firstOf(row, ["신청금액", "신청금액(PT)", "신청금액_천원"])) || (
    num(firstOf(row, ["P(가격)"])) * num(firstOf(row, ["Q(양)"])) * num(firstOf(row, ["F(빈도)"]))
  );

  return {
    testId: firstOf(row, ["테스트ID", "신청ID"]) || `UPLOAD-${String(index + 1).padStart(3, "0")}`,
    requestType: firstOf(row, ["신규업무"]) || "",
    division: firstOf(row, ["(본부/실)", "본부/실"]) || "미분류",
    team: firstOf(row, ["(팀/사업부)", "팀/사업부"]) || "미분류",
    departmentCode: firstOf(row, ["부서코드"]) || "",
    departmentName: firstOf(row, ["부서명", "담당부서명"]) || "미상",
    ownerName: firstOf(row, ["담당자"]) || "미정",
    workName: firstOf(row, ["업무명"]) || "업무명 미입력",
    workDescription: firstOf(row, ["업무 목적 및 세부내용", "업무목적_요약"]) || "",
    accountCode: firstOf(row, ["CODE", "계정코드"]) || "",
    accountName: firstOf(row, ["CHECK", "계정명", "계정과목"]) || "미분류",
    pPrice: firstOf(row, ["P(가격)", "P_가격_천원"]),
    qQuantity: firstOf(row, ["Q(양)", "Q_수량"]),
    fFrequency: firstOf(row, ["F(빈도)", "F_빈도"]),
    requestedAmount,
    budgetDetail: firstOf(row, ["편성 세부내역", "편성세부내역"]) || "",
    expectedEffectKpi: firstOf(row, ["기대 효과 및 KPI 기술", "기대효과_KPI"]) || "",
    actual2024: num(firstOf(row, ["'24年", "'24년", "2024실적_천원"])),
    planned2025: num(firstOf(row, ["'25년", "2025전망_천원"])),
    planDetail2025: firstOf(row, ["편성 세부내용"]) || "",
    actualJanAug2025: num(firstOf(row, ["1~8월"])),
    actualSepDec2025: num(firstOf(row, ["9~12월"])),
    forecast2025: num(firstOf(row, ["'25년 전망", "2025전망_천원"])),
    reviewPPrice: num(firstOf(row, ["P(가격)2"])),
    reviewQQuantity: num(firstOf(row, ["Q(양)2"])),
    reviewFFrequency: num(firstOf(row, ["F(빈도)2"])),
    deliberatedAmount: num(firstOf(row, ["심의금액"])),
    notifiedAmount: num(firstOf(row, ["현업 통보금액"])),
    reviewComment: firstOf(row, ["심의내용", "결과사유"]) || "",
    reviewDecision: firstOf(row, ["심의결과"]) || "",
    vsPriorBudget: firstOf(row, ["전년편성比", "전년편성 비"]) || "",
    vsPriorActual: firstOf(row, ["전년실적比", "전년실적비"]) || "",
    vsRequestedAmount: firstOf(row, ["현업요청比"]) || "",
    resultReason: firstOf(row, ["결과사유"]) || "",
  };
}

function buildRecord(base, options = {}) {
  const index = options.index || 0;
  const source = options.source || "upload";
  const requestAmount = num(base.requestedAmount);
  const forecast2025 = num(base.forecast2025 || base.planned2025);
  const actual2024 = num(base.actual2024);
  const historicalGrowth = actual2024 > 0 && forecast2025 > 0 ? (forecast2025 - actual2024) / actual2024 : 0;
  const requestGrowth = forecast2025 > 0 && requestAmount > 0 ? (requestAmount - forecast2025) / forecast2025 : 0;
  const requestExcess = requestGrowth - historicalGrowth;
  const externalSpend = isExternalSpend(base.accountName, base.workName, base.workDescription);
  const cpiExcess = externalSpend ? requestGrowth - CONFIG.cpiRate : null;

  const aiLevel = options.aiLevel || deriveAiLevel(base, {
    requestExcess,
    requestGrowth,
    historicalGrowth,
    cpiExcess,
    externalSpend,
  });

  const riskScore = num(options.riskScore) || deriveRiskScore(aiLevel, requestExcess, cpiExcess);
  const pqf = buildPqfFromInputs
    ? buildPqfFromInputs({
      pPrice: base.pPrice,
      qQuantity: base.qQuantity,
      fFrequency: base.fFrequency,
    })
    : derivePQFBreakdown(base, requestGrowth, aiLevel);
  const questions = (options.questions && options.questions.length)
    ? options.questions.slice(0, 3)
    : buildQuestions(base, aiLevel, externalSpend, pqf);
  const questionGuard = screenQuestionsWithAdversarialAgent
    ? screenQuestionsWithAdversarialAgent({
      request: base,
      review: {
        aiLevel,
        requestType: base.requestType,
        accountName: base.accountName,
        workName: base.workName,
        workDescription: base.workDescription,
        budgetDetail: base.budgetDetail,
      },
      questions,
    })
    : { questions, guardStatus: "passed", guardSummary: "", droppedQuestions: [], rewrittenQuestions: [] };
  const finalQuestions = questionGuard.questions || questions;
  const aiReviewState = options.aiReviewState || (source === "upload" ? "pending" : "done");
  const reviewRoute = options.reviewRoute || (
    base.requestType === "신규"
      ? "신규업무 검토 루트"
      : base.requestType === "기존"
        ? "기존업무 추세 검토 루트"
        : "구분확인필요"
  );
  const workflowStatus = deriveWorkflowStatus(source, base.reviewDecision, aiLevel, index, options.financeDecision);
  const summaryText = buildSummaryText(base, aiLevel, requestExcess, cpiExcess, externalSpend);
  const memos = buildMemos(base, aiLevel, requestGrowth, historicalGrowth, requestExcess, cpiExcess, externalSpend, options.decisionBasis);
  if (options.financeMemo) memos.unshift(options.financeMemo);
  const decisionBasis = (Array.isArray(options.decisionBasis) && options.decisionBasis.length)
    ? options.decisionBasis.slice(0, 4)
    : buildDecisionBasis(base, aiLevel, requestGrowth, historicalGrowth, requestExcess, cpiExcess, externalSpend);
  const trendSeries = deriveTrendSeries(actual2024, forecast2025, requestAmount);
  const aiConfidenceScore = normalizeConfidenceScore
    ? normalizeConfidenceScore(options.aiConfidenceScore, 0)
    : num(options.aiConfidenceScore);
  const aiConfidence = options.aiConfidence
    || (deriveConfidenceLevel ? deriveConfidenceLevel(aiConfidenceScore) : "");

  return {
    id: `${source}-${options.sourceFileName || "dataset"}-${base.testId}-${index}`,
    source,
    sourceFileName: options.sourceFileName || "",
    testId: base.testId,
    requestType: base.requestType,
    division: base.division,
    team: base.team,
    departmentCode: base.departmentCode,
    departmentName: base.departmentName,
    ownerName: base.ownerName,
    workName: base.workName,
    workDescription: base.workDescription,
    accountCode: base.accountCode,
    accountName: base.accountName,
    pPrice: num(base.pPrice),
    qQuantity: num(base.qQuantity),
    fFrequency: num(base.fFrequency),
    requestedAmount: requestAmount,
    budgetDetail: base.budgetDetail,
    expectedEffectKpi: base.expectedEffectKpi,
    actual2024,
    forecast2025,
    requestGrowth,
    historicalGrowth,
    requestExcess,
    externalSpend,
    cpiExcess,
    aiReviewState,
    aiLevel,
    aiConfidence,
    aiConfidenceScore,
    aiConfidenceReason: options.aiConfidenceReason || "",
    reviewRoute,
    riskScore,
    reviewDecision: base.reviewDecision || "",
    reviewComment: base.reviewComment || "",
    resultReason: base.resultReason || "",
    deliberatedAmount: num(base.deliberatedAmount),
    notifiedAmount: num(base.notifiedAmount),
    workflowStatus,
    summaryText,
    decisionBasis,
    pqf,
    questions: finalQuestions,
    questionGuardStatus: questionGuard.guardStatus,
    questionGuardSummary: questionGuard.guardSummary,
    questionGuardDroppedQuestions: questionGuard.droppedQuestions,
    questionGuardRewrittenQuestions: questionGuard.rewrittenQuestions,
    memoNotes: memos.slice(0, 5),
    referenceCases: options.referenceCases || [],
    growthBasis: options.growthBasis || "",
    agentSource: options.agentSource || (source === "upload" ? "pending" : "supabase_seed"),
    answerText: buildAnswerText(base, aiLevel, source),
    trendSeries,
    nextAction: deriveNextAction(workflowStatus, aiLevel),
    financeDecision: options.financeDecision || "",
    financeReviewedAt: options.financeReviewedAt || "",
    matchedReviewDecision: options.matchedReviewDecision || base.reviewDecision || "",
    briefingMarkdown: options.briefingMarkdown || "",
  };
}

function deriveAiLevel(base, metrics) {
  if (!["기존", "신규"].includes(base.requestType)) return "구분확인필요";
  if (base.requestType === "신규") {
    if (base.reviewDecision === "거절" || /거절|핵심 근거 부족|비용유형 불명확/.test(base.resultReason || "")) return "중점검토";
    if (isReductionDecision(base.reviewDecision) || /시범예산|보완/.test(base.resultReason || "")) return "보완필요";
    if (!base.expectedEffectKpi || !base.workDescription) return "보완필요";
    return "신규검토";
  }

  if (base.reviewDecision === "거절") return "위험";
  if (isReductionDecision(base.reviewDecision) || isIncreaseDecision(base.reviewDecision)) return "주의";
  if (base.reviewDecision === "수용" && /증가폭은 있으나 설명 가능/.test(base.resultReason || "")) return "주의";
  if (metrics.externalSpend && metrics.cpiExcess != null && metrics.cpiExcess >= 0.02) return "위험";
  if (metrics.externalSpend && metrics.cpiExcess != null && metrics.cpiExcess >= 0.01) return "주의";
  if (metrics.requestExcess >= 0.03) return "위험";
  if (metrics.requestExcess >= 0.01) return "주의";
  return "정상";
}

function deriveRiskScore(aiLevel, requestExcess, cpiExcess) {
  const base = {
    정상: 26,
    주의: 61,
    위험: 88,
    신규검토: 58,
    보완필요: 72,
    중점검토: 90,
    구분확인필요: 68,
  }[aiLevel] || 50;
  const delta = Math.max(0, requestExcess || 0, cpiExcess || 0) * 100;
  return Math.min(99, Math.round(base + delta));
}

function derivePQFBreakdown(base, requestGrowth, aiLevel) {
  const priceHeavy = /수수료|용역|외주|위탁|제작|라이선스|유지보수/.test(`${base.accountName} ${base.workName}`);
  const frequencyHeavy = /캠페인|운영|정기|월별|분기|교육/.test(`${base.workName} ${base.workDescription}`);

  let p = 0;
  let q = 0;
  let f = 0;
  const positiveGrowth = Math.max(0, requestGrowth);

  if (base.requestType === "신규") {
    p = 0.28;
    q = 0.44;
    f = 0.28;
  } else if (priceHeavy) {
    p = Math.max(0.08, positiveGrowth * 0.65);
    q = Math.max(0.03, positiveGrowth * 0.2);
    f = Math.max(0.02, positiveGrowth * 0.15);
  } else if (frequencyHeavy) {
    p = Math.max(0.02, positiveGrowth * 0.2);
    q = Math.max(0.04, positiveGrowth * 0.35);
    f = Math.max(0.05, positiveGrowth * 0.45);
  } else {
    p = Math.max(0.03, positiveGrowth * 0.25);
    q = Math.max(0.05, positiveGrowth * 0.55);
    f = Math.max(0.02, positiveGrowth * 0.2);
  }

  if (aiLevel === "정상") {
    p *= 0.4;
    q *= 0.4;
    f *= 0.4;
  }

  const dominant = p >= q && p >= f ? "가격 증가 중심" : q >= p && q >= f ? "수량 증가 중심" : "빈도 증가 중심";

  return { p, q, f, dominant };
}

function buildQuestions(base, aiLevel, externalSpend, pqf) {
  if (!["기존", "신규"].includes(base.requestType)) {
    return [
      "이번 신청건이 기존 반복업무인지 신규 추진업무인지 먼저 구분해 주세요.",
      "전년 반복 집행 이력이 있다면 대표 사례와 금액을 첨부해 주세요.",
      "신규라면 사업 필요성과 KPI를, 기존이라면 증액 사유를 구체적으로 적어 주세요.",
    ];
  }
  if (base.requestType === "신규") {
    if (aiLevel === "중점검토") {
      return [
        "이 업무가 기존 유사업무로 대체될 수 없는 이유를 구체적으로 설명해 주세요.",
        "핵심 KPI와 목표값 산출 근거를 보완해 주세요.",
        "최소 시범범위로 축소할 경우 필요한 예산 규모를 제시해 주세요.",
      ];
    }
    return [
      "사업 필요성과 기대효과를 숫자로 설명할 수 있는 KPI를 제시해 주세요.",
      "1회성 비용인지, 향후 반복 예산인지 구분해 주세요.",
      "외부 견적 또는 비교 기준이 있다면 함께 첨부해 주세요.",
    ];
  }

  if (externalSpend) {
    if (isIncreaseDecision(base.reviewDecision)) {
      return [
        "필수 위탁 범위 중 신청서에 빠진 항목과 누락 금액을 다시 정리해 주세요.",
        "단가 인상 공문, 계약 갱신 조건, 필수 회차 증가 근거를 첨부해 주세요.",
        "최소 집행금액과 적정 신청금액의 차이를 항목별로 설명해 주세요.",
      ];
    }
    return [
      "외부 단가 상승이 CPI 기준을 초과하는 계약 또는 견적 근거를 제출해 주세요.",
      "전년 대비 과업 범위나 산출물 수량이 어떻게 달라졌는지 설명해 주세요.",
      "필수 범위와 선택 범위를 나눴을 때 조정 가능한 금액이 얼마인지 제시해 주세요.",
    ];
  }

  if (isIncreaseDecision(base.reviewDecision)) {
    return [
      "필수 운영 범위 중 신청서에 누락된 항목과 금액을 다시 정리해 주세요.",
      "확정 일정, 필수 회차, 법정 의무 등 증액 판단 근거를 첨부해 주세요.",
      "최초 신청액이 과소 편성된 이유와 재발 방지 기준을 설명해 주세요.",
    ];
  }

  if (aiLevel === "반려" || aiLevel === "감액") {
    return [
      `증가분이 ${pqf.dominant}인지 설명할 수 있는 산출 근거를 제출해 주세요.`,
      "전년 실적 대비 이번 신청 수준이 필요한 이유를 업무 단위로 설명해 주세요.",
      "전년 수준으로 편성할 경우 수행이 어려운 범위를 구체적으로 적어 주세요.",
    ];
  }

  return [
    "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
    "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
    "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
  ];
}

function buildSummaryText(base, aiLevel, requestExcess, cpiExcess, externalSpend) {
  if (!["기존", "신규"].includes(base.requestType)) {
    return "기존/신규 구분값이 불명확해 검토 기준을 먼저 확정해야 합니다.";
  }
  if (base.requestType === "신규") {
    return aiLevel === "중점검토"
      ? "사업 필요성과 핵심 근거가 부족해 우선 보완이 필요합니다."
      : "과거 추이보다 사업 필요성, KPI, 반복비용 가능성을 먼저 봐야 합니다.";
  }
  if (isIncreaseDecision(base.reviewDecision)) {
    return "현업 신청액이 필수 운영 범위를 충분히 반영하지 못해 증액 검토 이력이 있습니다.";
  }
  if (externalSpend && cpiExcess != null && cpiExcess > 0) {
    return `외부지출 증가율이 CPI 대비 ${formatPct(cpiExcess)} 초과했습니다.`;
  }
  return `신청초과폭 ${formatPct(requestExcess)} 수준으로 ${aiLevel} 분류했습니다.`;
}

function buildDecisionBasis(base, aiLevel, requestGrowth, historicalGrowth, requestExcess, cpiExcess, externalSpend) {
  const basis = [];
  if (!["기존", "신규"].includes(base.requestType)) {
    basis.push("신규업무 값이 비어 있거나 비정상이라 기존/신규 구분 확인이 먼저 필요합니다.");
  } else if (base.requestType === "신규") {
    basis.push("신규업무는 과거 추이보다 사업 필요성, KPI, 반복비용 가능성을 우선 검토합니다.");
  } else if (isIncreaseDecision(base.reviewDecision)) {
    basis.push("재무관리 검토 이력상 필수 범위 또는 확정 단가가 누락되어 심의금액이 신청금액보다 높았습니다.");
    basis.push(`익년도 신청 증가율 ${formatPct(requestGrowth)} / 가용 과거 증가율 ${formatPct(historicalGrowth)}를 참고하되, 이번 건은 과소 편성 여부를 함께 확인했습니다.`);
  } else {
    basis.push(`익년도 신청 증가율 ${formatPct(requestGrowth)} / 가용 과거 증가율 ${formatPct(historicalGrowth)}를 비교했습니다.`);
    basis.push(`신청 초과폭 ${formatPct(requestExcess)} / ${externalSpend ? "CPI 기준" : "전사 기준"} ${formatPct(externalSpend ? CONFIG.cpiRate : CONFIG.corpExecutionRate)}를 확인했습니다.`);
  }
  if (externalSpend) {
    basis.push(`외부지출 항목으로 분류되어 CPI 대비 ${formatPct(cpiExcess || 0)}를 함께 확인했습니다.`);
  }
  if (aiLevel === "보완필요" || aiLevel === "중점검토" || aiLevel === "위험") {
    basis.push("최종 판단 전 현업 보완자료와 첨부 원문 확인이 필요합니다.");
  }
  return basis.slice(0, 4);
}

function buildMemos(base, aiLevel, requestGrowth, historicalGrowth, requestExcess, cpiExcess, externalSpend, decisionBasis) {
  const notes = [];
  if (Array.isArray(decisionBasis)) {
    decisionBasis.filter(Boolean).forEach((item) => notes.push(item));
  } else if (decisionBasis) {
    notes.push(decisionBasis);
  }
  if (base.resultReason) {
    base.resultReason
      .split("/")
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => notes.push(item));
  }
  notes.push(`익년도 신청 증가율 ${formatPct(requestGrowth)} / 가용 과거 증가율 ${formatPct(historicalGrowth)}`);
  if (base.requestType === "기존") notes.push(`신청 초과폭 ${formatPct(requestExcess)} / 전사 기준 ${formatPct(CONFIG.corpExecutionRate)}`);
  if (externalSpend) notes.push(`외부지출 CPI 비교 ${formatPct(cpiExcess || 0)} / CPI 기준 ${formatPct(CONFIG.cpiRate)}`);
  if (isIncreaseDecision(base.reviewDecision)) notes.push("신청액 과소 편성 이력으로 필수 범위 재확인 필요");
  if (aiLevel === "보완필요" || aiLevel === "중점검토") notes.push("최종 판단 전 현업 보완자료 확인 필요");
  return notes.slice(0, 4);
}

function deriveTrendSeries(actual2024, forecast2025, requestAmount) {
  const safe2024 = actual2024 > 0 ? actual2024 : 0;
  const safe2025 = forecast2025 > 0 ? forecast2025 : safe2024;
  const safe2026Request = requestAmount > 0 ? requestAmount : 0;
  return [
    { label: "2024", actual: safe2024, requested: null },
    { label: "2025", actual: safe2025, requested: null },
    { label: "2026", actual: null, requested: safe2026Request },
  ];
}

function deriveWorkflowStatus(source, reviewDecision, aiLevel, index, financeDecision = "") {
  if (source === "upload") return "AI 검토완료";
  if (financeDecision) return "재무관리 검토완료";
  if (reviewDecision === "수용") return index % 4 === 0 ? "AI 검토완료" : "확정";
  if (isReductionDecision(reviewDecision)) return index % 2 === 0 ? "현업 보완요청" : "재무관리 검토중";
  if (isIncreaseDecision(reviewDecision)) return index % 2 === 0 ? "재무관리 검토중" : "확정";
  if (reviewDecision === "거절") return index % 2 === 0 ? "답변대기" : "현업 보완요청";
  if (aiLevel === "위험" || aiLevel === "중점검토") return "재무관리 검토중";
  return "AI 검토완료";
}

function deriveNextAction(status, aiLevel) {
  if (status === "현업 보완요청") return "수정 요청";
  if (status === "재무관리 검토중") return "검토 완료";
  if (status === "재무관리 검토완료") return "담당자 확정";
  if (status === "답변대기") return "답변 확인";
  if (status === "확정") return "확정 유지";
  if (aiLevel === "위험" || aiLevel === "중점검토") return "질의 발송";
  return "상세 보기";
}

function buildAnswerText(base, aiLevel, source) {
  if (source === "upload") {
    return `방금 업로드된 ${base.testId} 건입니다. AI '${aiLevel}' 판정을 기준으로 현업 보완요청(질의) 항목을 자동 준비했습니다.`;
  }
  if (base.reviewDecision === "수용") return "과거 검토 이력 상 추가 확인 없이 전년 수준 또는 타당한 증가로 판단된 정상 건입니다.";
  if (isReductionDecision(base.reviewDecision)) return "과거 검토 이력 상 현업 추가 설명 또는 최소 집행 범위 확인이 필요한 상태로 분류된 건입니다.";
  if (isIncreaseDecision(base.reviewDecision)) return "과거 검토 이력 상 신청액이 과소 편성돼 필수 운영 범위를 반영하도록 증액된 건입니다.";
  if (base.reviewDecision === "거절") return "과거 검토 이력 상 핵심 근거 부족 또는 과다 편성으로 반려된 건입니다.";
  return "특별한 AI 진단 코멘트나 과거 소명 이력이 없습니다.";
}

function renderAll() {
  const workingRecords = getWorkingRecords();
  updateFilterOptions(workingRecords);
  const boardRecords = filterRecords(workingRecords, { skipWorkflowStatus: true });
  state.visibleRecords = filterRecords(workingRecords);
  syncSelectedRecord();
  renderDetailVisibility(getSelectedRecord());
  renderSourceChip();
  renderBulkRunPanel();
  renderLogs();
  renderLevelFilters(workingRecords);
  renderConfidenceFilters(workingRecords);
  renderBoard(boardRecords);
  renderTable(state.visibleRecords);
  renderTableSubtitle(boardRecords.length, state.visibleRecords.length);
  renderDetail(getSelectedRecord());
  renderCharts(getSelectedRecord(), boardRecords);
  syncStickyLayout();
}

function syncStickyLayout() {
  const topFilterHeight = document.getElementById("top-filter-panel")?.offsetHeight || 0;
  const tableHeaderHeight = elements.tableHeader?.offsetHeight || 0;
  document.documentElement.style.setProperty("--top-filter-height", `${topFilterHeight}px`);
  document.documentElement.style.setProperty("--table-header-height", `${tableHeaderHeight}px`);
}

function getWorkingRecords() {
  return state.uploadedRecords.length ? state.uploadedRecords : state.baseRecords;
}

function syncSelectedRecord() {
  if (!state.visibleRecords.length) {
    state.selectedRecordId = null;
    return;
  }
  const exists = state.visibleRecords.some((record) => record.id === state.selectedRecordId);
  if (!exists) state.selectedRecordId = null;
}

function renderDetailVisibility(record) {
  const hasDetail = Boolean(record);
  elements.detailPanel.hidden = !hasDetail;
  if (elements.workspace) {
    elements.workspace.classList.toggle("has-detail", hasDetail);
  }
}

function isAiReviewed(record) {
  return Boolean(record) && record.aiReviewState === "done";
}

function getDisplayedAiLevel(record) {
  if (!record) return "검토전";
  return isAiReviewed(record) ? record.aiLevel : "검토전";
}

function getDisplayedWorkflowStatus(record) {
  if (!record) return "현업 작성";
  if (record.source === "upload" && !isAiReviewed(record)) return "현업 작성";
  return normalizeWorkflowStage ? normalizeWorkflowStage(record.workflowStatus) : record.workflowStatus;
}

function getDisplayedNextAction(record) {
  if (!record) return "-";
  if (record.aiReviewState === "running") return "실행중";
  if (!isAiReviewed(record)) return "AI 검토 실행";
  return record.nextAction;
}

function isFinanceFirstReviewCompleted(record) {
  return Boolean(record) && record.workflowStatus === "재무관리 검토완료" && Boolean(record.financeDecision);
}

function getFinanceDecisionValue(record) {
  if (!record) return "";
  return state.financeDecisionDrafts[record.id] ?? record.financeDecision ?? "";
}

function syncFinanceDecisionDraft(recordId, value) {
  if (!recordId) return;
  if (!value) {
    delete state.financeDecisionDrafts[recordId];
    return;
  }
  state.financeDecisionDrafts[recordId] = value;
}

function filterRecords(records, { skipWorkflowStatus = false } = {}) {
  const search = state.filters.search.toLowerCase();
  return records
    .filter((record) => state.filters.level === "전체" || getDisplayedAiLevel(record) === state.filters.level)
    .filter((record) => {
      if (state.filters.confidence === "전체") return true;
      const confidenceLevel = deriveConfidenceLevel
        ? deriveConfidenceLevel(record.aiConfidenceScore)
        : (record.aiConfidence || "대기");
      return confidenceLevel === state.filters.confidence;
    })
    .filter((record) => {
      if (skipWorkflowStatus || state.filters.workflowStatus === "전체") return true;
      return matchesWorkflowStage
        ? matchesWorkflowStage(record.workflowStatus, state.filters.workflowStatus)
        : getDisplayedWorkflowStatus(record) === state.filters.workflowStatus;
    })
    .filter((record) => state.filters.division === "전체" || record.division === state.filters.division)
    .filter((record) => state.filters.account === "전체" || record.accountName === state.filters.account)
    .filter((record) => state.filters.requestType === "전체" || record.requestType === state.filters.requestType)
    .filter((record) => {
      if (!search) return true;
      return [record.testId, record.departmentName, record.workName, record.accountName]
        .join(" ")
        .toLowerCase()
        .includes(search);
    })
    .sort((a, b) => {
      const levelGap = (LEVEL_PRIORITY[getDisplayedAiLevel(b)] || 0) - (LEVEL_PRIORITY[getDisplayedAiLevel(a)] || 0);
      if (levelGap) return levelGap;
      return b.requestedAmount - a.requestedAmount;
    });
}

function updateFilterOptions(records) {
  const divisions = ["전체", ...uniqueValues(records.map((item) => item.division))];
  const accounts = ["전체", ...uniqueValues(records.map((item) => item.accountName))];
  refillSelect(elements.divisionFilter, divisions, state.filters.division);
  refillSelect(elements.accountFilter, accounts, state.filters.account);
}

function renderSourceChip() {
  const usingUpload = state.uploadedRecords.length > 0;
  const hasPendingUpload = usingUpload && state.uploadedRecords.some((record) => !isAiReviewed(record));
  elements.dataSourceChip.textContent = usingUpload
    ? (hasPendingUpload ? "업로드 입력데이터" : "업로드 분석 결과")
    : "Supabase 학습데이터";
  elements.dataSourceChip.className = usingUpload ? "chip chip-gray" : "chip chip-blue";
}

function renderLogs() {
  elements.runStatusChip.textContent = state.runStatus;
  elements.runStatusChip.className = state.runStatus === "완료"
    ? "chip chip-blue"
    : state.runStatus === "실패"
      ? "chip badge-risk"
      : state.runStatus === "중지" || state.runStatus === "중지요청"
      ? "chip badge-caution"
      : "chip chip-gray";
  const visibleLogs = getActivityLogsToDisplay
    ? getActivityLogsToDisplay(state.logs, state.activityLogExpanded, 3)
    : state.logs;
  elements.activityLog.innerHTML = visibleLogs.map((item) => `<li>${escapeHtml(item)}</li>`).join("");

  const showToggle = shouldShowActivityLogToggle ? shouldShowActivityLogToggle(state.logs, 3) : false;
  elements.activityLogToggleButton.hidden = !showToggle;
  elements.activityLogToggleButton.textContent = getActivityLogToggleLabel
    ? getActivityLogToggleLabel(state.logs, state.activityLogExpanded, 3)
    : "전체 로그 보기";
  elements.activityLogToggleButton.setAttribute("aria-expanded", state.activityLogExpanded ? "true" : "false");
}

function renderBulkRunPanel() {
  if (!elements.bulkRunPanel) return;

  const { active, total, completed, currentLabel, cancelRequested, lastOutcome } = state.bulkRun;
  const hasRunInfo = active || total > 0 || lastOutcome !== "idle";
  const hasUpload = state.uploadedRecords.length > 0;
  elements.bulkRunPanel.hidden = !(hasRunInfo || hasUpload);

  if (elements.bulkRunPanel.hidden) return;

  let title = "일괄 실행 대기";
  let countText = hasUpload ? `${state.uploadedRecords.length}건 준비` : "0 / 0";
  let bodyText = "현업 비용신청 파일을 입력하면 이 영역에 일괄 실행 진행 상황이 표시됩니다.";
  let progressPercent = 0;

  if (lastOutcome === "ready") {
    title = "일괄 실행 준비 완료";
    countText = `${total}건 준비`;
    bodyText = `입력 데이터 ${total}건이 준비되었습니다. AI 분석 일괄 실행을 누르면 순차 분석을 시작합니다.`;
  }

  if (active) {
    const runningIndex = Math.min(completed + 1, total);
    title = cancelRequested ? "일괄 실행 중지 요청" : "AI 일괄 실행 중";
    countText = `${runningIndex} / ${total}`;
    bodyText = cancelRequested
      ? "현재 요청을 정리한 뒤 실행을 멈추고, 지금까지 반영된 결과만 유지합니다."
      : `${runningIndex}번째 항목을 처리 중입니다. ${currentLabel || "현재 항목 정보 확인 중"}`;
    progressPercent = total ? Math.max((completed / total) * 100, 6) : 0;
  } else if (lastOutcome === "complete") {
    title = "AI 일괄 실행 완료";
    countText = `${completed} / ${total}`;
    bodyText = `총 ${completed}건의 AI 검토 결과가 순차 반영되었습니다.`;
    progressPercent = 100;
  } else if (lastOutcome === "stopped") {
    title = "AI 일괄 실행 중지";
    countText = `${completed} / ${total}`;
    bodyText = `${completed}건까지 반영하고 나머지 항목 실행은 중지했습니다.`;
    progressPercent = total ? (completed / total) * 100 : 0;
  } else if (lastOutcome === "error") {
    title = "AI 일괄 실행 실패";
    countText = `${completed} / ${total}`;
    bodyText = "실행 도중 오류가 발생했습니다. 로그를 확인한 뒤 다시 시도해 주세요.";
    progressPercent = total ? (completed / total) * 100 : 0;
  }

  elements.bulkRunTitle.textContent = title;
  elements.bulkRunCount.textContent = countText;
  elements.bulkRunText.textContent = bodyText;
  elements.bulkRunProgressFill.style.width = `${Math.max(0, Math.min(100, progressPercent))}%`;
  elements.cancelBulkRunButton.hidden = !active;
  elements.cancelBulkRunButton.disabled = cancelRequested;
  elements.cancelBulkRunButton.textContent = cancelRequested ? "중지 요청 중" : "실행 중지";
  elements.analyzeButton.disabled = active;
  elements.fileSelectButton.disabled = active;
  elements.resetButton.disabled = active;
  elements.analyzeButton.textContent = active ? "AI 분석 실행 중" : "AI 분석 일괄 실행";
}

function renderLevelFilters(records) {
  const counts = countBy(records, (item) => getDisplayedAiLevel(item));
  const rows = LEVEL_ORDER.map((level) => {
    const count = level === "전체" ? records.length : counts[level] || 0;
    const active = state.filters.level === level ? " is-active" : "";
    return `<button class="filter-item${active}" data-level="${escapeHtml(level)}"><span>${escapeHtml(level)}</span><span class="menu-count">${count}</span></button>`;
  }).join("");
  elements.levelFilterList.innerHTML = rows;
  elements.levelFilterList.querySelectorAll("[data-level]").forEach((button) => {
    button.addEventListener("click", () => {
      state.filters.level = button.dataset.level;
      renderAll();
    });
  });
}


function renderConfidenceFilters(records) {
  const counts = countBy(records, (item) => deriveConfidenceBand ? deriveConfidenceBand(item.aiConfidenceScore) : (item.aiConfidence || "대기"));
  const confLevels = ["전체", "높음", "중간", "낮음", "대기"];
  const rows = confLevels.map((conf) => {
    const count = conf === "전체" ? records.length : counts[conf] || 0;
    const active = state.filters.confidence === conf ? " is-active" : "";
    return `<button class="filter-item${active}" data-confidence="${escapeHtml(conf)}"><span>${renderConfidenceFilterLabel(conf)}</span><span class="menu-count">${count}</span></button>`;
  }).join("");
  if (elements.confidenceFilterList) {
    elements.confidenceFilterList.innerHTML = rows;
    elements.confidenceFilterList.querySelectorAll("[data-confidence]").forEach((button) => {
      button.addEventListener("click", () => {
        state.filters.confidence = button.dataset.confidence;
        renderAll();
      });
    });
  }
}

function renderBoard(records) {
  const grouped = BOARD_STATUS_ORDER.map((status) => ({
    status,
    items: status === "전체"
      ? records
      : records.filter((item) => getDisplayedWorkflowStatus(item) === status),
  }));

  elements.boardSummary.textContent = state.filters.workflowStatus === "전체"
    ? `${records.length}건`
    : `${state.filters.workflowStatus}만 보기`;
  elements.workflowBoard.innerHTML = grouped
    .map(({ status, items }) => {
      const active = state.filters.workflowStatus === status ? " is-active" : "";
      return `
        <button type="button" class="board-column${active}" data-workflow-status="${escapeHtml(status)}">
          <div class="board-head">
            ${renderBoardStatusTitle(status)}
          </div>
          <span class="board-count">${items.length}</span>
        </button>`;
    })
    .join("");

  elements.workflowBoard.querySelectorAll("[data-workflow-status]").forEach((button) => {
    button.addEventListener("click", () => {
      state.filters.workflowStatus = button.dataset.workflowStatus;
      renderAll();
    });
  });
}

function renderTableSubtitle(totalCount, visibleCount) {
  if (!elements.tableSubtitle) return;
  if (state.filters.workflowStatus === "전체") {
    elements.tableSubtitle.textContent = `현재 조건에서 ${totalCount}건이 보이며, 위험/보완필요 건이 먼저 정렬됩니다.`;
    return;
  }
  elements.tableSubtitle.textContent = `${state.filters.workflowStatus} 상태 ${visibleCount}건만 표시 중입니다. 같은 흐름을 다시 누르면 전체 목록으로 돌아갑니다.`;
}

function renderTable(records) {
  if (!records.length) {
    elements.requestsTableBody.innerHTML = `<tr><td colspan="11">표시할 신청건이 없습니다.</td></tr>`;
    return;
  }

  elements.requestsTableBody.innerHTML = records
    .map((item) => {
      const selected = item.id === state.selectedRecordId ? " is-selected" : "";
      return `
        <tr class="${selected}" data-record-id="${escapeHtml(item.id)}">
          <td>${escapeHtml(item.testId)}</td>
          <td>${renderRequestTypeBadge(item.requestType)}</td>
          <td>${escapeHtml(item.departmentName)}</td>
          <td>${escapeHtml(item.ownerName)}</td>
          <td>${escapeHtml(item.workName)}</td>
          <td>${escapeHtml(item.accountName)}</td>
          <td>${escapeHtml(formatMoney(item.requestedAmount))}</td>
          <td class="${item.requestExcess >= 0 ? "negative" : "positive"}">${escapeHtml(formatPct(item.requestExcess))}</td>
          <td>${renderInlineBadge(getDisplayedAiLevel(item))}</td>
          <td>${renderConfidenceBadge(item.aiConfidenceScore, item.aiConfidence, { compact: true, showLabel: true, showScore: false })}</td>
          <td>${renderTableStatusBadge(getDisplayedWorkflowStatus(item))}</td>
        </tr>`;
    })
    .join("");

  elements.requestsTableBody.querySelectorAll("[data-record-id]").forEach((row) => {
    row.addEventListener("click", () => {
      openDetail(row.dataset.recordId);
    });
  });
}

function openDetail(recordId) {
  state.selectedRecordId = recordId;
  renderAll();
}

function handleFinanceFirstReviewComplete() {
  const selected = getSelectedRecord();
  if (!selected || !canCompleteFinanceFirstReview || !applyFinanceFirstReview) return;

  const decision = getFinanceDecisionValue(selected);
  if (!decision) {
    if (elements.financeDecisionNote) {
      elements.financeDecisionNote.textContent = "재무관리 1차 판단을 먼저 선택해 주세요.";
    }
    return;
  }

  if (!canCompleteFinanceFirstReview(selected)) {
    if (elements.financeDecisionNote) {
      elements.financeDecisionNote.textContent = "이 건은 현재 단계에서 재무관리 1차 검토 완료를 저장할 수 없습니다.";
    }
    return;
  }

  const memo = elements.memoInput.value.trim();
  const nextRecord = applyFinanceFirstReview(selected, {
    decision,
    memo,
    reviewedAt: new Date().toISOString(),
  });

  Object.assign(selected, nextRecord);
  syncFinanceDecisionDraft(selected.id, "");
  elements.memoInput.value = "";
  state.filters.workflowStatus = getDisplayedWorkflowStatus(selected);
  appendLog(`${selected.testId} 재무관리 1차 검토 완료 (${decision})`);
  renderAll();
}

function renderDetail(record) {
  if (!record) {
    elements.detailTitle.textContent = "선택된 신청건이 없습니다";
    elements.detailReviewStatusTitle.textContent = "검토전";
    elements.detailReviewStatusText.textContent = "브리프에서 AI 검토 실행을 누르면 결과가 생성됩니다.";
    elements.detailAiRunButton.disabled = true;
    elements.detailAiRunButton.textContent = "AI 검토 실행";
    renderEdgeCaseWarning(null);
    elements.detailReviewSections.hidden = true;
    elements.detailRouteChip.textContent = "-";
    if (elements.detailConfidenceChip) elements.detailConfidenceChip.textContent = "-";
    if (elements.detailConfidenceReason) elements.detailConfidenceReason.textContent = "-";
    elements.detailSummaryText.textContent = "-";
    elements.detailBasisList.innerHTML = "";
    elements.detailPqfBars.innerHTML = "";
    elements.detailMetricsGrid.innerHTML = "";
    elements.detailMemoList.innerHTML = "";
    if (elements.detailQuestionsCard) elements.detailQuestionsCard.hidden = false;
    elements.detailQuestionsList.innerHTML = "";
    elements.detailReferenceList.innerHTML = "";
    elements.detailAnswerText.textContent = "선택된 건이 없습니다.";
    elements.memoInput.value = "";
    elements.financeDecisionSelect.value = "";
    elements.financeDecisionSelect.disabled = true;
    elements.financeDecisionNote.textContent = "선택된 신청건이 없습니다.";
    elements.detailFinanceCompleteButton.disabled = true;
    elements.detailFinanceCompleteButton.textContent = "재무관리 1차 검토 완료";
    return;
  }

  const displayedLevel = getDisplayedAiLevel(record);
  const financeDecisionValue = getFinanceDecisionValue(record);
  const financeReviewCompleted = isFinanceFirstReviewCompleted(record);
  const financeReviewCompletable = canCompleteFinanceFirstReview ? canCompleteFinanceFirstReview(record) : false;
  elements.detailTitle.textContent = record.workName;
  elements.detailAiRunButton.disabled = record.aiReviewState === "running" || state.bulkRun.active;
  elements.detailAiRunButton.textContent = state.bulkRun.active
    ? "일괄 실행 중"
    : record.aiReviewState === "running"
    ? "실행 중"
    : isAiReviewed(record)
      ? "AI 재실행"
      : "AI 검토 실행";

  if (!isAiReviewed(record)) {
    elements.detailReviewStatusTitle.textContent = record.aiReviewState === "running" ? "AI 검토 실행 중" : "검토전";
    elements.detailReviewStatusText.textContent = record.aiReviewState === "running"
      ? "선택한 비용건에 대해 AI 검토를 실행하고 있습니다."
      : "아직 AI 검토 결과가 없습니다. 브리프 우측 상단의 버튼으로 건별 검토를 실행하세요.";
    renderEdgeCaseWarning(null);
    elements.detailReviewSections.hidden = true;
    elements.detailRouteChip.textContent = "-";
    if (elements.detailAnalysisChip) elements.detailAnalysisChip.textContent = "-";
    elements.detailSummaryText.textContent = "-";
    elements.detailBasisList.innerHTML = "";
    elements.detailPqfBars.innerHTML = "";
    elements.detailMetricsGrid.innerHTML = "";
    elements.detailMemoList.innerHTML = "";
    elements.detailQuestionsList.innerHTML = "";
    elements.detailReferenceList.innerHTML = "";
    elements.detailAnswerText.textContent = "AI 검토 완료 후 종합 요약 코멘트가 표시됩니다.";
    elements.financeDecisionSelect.value = "";
    elements.financeDecisionSelect.disabled = true;
    elements.financeDecisionNote.textContent = "AI 검토 완료 후 재무관리 1차 판단을 선택할 수 있습니다.";
    elements.detailFinanceCompleteButton.disabled = true;
    elements.detailFinanceCompleteButton.textContent = "재무관리 1차 검토 완료";
    return;
  }

  elements.detailReviewStatusTitle.textContent = financeReviewCompleted ? "재무관리 1차 검토 완료" : "AI 검토 완료";
  elements.detailReviewStatusText.textContent = financeReviewCompleted
    ? `재무관리 담당자가 '${record.financeDecision}' 의견으로 1차 검토를 완료했습니다. 최종 판단은 담당자가 수행합니다.`
    : record.agentSource === "bizrouter"
      ? "LLM 기반 AI 검토 결과와 Supabase 유사사례 참고를 확인할 수 있습니다."
      : record.agentSource === "rule_engine_fallback"
        ? "AI 1차 검토 결과를 표시하고 있습니다. 현재는 검토 규칙과 Supabase 유사사례 참고를 함께 반영한 결과입니다."
        : "선택한 비용건의 AI 검토 결과와 브리핑 내용을 확인할 수 있습니다.";
  renderEdgeCaseWarning(record.edgeCaseWarning);
  elements.detailReviewSections.hidden = false;
  elements.detailRouteChip.textContent = record.reviewRoute;
  if (elements.detailAnalysisChip) {
    elements.detailAnalysisChip.className = levelClass(displayedLevel);
    elements.detailAnalysisChip.textContent = displayedLevel;
  }
  if (elements.detailConfidenceChip) {
    elements.detailConfidenceChip.innerHTML = renderConfidenceBadge(record.aiConfidenceScore, record.aiConfidence, {
      showLabel: true,
      showScore: true,
    });
  }
  if (elements.detailConfidenceReason) elements.detailConfidenceReason.textContent = record.aiConfidenceReason || "-";
  elements.detailSummaryText.textContent = record.summaryText;
  function translateBasisTerms(text) {
    if (!text) return text;
    return text
      .replace(/requested_amount/g, "25년 신청금액")
      .replace(/actual_2024/g, "24년 실적")
      .replace(/forecast_2025/g, "25년 전망")
      .replace(/requestGrowth/g, "신청 증가율")
      .replace(/historicalGrowth/g, "과거 평균 증가율")
      .replace(/benchmarkValue/g, "기준 인상률(가이드라인)")
      .replace(/reference_cases/g, "과거 유사 사례")
      .replace(/externalSpend/g, "외부 지출 여부")
      .replace(/requestExcess/g, "신청 초과폭")
      .replace(/cpiExcess/g, "물가상승률 초과폭");
  }

  elements.detailBasisList.innerHTML = (record.decisionBasis || []).map((item) => `<li>${escapeHtml(translateBasisTerms(item))}</li>`).join("");

  elements.detailPqfBars.innerHTML = renderPqfRows(record.pqf);
  elements.detailMetricsGrid.innerHTML = buildDetailMetricBoxes(record);
  elements.detailMemoList.innerHTML = (record.memoNotes || [])
    .map((item) => humanizeMemoNote ? humanizeMemoNote(item) : item)
    .filter(Boolean)
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
  if (elements.detailQuestionsCard) {
    elements.detailQuestionsCard.hidden = !(
      shouldShowFollowupQuestions
        ? shouldShowFollowupQuestions({ aiLevel: displayedLevel, aiConfidence: record.aiConfidence })
        : true
    );
  }
  elements.detailQuestionsList.innerHTML = (record.questions || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  elements.detailReferenceList.innerHTML = renderReferenceCases(record.referenceCases || []);
  elements.detailAnswerText.textContent = record.answerText;
  elements.financeDecisionSelect.value = financeDecisionValue;
  elements.financeDecisionSelect.disabled = financeReviewCompleted || !financeReviewCompletable;
  elements.detailFinanceCompleteButton.textContent = financeReviewCompleted
    ? "재무관리 1차 검토 완료됨"
    : "재무관리 1차 검토 완료";
  elements.detailFinanceCompleteButton.disabled = financeReviewCompleted || !financeReviewCompletable || !financeDecisionValue;

  if (financeReviewCompleted) {
    elements.financeDecisionNote.textContent = `저장된 1차 판단: ${record.financeDecision} · 다음 단계: ${record.nextAction}`;
  } else if (financeReviewCompletable && financeDecisionValue) {
    elements.financeDecisionNote.textContent = `선택된 판단: ${financeDecisionValue}. 메모를 입력한 뒤 완료 버튼을 누르면 재무관리 1차 검토 의견이 저장됩니다.`;
  } else if (financeReviewCompletable) {
    elements.financeDecisionNote.textContent = "AI 검토 결과를 참고해 재무관리 1차 판단을 선택하세요.";
  } else {
    elements.financeDecisionNote.textContent = `현재 상태는 '${getDisplayedWorkflowStatus(record)}'입니다. AI 재실행 후 다시 1차 검토를 시작할 수 있습니다.`;
  }
}

function renderEdgeCaseWarning(warning) {
  const normalized = normalizeEdgeCaseWarning(warning);
  if (!elements.detailEdgeWarningCard) return;

  elements.detailEdgeWarningCard.hidden = !normalized.isEdgeCase;
  if (!normalized.isEdgeCase) {
    if (elements.detailEdgeWarningType) elements.detailEdgeWarningType.textContent = "-";
    if (elements.detailEdgeWarningMessage) elements.detailEdgeWarningMessage.textContent = "-";
    if (elements.detailEdgeWarningReasons) elements.detailEdgeWarningReasons.innerHTML = "";
    return;
  }

  if (elements.detailEdgeWarningType) elements.detailEdgeWarningType.textContent = normalized.type;
  if (elements.detailEdgeWarningMessage) elements.detailEdgeWarningMessage.textContent = normalized.message;
  if (elements.detailEdgeWarningReasons) {
    elements.detailEdgeWarningReasons.innerHTML = normalized.reasons
      .map((reason) => `<li>${escapeHtml(reason)}</li>`)
      .join("");
  }
}

function renderCharts(record, records) {
  renderTrendChart(record);
  renderSelectedPqfChart(record);
  renderIssueChart(records);
}

function renderTrendChart(record) {
  if (!record) {
    elements.trendChart.innerHTML = `<p class="muted-text">선택된 건이 없습니다.</p>`;
    return;
  }

  const data = record.trendSeries;
  const values = data.flatMap((item) => [item.actual || 0, item.requested || 0]);
  const max = Math.max(...values, 1);
  const width = 360;
  const height = 220;
  const left = 34;
  const right = 24;
  const top = 42;
  const bottom = 184;
  const chartHeight = 120;
  const step = data.length > 1 ? (width - left - right) / (data.length - 1) : 0;
  const xAt = (index) => left + index * step;
  const yAt = (value) => bottom - ((value || 0) / max) * chartHeight;

  const actualPoints = data
    .map((item, index) => (item.actual != null ? `${xAt(index)},${yAt(item.actual)}` : null))
    .filter(Boolean)
    .join(" ");

  const requestIndex = data.findIndex((item) => item.requested != null);
  const requestPoints = requestIndex > 0
    ? [
        `${xAt(requestIndex - 1)},${yAt(data[requestIndex - 1].actual || 0)}`,
        `${xAt(requestIndex)},${yAt(data[requestIndex].requested || 0)}`,
      ].join(" ")
    : "";

  const labels = data
    .map((item, index) => `<text x="${xAt(index)}" y="206" text-anchor="middle" font-size="12" fill="#6b7280">${item.label}</text>`)
    .join("");

  const bars = data
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.requested != null)
    .map(({ item, index }) => {
      const x = xAt(index) - 12;
      const y = yAt(item.requested || 0);
      const h = ((item.requested || 0) / max) * chartHeight;
      return `<rect x="${x}" y="${y}" width="24" height="${h}" rx="6" fill="#fee2e2"></rect>`;
    })
    .join("");

  const growthTexts = [];
  if ((data[0]?.actual || 0) > 0 && (data[1]?.actual || 0) > 0) {
    growthTexts.push(`
      <text
        x="${(xAt(0) + xAt(1)) / 2}"
        y="${Math.min(yAt(data[0].actual), yAt(data[1].actual)) - 10}"
        text-anchor="middle"
        font-size="11"
        font-weight="700"
        fill="#2563eb"
      >${escapeHtml(formatPct((data[1].actual - data[0].actual) / data[0].actual))}</text>`);
  }
  if ((data[1]?.actual || 0) > 0 && (data[2]?.requested || 0) > 0) {
    growthTexts.push(`
      <text
        x="${(xAt(1) + xAt(2)) / 2}"
        y="${Math.min(yAt(data[1].actual), yAt(data[2].requested)) - 10}"
        text-anchor="middle"
        font-size="11"
        font-weight="700"
        fill="#ef4444"
      >${escapeHtml(formatPct((data[2].requested - data[1].actual) / data[1].actual))}</text>`);
  }

  elements.trendChart.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="trend chart">
      <line x1="${left}" y1="${bottom}" x2="${width - 18}" y2="${bottom}" stroke="#cbd5e1"></line>
      <line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#cbd5e1"></line>
      ${bars}
      <polyline fill="none" stroke="#2563eb" stroke-width="3" points="${actualPoints}"></polyline>
      ${requestPoints ? `<polyline fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="4 4" points="${requestPoints}"></polyline>` : ""}
      ${growthTexts.join("")}
      ${labels}
      <text x="${left}" y="24" fill="#2563eb" font-size="12">실적/전망</text>
      <text x="${left + 72}" y="24" fill="#ef4444" font-size="12">신청</text>
    </svg>`;
}

function renderSelectedPqfChart(record) {
  if (!record) {
    elements.pqfChart.innerHTML = `<p class="muted-text">선택된 건이 없습니다.</p>`;
    return;
  }
  elements.pqfChart.innerHTML = renderPqfRows(record.pqf);
}

function renderIssueChart(records) {
  const reviewedRecords = records.filter((record) => isAiReviewed(record));
  if (!reviewedRecords.length) {
    elements.issueChart.innerHTML = `<p class="muted-text">집계할 데이터가 없습니다.</p>`;
    return;
  }

  const counts = {
    "증가 사유 미표시": 0,
    "산출 근거 부족": 0,
    "계약/견적 근거 미흡": 0,
    "KPI 보완 필요": 0,
  };
  reviewedRecords.forEach((record) => {
    if (record.requestType === "신규") counts["KPI 보완 필요"] += 1;
    if (record.aiLevel === "위험" || record.aiLevel === "중점검토") counts["산출 근거 부족"] += 1;
    if (record.externalSpend) counts["계약/견적 근거 미흡"] += 1;
    if (record.requestExcess > 0.01) counts["증가 사유 미표시"] += 1;
  });

  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const max = Math.max(...top.map((item) => item[1]), 1);
  elements.issueChart.innerHTML = top
    .map(
      ([label, value]) => `
        <div class="bar-row">
          <span>${escapeHtml(label)}</span>
          <div class="bar-track"><div class="bar-fill q" style="width:${(value / max) * 100}%"></div></div>
          <strong>${value}건</strong>
        </div>`,
    )
    .join("");
}

function getSelectedRecord() {
  return state.visibleRecords.find((item) => item.id === state.selectedRecordId) || null;
}

function appendLog(message) {
  const stamp = new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  state.logs.push(`${stamp} ${message}`);
  state.logs = state.logs.slice(-8);
}

function setRunStatus(status) {
  state.runStatus = status;
}

function resetBulkRunState() {
  state.bulkRun = createBulkRunState();
}

function prepareBulkRun(total) {
  state.bulkRun = {
    ...createBulkRunState(),
    total,
    lastOutcome: total ? "ready" : "idle",
  };
}

function startBulkRun(total) {
  state.bulkRun = {
    ...createBulkRunState(),
    active: true,
    total,
    lastOutcome: "running",
  };
}

function finalizeBulkRun(outcome) {
  state.bulkRun.active = false;
  state.bulkRun.controller = null;
  state.bulkRun.currentLabel = "";
  state.bulkRun.lastOutcome = outcome;
}

function handleCancelBulkRun() {
  if (!state.bulkRun.active || state.bulkRun.cancelRequested) return;
  state.bulkRun.cancelRequested = true;
  state.bulkRun.controller?.abort();
  appendLog("일괄 AI 분석 중지 요청");
  setRunStatus("중지요청");
  renderAll();
}

function isAbortError(error) {
  return error?.name === "AbortError";
}

function refillSelect(selectEl, options, currentValue) {
  const safeValue = options.includes(currentValue) ? currentValue : "전체";
  selectEl.innerHTML = options.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join("");
  selectEl.value = safeValue;
  if (selectEl === elements.divisionFilter) state.filters.division = safeValue;
  if (selectEl === elements.accountFilter) state.filters.account = safeValue;
}


function renderTableStatusBadge(status) {
  const compactLabel = {
    "현업 작성": "작성",
    "AI 검토완료": "AI검토",
    "재무관리 1차 검토": "재무1차검토",
    "현업 보완요청": "보완요청",
    "답변대기": "재검토",
    "확정": "확정",
  }[status] || status;

  return renderInlineBadge(compactLabel, status);
}

function renderInlineBadge(label, title = "") {
  const className = /반려|감액/.test(label)
    ? "badge badge-risk"
    : /증액/.test(label)
      ? "badge badge-caution"
      : /보완/.test(label)
        ? "badge badge-rework"
        : /승인|확정|완료/.test(label)
          ? "badge badge-normal"
          : "badge badge-gray";
  const safeTitle = title ? ` title="${escapeHtml(title)}"` : "";
  return `<span class="${className}"${safeTitle}>${escapeHtml(label)}</span>`;
}

function getConfidenceTone(level) {
  if (level === "높음") return "high";
  if (level === "중간") return "mid";
  if (level === "낮음") return "low";
  return "pending";
}

function formatConfidenceScore(score) {
  const normalized = normalizeConfidenceScore ? normalizeConfidenceScore(score, 0) : num(score);
  return normalized ? `${normalized}점` : "대기";
}

function renderConfidenceBadge(score, level, { compact = false, showLabel = false, showScore = true, prefix = "" } = {}) {
  const normalizedScore = normalizeConfidenceScore ? normalizeConfidenceScore(score, 0) : num(score);
  const normalizedLevel = level || (deriveConfidenceLevel ? deriveConfidenceLevel(normalizedScore) : "대기");
  const tone = getConfidenceTone(normalizedLevel);
  const classes = ["confidence-pill", `confidence-${tone}`];
  if (compact) classes.push("compact");
  const parts = [];
  if (prefix) parts.push(prefix);
  if (showLabel) parts.push(normalizedLevel);
  if (showScore) parts.push(`(${formatConfidenceScore(normalizedScore)})`);
  const labelText = parts.filter(Boolean).join(" ").trim() || formatConfidenceScore(normalizedScore);

  return `
    <span class="${classes.join(" ")}" title="${escapeHtml(`AI 신뢰도 ${normalizedLevel} · ${formatConfidenceScore(normalizedScore)}`)}">
      <span class="confidence-dot"></span>
      <span>${escapeHtml(labelText)}</span>
    </span>`;
}

function renderConfidenceFilterLabel(label) {
  if (label === "전체" || label === "대기") return escapeHtml(label);
  const exemplarScore = label === "높음" ? 9 : label === "중간" ? 6 : 3;
  return renderConfidenceBadge(exemplarScore, label, { compact: true, showLabel: true, showScore: false });
}

function renderBoardStatusTitle(status) {
  const meta = BOARD_STATUS_META[status] || { label: status, marker: "", markerType: "none" };
  if (!meta.marker || meta.markerType === "none") {
    return `<span class="board-title-text">${escapeHtml(meta.label)}</span>`;
  }

  if (meta.markerType === "number") {
    return `
      <span class="board-title-text board-title-inline-order">
        <span class="board-order-inline">${escapeHtml(meta.marker)}</span>
        <span>${escapeHtml(meta.label)}</span>
      </span>`;
  }

  const markerClass = meta.markerType === "ai"
    ? "board-order-marker ai"
    : "board-order-marker";

  return `
    <span class="board-title">
      <span class="${markerClass}">${escapeHtml(meta.marker)}</span>
      <span class="board-title-text">${escapeHtml(meta.label)}</span>
    </span>`;
}

function renderRequestTypeBadge(requestType) {
  if (requestType === "신규") {
    return `<span class="badge badge-new">신규</span>`;
  }
  if (requestType === "기존") {
    return `<span class="badge badge-normal">기존</span>`;
  }
  return `<span class="badge badge-gray">미분류</span>`;
}

function renderPqfRows(pqf) {
  return [
    ["가격(P)", pqf.p, "p"],
    ["수량(Q)", pqf.q, "q"],
    ["빈도(F)", pqf.f, "f"],
  ]
    .map(
      ([label, metric, cls]) => `
        <div class="bar-row">
          <span>${label}</span>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:${Math.min(100, (metric?.relativeWidth || 0) * 100)}%"></div></div>
          <strong>${metric?.present ? formatPqfValue(metric.rawValue) : "미입력"}</strong>
        </div>`,
    )
    .join("") + `<p class="muted-text">${escapeHtml(pqf.dominant)}</p>`;
}

function renderReferenceCases(referenceCases) {
  if (!referenceCases.length) {
    return `<p class="muted-text">참고할 유사 검토사례가 없습니다.</p>`;
  }

  return referenceCases
    .map((item) => `
      <article class="reference-card">
        <div class="reference-card-title">
          <span>${escapeHtml(item.testId || "-")}</span>
          <span class="${levelClass(item.aiLevel || "정상")}">${escapeHtml(item.reviewDecision || "참고")}</span>
        </div>
        <div class="reference-card-meta">${escapeHtml(item.workName || "-")}</div>
        <div class="reference-card-meta">${escapeHtml(item.accountName || "-")} · ${escapeHtml(item.departmentName || "-")}</div>
        <div class="reference-card-comment">${escapeHtml(item.reviewComment || "검토 코멘트 없음")}</div>
      </article>
    `)
    .join("");
}

function metricBox(label, value, description = "") {
  const safeTitle = description ? ` title="${escapeHtml(description)}"` : "";
  const safeAria = description ? ` aria-label="${escapeHtml(`${label}: ${description}`)}"` : "";
  const tooltipClass = description ? " has-tooltip" : "";
  return `
    <div class="metric-box${tooltipClass}"${safeTitle}${safeAria}>
      <div class="metric-box-label">${escapeHtml(label)}</div>
      <div class="metric-box-value">${escapeHtml(value)}</div>
    </div>`;
}

function buildDetailMetricBoxes(record) {
  const benchmarkLabel = record.externalSpend ? "CPI 기준" : "전사 기준";
  const benchmarkValue = record.externalSpend ? CONFIG.cpiRate : CONFIG.corpExecutionRate;
  return [
    metricBox(
      "과거 증가율",
      formatPct(record.historicalGrowth),
      "2024 실적 대비 2025 전망의 증가율입니다. 과거 비용이 어느 속도로 늘었는지 보여줍니다.",
    ),
    metricBox(
      "익년도 신청 증가율",
      formatPct(record.requestGrowth),
      "2025 전망 대비 2026 신청금액의 증가율입니다. 이번 신청이 직전 전망보다 얼마나 늘었는지 보여줍니다.",
    ),
    metricBox(
      "신청초과폭",
      formatPct(record.requestExcess),
      "익년도 신청 증가율에서 과거 증가율을 뺀 값입니다. 과거 추세보다 얼마나 더 높거나 낮은지 비교합니다.",
    ),
    metricBox(
      benchmarkLabel,
      formatPct(benchmarkValue),
      record.externalSpend
        ? "외부 지출성 비용에 적용하는 비교 기준입니다. 소비자물가지수(CPI) 기준 증가율 3.1%를 의미합니다."
        : "기존업무 일반 비교 기준입니다. 전사 사업비집행률 증가 기준 2.5%를 의미합니다.",
    ),
  ].join("");
}

function levelClass(label) {
  return LEVEL_LABEL_CLASS[label] || "badge badge-gray";
}

function countBy(items, getter) {
  return items.reduce((acc, item) => {
    const key = getter(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function uniqueValues(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), "ko"));
}

function firstOf(row, keys) {
  for (const key of keys) {
    if (row[key] != null && row[key] !== "") return row[key];
  }
  return null;
}

function num(value) {
  if (value == null || value === "") return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const normalized = String(value).replace(/,/g, "").replace(/%/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value) {
  return `${Math.round(num(value)).toLocaleString("ko-KR")}`;
}

function formatPct(value) {
  if (value == null || Number.isNaN(value)) return "-";
  const pct = (Number(value) * 100).toFixed(1);
  return `${Number(pct) > 0 ? "+" : ""}${pct}%`;
}

function formatPqfValue(value) {
  if (value == null || Number.isNaN(value)) return "미입력";
  const number = Number(value);
  if (Number.isInteger(number)) return number.toLocaleString("ko-KR");
  return number.toLocaleString("ko-KR", { maximumFractionDigits: 2 });
}

function isExternalSpend(accountName, workName, description) {
  return /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/.test(`${accountName} ${workName} ${description}`);
}

function coerceQuestionList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function coerceStringList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return [String(value).trim()].filter(Boolean);
}

function normalizeEdgeCaseWarning(value) {
  if (!value || value.isEdgeCase !== true) {
    return {
      isEdgeCase: false,
      type: "",
      message: "",
      reasons: [],
    };
  }

  return {
    isEdgeCase: true,
    type: String(value.type || "엣지케이스").trim(),
    message: String(value.message || "AI가 일반 검토 흐름에서 놓치기 쉬운 입력 패턴을 감지했습니다.").trim(),
    reasons: coerceStringList(value.reasons).slice(0, 3),
  };
}

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status}: ${text}`);
  }
  return response.json();
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
