(function attachConfidenceUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ConfidenceUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function clampScore(value) {
    const rounded = Math.round(Number(value));
    if (!Number.isFinite(rounded)) return 0;
    return Math.max(1, Math.min(10, rounded));
  }

  function normalizeConfidenceScore(value, fallback = 0) {
    if (value == null || value === "") {
      return Number(fallback) <= 0 ? 0 : clampScore(fallback);
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed === "높음") return 9;
      if (trimmed === "중간") return 6;
      if (trimmed === "낮음") return 3;
      if (trimmed === "대기") return 0;
    }

    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return Number(fallback) <= 0 ? 0 : clampScore(fallback);
    }
    return clampScore(numeric);
  }

  function deriveConfidenceLevel(score) {
    const normalized = normalizeConfidenceScore(score, 0);
    if (!normalized) return "대기";
    if (normalized >= 8) return "높음";
    if (normalized >= 4) return "중간";
    return "낮음";
  }

  function deriveConfidenceBand(score) {
    const normalized = normalizeConfidenceScore(score, 0);
    if (!normalized) return "대기";
    return deriveConfidenceLevel(normalized);
  }

  function hasText(value) {
    return Boolean(String(value || "").trim());
  }

  function isGenericPlaceholderText(value) {
    const text = String(value || "").trim();
    if (!text) return true;
    return [
      /기준 예산 요청/,
      /세부 항목 반영/,
      /운영 안정성 및 처리 품질 개선/,
      /관련 KPI 달성 지원/,
    ].some((pattern) => pattern.test(text));
  }

  function deriveConfidenceAssessment(input = {}) {
    const {
      requestType = "",
      externalSpend = false,
      requestExcess = 0,
      cpiExcess = null,
      workDescription = "",
      expectedEffectKpi = "",
      budgetDetail = "",
      referenceCount = 0,
      hasExactMatch = false,
    } = input;

    let min = 1;
    let max = 3;
    let score = 2;
    const reasons = [];

    if (requestType === "기존" && !externalSpend) {
      min = 8;
      max = 10;
      score = 9;
      reasons.push("기존 내부업무라 과거 실적과 직접 비교할 수 있습니다.");
    } else if (requestType === "기존" && externalSpend) {
      min = 4;
      max = 7;
      score = 6;
      reasons.push("기존 외부지출이라 기준 비교는 가능하지만 계약·견적 확인이 필요합니다.");
    } else if (requestType === "신규") {
      min = 1;
      max = 3;
      score = 2;
      reasons.push("신규업무라 원문 확인 비중이 큽니다.");
    } else {
      min = 1;
      max = 3;
      score = 1;
      reasons.push("기존/신규 구분이 불명확해 사람이 먼저 기준을 잡아야 합니다.");
    }

    const comparisonGap = externalSpend && Number.isFinite(Number(cpiExcess))
      ? Number(cpiExcess)
      : Number(requestExcess || 0);

    if (hasText(workDescription) && !isGenericPlaceholderText(workDescription)) {
      score += 1;
    } else {
      reasons.push("업무 설명이 일반적이어서 사람 확인이 더 필요합니다.");
    }

    if (hasText(budgetDetail) && !isGenericPlaceholderText(budgetDetail)) {
      score += 1;
    } else {
      reasons.push("편성 세부내역이 일반적이어서 수치 해석 보강이 필요합니다.");
    }

    if (requestType === "신규") {
      if (hasText(expectedEffectKpi) && !isGenericPlaceholderText(expectedEffectKpi)) {
        score += 1;
      } else {
        reasons.push("신규업무 KPI 근거가 충분하지 않습니다.");
      }
    }

    if (comparisonGap >= 0.03) {
      score -= 1;
      reasons.push("비교 기준과의 차이가 커 담당자 교차 검토가 필요합니다.");
    } else if (comparisonGap <= 0.005 && requestType === "기존") {
      score += 1;
      reasons.push("증가율이 비교 기준과 대체로 부합합니다.");
    }

    if (referenceCount >= 3) {
      score += 1;
      reasons.push("유사사례 비교가 가능해 판단 근거를 보강할 수 있습니다.");
    }

    if (hasExactMatch) {
      score += 1;
      reasons.push("동일 또는 매우 유사한 학습 사례가 있어 재현성이 높습니다.");
    }

    const normalizedScore = Math.max(min, Math.min(max, clampScore(score)));
    return {
      score: normalizedScore,
      level: deriveConfidenceLevel(normalizedScore),
      reason: reasons.slice(0, 3).join(" "),
    };
  }

  return {
    normalizeConfidenceScore,
    deriveConfidenceLevel,
    deriveConfidenceBand,
    deriveConfidenceAssessment,
  };
}));
