const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeConfidenceScore,
  deriveConfidenceLevel,
  deriveConfidenceBand,
  deriveConfidenceAssessment,
} = require("./confidence-utils");

test("신뢰도 점수는 1~10 사이 정수로 정규화한다", () => {
  assert.equal(normalizeConfidenceScore(8.6), 9);
  assert.equal(normalizeConfidenceScore(0), 0);
  assert.equal(normalizeConfidenceScore(13), 10);
});

test("기존 문자열 신뢰도도 점수로 변환한다", () => {
  assert.equal(normalizeConfidenceScore("높음"), 9);
  assert.equal(normalizeConfidenceScore("중간"), 6);
  assert.equal(normalizeConfidenceScore("낮음"), 3);
  assert.equal(normalizeConfidenceScore("대기"), 0);
});

test("점수 기준으로 신뢰도 레벨과 필터 구간을 만든다", () => {
  assert.equal(deriveConfidenceLevel(9), "높음");
  assert.equal(deriveConfidenceLevel(6), "중간");
  assert.equal(deriveConfidenceLevel(3), "낮음");
  assert.equal(deriveConfidenceLevel(4), "중간");
  assert.equal(deriveConfidenceBand(9), "높음");
  assert.equal(deriveConfidenceBand(7), "중간");
  assert.equal(deriveConfidenceBand(5), "중간");
  assert.equal(deriveConfidenceBand(3), "낮음");
});

test("신규업무보다 안정적인 기존업무가 더 높은 점수를 받는다", () => {
  const existing = deriveConfidenceAssessment({
    requestType: "기존",
    externalSpend: false,
    requestExcess: 0.002,
    workDescription: "정기 운영 업무",
    referenceCount: 3,
  });
  const newBusiness = deriveConfidenceAssessment({
    requestType: "신규",
    externalSpend: false,
    requestExcess: 0,
    workDescription: "신규 과제",
    expectedEffectKpi: "",
    referenceCount: 0,
  });

  assert.ok(existing.score > newBusiness.score);
  assert.equal(existing.level, "높음");
  assert.equal(newBusiness.level, "낮음");
});
