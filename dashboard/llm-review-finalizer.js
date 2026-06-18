(function attachLlmReviewFinalizer(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LlmReviewFinalizer = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function clampScore(value, fallback = 0) {
    const rounded = Math.round(Number(value));
    if (!Number.isFinite(rounded) || rounded <= 0) {
      return fallback > 0 ? fallback : 0;
    }
    return Math.max(1, Math.min(10, rounded));
  }

  function deriveConfidenceLevel(score) {
    if (!score) return "대기";
    if (score >= 8) return "높음";
    if (score >= 4) return "중간";
    return "낮음";
  }

  function clampScoreToPolicyBand(score, requestContext = {}) {
    const normalized = clampScore(score, 0);
    const requestType = requestContext.requestType;
    const externalSpend = requestContext.externalSpend === true;

    if (requestType === "신규") {
      return Math.max(1, Math.min(3, normalized || 2));
    }

    if (requestType === "기존" && externalSpend) {
      return Math.max(4, Math.min(7, normalized || 6));
    }

    if (requestType === "기존") {
      return Math.max(8, Math.min(10, normalized || 9));
    }

    return normalized || 6;
  }

  function buildExactMatchContext(match) {
    if (!match) {
      return {
        isExactMatch: false,
        summary: "",
      };
    }

    return {
      isExactMatch: true,
      summary: `동일한 학습 사례가 존재하며 당시 재무관리 1차 판단은 ${match.financeDecision || "-"} 입니다.`,
    };
  }

  function finalizeAgentReview({ baselineReview, mainReview, verifierReview, requestContext = {} }) {
    const chosen = {
      ...(verifierReview || mainReview || baselineReview || {}),
    };
    const baselineEdgeCaseWarning = baselineReview?.edgeCaseWarning;
    const chosenEdgeCaseWarning = chosen.edgeCaseWarning;
    const edgeCaseWarning = baselineEdgeCaseWarning?.isEdgeCase
      ? baselineEdgeCaseWarning
      : chosenEdgeCaseWarning;

    const normalizedScore = clampScoreToPolicyBand(
      chosen.aiConfidenceScore,
      requestContext.requestType || requestContext.externalSpend
        ? requestContext
        : {},
    );

    return {
      ...chosen,
      aiConfidenceScore: normalizedScore,
      aiConfidence: deriveConfidenceLevel(normalizedScore),
      edgeCaseWarning,
      questions: chosen.aiLevel === "승인" && deriveConfidenceLevel(normalizedScore) === "높음"
        ? []
        : Array.isArray(chosen.questions) ? chosen.questions : [],
    };
  }

  return {
    buildExactMatchContext,
    finalizeAgentReview,
  };
}));
