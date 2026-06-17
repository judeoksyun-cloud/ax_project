const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalizeWorkflowStage,
  matchesWorkflowStage,
} = require("./workflow-status-utils");

test("재무관리 검토중과 재무관리 검토완료는 같은 업무흐름 단계로 합쳐진다", () => {
  assert.equal(normalizeWorkflowStage("재무관리 검토중"), "재무관리 1차 검토");
  assert.equal(normalizeWorkflowStage("재무관리 검토완료"), "재무관리 1차 검토");
});

test("다른 상태는 기존 단계명을 유지한다", () => {
  assert.equal(normalizeWorkflowStage("AI 검토완료"), "AI 검토완료");
  assert.equal(normalizeWorkflowStage("확정"), "확정");
});

test("업무흐름 필터는 합쳐진 재무관리 1차 검토 단계와 일치 판단을 한다", () => {
  assert.equal(matchesWorkflowStage("재무관리 검토중", "재무관리 1차 검토"), true);
  assert.equal(matchesWorkflowStage("재무관리 검토완료", "재무관리 1차 검토"), true);
  assert.equal(matchesWorkflowStage("현업 보완요청", "재무관리 1차 검토"), false);
});
