import { CONFIG, runReviewAgent } from "../server.mjs";

CONFIG.bizrouterApiKey = "";

const edgeCases = [
  {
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
  {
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
  {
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
  {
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
  {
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
];

const results = [];

for (const request of edgeCases) {
  const review = await runReviewAgent(request);
  results.push({
    testId: request.testId,
    aiLevel: review.aiLevel,
    warningType: review.edgeCaseWarning?.type || "",
    isEdgeCase: review.edgeCaseWarning?.isEdgeCase === true,
  });
}

console.log(JSON.stringify(results, null, 2));

if (results.some((result) => !result.isEdgeCase)) {
  process.exitCode = 1;
}
