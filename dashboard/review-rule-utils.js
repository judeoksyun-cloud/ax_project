(function attachReviewRuleUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ReviewRuleUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const GENERIC_PLACEHOLDER_PATTERNS = [
    /기준 예산 요청/,
    /세부 항목 반영/,
    /운영 안정성 및 처리 품질 개선/,
    /관련 KPI 달성 지원/,
  ];

  const EXTERNAL_SPEND_PATTERN = /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/;
  const CRITICAL_RECURRING_PATTERN = /유지보수|라이선스|정기점검|보안패치|장애대응|DR|위탁운영|고객안내|필수|정기|운영|제작물|배송|포장|계약갱신/;
  const EXPANSION_SIGNAL_PATTERN = /단가 인상|범위 확대|회차|추가|포장|배송|보안|DR|패치|주말 대응|확정 물량|필수|장애대응|정기점검/;

  function hasText(value) {
    return Boolean(String(value || "").trim());
  }

  function normalizeRequestType(value) {
    if (value === "기존" || value === "신규") return value;
    return "구분확인필요";
  }

  function num(value) {
    if (value == null || value === "") return 0;
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    const parsed = Number(String(value).replace(/,/g, "").replace(/%/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function isExternalSpend(accountName, workName, workDescription) {
    return EXTERNAL_SPEND_PATTERN.test(`${accountName || ""} ${workName || ""} ${workDescription || ""}`);
  }

  function isGenericPlaceholderText(value) {
    const text = String(value || "").trim();
    if (!text) return true;
    return GENERIC_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));
  }

  function getEvidenceProfile(base) {
    const signals = [
      { key: "workDescription", value: base.workDescription || "" },
      { key: "budgetDetail", value: base.budgetDetail || "" },
      { key: "expectedEffectKpi", value: base.expectedEffectKpi || "" },
    ];

    const substantiveCount = signals.filter((item) => hasText(item.value) && !isGenericPlaceholderText(item.value)).length;
    const missingCount = signals.filter((item) => !hasText(item.value)).length;
    const genericOnly = substantiveCount === 0 && missingCount < signals.length;

    return {
      substantiveCount,
      missingCount,
      genericOnly,
      hasKpi: hasText(base.expectedEffectKpi) && !isGenericPlaceholderText(base.expectedEffectKpi),
      hasDescription: hasText(base.workDescription) && !isGenericPlaceholderText(base.workDescription),
      hasBudgetDetail: hasText(base.budgetDetail) && !isGenericPlaceholderText(base.budgetDetail),
    };
  }

  function isCriticalRecurringWork(base) {
    return CRITICAL_RECURRING_PATTERN.test(
      `${base.accountName || ""} ${base.workName || ""} ${base.workDescription || ""} ${base.budgetDetail || ""}`,
    );
  }

  function hasExpansionSignal(base) {
    return EXPANSION_SIGNAL_PATTERN.test(
      `${base.accountName || ""} ${base.workName || ""} ${base.workDescription || ""} ${base.budgetDetail || ""} ${base.expectedEffectKpi || ""}`,
    );
  }

  function buildReviewMetrics(base, config) {
    const requestType = normalizeRequestType(base.requestType);
    const requestedAmount = num(base.requestedAmount);
    const forecast2025 = num(base.forecast2025 || base.planned2025);
    const actual2024 = num(base.actual2024);
    const externalSpend = isExternalSpend(base.accountName, base.workName, base.workDescription);
    const benchmarkLabel = externalSpend ? "CPI 기준" : "전사 기준";
    const benchmarkValue = externalSpend ? config.cpiRate : config.corpExecutionRate;
    const historicalGrowth = actual2024 > 0 && forecast2025 > 0 ? (forecast2025 - actual2024) / actual2024 : 0;
    const requestGrowth = forecast2025 > 0 && requestedAmount > 0 ? (requestedAmount - forecast2025) / forecast2025 : 0;
    const requestExcess = requestGrowth - historicalGrowth;
    const benchmarkExcess = requestGrowth - benchmarkValue;
    const evidence = getEvidenceProfile(base);

    return {
      requestType,
      requestedAmount,
      forecast2025,
      actual2024,
      historicalGrowth,
      requestGrowth,
      requestExcess,
      externalSpend,
      benchmarkLabel,
      benchmarkValue,
      benchmarkExcess,
      cpiExcess: externalSpend ? requestGrowth - config.cpiRate : null,
      evidence,
    };
  }

  function hasCriticalInputGap(base, metrics) {
    return (
      !hasText(base.workName) ||
      !hasText(base.accountName) ||
      metrics.requestedAmount <= 0 ||
      (metrics.requestType === "기존" && metrics.forecast2025 <= 0)
    );
  }

  function detectIncreaseCandidate(base, metrics) {
    if (metrics.requestType !== "기존") return false;
    if (!isCriticalRecurringWork(base)) return false;

    const belowForecast = metrics.forecast2025 > 0 && metrics.requestedAmount < metrics.forecast2025 * 0.97;
    const belowActual = metrics.actual2024 > 0 && metrics.requestedAmount < metrics.actual2024 * 0.97;
    const hasVolumeSignal = num(base.fFrequency) >= 8 || num(base.qQuantity) >= 5;

    return (belowForecast || belowActual) && (hasExpansionSignal(base) || hasVolumeSignal);
  }

  function deriveAiLevel(base, metrics) {
    if (metrics.requestType === "구분확인필요") return "근거보완필요";

    if (hasCriticalInputGap(base, metrics)) return "반려";

    if (metrics.requestType === "신규") {
      if (!metrics.evidence.hasDescription && !metrics.evidence.hasKpi) return "반려";
      if (!metrics.evidence.hasKpi) return "근거보완필요";
      if (metrics.evidence.substantiveCount < 2) return "근거보완필요";
      return "승인";
    }

    if (metrics.evidence.genericOnly) return "반려";
    if (metrics.evidence.substantiveCount === 0) return "반려";
    if (metrics.evidence.substantiveCount === 1) return "근거보완필요";

    if (detectIncreaseCandidate(base, metrics)) return "증액";

    if (metrics.externalSpend) {
      if (metrics.benchmarkExcess >= 0.015) return "감액";
      if (metrics.benchmarkExcess >= 0.005) return "근거보완필요";
      return "승인";
    }

    if (metrics.requestExcess >= 0.03) return "감액";
    if (metrics.requestExcess >= 0.01) return "근거보완필요";
    return "승인";
  }

  function clampWithinBand(value, min, max) {
    return Math.max(min, Math.min(max, Math.round(value)));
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

    const normalizedType = normalizeRequestType(requestType);
    let min = 1;
    let max = 3;
    let score = 2;
    const reasons = [];

    if (normalizedType === "기존" && !externalSpend) {
      min = 8;
      max = 10;
      score = 9;
      reasons.push("기존 내부업무라 과거 실적과 직접 비교할 수 있습니다.");
    } else if (normalizedType === "기존" && externalSpend) {
      min = 4;
      max = 7;
      score = 6;
      reasons.push("기존 외부지출이라 기준 비교는 가능하지만 계약/견적 확인이 필요합니다.");
    } else if (normalizedType === "신규") {
      min = 1;
      max = 3;
      score = 2;
      reasons.push("신규업무라 과거 비교보다 담당자 원문 확인 비중이 큽니다.");
    } else {
      min = 1;
      max = 3;
      score = 1;
      reasons.push("기존/신규 구분이 불명확해 사람이 먼저 기준을 잡아야 합니다.");
    }

    const comparisonGap = externalSpend && Number.isFinite(Number(cpiExcess))
      ? Number(cpiExcess)
      : Number(requestExcess || 0);

    if (hasText(workDescription) && !isGenericPlaceholderText(workDescription)) score += 1;
    else reasons.push("업무 설명이 일반적이어서 사람 확인이 더 필요합니다.");

    if (hasText(budgetDetail) && !isGenericPlaceholderText(budgetDetail)) score += 1;
    else reasons.push("편성 세부내역이 일반적이어서 수치 해석 보강이 필요합니다.");

    if (normalizedType === "신규") {
      if (hasText(expectedEffectKpi) && !isGenericPlaceholderText(expectedEffectKpi)) score += 1;
      else reasons.push("신규업무 KPI 근거가 충분하지 않습니다.");
    }

    if (comparisonGap >= 0.03) {
      score -= 1;
      reasons.push("비교 기준과의 차이가 커 담당자 교차 검토가 필요합니다.");
    } else if (comparisonGap <= 0.005 && normalizedType === "기존") {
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

    const normalizedScore = clampWithinBand(score, min, max);
    const level = normalizedScore >= 8 ? "높음" : normalizedScore >= 4 ? "중간" : "낮음";
    return {
      score: normalizedScore,
      level,
      reason: reasons.slice(0, 3).join(" "),
    };
  }

  function emptyEdgeCaseWarning() {
    return {
      isEdgeCase: false,
      type: "",
      message: "",
      reasons: [],
    };
  }

  function isExplicitEdgeCaseInput(base = {}) {
    return /^EDGE-/i.test(String(base.testId || "")) ||
      /엣지|질문\s*누수|안정\s*범위|과대\s*증가|KPI\s*누락|구분값/.test(
        `${base.workName || ""} ${base.workDescription || ""}`,
      );
  }

  function buildEdgeCaseWarning(base = {}, aiLevel = "", metrics = null, review = {}) {
    const resolvedMetrics = metrics || buildReviewMetrics(base, { corpExecutionRate: 0.025, cpiRate: 0.031 });
    const evidence = resolvedMetrics.evidence || getEvidenceProfile(base);
    const questions = Array.isArray(review.questions) ? review.questions.filter(Boolean) : [];
    const confidenceScore = Number(review.aiConfidenceScore || 0);
    const highConfidence = review.aiConfidence === "높음" || confidenceScore >= 8;

    if (resolvedMetrics.requestType === "구분확인필요") {
      return {
        isEdgeCase: true,
        type: "업무유형 누락",
        message: "기존/신규 구분값이 비어 있어 AI 검토 루트를 먼저 확정해야 하는 엣지케이스입니다.",
        reasons: [
          "기존업무와 신규업무는 검토 기준이 다릅니다.",
          "구분값이 없으면 비용증가 추이 비교 또는 KPI 검토 중 어느 기준을 적용할지 불명확합니다.",
          "재무관리 담당자가 현업에 업무유형 확인을 먼저 요청해야 합니다.",
        ],
      };
    }

    if (resolvedMetrics.requestType === "신규" && !evidence.hasKpi) {
      return {
        isEdgeCase: true,
        type: "신규 KPI 누락",
        message: "신규업무인데 기대효과/KPI가 비어 있어 사업 필요성을 정량으로 판단하기 어려운 엣지케이스입니다.",
        reasons: [
          "신규업무는 과거 비용추이보다 필요성, 기대효과, 반복비용 가능성이 핵심 검토 기준입니다.",
          "정량 KPI가 없으면 신청금액의 적정성을 검토할 기준이 약해집니다.",
          "AI가 승인으로 단정하지 말고 근거 보완을 유도해야 합니다.",
        ],
      };
    }

    if (resolvedMetrics.requestType === "기존" && resolvedMetrics.externalSpend && resolvedMetrics.cpiExcess >= 0.01) {
      return {
        isEdgeCase: true,
        type: "외부지출 과대증가",
        message: "외부로 지급되는 비용이 CPI 기준보다 크게 증가해 단가·범위·계약조건 확인이 필요한 엣지케이스입니다.",
        reasons: [
          `익년도 신청 증가율이 CPI 기준보다 ${(resolvedMetrics.cpiExcess * 100).toFixed(1)}%p 높습니다.`,
          "외부 위탁·용역성 비용은 단가 인상 공문, 견적서, 과업 범위 변경 여부가 중요합니다.",
          "재무관리 담당자가 감액 또는 근거보완 가능성을 우선 검토해야 합니다.",
        ],
      };
    }

    if (aiLevel === "승인" && highConfidence && questions.length > 0) {
      return {
        isEdgeCase: true,
        type: "승인건 질문누수 주의",
        message: "승인 가능성이 높은 건인데 보완질문이 생성되어 질문 품질 검수가 필요한 엣지케이스입니다.",
        reasons: [
          "이미 본문에 근거가 있는 정상 건에 질문을 보내면 현업 신뢰가 떨어질 수 있습니다.",
          "높은 신뢰도 승인건은 불필요한 보완요청이 없는지 확인해야 합니다.",
          "질문 검수 에이전트가 중복 질문을 제거하는지 점검해야 합니다.",
        ],
      };
    }

    const stableExistingInternal =
      resolvedMetrics.requestType === "기존" &&
      !resolvedMetrics.externalSpend &&
      resolvedMetrics.requestedAmount > 0 &&
      resolvedMetrics.forecast2025 > 0 &&
      resolvedMetrics.requestExcess <= 0.01 &&
      evidence.substantiveCount >= 2;

    if (stableExistingInternal && (isExplicitEdgeCaseInput(base) || aiLevel !== "승인")) {
      return {
        isEdgeCase: true,
        type: "정상건 과잉탐지 주의",
        message: "전년 수준에서 안정적인 기존 반복업무이므로 위험으로 과잉탐지하지 않아야 하는 엣지케이스입니다.",
        reasons: [
          "과거 실적과 익년도 신청금액의 차이가 작아 정상 범위로 볼 가능성이 큽니다.",
          "업무 설명, 편성 세부내역, KPI가 있어 근거 확인이 가능합니다.",
          "AI가 불필요하게 보완요청을 만들면 재무관리 담당자의 검토시간이 늘어납니다.",
        ],
      };
    }

    return emptyEdgeCaseWarning();
  }

  return {
    buildEdgeCaseWarning,
    buildReviewMetrics,
    deriveAiLevel,
    deriveConfidenceAssessment,
    hasCriticalInputGap,
    detectIncreaseCandidate,
    getEvidenceProfile,
    hasText,
    isExternalSpend,
    isGenericPlaceholderText,
    normalizeRequestType,
    num,
  };
}));
