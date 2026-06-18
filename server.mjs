import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = fileURLToPath(new URL(".", import.meta.url));
const IS_DIRECT_RUN = Boolean(process.argv[1]) && normalize(process.argv[1]) === normalize(ROOT_DIR + "server.mjs");
const DEFAULT_SUPABASE_URL = "https://inbstcailqwsohhkkpih.supabase.co";
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XVWWL7OLh9wgP1AcNVsT1Q_40Zi4j4T";
const DEFAULT_PORT = Number(process.env.PORT || 4174);
const CACHE_TTL_MS = 5 * 60 * 1000;

const env = parseEnvFile(join(ROOT_DIR, ".env"));
const CONFIG = {
  port: DEFAULT_PORT,
  corpExecutionRate: 0.025,
  cpiRate: 0.031,
  supabaseUrl: env.SUPABASE_URL || DEFAULT_SUPABASE_URL,
  supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || DEFAULT_SUPABASE_PUBLISHABLE_KEY,
  bizrouterApiKey: env.BIZROUTER_API_KEY || "",
  bizrouterBaseUrl: (env.BIZROUTER_BASE_URL || "https://api.bizrouter.ai/v1").replace(/\/+$/, ""),
  bizrouterModel: env.BIZROUTER_MODEL || "openai/gpt-5.4.mini",
};

const cache = {
  loadedAt: 0,
  records: [],
  latestRunId: null,
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const BUNDLED_STATIC_ASSETS = new Map([
  ["/dashboard/index.html", new URL("./dashboard/index.html", import.meta.url)],
  ["/dashboard/styles.css", new URL("./dashboard/styles.css", import.meta.url)],
  ["/dashboard/app.js", new URL("./dashboard/app.js", import.meta.url)],
  ["/dashboard/activity-log-utils.js", new URL("./dashboard/activity-log-utils.js", import.meta.url)],
  ["/dashboard/confidence-utils.js", new URL("./dashboard/confidence-utils.js", import.meta.url)],
  ["/dashboard/detail-utils.js", new URL("./dashboard/detail-utils.js", import.meta.url)],
  ["/dashboard/question-guard-utils.js", new URL("./dashboard/question-guard-utils.js", import.meta.url)],
  ["/dashboard/workflow-status-utils.js", new URL("./dashboard/workflow-status-utils.js", import.meta.url)],
  ["/dashboard/finance-review-utils.js", new URL("./dashboard/finance-review-utils.js", import.meta.url)],
  ["/dashboard/pqf-utils.js", new URL("./dashboard/pqf-utils.js", import.meta.url)],
]);

const SKILLS_DIR = join(ROOT_DIR, "skills", "expense-trend-leveling");
const REVIEW_METAPROMPT = readFileSync(join(SKILLS_DIR, "prompt.md"), "utf8");
const REVIEW_SCHEMA = JSON.parse(readFileSync(join(SKILLS_DIR, "schema.json"), "utf8"));
const require = createRequire(import.meta.url);
const {
  screenQuestionsWithAdversarialAgent,
} = require("./dashboard/question-guard-utils.js");
const {
  normalizeConfidenceScore,
  deriveConfidenceLevel,
  deriveConfidenceAssessment,
} = require("./dashboard/confidence-utils.js");
const QUESTION_GUARD_METAPROMPT = `
너는 비용계획 협업 검토 시스템의 질문 품질 검수 에이전트다.

역할
- 메인 에이전트가 만든 현업 확인용 질문을 현업 부서 시뮬레이션 관점에서 검수한다.
- 신청서 본문, 편성 세부내역, 기대효과 KPI, 계정과목, P/Q/F 입력에 이미 적혀 있는 내용을 그대로 묻는 질문은 기각하거나 더 날카롭게 다시 써라.
- 질문이 너무 일반적이면, 담당자가 바로 답할 수 있는 구체 질문으로 바꿔라.
- 최종 승인/반려/증액/감액 판단은 절대 하지 마라.
- 결과는 최대 3개 질문만 남긴다.

검수 원칙
1. 이미 답이 보이는 질문은 폐기하거나 재작성한다.
2. 사업 필요성, KPI, 비용 산출, 단가, 반복 여부를 중복해서 묻지 않는다.
3. 질문은 짧고 실행 가능해야 한다.
4. 질문을 고쳤다면 어떤 이유로 고쳤는지 rewritten_questions 항목에 적는다.

반드시 JSON만 반환하라.
`;
const QUESTION_GUARD_SCHEMA = {
  name: "question_guard_result",
  strict: true,
  schema: {
    type: "object",
    properties: {
      guard_status: {
        type: "string",
        enum: ["passed", "revised"],
      },
      guard_summary: {
        type: "string",
      },
      questions: {
        type: "array",
        items: { type: "string" },
      },
      dropped_questions: {
        type: "array",
        items: { type: "string" },
      },
      rewritten_questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            original: { type: "string" },
            revised: { type: "string" },
            reason: { type: "string" },
          },
          required: ["original", "revised", "reason"],
          additionalProperties: false,
        },
      },
    },
    required: ["guard_status", "guard_summary", "questions", "dropped_questions", "rewritten_questions"],
    additionalProperties: false,
  },
};

function isReductionDecision(value) {
  return value === "삭감지급" || value === "삭감";
}

function isIncreaseDecision(value) {
  return value === "증액";
}

function parseEnvFile(filePath) {
  try {
    const content = readFileSync(filePath, "utf8");
    const result = {};
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex < 0) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

function withCorsHeaders(headers = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    ...headers,
  };
}

function jsonResponse(res, statusCode, payload) {
  res.writeHead(statusCode, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
  res.end(JSON.stringify(payload));
}

async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function parseUrlPath(req) {
  const base = `http://${req.headers.host || `127.0.0.1:${CONFIG.port}`}`;
  return new URL(req.url || "/", base);
}

function getRequestOrigin(req) {
  const protocol = req.headers["x-forwarded-proto"] || "http";
  const host = req.headers["x-forwarded-host"] || req.headers.host || `127.0.0.1:${CONFIG.port}`;
  return `${protocol}://${host}`;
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

function formatPct(value) {
  if (value == null || Number.isNaN(value)) return "-";
  const pct = (Number(value) * 100).toFixed(1);
  return `${Number(pct) > 0 ? "+" : ""}${pct}%`;
}

function isExternalSpend(accountName, workName, workDescription) {
  return /위탁|용역|수수료|외주|제작|라이선스|유지보수|조사|지급수수료/.test(
    `${accountName || ""} ${workName || ""} ${workDescription || ""}`,
  );
}

function tokenize(value) {
  return String(value || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 1);
}

function buildMetrics(base) {
  const requestType = normalizeRequestType(base.requestType);
  const requestedAmount = num(base.requestedAmount);
  const forecast2025 = num(base.forecast2025 || base.planned2025);
  const actual2024 = num(base.actual2024);
  const historicalGrowth = actual2024 > 0 && forecast2025 > 0 ? (forecast2025 - actual2024) / actual2024 : 0;
  const requestGrowth = forecast2025 > 0 && requestedAmount > 0 ? (requestedAmount - forecast2025) / forecast2025 : 0;
  const requestExcess = requestGrowth - historicalGrowth;
  const externalSpend = isExternalSpend(base.accountName, base.workName, base.workDescription);
  const benchmarkLabel = externalSpend ? "CPI 기준" : "전사 기준";
  const benchmarkValue = externalSpend ? CONFIG.cpiRate : CONFIG.corpExecutionRate;
  const benchmarkExcess = requestGrowth - benchmarkValue;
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
    cpiExcess: externalSpend ? requestGrowth - CONFIG.cpiRate : null,
  };
}

function deriveRuleAiLevel(base, metrics) {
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

function deriveRiskScore(aiLevel, metrics) {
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

function derivePQFBreakdown(base, metrics, aiLevel) {
  const priceHeavy = /수수료|용역|외주|위탁|제작|라이선스|유지보수/.test(`${base.accountName || ""} ${base.workName || ""}`);
  const frequencyHeavy = /캠페인|운영|정기|월별|분기|교육/.test(`${base.workName || ""} ${base.workDescription || ""}`);

  let p = 0;
  let q = 0;
  let f = 0;
  const positiveGrowth = Math.max(0, metrics.requestGrowth);

  if (metrics.requestType === "신규") {
    p = 0.28;
    q = 0.44;
    f = 0.28;
  } else if (priceHeavy) {
    p = Math.max(0.08, positiveGrowth * 0.65);
    q = Math.max(0.03, positiveGrowth * 0.2);
    f = Math.max(0.02, positiveGrowth * 0.15);
  } else if (frequencyHeavy) {
    p = Math.max(0.02, positiveGrowth * 0.2);
    q = Math.max(0.04, positiveGrowth * 0.35);
    f = Math.max(0.05, positiveGrowth * 0.45);
  } else {
    p = Math.max(0.03, positiveGrowth * 0.25);
    q = Math.max(0.05, positiveGrowth * 0.55);
    f = Math.max(0.02, positiveGrowth * 0.2);
  }

  if (aiLevel === "정상") {
    p *= 0.4;
    q *= 0.4;
    f *= 0.4;
  }

  const dominant = p >= q && p >= f ? "가격 증가 중심" : q >= p && q >= f ? "수량 증가 중심" : "빈도 증가 중심";
  return { p, q, f, dominant };
}

function buildRuleQuestions(base, aiLevel, metrics, pqf) {
  if (aiLevel === "승인" && metrics.requestType !== "신규") {
    return [
      "특이사항 없음 (AI '승인' 판정 및 신뢰도 검증 완료로 별도 보완요청 불필요)",
    ];
  }

  if (metrics.requestType === "구분확인필요") {
    return [
      "이번 신청건이 기존 반복업무인지 신규 추진업무인지 먼저 구분해 주세요.",
      "전년 반복 집행 이력이 있다면 대표 사례와 금액을 첨부해 주세요.",
      "신규라면 사업 필요성과 KPI를, 기존이라면 증액 사유를 구체적으로 적어 주세요.",
    ];
  }

  if (metrics.requestType === "신규") {
    if (aiLevel === "중점검토") {
      return [
        "이 업무가 기존 유사업무로 대체될 수 없는 이유를 구체적으로 설명해 주세요.",
        "핵심 KPI와 목표값 산출 근거를 보완해 주세요.",
        "최소 시범범위로 축소할 경우 필요한 예산 규모를 제시해 주세요.",
      ];
    }
    return [
      "사업 필요성과 기대효과를 숫자로 설명할 수 있는 KPI를 제시해 주세요.",
      "1회성 비용인지, 향후 반복 예산인지 구분해 주세요.",
      "외부 견적 또는 비교 기준이 있다면 함께 첨부해 주세요.",
    ];
  }

  if (metrics.externalSpend) {
    if (isIncreaseDecision(base.reviewDecision)) {
      return [
        "필수 위탁 범위 중 신청서에 빠진 항목과 누락 금액을 다시 정리해 주세요.",
        "단가 인상 공문, 계약 갱신 조건, 필수 회차 증가 근거를 첨부해 주세요.",
        "최소 집행금액과 적정 신청금액의 차이를 항목별로 설명해 주세요.",
      ];
    }
    return [
      "외부 단가 상승이 CPI 기준을 초과하는 계약 또는 견적 근거를 제출해 주세요.",
      "전년 대비 과업 범위나 산출물 수량이 어떻게 달라졌는지 설명해 주세요.",
      "필수 범위와 선택 범위를 나눴을 때 조정 가능한 금액을 제시해 주세요.",
    ];
  }

  if (isIncreaseDecision(base.reviewDecision)) {
    return [
      "필수 운영 범위 중 신청서에 누락된 항목과 금액을 다시 정리해 주세요.",
      "확정 일정, 필수 회차, 법정 의무 등 증액 판단 근거를 첨부해 주세요.",
      "최초 신청액이 과소 편성된 이유와 재발 방지 기준을 설명해 주세요.",
    ];
  }

  if (aiLevel === "위험" || aiLevel === "주의") {
    return [
      `증가분이 ${pqf.dominant}인지 설명할 수 있는 산출 근거를 제출해 주세요.`,
      "전년 실적 대비 이번 신청 수준이 필요한 이유를 업무 단위로 설명해 주세요.",
      "전년 수준으로 편성할 경우 수행이 어려운 범위를 구체적으로 적어 주세요.",
    ];
  }

  return [
    "전년 실적 수준에서 집행 가능 여부를 다시 한번 확인해 주세요.",
    "P/Q/F 산식 중 변경된 항목이 있으면 표시해 주세요.",
    "선택 항목이나 불용 가능 금액이 있으면 함께 알려 주세요.",
  ];
}

function buildRuleSummary(base, aiLevel, metrics) {
  if (metrics.requestType === "구분확인필요") {
    return "기존/신규 구분값이 불명확해 검토 기준을 먼저 확정해야 합니다.";
  }
  if (metrics.requestType === "신규") {
    return aiLevel === "중점검토"
      ? "사업 필요성과 핵심 근거가 부족해 우선 보완이 필요합니다."
      : "과거 추이보다 사업 필요성, KPI, 반복비용 가능성을 먼저 봐야 합니다.";
  }
  if (isIncreaseDecision(base.reviewDecision)) {
    return "현업 신청액이 필수 운영 범위를 충분히 반영하지 못해 증액 검토 이력이 있습니다.";
  }
  if (metrics.externalSpend && metrics.cpiExcess != null && metrics.cpiExcess > 0) {
    return `외부지출 증가율이 CPI 대비 ${formatPct(metrics.cpiExcess)} 초과했습니다.`;
  }
  return `신청초과폭 ${formatPct(metrics.requestExcess)} 수준으로 ${aiLevel} 분류했습니다.`;
}

function buildRuleDecisionBasis(base, aiLevel, metrics, references) {
  const basis = [];
  if (metrics.requestType === "구분확인필요") {
    basis.push("신규업무 값이 비어 있거나 비정상이라 기존/신규 구분 확인이 선행되어야 합니다.");
  } else if (metrics.requestType === "신규") {
    basis.push("신규업무는 과거 비용추이보다 사업 필요성, KPI, 반복비용 가능성을 우선 검토합니다.");
  } else if (isIncreaseDecision(base.reviewDecision)) {
    basis.push("재무관리 검토 이력상 필수 범위 또는 확정 단가가 누락되어 심의금액이 신청금액보다 높았습니다.");
    basis.push(`익년도 신청 증가율 ${formatPct(metrics.requestGrowth)}, 가용 과거 증가율 ${formatPct(metrics.historicalGrowth)}를 참고하되 이번 건은 과소 편성 여부를 함께 확인했습니다.`);
  } else {
    basis.push(
      `익년도 신청 증가율 ${formatPct(metrics.requestGrowth)}, 가용 과거 증가율 ${formatPct(metrics.historicalGrowth)}, ${metrics.benchmarkLabel} ${formatPct(metrics.benchmarkValue)}를 비교했습니다.`,
    );
  }
  if (metrics.externalSpend) {
    basis.push(`외부지출 성격으로 보이며 CPI 기준 ${formatPct(CONFIG.cpiRate)}를 함께 확인했습니다.`);
  }
  if (references.length) {
    const decisions = references
      .map((item) => item.reviewDecision)
      .filter(Boolean)
      .slice(0, 3)
      .join(", ");
    basis.push(`유사 참조 ${references.length}건을 비교했으며 최근 검토결과는 ${decisions || "없음"} 입니다.`);
  }
  if (aiLevel === "보완필요" || aiLevel === "중점검토") {
    basis.push("최종 판단 전 현업 보완자료와 첨부 원문 확인이 필요합니다.");
  }
  return basis.slice(0, 4);
}

function buildRuleMemos(base, aiLevel, metrics, references) {
  const notes = [];
  if (base.resultReason) {
    base.resultReason
      .split("/")
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => notes.push(item));
  }
  notes.push(`익년도 신청 증가율 ${formatPct(metrics.requestGrowth)} / 가용 과거 증가율 ${formatPct(metrics.historicalGrowth)}`);
  if (metrics.requestType === "기존") {
    notes.push(`신청 초과폭 ${formatPct(metrics.requestExcess)} / ${metrics.benchmarkLabel} ${formatPct(metrics.benchmarkValue)}`);
  }
  if (isIncreaseDecision(base.reviewDecision)) {
    notes.push("신청액 과소 편성 이력으로 필수 범위 재확인 필요");
  }
  if (references[0]) {
    notes.push(`유사사례 ${references[0].testId} / ${references[0].reviewDecision || "판단이력 없음"}`);
  }
  if (aiLevel === "보완필요" || aiLevel === "중점검토" || aiLevel === "구분확인필요") {
    notes.push("최종 판단 전 현업 보완자료 확인 필요");
  }
  return notes.slice(0, 4);
}

function deriveRuleAiConfidence(base, metrics, references) {
  const assessment = deriveConfidenceAssessment({
    requestType: metrics.requestType,
    externalSpend: metrics.externalSpend,
    requestExcess: metrics.requestExcess,
    cpiExcess: metrics.cpiExcess,
    workDescription: base.workDescription,
    expectedEffectKpi: base.expectedEffectKpi,
    referenceCount: references.length,
  });

  return {
    score: normalizeConfidenceScore(assessment.score, 6),
    level: assessment.level,
    reason: assessment.reason || "입력 근거와 비교 기준을 종합해 AI 검토 신뢰도를 산정했습니다.",
  };
}

function buildRuleReview(base, references) {
  const metrics = buildMetrics(base);
  const aiLevel = deriveRuleAiLevel(base, metrics);
  const aiConfidenceObj = deriveRuleAiConfidence(base, metrics, references);
  const pqf = derivePQFBreakdown(base, metrics, aiLevel);
  const reviewRoute = metrics.requestType === "기존"
    ? "기존업무 추세 검토 루트"
    : metrics.requestType === "신규"
      ? "신규업무 검토 루트"
      : "구분확인필요";
  return {
    aiLevel,
    aiConfidence: aiConfidenceObj.level,
    aiConfidenceScore: aiConfidenceObj.score,
    aiConfidenceReason: aiConfidenceObj.reason,
    reviewRoute,
    riskScore: deriveRiskScore(aiLevel, metrics),
    summaryText: buildRuleSummary(base, aiLevel, metrics),
    decisionBasis: buildRuleDecisionBasis(base, aiLevel, metrics, references),
    growthBasis: {
      historicalGrowth: metrics.historicalGrowth,
      requestGrowth: metrics.requestGrowth,
      requestExcess: metrics.requestExcess,
      benchmarkLabel: metrics.benchmarkLabel,
      benchmarkValue: metrics.benchmarkValue,
    },
    questions: buildRuleQuestions(base, aiLevel, metrics, pqf),
    memoNotes: buildRuleMemos(base, aiLevel, metrics, references),
    pqf,
    referenceCases: references,
    agentSource: "rule_engine",
    humanDecisionBoundary: "최종 판단은 사람 수행",
  };
}

function normalizeRequestPayload(payload = {}) {
  return {
    testId: payload.testId || payload.requestId || `UPLOAD-${randomUUID().slice(0, 8)}`,
    requestType: normalizeRequestType(payload.requestType),
    division: payload.division || "",
    team: payload.team || "",
    departmentCode: payload.departmentCode || "",
    departmentName: payload.departmentName || "",
    ownerName: payload.ownerName || "",
    workName: payload.workName || "",
    workDescription: payload.workDescription || "",
    accountCode: payload.accountCode || "",
    accountName: payload.accountName || "",
    pPrice: num(payload.pPrice),
    qQuantity: num(payload.qQuantity),
    fFrequency: num(payload.fFrequency),
    requestedAmount: num(payload.requestedAmount),
    budgetDetail: payload.budgetDetail || "",
    expectedEffectKpi: payload.expectedEffectKpi || "",
    actual2024: num(payload.actual2024),
    planned2025: num(payload.planned2025),
    forecast2025: num(payload.forecast2025 || payload.planned2025),
    reviewDecision: payload.reviewDecision || "",
    reviewComment: payload.reviewComment || "",
    resultReason: payload.resultReason || "",
  };
}

function similarityScore(input, candidate) {
  let score = 0;
  if (normalizeRequestType(input.requestType) === normalizeRequestType(candidate.requestType)) score += 3;
  if (input.accountName && input.accountName === candidate.accountName) score += 6;
  if (input.departmentName && input.departmentName === candidate.departmentName) score += 2;

  const inputTokens = new Set(tokenize(`${input.workName} ${input.workDescription} ${input.accountName}`));
  const candidateTokens = new Set(tokenize(`${candidate.workName} ${candidate.workDescription} ${candidate.accountName}`));
  let overlap = 0;
  inputTokens.forEach((token) => {
    if (candidateTokens.has(token)) overlap += 1;
  });
  score += overlap;

  if (isExternalSpend(input.accountName, input.workName, input.workDescription) === candidate.externalSpend) score += 1;
  return score;
}

function findReferenceCases(input, records) {
  return records
    .filter((item) => item.testId !== input.testId)
    .map((item) => ({ item, score: similarityScore(input, item) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.item.requestedAmount - a.item.requestedAmount;
    })
    .slice(0, 3)
    .map(({ item, score }) => ({
      testId: item.testId,
      requestType: item.requestType,
      departmentName: item.departmentName,
      workName: item.workName,
      accountName: item.accountName,
      requestedAmount: item.requestedAmount,
      reviewDecision: item.reviewDecision,
      reviewComment: item.reviewComment,
      aiLevel: item.aiLevel,
      reviewRoute: item.reviewRoute,
      similarityScore: score,
    }));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchSupabase(table, options = {}) {
  if (!CONFIG.supabaseUrl || !CONFIG.supabasePublishableKey) {
    throw new Error("Supabase 설정이 비어 있습니다");
  }
  const params = new URLSearchParams();
  params.set("select", options.select || "*");
  if (options.order) params.set("order", options.order);
  if (options.limit) params.set("limit", String(options.limit));
  for (const filter of options.filters || []) {
    const eqIndex = filter.indexOf("=");
    if (eqIndex < 0) continue;
    const key = filter.slice(0, eqIndex);
    const value = filter.slice(eqIndex + 1);
    params.append(key, value);
  }

  const response = await fetchWithTimeout(`${CONFIG.supabaseUrl}/rest/v1/${table}?${params.toString()}`, {
    headers: {
      apikey: CONFIG.supabasePublishableKey,
      Authorization: `Bearer ${CONFIG.supabasePublishableKey}`,
      "Content-Type": "application/json",
    },
  }, 15000);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${table} ${response.status}: ${text}`);
  }

  return response.json();
}

async function loadDatasetCache(force = false) {
  const cacheFresh = !force && cache.loadedAt && (Date.now() - cache.loadedAt) < CACHE_TTL_MS;
  if (cacheFresh) return cache.records;

  try {
    const runs = await fetchSupabase("agent_runs", {
      select: "id",
      order: "created_at.desc",
      limit: 1,
    });
    const latestRunId = runs[0]?.id || null;
    const [requests, reviews, agentResults] = await Promise.all([
      fetchSupabase("budget_requests", { select: "*", order: "created_at.asc" }),
      fetchSupabase("finance_reviews", { select: "*", order: "created_at.asc" }),
      latestRunId
        ? fetchSupabase("agent_results", {
            select: "*",
            order: "created_at.asc",
            filters: [`agent_run_id=eq.${latestRunId}`],
          })
        : Promise.resolve([]),
    ]);

    const reviewMap = new Map(reviews.map((item) => [item.budget_request_id, item]));
    const resultMap = new Map(agentResults.map((item) => [item.budget_request_id, item]));

    cache.records = requests.map((request) => {
      const financeReview = reviewMap.get(request.id) || {};
      const agentResult = resultMap.get(request.id) || {};
      return {
        testId: request.test_id,
        requestType: request.request_type,
        division: request.headquarters,
        team: request.team_business_unit,
        departmentCode: request.department_code,
        departmentName: request.department_name,
        ownerName: request.owner_name,
        workName: request.work_name,
        workDescription: request.work_description,
        accountCode: request.account_code,
        accountName: request.account_name,
        requestedAmount: num(request.requested_amount),
        actual2024: num(request.actual_2024),
        forecast2025: num(request.forecast_2025),
        reviewDecision: financeReview.review_decision || "",
        reviewComment: financeReview.review_comment || "",
        aiLevel: agentResult.ai_review_level || "",
        reviewRoute: agentResult.review_route || "",
        externalSpend: isExternalSpend(request.account_name, request.work_name, request.work_description),
      };
    });
    cache.loadedAt = Date.now();
    cache.latestRunId = latestRunId;
  } catch (error) {
    console.error("[dataset-cache] failed", error.message);
    cache.records = [];
    cache.loadedAt = Date.now();
    cache.latestRunId = null;
  }

  return cache.records;
}

function mergeStringList(primary, fallback) {
  if (Array.isArray(primary) && primary.filter(Boolean).length) {
    return primary.map((item) => String(item).trim()).filter(Boolean).slice(0, 4);
  }
  return fallback;
}

function extractJsonObject(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) throw new Error("빈 응답");
  try {
    return JSON.parse(trimmed);
  } catch {}

  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first < 0 || last < 0 || last <= first) {
    throw new Error("JSON 객체를 찾지 못했습니다");
  }
  return JSON.parse(trimmed.slice(first, last + 1));
}

function sanitizeLlmReview(parsed, base, ruleReview) {
  const aiLevel = [
    "승인",
    "감액",
    "증액",
    "반려",
    "근거보완필요",
  ].includes(parsed.ai_level)
    ? parsed.ai_level
    : ruleReview.aiLevel;

  const aiConfidenceScore = normalizeConfidenceScore(parsed.ai_confidence_score, ruleReview.aiConfidenceScore);
  const aiConfidence = deriveConfidenceLevel(aiConfidenceScore);

  const aiConfidenceReason = String(parsed.ai_confidence_reason || ruleReview.aiConfidenceReason).trim();

  const reviewRoute = [
    "기존업무 추세 검토 루트",
    "신규업무 검토 루트",
    "구분확인필요",
  ].includes(parsed.review_route)
    ? parsed.review_route
    : ruleReview.reviewRoute;

  const merged = {
    aiLevel,
    aiConfidence,
    aiConfidenceScore,
    aiConfidenceReason,
    reviewRoute,
    riskScore: Number.isFinite(Number(parsed.risk_score)) ? Math.max(0, Math.min(99, Math.round(Number(parsed.risk_score)))) : ruleReview.riskScore,
    summaryText: String(parsed.summary_text || ruleReview.summaryText).trim(),
    decisionBasis: mergeStringList(parsed.decision_basis, ruleReview.decisionBasis),
    growthBasis: ruleReview.growthBasis,
    questions: mergeStringList(parsed.questions, ruleReview.questions).slice(0, 3),
    memoNotes: mergeStringList(parsed.memo_notes, ruleReview.memoNotes).slice(0, 4),
    pqf: ruleReview.pqf,
    referenceCases: ruleReview.referenceCases,
    agentSource: "bizrouter",
    humanDecisionBoundary: "최종 판단은 사람 수행",
  };

  if (!merged.summaryText) {
    merged.summaryText = ruleReview.summaryText;
  }
  return merged;
}

async function callBizRouterJson(systemPrompt, userPayload) {
  const payload = {
    model: CONFIG.bizrouterModel,
    temperature: 0.1,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(userPayload) },
    ],
  };

  const response = await fetchWithTimeout(`${CONFIG.bizrouterBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${CONFIG.bizrouterApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }, 30000);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`BizRouter ${response.status}: ${text}`);
  }

  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("BizRouter 응답 본문이 비어 있습니다");
  }

  return extractJsonObject(content);
}

function sanitizeQuestionGuard(parsed, base, review, fallback) {
  const questions = mergeStringList(parsed.questions, fallback.questions).slice(0, 3);
  const guardResult = screenQuestionsWithAdversarialAgent
    ? screenQuestionsWithAdversarialAgent({
      request: base,
      review: {
        aiLevel: review.aiLevel || "보완필요",
        requestType: base.requestType,
        accountName: base.accountName,
        workName: base.workName,
        workDescription: base.workDescription,
        budgetDetail: base.budgetDetail,
      },
      questions,
    })
    : fallback;

  return {
    questions: guardResult.questions.slice(0, 3),
    guardStatus: (
      parsed.guard_status === "revised" ||
      guardResult.guardStatus === "revised" ||
      fallback.guardStatus === "revised"
    ) ? "revised" : "passed",
    guardSummary: String(parsed.guard_summary || guardResult.guardSummary || fallback.guardSummary || "").trim(),
    droppedQuestions: Array.isArray(parsed.dropped_questions) && parsed.dropped_questions.length
      ? parsed.dropped_questions.map((item) => String(item).trim()).filter(Boolean)
      : guardResult.droppedQuestions || [],
    rewrittenQuestions: Array.isArray(parsed.rewritten_questions) && parsed.rewritten_questions.length
      ? parsed.rewritten_questions.map((item) => ({
        original: String(item.original || "").trim(),
        revised: String(item.revised || "").trim(),
        reason: String(item.reason || "").trim(),
      })).filter((item) => item.original && item.revised)
      : guardResult.rewrittenQuestions || [],
    agentSource: "question_guard",
  };
}

async function callBizRouter(base, references, ruleReview) {
  if (!CONFIG.bizrouterApiKey) {
    return {
      ...ruleReview,
      agentSource: "rule_engine",
      memoNotes: [...ruleReview.memoNotes, "BizRouter 키가 없어 규칙 기반 결과만 표시합니다."].slice(0, 4),
    };
  }
  const parsed = await callBizRouterJson(
    `${REVIEW_METAPROMPT}\n\nOutput JSON Schema:\n${JSON.stringify(REVIEW_SCHEMA)}`,
    {
      request: {
        test_id: base.testId,
        request_type: base.requestType,
        department_name: base.departmentName,
        owner_name: base.ownerName,
        work_name: base.workName,
        work_description: base.workDescription,
        account_name: base.accountName,
        requested_amount: base.requestedAmount,
        actual_2024: base.actual2024,
        forecast_2025: base.forecast2025,
        expected_effect_kpi: base.expectedEffectKpi,
        budget_detail: base.budgetDetail,
      },
      calculated_metrics: ruleReview.growthBasis,
      baseline_review: {
        ai_level: ruleReview.aiLevel,
        ai_confidence: ruleReview.aiConfidence,
        ai_confidence_score: ruleReview.aiConfidenceScore,
        ai_confidence_reason: ruleReview.aiConfidenceReason,
        review_route: ruleReview.reviewRoute,
        risk_score: ruleReview.riskScore,
        summary_text: ruleReview.summaryText,
        decision_basis: ruleReview.decisionBasis,
        questions: ruleReview.questions,
        memo_notes: ruleReview.memoNotes,
        pqf: ruleReview.pqf,
      },
      reference_cases: references,
      guardrail: {
        human_decision_boundary: "최종 판단은 사람 수행",
        forbid_final_decision: true,
      },
    },
  );

  return sanitizeLlmReview(parsed, base, ruleReview);
}

async function callQuestionGuardAgent(base, review, fallbackReview) {
  const fallback = screenQuestionsWithAdversarialAgent
    ? screenQuestionsWithAdversarialAgent({
      request: base,
      review,
      questions: review.questions || fallbackReview.questions || [],
    })
    : {
      questions: (review.questions || fallbackReview.questions || []).slice(0, 3),
      guardStatus: "passed",
      guardSummary: "",
      droppedQuestions: [],
      rewrittenQuestions: [],
    };

  if (!CONFIG.bizrouterApiKey) {
    return {
      ...fallback,
      agentSource: "rule_engine",
    };
  }

  try {
    const parsed = await callBizRouterJson(
      `${QUESTION_GUARD_METAPROMPT}\n\nOutput JSON Schema:\n${JSON.stringify(QUESTION_GUARD_SCHEMA)}`,
      {
        request: {
          test_id: base.testId,
          request_type: base.requestType,
          department_name: base.departmentName,
          owner_name: base.ownerName,
          work_name: base.workName,
          work_description: base.workDescription,
          account_name: base.accountName,
          requested_amount: base.requestedAmount,
          actual_2024: base.actual2024,
          forecast_2025: base.forecast2025,
          expected_effect_kpi: base.expectedEffectKpi,
          budget_detail: base.budgetDetail,
          p_price: base.pPrice,
          q_quantity: base.qQuantity,
          f_frequency: base.fFrequency,
        },
        review: {
          ai_level: review.aiLevel,
          ai_confidence: review.aiConfidence,
          ai_confidence_score: review.aiConfidenceScore,
          ai_confidence_reason: review.aiConfidenceReason,
          review_route: review.reviewRoute,
          summary_text: review.summaryText,
          decision_basis: review.decisionBasis,
          questions: review.questions,
          memo_notes: review.memoNotes,
        },
        candidate_questions: fallback.questions,
        evidence_text: [
          base.workDescription,
          base.budgetDetail,
          base.expectedEffectKpi,
          base.accountName,
          base.workName,
        ].filter(Boolean).join(" / "),
      },
    );

    return sanitizeQuestionGuard(parsed, base, review, fallback);
  } catch (error) {
    console.error("[question-guard] fallback", error.message);
    return {
      ...fallback,
      agentSource: "rule_engine_fallback",
    };
  }
}

async function runReviewAgent(requestPayload) {
  const base = normalizeRequestPayload(requestPayload);
  const dataset = await loadDatasetCache();
  const references = findReferenceCases(base, dataset);
  const ruleReview = buildRuleReview(base, references);

  try {
    const review = await callBizRouter(base, references, ruleReview);
    const questionGuard = await callQuestionGuardAgent(base, review, ruleReview);
    return {
      ...review,
      questions: questionGuard.questions || review.questions,
      questionGuardStatus: questionGuard.guardStatus,
      questionGuardSummary: questionGuard.guardSummary,
      questionGuardDroppedQuestions: questionGuard.droppedQuestions,
      questionGuardRewrittenQuestions: questionGuard.rewrittenQuestions,
      questionGuardAgentSource: questionGuard.agentSource,
    };
  } catch (error) {
    console.error("[bizrouter] fallback", error.message);
    const fallbackReview = {
      ...ruleReview,
      agentSource: "rule_engine_fallback",
      memoNotes: ruleReview.memoNotes.slice(0, 4),
    };
    const questionGuard = await callQuestionGuardAgent(base, fallbackReview, ruleReview);
    return {
      ...fallbackReview,
      questions: questionGuard.questions || fallbackReview.questions,
      questionGuardStatus: questionGuard.guardStatus,
      questionGuardSummary: questionGuard.guardSummary,
      questionGuardDroppedQuestions: questionGuard.droppedQuestions,
      questionGuardRewrittenQuestions: questionGuard.rewrittenQuestions,
      questionGuardAgentSource: questionGuard.agentSource,
    };
  }
}

async function handleApiConfig(req, res) {
  jsonResponse(res, 200, buildApiConfigPayload(getRequestOrigin(req)));
}

async function handleApiReview(req, res) {
  try {
    const body = await readRequestBody(req);
    if (!body?.request) {
      jsonResponse(res, 400, { ok: false, error: "request 필드가 필요합니다." });
      return;
    }
    const review = await runReviewAgent(body.request);
    jsonResponse(res, 200, { ok: true, review });
  } catch (error) {
    jsonResponse(res, 500, { ok: false, error: error.message });
  }
}

function buildApiConfigPayload(origin = `http://127.0.0.1:${CONFIG.port}`) {
  return {
    supabaseUrl: CONFIG.supabaseUrl,
    supabasePublishableKey: CONFIG.supabasePublishableKey,
    corpExecutionRate: CONFIG.corpExecutionRate,
    cpiRate: CONFIG.cpiRate,
    apiBaseUrl: origin,
  };
}

async function serveStaticAsset(urlPath, res) {
  const relativePath = urlPath === "/" || urlPath === "/dashboard" || urlPath === "/dashboard/"
    ? "/dashboard/index.html"
    : urlPath;
  const bundledAsset = BUNDLED_STATIC_ASSETS.get(relativePath);
  if (bundledAsset) {
    try {
      const file = await readFile(bundledAsset);
      const mimeType = MIME_TYPES[extname(relativePath).toLowerCase()] || "application/octet-stream";
      res.writeHead(200, withCorsHeaders({ "Content-Type": mimeType }));
      res.end(file);
      return;
    } catch {
      // Fall through to local filesystem lookup for direct-run development.
    }
  }

  const absolutePath = normalize(join(ROOT_DIR, relativePath));
  if (!absolutePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, withCorsHeaders());
    res.end("Forbidden");
    return;
  }

  try {
    const file = await readFile(absolutePath);
    const mimeType = MIME_TYPES[extname(absolutePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, withCorsHeaders({ "Content-Type": mimeType }));
    res.end(file);
  } catch {
    res.writeHead(404, withCorsHeaders({ "Content-Type": "text/plain; charset=utf-8" }));
    res.end("Not Found");
  }
}

async function handleRequest(req, res) {
  const url = parseUrlPath(req);

  if (req.method === "OPTIONS") {
    res.writeHead(204, withCorsHeaders());
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/config") {
    await handleApiConfig(req, res);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/review") {
    await handleApiReview(req, res);
    return;
  }

  if (req.method === "GET") {
    await serveStaticAsset(url.pathname, res);
    return;
  }

  res.writeHead(405, withCorsHeaders({ "Content-Type": "text/plain; charset=utf-8" }));
  res.end("Method Not Allowed");
}

const server = createServer(handleRequest);

if (IS_DIRECT_RUN) {
  server.listen(CONFIG.port, () => {
    console.log(`[server] running on http://127.0.0.1:${CONFIG.port}`);
  });
}

export {
  CONFIG,
  buildApiConfigPayload,
  runReviewAgent,
  withCorsHeaders,
};

export default handleRequest;
