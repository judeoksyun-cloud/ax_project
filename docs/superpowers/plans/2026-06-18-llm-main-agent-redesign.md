# LLM Main Review Agent Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the expense review system feel like a true AI agent by letting the main LLM decide the final AI analysis result, while preserving repeatability through a verifier agent and a cache layer.

**Architecture:** Keep rule-based metric calculation as a non-binding evidence layer, move final `aiLevel` and `aiConfidence` ownership back to the main LLM review agent, then add a second LLM verifier agent that checks consistency against the request text, reference cases, and historical exact matches. Preserve repeated-run stability through temperature `0`, canonical payloads, and same-input caching.

**Tech Stack:** Node.js, server-side fetch, BizRouter/OpenAI-compatible Chat Completions, Supabase reference data, Node test runner

---

### Task 1: Add test coverage for agentic review finalization

**Files:**
- Create: `dashboard/llm-review-finalizer.test.js`
- Create: `dashboard/llm-review-finalizer.js`
- Modify: `server.mjs`

- [ ] **Step 1: Write the failing test**

```js
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  finalizeAgentReview,
  buildExactMatchContext,
} = require("./llm-review-finalizer.js");

test("verifier review wins over baseline when schema is valid", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "근거보완필요", aiConfidence: "중간", aiConfidenceScore: 6 },
    mainReview: { aiLevel: "승인", aiConfidence: "높음", aiConfidenceScore: 9 },
    verifierReview: { aiLevel: "감액", aiConfidence: "중간", aiConfidenceScore: 6 },
  });

  assert.equal(result.aiLevel, "감액");
  assert.equal(result.aiConfidence, "중간");
  assert.equal(result.aiConfidenceScore, 6);
});

test("exact match context marks identical historical cases clearly", () => {
  const context = buildExactMatchContext({
    testId: "TC-101",
    financeDecision: "증액",
    reviewComment: "필수 운영 범위가 누락되어 증액",
  });

  assert.equal(context.isExactMatch, true);
  assert.match(context.summary, /동일한 학습 사례/);
  assert.match(context.summary, /증액/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test dashboard\\llm-review-finalizer.test.js`
Expected: FAIL with module not found or missing exported function

- [ ] **Step 3: Write minimal implementation**

```js
(function attachLlmReviewFinalizer(root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LlmReviewFinalizer = api;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function buildExactMatchContext(match) {
    if (!match) {
      return { isExactMatch: false, summary: "" };
    }
    return {
      isExactMatch: true,
      summary: `동일한 학습 사례가 존재하며 당시 재무관리 1차 판단은 ${match.financeDecision || "-"} 입니다.`,
    };
  }

  function finalizeAgentReview({ baselineReview, mainReview, verifierReview }) {
    const chosen = verifierReview || mainReview || baselineReview;
    return { ...chosen };
  }

  return {
    buildExactMatchContext,
    finalizeAgentReview,
  };
}));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test dashboard\\llm-review-finalizer.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add dashboard/llm-review-finalizer.js dashboard/llm-review-finalizer.test.js
git commit -m "test: add llm review finalizer coverage"
```

### Task 2: Move final review ownership to the main LLM and add verifier agent

**Files:**
- Modify: `server.mjs`
- Modify: `skills/expense-trend-leveling/prompt.md`

- [ ] **Step 1: Write the failing behavior test**

```js
test("final agent review is not frozen to baseline aiLevel", () => {
  const result = finalizeAgentReview({
    baselineReview: { aiLevel: "근거보완필요" },
    mainReview: { aiLevel: "승인" },
    verifierReview: { aiLevel: "승인" },
  });

  assert.equal(result.aiLevel, "승인");
});
```

- [ ] **Step 2: Run test to verify it fails if baseline is still forced**

Run: `node --test dashboard\\llm-review-finalizer.test.js`
Expected: FAIL if implementation still freezes `aiLevel` to baseline

- [ ] **Step 3: Update server flow**

```js
const baselineReview = buildRuleReview(base, references, exactMatch);
const mainReview = await callMainReviewAgent(base, references, baselineReview, exactMatch);
const verifierReview = await callReviewVerifierAgent(base, references, baselineReview, mainReview, exactMatch);
const finalReview = finalizeAgentReview({
  baselineReview,
  mainReview,
  verifierReview,
});
```

- [ ] **Step 4: Update prompts so the main LLM owns the decision**

```text
- baseline_review는 참고용 신호다. 그대로 복사하지 말고 최종 ai_level과 ai_confidence를 직접 판단하라.
- exact_match_context가 있으면 동일 사례 여부를 우선 검토하라.
```

- [ ] **Step 5: Run focused verification**

Run: `node --check server.mjs`
Expected: no syntax errors

- [ ] **Step 6: Commit**

```bash
git add server.mjs skills/expense-trend-leveling/prompt.md
git commit -m "feat: make llm main agent own review decisions"
```

### Task 3: Keep repeatability with verifier prompts and cache

**Files:**
- Modify: `server.mjs`
- Modify: `dashboard/confidence-utils.js`

- [ ] **Step 1: Add failing test for repeatability helper expectations**

```js
test("exact match context remains stable for repeated calls", () => {
  const first = buildExactMatchContext({ testId: "TC-101", financeDecision: "증액" });
  const second = buildExactMatchContext({ testId: "TC-101", financeDecision: "증액" });
  assert.deepEqual(first, second);
});
```

- [ ] **Step 2: Run test to verify it fails if helper is unstable**

Run: `node --test dashboard\\llm-review-finalizer.test.js`
Expected: FAIL before implementation

- [ ] **Step 3: Keep deterministic runtime settings**

```js
temperature: 0
```

```js
const cachedReview = getCachedReview(reviewCacheKey);
if (cachedReview) return cachedReview;
```

- [ ] **Step 4: Align confidence score and label validation**

```js
if (score >= 8) level = "높음";
else if (score >= 4) level = "중간";
else level = "낮음";
```

- [ ] **Step 5: Run focused tests**

Run: `node --test dashboard\\confidence-utils.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add server.mjs dashboard/confidence-utils.js dashboard/llm-review-finalizer.test.js
git commit -m "feat: stabilize llm review outputs with verifier and cache"
```

### Task 4: Re-run validation and document the new agentic architecture

**Files:**
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/prd.md`
- Modify: `docs/architecture.md`
- Modify: `docs/customer.md`
- Modify: `docs/ai_review_agent_metaprompt.md`
- Modify: `docs/validation_dataset_plan.md`
- Modify: `progress.md`
- Modify: `tests/test_cases.md`

- [ ] **Step 1: Re-run validation**

Run: `node tests\\run_validation.mjs`
Expected: JSON summary with updated live metrics

- [ ] **Step 2: Update docs to reflect the new AI-agent posture**

```md
- 메인 LLM 검토 에이전트가 최종 AI 분석결과를 직접 판단한다.
- 검증 에이전트가 동일 사례/근거/질문 품질을 다시 본다.
- 캐시와 deterministic prompt로 반복 실행 재현성을 유지한다.
```

- [ ] **Step 3: Update progress and validation report**

```md
- 대표셋 재현성 결과
- 엣지셋 잔여 이슈
- 메인 LLM + verifier 구조 반영
```

- [ ] **Step 4: Commit**

```bash
git add AGENTS.md README.md docs progress.md tests/test_cases.md
git commit -m "docs: update architecture for llm-led review agent"
```
