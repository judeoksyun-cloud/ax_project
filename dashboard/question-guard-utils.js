(function attachQuestionGuardUtils(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.QuestionGuardUtils = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const GENERIC_PLACEHOLDER_QUESTIONS = new Set([
    "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
    "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
    "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
  ]);

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function normalizeQuestionList(questions = []) {
    return questions
      .map((question) => normalizeText(question))
      .filter(Boolean)
      .slice(0, 3);
  }

  function getQuestionPool(request = {}, review = {}) {
    const requestType = normalizeText(request.requestType);
    const isNew = requestType === "신규";
    const externalSpend = /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/.test(
      `${request.accountName || ""} ${request.workName || ""} ${request.workDescription || ""}`,
    );

    if (isNew) {
      return [
        "기존 유사업무와 비교했을 때 꼭 필요한 차별점과 최소 범위를 다시 적어 주세요.",
        "핵심 KPI의 목표값과 측정 방법을 숫자로 설명해 주세요.",
        "이번 비용이 1회성인지 반복 예산인지 구분해 주세요.",
        "외부 견적 또는 비교 기준이 있다면 함께 첨부해 주세요.",
      ];
    }

    if (externalSpend) {
      return [
        "단가 인상 공문이나 최근 계약 갱신 조건을 함께 제출해 주세요.",
        "전년 대비 과업 범위나 산출물 수량이 어떻게 달라졌는지 설명해 주세요.",
        "조정 가능한 최소/최대 금액을 항목별로 제시해 주세요.",
        "필수 범위와 선택 범위를 나눴을 때 조정 가능한 금액이 얼마인지 제시해 주세요.",
      ];
    }

    if (review.aiLevel === "증액" || review.aiLevel === "감액") {
      return [
        "필수 범위 중 누락된 항목과 금액을 다시 정리해 주세요.",
        "확정 일정과 법정 의무 등 증액 판단 근거를 첨부해 주세요.",
        "전년 수준으로 편성할 경우 수행이 어려운 범위를 구체적으로 적어 주세요.",
        "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
      ];
    }

    return [
      "필수 범위와 선택 범위를 나눴을 때 조정 가능한 금액이 얼마인지 제시해 주세요.",
      "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
      "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
      "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
    ];
  }

  function rewriteQuestion(question, request = {}, review = {}) {
    const text = normalizeText(question);
    if (!text) return "";

    const hasKpi = Boolean(normalizeText(request.expectedEffectKpi));
    const hasDescription = Boolean(normalizeText(request.workDescription));
    const hasBudgetDetail = Boolean(normalizeText(request.budgetDetail));
    const hasPqf = [request.pPrice, request.qQuantity, request.fFrequency].some((value) => value !== "" && value != null);
    const isExternalSpend = /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/.test(
      `${request.accountName || ""} ${request.workName || ""} ${request.workDescription || ""}`,
    );

    if (/KPI|기대효과|목표값/i.test(text)) {
      if (hasKpi) return "KPI를 어떤 지표와 목표값 기준으로 측정할지 숫자로 설명해 주세요.";
      return "사업 필요성과 기대효과를 숫자로 설명할 수 있는 KPI를 다시 제시해 주세요.";
    }

    if (/사업 필요성|유사업무|대체/i.test(text)) {
      if (hasDescription) return "기존 유사업무와 비교했을 때 꼭 필요한 차별점과 최소 범위를 다시 적어 주세요.";
      return "사업 필요성과 기존 유사업무 대체 불가 사유를 구체적으로 적어 주세요.";
    }

    if (/산출 근거|비용 산출|비용근거/i.test(text)) {
      if (hasBudgetDetail || hasPqf) return "증가분이 P/Q/F 중 어느 항목에서 발생했는지 표로 다시 정리해 주세요.";
      return "비용 산출 근거와 비교 기준을 숫자로 설명해 주세요.";
    }

    if (/외부 견적|비교 기준|계약|공문|견적/i.test(text)) {
      if (isExternalSpend) {
        return "단가 인상 공문이나 최근 계약 갱신 조건을 함께 제출해 주세요.";
      }
      return text;
    }

    if (/전년 실적|과거 실적|반복 집행/i.test(text)) {
      return "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.";
    }

    if (/P\/Q\/F|P Q F|P\\Q\\F/i.test(text)) {
      return "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.";
    }

    return text;
  }

  function uniqueQuestions(questions) {
    const seen = new Set();
    const result = [];
    for (const question of questions) {
      const text = normalizeText(question);
      if (!text || seen.has(text)) continue;
      seen.add(text);
      result.push(text);
    }
    return result;
  }

  function screenQuestionsWithAdversarialAgent({ request = {}, review = {}, questions = [] } = {}) {
    const incoming = normalizeQuestionList(questions);
    const rewrittenQuestions = [];
    const droppedQuestions = [];
    const requestType = normalizeText(request.requestType);
    const isContextRichExisting = requestType === "기존" && (
      /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/.test(
        `${request.accountName || ""} ${request.workName || ""} ${request.workDescription || ""}`,
      ) ||
      review.aiLevel === "증액" ||
      review.aiLevel === "감액"
    );

    const screened = incoming.map((question) => {
      const rewritten = rewriteQuestion(question, request, review);
      if (!rewritten) {
        droppedQuestions.push(question);
        return "";
      }
      if (isContextRichExisting && GENERIC_PLACEHOLDER_QUESTIONS.has(rewritten)) {
        droppedQuestions.push(question);
        return "";
      }
      if (rewritten !== question) {
        rewrittenQuestions.push({ original: question, revised: rewritten });
      }
      return rewritten;
    });

    const finalQuestions = uniqueQuestions(screened.filter(Boolean));
    const fallbackPool = getQuestionPool(request, review);

    for (const question of fallbackPool) {
      if (finalQuestions.length >= 3) break;
      if (finalQuestions.some((item) => item === question)) continue;
      finalQuestions.push(question);
    }

    const guardStatus = rewrittenQuestions.length || droppedQuestions.length ? "revised" : "passed";
    const guardSummary = guardStatus === "passed"
      ? "시뮬레이션 에이전트 검수 통과"
      : `시뮬레이션 에이전트가 ${rewrittenQuestions.length + droppedQuestions.length}건의 질문을 더 구체적으로 재작성했습니다.`;

    return {
      questions: finalQuestions.slice(0, 3),
      guardStatus,
      guardSummary,
      droppedQuestions,
      rewrittenQuestions,
    };
  }

  return {
    normalizeText,
    normalizeQuestionList,
    getQuestionPool,
    rewriteQuestion,
    screenQuestionsWithAdversarialAgent,
  };
}));
