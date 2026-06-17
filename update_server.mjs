import fs from "fs";

let content = fs.readFileSync("server.mjs", "utf8");

// 1. Replace REVIEW_METAPROMPT
content = content.replace(
  /const REVIEW_METAPROMPT = `[\s\S]*?`\.trim\(\);/,
  `const SKILLS_DIR = join(ROOT_DIR, "skills", "expense-trend-leveling");
const REVIEW_METAPROMPT = readFileSync(join(SKILLS_DIR, "prompt.md"), "utf8");
const REVIEW_SCHEMA = JSON.parse(readFileSync(join(SKILLS_DIR, "schema.json"), "utf8"));`
);

// 2. Replace deriveRuleAiLevel
content = content.replace(
  /function deriveRuleAiLevel\([\s\S]*?\}\n/,
  `function deriveRuleAiLevel(base, metrics) {
  if (metrics.requestType === "구분확인필요") return "근거보완필요";

  if (metrics.requestType === "신규") {
    if (base.reviewDecision === "거절" || /거절|핵심 근거 부족|비용유형 불명확/.test(base.resultReason || "")) return "반려";
    if (isReductionDecision(base.reviewDecision) || /시범예산|보완/.test(base.resultReason || "")) return "근거보완필요";
    if (!base.expectedEffectKpi || !base.workDescription) return "근거보완필요";
    return "승인";
  }

  if (base.reviewDecision === "거절") return "반려";
  if (isIncreaseDecision(base.reviewDecision)) return "증액";
  if (isReductionDecision(base.reviewDecision)) return "감액";
  if (metrics.externalSpend && metrics.requestGrowth - CONFIG.cpiRate >= 0.02) return "감액";
  if (metrics.externalSpend && metrics.requestGrowth - CONFIG.cpiRate >= 0.01) return "근거보완필요";
  if (metrics.requestExcess >= 0.03) return "감액";
  if (metrics.requestExcess >= 0.01) return "근거보완필요";
  return "승인";
}
`
);

// 3. Replace deriveRiskScore
content = content.replace(
  /function deriveRiskScore\([\s\S]*?\}\n/,
  `function deriveRiskScore(aiLevel, metrics) {
  const baseScore = {
    승인: 26,
    증액: 45,
    근거보완필요: 65,
    감액: 85,
    반려: 95,
  }[aiLevel] || 50;
  const delta = Math.max(0, metrics.requestExcess || 0, metrics.cpiExcess || 0) * 100;
  return Math.min(99, Math.round(baseScore + delta));
}
`
);

// 4. Add deriveRuleAiConfidence before buildRuleReview
content = content.replace(
  /function buildRuleReview/,
  `function deriveRuleAiConfidence(base, metrics, aiLevel) {
  if (metrics.requestType === "신규") {
    return { level: "낮음", reason: "과거 실적이 없는 신규 사업이므로 사람의 주관적 판단이 필수적임" };
  }
  if (metrics.externalSpend) {
    return { level: "중간", reason: "증감 계산은 수치상 정상이나, 외부 견적서 및 용역 계약의 타당성을 눈으로 확인 요망" };
  }
  return { level: "높음", reason: "과거 데이터 기반 증감폭이 명확하게 수학적으로 검증됨" };
}

function buildRuleReview`
);

// 5. Update buildRuleReview
content = content.replace(
  /const aiLevel = deriveRuleAiLevel\(base, metrics\);\n  const pqf = derivePQFBreakdown\(base, metrics, aiLevel\);\n  const reviewRoute/,
  `const aiLevel = deriveRuleAiLevel(base, metrics);
  const aiConfidenceObj = deriveRuleAiConfidence(base, metrics, aiLevel);
  const pqf = derivePQFBreakdown(base, metrics, aiLevel);
  const reviewRoute`
);

content = content.replace(
  /aiLevel,\n    reviewRoute,/,
  `aiLevel,
    aiConfidence: aiConfidenceObj.level,
    aiConfidenceReason: aiConfidenceObj.reason,
    reviewRoute,`
);

content = content.replace(
  /baseline_review: \{[\s\S]*?pqf: ruleReview\.pqf,\n          \},/,
  `baseline_review: {
            ai_level: ruleReview.aiLevel,
            ai_confidence: ruleReview.aiConfidence,
            ai_confidence_reason: ruleReview.aiConfidenceReason,
            review_route: ruleReview.reviewRoute,
            risk_score: ruleReview.riskScore,
            summary_text: ruleReview.summaryText,
            decision_basis: ruleReview.decisionBasis,
            questions: ruleReview.questions,
            memo_notes: ruleReview.memoNotes,
            pqf: ruleReview.pqf,
          },`
);

// 6. Update sanitizeLlmReview
content = content.replace(
  /const aiLevel = \[[\s\S]*?\]\.includes\(parsed\.ai_level\)\n    \? parsed\.ai_level\n    : ruleReview\.aiLevel;/,
  `const aiLevel = [
    "승인",
    "감액",
    "증액",
    "반려",
    "근거보완필요",
  ].includes(parsed.ai_level)
    ? parsed.ai_level
    : ruleReview.aiLevel;

  const aiConfidence = [
    "높음",
    "중간",
    "낮음",
  ].includes(parsed.ai_confidence)
    ? parsed.ai_confidence
    : ruleReview.aiConfidence;

  const aiConfidenceReason = String(parsed.ai_confidence_reason || ruleReview.aiConfidenceReason).trim();`
);

content = content.replace(
  /const merged = \{\n    aiLevel,\n    reviewRoute,/,
  `const merged = {
    aiLevel,
    aiConfidence,
    aiConfidenceReason,
    reviewRoute,`
);

// 7. Update BizRouter Payload
content = content.replace(
  /\{ role: "system", content: REVIEW_METAPROMPT \},/,
  `{ role: "system", content: REVIEW_METAPROMPT + "\\n\\nOutput JSON Schema:\\n" + JSON.stringify(REVIEW_SCHEMA) },`
);
content = content.replace(
  /model: CONFIG\.bizrouterModel,\n    temperature: 0\.1,/,
  `model: CONFIG.bizrouterModel,
    temperature: 0.1,
    response_format: { type: "json_object" },`
);

fs.writeFileSync("server.mjs", content, "utf8");
console.log("server.mjs updated successfully");
