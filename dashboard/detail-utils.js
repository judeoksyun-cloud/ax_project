(function attachDetailUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.DetailUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function shouldShowFollowupQuestions(record = {}) {
    return !(record.aiLevel === "승인" && record.aiConfidence === "높음");
  }

  function humanizeMemoNote(note) {
    const text = String(note || "").trim();
    if (!text) return "";

    const growthMatch = text.match(
      /^requestGrowth\s+([^,]+),\s*historicalGrowth\s+([^,]+),\s*benchmark\s+([^,]+),\s*excess\s+([^,]+)\.?$/i,
    );
    if (growthMatch) {
      const safeExcess = growthMatch[4].replace(/\.$/, "");
      return `익년도 신청 증가율 ${growthMatch[1]}, 과거 증가율 ${growthMatch[2]}, 비교 기준 ${growthMatch[3]}, 신청 초과폭 ${safeExcess}입니다.`;
    }

    if (/^reference_cases/i.test(text)) {
      return "유사 검토 참고사례는 형식 참고용으로만 사용하며, 결론을 그대로 복제하지 않습니다.";
    }

    return text
      .replaceAll("requestGrowth", "익년도 신청 증가율")
      .replaceAll("historicalGrowth", "과거 증가율")
      .replaceAll("benchmark", "비교 기준")
      .replaceAll("excess", "신청 초과폭")
      .replaceAll("reference_cases", "유사 검토 참고사례");
  }

  return {
    shouldShowFollowupQuestions,
    humanizeMemoNote,
  };
}));
