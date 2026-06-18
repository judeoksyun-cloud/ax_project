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
      accountName: "교육훈련비",
      workName: "정기 교육 운영",
      workDescription: "사내 운영 지원과 정기 보고 업무입니다.",
      expectedEffectKpi: "",
      budgetDetail: "",
    },
    review: { aiLevel: "승인" },
    questions: [
      "이번 비용이 필수 운영 범위인지 선택 범위인지 구분해 주세요.",
      "전년 대비 변경된 교육 회차가 있다면 그 사유를 적어 주세요.",
      "산출에 사용한 기준 단가가 있다면 항목별로 알려 주세요.",
    ],
  });

  assert.equal(result.guardStatus, "passed");
  assert.deepEqual(result.questions, [
    "이번 비용이 필수 운영 범위인지 선택 범위인지 구분해 주세요.",
    "전년 대비 변경된 교육 회차가 있다면 그 사유를 적어 주세요.",
    "산출에 사용한 기준 단가가 있다면 항목별로 알려 주세요.",
  ]);
  assert.deepEqual(result.droppedQuestions, []);
});

test("외부지출 기존업무에서는 일반형 질문을 맥락형 질문으로 치환한다", () => {
  const result = screenQuestionsWithAdversarialAgent({
    request: {
      requestType: "기존",
      accountName: "외주용역비",
      workName: "고객안내 위탁운영",
      workDescription: "고객안내 물량 증가와 주말 대응 확대",
      expectedEffectKpi: "민원 감소",
      budgetDetail: "운영 범위 확대",
    },
    review: { aiLevel: "증액" },
    questions: [
      "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
      "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
      "단가 인상 공문이나 최근 계약 갱신 조건을 함께 제출해 주세요.",
    ],
  });

  assert.equal(result.questions.length, 3);
  assert.ok(!result.questions.includes("전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요."));
  assert.ok(!result.questions.includes("P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요."));
  assert.ok(result.questions.some((item) => /단가 인상 공문|계약 갱신/.test(item)));
  assert.equal(result.guardStatus, "revised");
});
