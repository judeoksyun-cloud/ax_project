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

  function deriveConfidenceAssessment(input = {}) {
    const {
      requestType = "",
      externalSpend = false,
      requestExcess = 0,
      cpiExcess = null,
      workDescription = "",
      expectedEffectKpi = "",
      referenceCount = 0,
    } = input;

    let score = 0;
    const reasons = [];

    if (requestType === "기존") {
      score = 7;
      reasons.push("기존업무라 과거 실적과 직접 비교할 수 있습니다.");
    } else if (requestType === "신규") {
      score = 4;
      reasons.push("신규업무라 정책 판단과 원문 확인 비중이 큽니다.");
    } else {
      score = 3;
      reasons.push("기존/신규 구분이 불명확해 사람이 먼저 기준을 잡아야 합니다.");
    }

    const comparisonGap = externalSpend && Number.isFinite(Number(cpiExcess))
      ? Number(cpiExcess)
      : Number(requestExcess || 0);

    if (requestType === "기존") {
      if (comparisonGap <= 0.005) {
        score += 2;
        reasons.push("증가율이 비교 기준에 대체로 부합합니다.");
      } else if (comparisonGap <= 0.015) {
        score += 1;
        reasons.push("증가율이 기준과 근접해 계산 신뢰도가 유지됩니다.");
      } else if (comparisonGap >= 0.05) {
        score -= 2;
        reasons.push("증가율 초과폭이 커 담당자 교차 검토가 필요합니다.");
      } else if (comparisonGap >= 0.025) {
        score -= 1;
        reasons.push("기준 초과 구간이 있어 수치 해석에 주의가 필요합니다.");
      }
    }

    if (externalSpend) {
      score -= 1;
      reasons.push("외부지출은 계약서·견적서 확인이 필요합니다.");
    }

    if (hasText(workDescription)) {
      score += 1;
    } else {
      score -= 1;
      reasons.push("업무 설명이 부족해 문맥 판단 여지가 큽니다.");
    }

    if (requestType === "신규") {
      if (hasText(expectedEffectKpi)) {
        score += 1;
      } else {
        score -= 1;
        reasons.push("신규업무 KPI 근거가 부족합니다.");
      }
    }

    if (referenceCount >= 3) {
      score += 1;
      reasons.push("유사사례 비교가 가능해 판단 근거를 보강할 수 있습니다.");
    } else if (referenceCount === 0) {
      score -= 1;
      reasons.push("유사사례가 부족해 담당자 경험 의존도가 커집니다.");
    }

    const normalizedScore = clampScore(score);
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
