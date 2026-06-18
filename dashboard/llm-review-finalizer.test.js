const test = require("node:test");
const assert = require("node:assert/strict");

const {
  finalizeAgentReview,
  buildExactMatchContext,
} = require("./llm-review-finalizer.js");

test("verifier review wins over baseline when schema is valid", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "근거보완필요", aiConfidence: "중간", aiConfidenceScore: 6 },
    mainReview: { aiLevel: "승인", aiConfidence: "높음", aiConfidenceScore: 9 },
    verifierReview: { aiLevel: "감액", aiConfidence: "중간", aiConfidenceScore: 6 },
  });

  assert.equal(result.aiLevel, "감액");
  assert.equal(result.aiConfidence, "중간");
  assert.equal(result.aiConfidenceScore, 6);
});

test("exact match context marks identical historical cases clearly", () => {
  const context = buildExactMatchContext({
    testId: "TC-101",
    financeDecision: "증액",
    reviewComment: "필수 운영 범위가 누락되어 증액",
  });

  assert.equal(context.isExactMatch, true);
  assert.match(context.summary, /동일한 학습 사례/);
  assert.match(context.summary, /증액/);
});

test("main review is used when verifier review is absent", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "근거보완필요", aiConfidence: "중간", aiConfidenceScore: 6 },
    mainReview: { aiLevel: "증액", aiConfidence: "중간", aiConfidenceScore: 7 },
    verifierReview: null,
  });

  assert.equal(result.aiLevel, "증액");
  assert.equal(result.aiConfidenceScore, 7);
});

test("confidence level is normalized to match the chosen score", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "근거보완필요", aiConfidence: "중간", aiConfidenceScore: 6 },
    mainReview: { aiLevel: "승인", aiConfidence: "높음", aiConfidenceScore: 9 },
    verifierReview: { aiLevel: "승인", aiConfidence: "높음", aiConfidenceScore: 4 },
  });

  assert.equal(result.aiConfidenceScore, 4);
  assert.equal(result.aiConfidence, "중간");
});

test("existing external spend confidence is clamped to the middle band", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "증액", aiConfidence: "중간", aiConfidenceScore: 7 },
    mainReview: { aiLevel: "증액", aiConfidence: "높음", aiConfidenceScore: 9 },
    verifierReview: { aiLevel: "증액", aiConfidence: "높음", aiConfidenceScore: 9 },
    requestContext: {
      requestType: "기존",
      externalSpend: true,
    },
  });

  assert.equal(result.aiConfidenceScore, 7);
  assert.equal(result.aiConfidence, "중간");
});

test("high-confidence approval clears unnecessary follow-up questions", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "승인", aiConfidence: "높음", aiConfidenceScore: 9, questions: [] },
    mainReview: {
      aiLevel: "승인",
      aiConfidence: "높음",
      aiConfidenceScore: 9,
      questions: ["전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요."],
    },
    verifierReview: {
      aiLevel: "승인",
      aiConfidence: "높음",
      aiConfidenceScore: 9,
      questions: ["단가 기준을 다시 설명해 주세요."],
    },
    requestContext: {
      requestType: "기존",
      externalSpend: false,
    },
  });

  assert.deepEqual(result.questions, []);
});

test("baseline edge case warning survives main and verifier agent choices", () => {
  const result = finalizeAgentReview({
    baselineReview: {
      aiLevel: "근거보완필요",
      aiConfidence: "낮음",
      aiConfidenceScore: 2,
      edgeCaseWarning: {
        isEdgeCase: true,
        type: "신규 KPI 누락",
        message: "신규업무인데 KPI가 비어 있습니다.",
        reasons: ["정량 KPI가 없어 사업 필요성 판단이 흔들릴 수 있습니다."],
      },
    },
    mainReview: { aiLevel: "승인", aiConfidence: "낮음", aiConfidenceScore: 3 },
    verifierReview: { aiLevel: "승인", aiConfidence: "낮음", aiConfidenceScore: 3 },
    requestContext: {
      requestType: "신규",
      externalSpend: false,
    },
  });

  assert.equal(result.edgeCaseWarning.isEdgeCase, true);
  assert.equal(result.edgeCaseWarning.type, "신규 KPI 누락");
});
