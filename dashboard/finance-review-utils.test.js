const test = require("node:test");
const assert = require("node:assert/strict");

const {
  canCompleteFinanceFirstReview,
  getNextActionAfterFinanceFirstReview,
  applyFinanceFirstReview,
} = require("./finance-review-utils");

test("AI 검토완료 상태의 AI 검토 완료 건만 재무관리 1차 검토를 완료할 수 있다", () => {
  assert.equal(
    canCompleteFinanceFirstReview({ aiReviewState: "done", workflowStatus: "AI 검토완료" }),
    true,
  );
  assert.equal(
    canCompleteFinanceFirstReview({ aiReviewState: "pending", workflowStatus: "AI 검토완료" }),
    false,
  );
  assert.equal(
    canCompleteFinanceFirstReview({ aiReviewState: "done", workflowStatus: "확정" }),
    false,
  );
});

test("재무관리 1차 판단이 근거보완필요면 다음 액션은 질의 발송이다", () => {
  assert.equal(getNextActionAfterFinanceFirstReview("근거보완필요"), "질의 발송");
});

test("재무관리 1차 판단이 승인/반려/증액/감액이면 다음 액션은 담당자 확정이다", () => {
  ["승인", "반려", "증액", "감액"].forEach((decision) => {
    assert.equal(getNextActionAfterFinanceFirstReview(decision), "담당자 확정");
  });
});

test("재무관리 1차 검토 완료 시 새 상태와 판단값, 메모가 기록된다", () => {
  const next = applyFinanceFirstReview(
    {
      workflowStatus: "AI 검토완료",
      aiReviewState: "done",
      memoNotes: ["기존 메모"],
    },
    {
      decision: "승인",
      memo: "재무관리 담당자 확인 완료",
      reviewedAt: "2026-06-17T12:00:00.000Z",
    },
  );

  assert.equal(next.workflowStatus, "재무관리 검토완료");
  assert.equal(next.financeDecision, "승인");
  assert.equal(next.nextAction, "담당자 확정");
  assert.equal(next.financeReviewedAt, "2026-06-17T12:00:00.000Z");
  assert.deepEqual(next.memoNotes, ["재무관리 담당자 확인 완료", "기존 메모"]);
});
