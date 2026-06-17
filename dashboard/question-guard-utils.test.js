const test = require("node:test");
const assert = require("node:assert/strict");

const { screenQuestionsWithAdversarialAgent } = require("./question-guard-utils");

test("이미 입력된 KPI를 단순 반복하는 질문은 더 날카롭게 다시 쓴다", () => {
  const result = screenQuestionsWithAdversarialAgent({
    request: {
      requestType: "신규",
      workDescription: "신규 시스템 도입으로 업무처리 시간을 줄이려는 목적입니다.",
      expectedEffectKpi: "처리시간 10% 단축",
      budgetDetail: "도입 초기 비용과 운영 비용을 포함했습니다.",
    },
    review: { aiLevel: "근거보완필요" },
    questions: [
      "사업 필요성과 기대효과를 숫자로 설명할 수 있는 KPI를 제시해 주세요.",
      "1회성 비용인지, 향후 반복 예산인지 구분해 주세요.",
      "외부 견적 또는 비교 기준이 있다면 함께 첨부해 주세요.",
    ],
  });

  assert.equal(result.guardStatus, "revised");
  assert.equal(result.questions.length, 3);
  assert.notEqual(
    result.questions[0],
    "사업 필요성과 기대효과를 숫자로 설명할 수 있는 KPI를 제시해 주세요.",
  );
  assert.match(result.questions[0], /KPI|목표값|측정/);
  assert.equal(result.rewrittenQuestions.length, 1);
});

test("중복이 없는 질문은 그대로 유지한다", () => {
  const result = screenQuestionsWithAdversarialAgent({
    request: {
      requestType: "기존",
      workDescription: "사내 운영 지원과 정기 보고 업무입니다.",
      expectedEffectKpi: "",
      budgetDetail: "",
    },
    review: { aiLevel: "감액" },
    questions: [
      "전년 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
      "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
      "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
    ],
  });

  assert.equal(result.guardStatus, "passed");
  assert.deepEqual(result.questions, [
    "전년 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
    "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
    "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
  ]);
  assert.deepEqual(result.droppedQuestions, []);
});
