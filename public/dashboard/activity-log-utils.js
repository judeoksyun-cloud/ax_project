(function attachActivityLogUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ActivityLogUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function getActivityLogsToDisplay(logs = [], expanded = false, collapsedCount = 3) {
    if (expanded || logs.length <= collapsedCount) return [...logs];
    return logs.slice(-collapsedCount);
  }

  function shouldShowActivityLogToggle(logs = [], collapsedCount = 3) {
    return logs.length > collapsedCount;
  }

  function getActivityLogToggleLabel(logs = [], expanded = false, collapsedCount = 3) {
    if (!shouldShowActivityLogToggle(logs, collapsedCount)) return "";
    return expanded ? "로그 접기" : "전체 로그 보기";
  }

  return {
    getActivityLogsToDisplay,
    shouldShowActivityLogToggle,
    getActivityLogToggleLabel,
  };
}));
