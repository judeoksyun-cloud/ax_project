const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildReviewMetrics,
  buildEdgeCaseWarning,
  deriveAiLevel,
  deriveConfidenceAssessment,
} = require("./review-rule-utils");

const CONFIG = {
  corpExecutionRate: 0.025,
  cpiRate: 0.031,
};

test("기존 내부업무의 안정 범위 케이스는 승인과 높은 신뢰도로 유지한다", () => {
  const request = {
    requestType: "기존",
    accountName: "교육훈련비",
    workName: "정기 교육 운영",
    workDescription: "법정 교육 정기 운영과 연간 일정 관리",
    budgetDetail: "정기 교육 회차와 운영 범위를 기준으로 작성",
    expectedEffectKpi: "이수율 100%",
    requestedAmount: 2050,
    actual2024: 1980,
    forecast2025: 2010,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const aiLevel = deriveAiLevel(request, metrics);
  const confidence = deriveConfidenceAssessment({
    requestType: metrics.requestType,
    externalSpend: metrics.externalSpend,
    requestExcess: metrics.requestExcess,
    cpiExcess: metrics.cpiExcess,
    workDescription: request.workDescription,
    budgetDetail: request.budgetDetail,
    expectedEffectKpi: request.expectedEffectKpi,
    referenceCount: 3,
  });

  assert.equal(aiLevel, "승인");
  assert.equal(confidence.level, "높음");
  assert.ok(confidence.score >= 8);
});

test("기존업무라도 정형 문구만 반복되면 반려로 낮춘다", () => {
  const request = {
    requestType: "기존",
    accountName: "외주용역비",
    workName: "[테스트] 대외 위탁용역 관련 예산 검토 68",
    workDescription: "□ 대외 위탁용역 운영을 위한 기준 예산 요청",
    budgetDetail: "□ 대외 위탁용역 수행에 필요한 세부 항목 반영",
    expectedEffectKpi: "□ 운영 안정성 및 처리 품질 개선, 관련 KPI 달성 지원",
    requestedAmount: 8600,
    actual2024: 7998,
    forecast2025: 8514,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const aiLevel = deriveAiLevel(request, metrics);

  assert.equal(aiLevel, "반려");
});

test("필수 반복업무가 과소 편성되면 증액 후보로 본다", () => {
  const request = {
    requestType: "기존",
    accountName: "시스템유지비",
    workName: "[테스트] VOC 시스템 유지보수 예산 검토 102",
    workDescription: "□ 기존 VOC 시스템 유지보수 업무의 연간 예산 요청",
    budgetDetail: "□ 정기 보안패치, 장애대응, DR 모니터링 포함 연간 유지보수 기준 작성",
    expectedEffectKpi: "□ 월간 가동률 99.9%, 장애복구 1시간 이내, 보안패치 적기 적용",
    requestedAmount: 5280,
    actual2024: 5560,
    forecast2025: 5750,
    pPrice: 440,
    qQuantity: 1,
    fFrequency: 12,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const aiLevel = deriveAiLevel(request, metrics);
  const confidence = deriveConfidenceAssessment({
    requestType: metrics.requestType,
    externalSpend: metrics.externalSpend,
    requestExcess: metrics.requestExcess,
    cpiExcess: metrics.cpiExcess,
    workDescription: request.workDescription,
    budgetDetail: request.budgetDetail,
    expectedEffectKpi: request.expectedEffectKpi,
    referenceCount: 2,
  });

  assert.equal(aiLevel, "증액");
  assert.equal(confidence.level, "중간");
});

test("신규업무는 기본적으로 낮은 신뢰도 밴드를 유지한다", () => {
  const confidence = deriveConfidenceAssessment({
    requestType: "신규",
    externalSpend: false,
    requestExcess: 0,
    workDescription: "신규 시스템 도입 검토",
    budgetDetail: "도입 범위와 운영 계획 검토",
    expectedEffectKpi: "처리시간 10% 단축",
    referenceCount: 0,
  });

  assert.equal(confidence.level, "낮음");
  assert.ok(confidence.score >= 1 && confidence.score <= 3);
});

test("신규업무는 설명과 산출내역이 있어도 KPI가 비어 있으면 근거보완필요로 본다", () => {
  const request = {
    requestType: "신규",
    accountName: "홍보비",
    workName: "신규 캠페인",
    workDescription: "신규 캠페인 추진",
    budgetDetail: "행사 준비 예정",
    expectedEffectKpi: "",
    requestedAmount: 8000,
    actual2024: 0,
    forecast2025: 0,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const aiLevel = deriveAiLevel(request, metrics);

  assert.equal(aiLevel, "근거보완필요");
});

test("업무유형 누락은 엣지케이스 경고 사유를 만든다", () => {
  const request = {
    requestType: "",
    accountName: "외주용역비",
    workName: "구분값 없는 요청",
    workDescription: "예산 요청 구분값이 비어 있음",
    budgetDetail: "요약만 존재",
    expectedEffectKpi: "",
    requestedAmount: 5000,
    actual2024: 4200,
    forecast2025: 4500,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const warning = buildEdgeCaseWarning(request, deriveAiLevel(request, metrics), metrics);

  assert.equal(warning.isEdgeCase, true);
  assert.equal(warning.type, "업무유형 누락");
  assert.match(warning.message, /기존\/신규/);
});

test("외부지출 과대 증가는 엣지케이스 경고 사유를 만든다", () => {
  const request = {
    requestType: "기존",
    accountName: "외주용역비",
    workName: "위탁 운영 확대",
    workDescription: "외부 위탁 범위 확대",
    budgetDetail: "증가 근거 불충분",
    expectedEffectKpi: "운영 유지",
    requestedAmount: 18000,
    actual2024: 8000,
    forecast2025: 9000,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const warning = buildEdgeCaseWarning(request, deriveAiLevel(request, metrics), metrics);

  assert.equal(warning.isEdgeCase, true);
  assert.equal(warning.type, "외부지출 과대증가");
  assert.ok(warning.reasons.some((reason) => /CPI/.test(reason)));
});

test("높은 신뢰도 승인건은 질문 누수 점검 경고를 만들 수 있다", () => {
  const request = {
    requestType: "기존",
    accountName: "회의비-기타",
    workName: "정기 회의 운영",
    workDescription: "정기 회의실 운영비",
    budgetDetail: "전년 수준 유지",
    expectedEffectKpi: "회의 운영 지속",
    requestedAmount: 1500,
    actual2024: 1480,
    forecast2025: 1490,
  };

  const metrics = buildReviewMetrics(request, CONFIG);
  const warning = buildEdgeCaseWarning(request, "승인", metrics, {
    questions: ["전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요."],
    aiConfidence: "높음",
  });

  assert.equal(warning.isEdgeCase, true);
  assert.equal(warning.type, "승인건 질문누수 주의");
});
