(function attachFinanceReviewUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinanceReviewUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function canCompleteFinanceFirstReview(record = {}) {
    return record.aiReviewState === "done" && record.workflowStatus === "AI 검토완료";
  }

  function getNextActionAfterFinanceFirstReview(decision) {
    return decision === "근거보완필요" ? "질의 발송" : "담당자 확정";
  }

  function applyFinanceFirstReview(record = {}, { decision, memo = "", reviewedAt = "" } = {}) {
    const memoNotes = Array.isArray(record.memoNotes) ? [...record.memoNotes] : [];
    if (memo) memoNotes.unshift(memo);

    return {
      ...record,
      workflowStatus: "재무관리 검토완료",
      financeDecision: decision || "",
      financeReviewedAt: reviewedAt || "",
      nextAction: getNextActionAfterFinanceFirstReview(decision || ""),
      memoNotes,
    };
  }

  return {
    canCompleteFinanceFirstReview,
    getNextActionAfterFinanceFirstReview,
    applyFinanceFirstReview,
  };
}));
