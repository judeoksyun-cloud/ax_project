(function attachPqfUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.PqfUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function isBlank(value) {
    return value == null || (typeof value === "string" && value.trim() === "");
  }

  function toOptionalNumber(value) {
    if (isBlank(value)) return null;
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    const normalized = String(value).replace(/,/g, "").replace(/%/g, "").trim();
    if (!normalized) return null;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function buildMetric(rawInput) {
    const rawValue = toOptionalNumber(rawInput);
    return {
      rawValue,
      present: rawValue != null,
      relativeWidth: 0,
    };
  }

  function buildPqfFromInputs(input = {}) {
    const p = buildMetric(input.pPrice);
    const q = buildMetric(input.qQuantity);
    const f = buildMetric(input.fFrequency);
    const metrics = [
      { key: "p", label: "가격(P)", metric: p },
      { key: "q", label: "수량(Q)", metric: q },
      { key: "f", label: "빈도(F)", metric: f },
    ];
    const presentMetrics = metrics.filter((item) => item.metric.present);
    const maxValue = Math.max(...presentMetrics.map((item) => Math.abs(item.metric.rawValue)), 0);

    metrics.forEach((item) => {
      if (!item.metric.present || maxValue <= 0) {
        item.metric.relativeWidth = 0;
        return;
      }
      item.metric.relativeWidth = Number((Math.abs(item.metric.rawValue) / maxValue).toFixed(4));
    });

    const dominantMetric = maxValue > 0
      ? presentMetrics.find((item) => Math.abs(item.metric.rawValue) === maxValue)
      : null;

    return {
      p,
      q,
      f,
      dominant: dominantMetric ? `${dominantMetric.label} 입력값 중심` : "P/Q/F 미입력",
      hasAnyData: presentMetrics.length > 0,
    };
  }

  return {
    buildPqfFromInputs,
  };
}));
