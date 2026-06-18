(function attachWorkflowStatusUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.WorkflowStatusUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function normalizeWorkflowStage(status = "") {
    if (status === "재무관리 검토중" || status === "재무관리 검토완료") {
      return "재무관리 1차 검토";
    }
    return status;
  }

  function matchesWorkflowStage(actualStatus = "", filterStatus = "") {
    return normalizeWorkflowStage(actualStatus) === filterStatus;
  }

  return {
    normalizeWorkflowStage,
    matchesWorkflowStage,
  };
}));
