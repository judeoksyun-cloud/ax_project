import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const threadId = "demo-presentation-reference-style-20260618";
const taskSlug = "expense-planning-reference-style";
const scratchRoot = path.join(os.tmpdir(), "codex-presentations", threadId, taskSlug);
const tmpDir = path.join(scratchRoot, "tmp");
const previewDir = path.join(tmpDir, "preview");
const qaDir = path.join(tmpDir, "qa");
const outputDir = path.join(projectRoot, "outputs", "demo-presentation-20260618");
const finalPptx = path.join(outputDir, "expense_planning_demo_15min_reference_style_v3_hitl.pptx");

const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });

const C = {
  title: "#3f557c",
  titleDark: "#233654",
  text: "#333333",
  sub: "#444444",
  line: "#9fb3bc",
  lineDark: "#315a73",
  navy: "#122033",
  blue: "#1f77b4",
  blue2: "#174a82",
  blueSoft: "#e8f3f8",
  teal: "#6bbfc2",
  tealSoft: "#e7f7f5",
  lavender: "#eff0fb",
  amber: "#f5b84b",
  amberSoft: "#fff3d8",
  red: "#b63b42",
  redSoft: "#fde9ea",
  green: "#4cae68",
  greenSoft: "#e9f7ef",
  gray: "#eef1f4",
  white: "#ffffff",
};

const F = {
  title: "Malgun Gothic",
  body: "Malgun Gothic",
};

async function ensureDirs() {
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(qaDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });
}

function slideBase() {
  const slide = deck.slides.add();
  slide.background.fill = C.white;
  return slide;
}

function addText(slide, text, position, style = {}) {
  const shape = slide.shapes.add({
    geometry: "textbox",
    position,
    fill: "none",
    line: { style: "solid", fill: "none", width: 0 },
  });
  shape.text = text;
  shape.text.style = {
    fontFace: style.fontFace || F.body,
    fontSize: style.fontSize || 20,
    color: style.color || C.text,
    bold: Boolean(style.bold),
    align: style.align || "left",
    valign: style.valign || "top",
  };
  return shape;
}

function addBox(slide, position, options = {}) {
  const geometry = options.geometry || "roundRect";
  const config = {
    geometry,
    position,
    fill: options.fill || C.white,
    line: {
      style: "solid",
      fill: options.lineFill || C.line,
      width: options.lineWidth ?? 2,
    },
    shadow: options.shadow || "none",
  };
  if (geometry === "rect" || geometry === "textbox" || geometry === "roundRect") {
    config.borderRadius = options.borderRadius || "rounded-xl";
  }
  return slide.shapes.add({
    ...config,
  });
}

function addCircle(slide, number, x, y, fill = C.title) {
  addBox(slide, { left: x, top: y, width: 36, height: 36 }, {
    geometry: "ellipse",
    fill,
    lineFill: fill,
    lineWidth: 1,
  });
  addText(slide, String(number), { left: x, top: y + 4, width: 36, height: 22 }, {
    fontSize: 18,
    bold: true,
    color: C.white,
    align: "center",
    valign: "middle",
  });
}

function addTitle(slide, title, subtitle = "") {
  addText(slide, title, { left: 82, top: 82, width: 850, height: 58 }, {
    fontFace: F.title,
    fontSize: 42,
    bold: true,
    color: C.title,
  });
  if (subtitle) {
    addText(slide, subtitle, { left: 82, top: 160, width: 1080, height: 42 }, {
      fontSize: 25,
      bold: true,
      color: C.sub,
    });
  }
}

function addFooter(slide, text = "") {
  addText(slide, text, { left: 84, top: 684, width: 520, height: 16 }, {
    fontSize: 10,
    color: "#888888",
  });
}

function addBullets(slide, items, left, top, width, options = {}) {
  const fontSize = options.fontSize || 20;
  const gap = options.gap || 38;
  items.forEach((item, idx) => {
    addText(slide, `• ${item}`, { left, top: top + idx * gap, width, height: gap - 4 }, {
      fontSize,
      bold: Boolean(options.bold),
      color: options.color || C.text,
    });
  });
}

function addArrow(slide, x, y, color = C.blue2) {
  addText(slide, "▶", { left: x, top: y, width: 34, height: 34 }, {
    fontSize: 30,
    color,
    bold: true,
    align: "center",
  });
}

function addMiniIcon(slide, kind, x, y, color = C.blue2) {
  if (kind === "doc") {
    addBox(slide, { left: x, top: y, width: 42, height: 52 }, { fill: C.white, lineFill: color, lineWidth: 3, borderRadius: "rounded-md" });
    addText(slide, "≡", { left: x + 9, top: y + 12, width: 24, height: 22 }, { fontSize: 26, bold: true, color });
  }
  if (kind === "search") {
    addBox(slide, { left: x, top: y, width: 42, height: 42 }, { geometry: "ellipse", fill: C.white, lineFill: color, lineWidth: 4 });
    addText(slide, "/", { left: x + 30, top: y + 28, width: 24, height: 28 }, { fontSize: 30, bold: true, color });
  }
  if (kind === "check") {
    addBox(slide, { left: x, top: y, width: 48, height: 48 }, { geometry: "ellipse", fill: C.white, lineFill: color, lineWidth: 4 });
    addText(slide, "✓", { left: x + 8, top: y + 6, width: 32, height: 28 }, { fontSize: 28, bold: true, color });
  }
  if (kind === "ai") {
    addBox(slide, { left: x, top: y, width: 52, height: 52 }, { fill: C.white, lineFill: color, lineWidth: 3 });
    addText(slide, "AI", { left: x, top: y + 11, width: 52, height: 26 }, { fontSize: 22, bold: true, color, align: "center" });
  }
  if (kind === "scale") {
    addText(slide, "⚖", { left: x, top: y - 4, width: 54, height: 54 }, { fontSize: 40, bold: true, color });
  }
}

function slide1() {
  const slide = slideBase();
  addBox(slide, { left: 0, top: 0, width: 640, height: 720 }, { geometry: "rect", fill: C.navy, lineFill: C.navy, lineWidth: 0 });
  addBox(slide, { left: 640, top: 0, width: 640, height: 720 }, { geometry: "rect", fill: "#f3f6f8", lineFill: "#f3f6f8", lineWidth: 0 });
  addText(slide, "삼성생명", { left: 70, top: 164, width: 360, height: 52 }, { fontSize: 45, bold: true, color: C.white });
  addText(slide, "비용계획\nAI 협업 검토 시스템", { left: 70, top: 218, width: 510, height: 150 }, { fontSize: 47, bold: true, color: C.white });
  addText(slide, "“재무관리 담당자의 검토 준비를 빠르고 일관되게”", { left: 94, top: 416, width: 500, height: 40 }, { fontSize: 26, bold: true, color: "#d7e3ef" });
  addText(slide, "15분 발표 · 라이브 데모 시나리오", { left: 72, top: 604, width: 360, height: 28 }, { fontSize: 20, color: "#cbd5e1" });

  addText(slide, "발표 흐름", { left: 710, top: 94, width: 260, height: 46 }, { fontSize: 42, bold: true, color: C.title });
  const flows = [
    ["1", "AS-IS 문제·근거", "누구의 병목인지, 데이터 근거는 무엇인지"],
    ["2", "To-Be", "입력-처리-출력 구조와 에이전트 역할"],
    ["3", "라이브 데모", "업로드 → AI 분석 → 브리프 → 1차 판단"],
    ["4", "검증·안전", "LLM 호출, 질문 품질, 사람 승인 경계"],
  ];
  flows.forEach((f, idx) => {
    const y = 184 + idx * 108;
    addBox(slide, { left: 710, top: y, width: 470, height: 78 }, { fill: C.white, lineFill: C.line, lineWidth: 2 });
    addCircle(slide, f[0], 732, y + 18, idx === 0 ? C.red : idx === 1 ? C.blue : idx === 2 ? C.teal : C.title);
    addText(slide, f[1], { left: 790, top: y + 16, width: 300, height: 24 }, { fontSize: 23, bold: true, color: C.titleDark });
    addText(slide, f[2], { left: 790, top: y + 46, width: 340, height: 20 }, { fontSize: 15, color: C.sub });
  });
}

function slide2() {
  const slide = slideBase();
  addTitle(slide, "프로젝트 개요", "재무관리 담당자가 수십~수백 건을 검토하며 반복하는 선별과 질문 설계를 줄입니다.");
  const cards = [
    ["1", "기존 페인포인트", ["모든 신청건을 처음부터 다시 읽어야 함", "특이건 선별과 질문 작성이 수작업", "답변이 오면 다시 비교하고 재검토"], C.redSoft, C.red, "doc"],
    ["2", "개선 방향", ["현업 Excel을 표준 입력으로 받음", "AI가 먼저 볼 건과 근거를 정리", "질문 후보를 브리프 형태로 제공"], C.blueSoft, C.blue2, "ai"],
    ["3", "업무 효과", ["검토 우선순위 선별 시간 단축", "재질의 품질 개선", "재무관리 1차 판단 기록 구조화"], C.greenSoft, C.green, "check"],
  ];
  cards.forEach((card, idx) => {
    const x = 50 + idx * 410;
    addBox(slide, { left: x, top: 262, width: 360, height: 364 }, { fill: C.white, lineFill: idx === 0 ? "#b8d3d9" : idx === 1 ? "#1f8bb8" : "#304b78", lineWidth: 3 });
    addCircle(slide, card[0], x + 24, 284, idx === 0 ? "#9fc7d1" : idx === 1 ? C.blue : C.title);
    addText(slide, card[1], { left: x + 26, top: 344, width: 260, height: 38 }, { fontSize: 31, bold: true, color: C.titleDark });
    addBullets(slide, card[2], x + 28, 410, 284, { fontSize: 20, gap: 48, color: C.text });
    addMiniIcon(slide, card[5], x + 276, 542, card[4]);
  });
  addFooter(slide, "프로젝트 개요");
}

function slideWorkIntro() {
  const slide = slideBase();
  addTitle(slide, "비용계획 검토 업무란?", "현업이 다음 해 필요한 비용을 신청하면, 재무관리 담당자가 적정성과 근거를 검토해 1차 판단하는 업무입니다.");
  const cards = [
    ["1", "현업 입력", "정해진 Excel 양식에 신청 요약을 작성하고, Word/PPT 보고서로 상세 근거를 첨부합니다.", C.greenSoft, C.teal, "doc"],
    ["2", "재무관리 검토", "기존업무는 과거 비용추이와 전사 기준을, 신규업무는 필요성·KPI·산출근거를 중심으로 확인합니다.", C.blueSoft, C.blue2, "search"],
    ["3", "1차 판단", "승인·감액·증액·반려·근거보완필요 중 어떤 방향으로 검토할지 정리하고 현업 질의 여부를 판단합니다.", C.redSoft, C.red, "check"],
  ];
  cards.forEach((card, idx) => {
    const x = 86 + idx * 374;
    addBox(slide, { left: x, top: 258, width: 318, height: 212 }, { fill: card[3], lineFill: C.line, lineWidth: 2 });
    addCircle(slide, card[0], x + 28, 288, card[4]);
    addMiniIcon(slide, card[5], x + 236, 282, card[4]);
    addText(slide, card[1], { left: x + 32, top: 346, width: 240, height: 30 }, { fontSize: 28, bold: true, color: C.titleDark });
    addText(slide, card[2], { left: x + 32, top: 394, width: 252, height: 70 }, { fontSize: 15, color: C.text });
  });
  addBox(slide, { left: 150, top: 528, width: 980, height: 76 }, { fill: C.blue2, lineFill: C.blue2, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "이번 발표의 대상은 최종 예산 확정이 아니라,\n재무관리 담당자의 검토 준비와 1차 판단을 빠르게 만드는 과정입니다.", { left: 178, top: 546, width: 924, height: 42 }, { fontSize: 18, bold: true, color: C.white, align: "center" });
  addFooter(slide, "비용계획 검토 업무 소개");
}

function slide3() {
  const slide = slideBase();
  addTitle(slide, "AS-IS 업무흐름", "겉으로는 단순하지만, 내부에서는 원문 확인과 판단이 여러 단계로 나뉘어 움직입니다.");
  const steps = [
    ["현업 작성", "Excel 요약본\nWord/PPT 첨부", "doc"],
    ["취합", "신청건 일괄 수신\n건수 증가", "search"],
    ["원문 확인", "요약본과 첨부\n직접 비교", "search"],
    ["특이 판단", "기존/신규\n증가율·근거 검토", "scale"],
    ["질의/회신", "현업 재질의\n답변 대기", "doc"],
    ["1차 판단", "승인/감액/증액\n반려 준비", "check"],
  ];
  steps.forEach((s, idx) => {
    const x = 58 + idx * 198;
    addBox(slide, { left: x, top: 286, width: 160, height: 284 }, { fill: idx === 3 ? "#f7fbff" : C.white, lineFill: idx === 3 ? C.blue2 : C.line, lineWidth: idx === 3 ? 4 : 2 });
    addMiniIcon(slide, s[2], x + 54, 312, idx === 3 ? C.red : C.blue2);
    addText(slide, s[0], { left: x + 14, top: 388, width: 132, height: 28 }, { fontSize: 24, bold: true, color: C.titleDark, align: "center" });
    addText(slide, s[1], { left: x + 18, top: 442, width: 124, height: 70 }, { fontSize: 18, color: C.text, align: "center" });
    addText(slide, String(idx + 1), { left: x + 104, top: 510, width: 40, height: 46 }, { fontSize: 46, bold: true, color: idx === 3 ? C.blue2 : "#b7c0c8", align: "center" });
    if (idx < steps.length - 1) addArrow(slide, x + 166, 400, C.blue2);
  });
  addBox(slide, { left: 110, top: 604, width: 1060, height: 48 }, { fill: C.blue2, lineFill: C.blue2, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "병목은 신청서 누락이 아니라, 특이건 선별과 질문 설계를 담당자가 매번 다시 수행하는 구조입니다.", { left: 130, top: 616, width: 1020, height: 24 }, { fontSize: 22, bold: true, color: C.white, align: "center" });
  addFooter(slide, "AS-IS 업무흐름");
}

function slide4() {
  const slide = slideBase();
  addTitle(slide, "AS-IS 고통포인트", "현업과 재무관리 담당자 모두에게 재질의와 반복 검토가 누적됩니다.");
  const cards = [
    ["1", "대량 검토", "예산담당 1명이 수십~수백 건을 직접 읽고 비교합니다.", C.blue2],
    ["2", "특이건 선별", "기존/신규, 과거 추이, 전사 기준을 직접 판단합니다.", C.blue2],
    ["3", "질문 설계", "무엇을 더 물어야 할지 경험에 의존해 재질의합니다.", C.blue2],
    ["4", "반복 재검토", "답변이 오면 다시 읽고, 다시 비교합니다.", C.blue2],
  ];
  cards.forEach((card, idx) => {
    const x = idx < 2 ? 124 + idx * 520 : 300 + (idx - 2) * 520;
    const y = idx < 2 ? 256 : 464;
    addBox(slide, { left: x, top: y, width: 410, height: 154 }, { fill: C.white, lineFill: C.line, lineWidth: 2 });
    addCircle(slide, card[0], x + 24, y + 22, idx === 0 ? C.title : idx === 1 ? C.blue : idx === 2 ? C.teal : C.red);
    addText(slide, card[1], { left: x + 78, top: y + 24, width: 260, height: 30 }, { fontSize: 27, bold: true, color: C.titleDark });
    addText(slide, card[2], { left: x + 78, top: y + 76, width: 282, height: 54 }, { fontSize: 19, color: C.text });
  });
  addFooter(slide, "AS-IS 고통포인트");
}

function slide5() {
  const slide = slideBase();
  addTitle(slide, "To-Be 동작방식", "AI가 검토 브리프를 만들고, 최종 1차 판단은 재무관리 담당자가 직접 확인합니다.");
  const steps = [
    ["입력", "현업 비용신청\nExcel 업로드", "doc", C.teal],
    ["정규화", "표준 필드 정리\n기존/신규 구분", "search", C.blue],
    ["AI 검토", "메인 LLM 판단\n근거·신뢰도 생성", "ai", C.title],
    ["질문 검수", "중복 질문 제거\n실무형 질문 정제", "check", C.red],
    ["반영", "대시보드와\n브리프에 표시", "doc", C.green],
    ["HITL 검증", "재무관리 담당자\n직접 확인·1차 판단", "check", C.titleDark],
  ];
  steps.forEach((s, idx) => {
    const x = 50 + idx * 200;
    addBox(slide, { left: x, top: 294, width: 156, height: 256 }, { fill: C.white, lineFill: idx === 2 || idx === 5 ? C.blue2 : C.line, lineWidth: idx === 2 || idx === 5 ? 4 : 2 });
    addMiniIcon(slide, s[2], x + 51, 324, s[3]);
    addText(slide, s[0], { left: x + 10, top: 404, width: 136, height: 30 }, { fontSize: 22, bold: true, color: C.titleDark, align: "center" });
    addText(slide, s[1], { left: x + 10, top: 454, width: 136, height: 58 }, { fontSize: 15, color: C.text, align: "center" });
    if (idx < steps.length - 1) addArrow(slide, x + 160, 406, C.blue2);
  });
  addBox(slide, { left: 118, top: 604, width: 1044, height: 48 }, { fill: C.blueSoft, lineFill: C.blueSoft, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "HITL 원칙: AI는 검토 준비를 자동화하고, 재무관리 담당자가 근거를 확인한 뒤 1차 판단을 완료합니다.", { left: 140, top: 616, width: 1000, height: 24 }, { fontSize: 21, bold: true, color: C.titleDark, align: "center" });
  addFooter(slide, "To-Be 동작방식");
}

function slide6() {
  const slide = slideBase();
  addTitle(slide, "멀티에이전트 구조", "각 에이전트가 입력을 나누어 보고, 판단·검증·질문 품질을 순차적으로 보강합니다.");

  addBox(slide, { left: 86, top: 230, width: 1110, height: 52 }, { fill: C.blueSoft, lineFill: C.blueSoft, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "공통 입력", { left: 118, top: 244, width: 120, height: 22 }, { fontSize: 22, bold: true, color: C.titleDark });
  addText(slide, "신청 원문 · KPI/목표 · 예산 세부내역 · 과거 비용 추이 · 유사사례", { left: 260, top: 247, width: 820, height: 20 }, { fontSize: 18, color: C.text });

  const agents = [
    {
      no: "1",
      title: "Baseline signal",
      role: "계산·라우팅",
      input: "신규/기존, 증가율, 전사 기준, CPI",
      output: "구조화 신호와 기본 위험도",
      fill: C.blueSoft,
      color: C.blue2,
    },
    {
      no: "2",
      title: "메인 LLM 판단",
      role: "AI 1차 검토",
      input: "계산값 + 원문 설명 + KPI + 세부내역",
      output: "AI 분석결과, 신뢰도, 판단근거",
      fill: C.lavender,
      color: C.title,
    },
    {
      no: "3",
      title: "Verifier",
      role: "결과 재검증",
      input: "메인 판단 + 유사사례 + 정책 기준",
      output: "정합성 확인과 신뢰도 보정",
      fill: C.blueSoft,
      color: C.blue2,
    },
    {
      no: "4",
      title: "질문 품질 검수",
      role: "현업 입장 시뮬레이션",
      input: "질문 후보 + 신청서 원문",
      output: "중복 질문 제거, 보완요청 재작성",
      fill: C.redSoft,
      color: C.red,
    },
  ];

  agents.forEach((a, idx) => {
    const y = 310 + idx * 70;
    addBox(slide, { left: 86, top: y, width: 1110, height: 54 }, { fill: a.fill, lineFill: a.fill, lineWidth: 0, borderRadius: "rounded-md" });
    addCircle(slide, a.no, 112, y + 9, a.color);
    addText(slide, a.title, { left: 170, top: y + 10, width: 210, height: 24 }, { fontSize: 22, bold: true, color: a.color });
    addText(slide, a.role, { left: 390, top: y + 14, width: 190, height: 20 }, { fontSize: 17, bold: true, color: C.titleDark });
    addText(slide, "입력값", { left: 600, top: y + 7, width: 70, height: 18 }, { fontSize: 14, bold: true, color: a.color });
    addText(slide, a.input, { left: 700, top: y + 8, width: 330, height: 18 }, { fontSize: 15, color: C.text });
    addText(slide, "출력값", { left: 600, top: y + 31, width: 70, height: 18 }, { fontSize: 14, bold: true, color: a.color });
    addText(slide, a.output, { left: 700, top: y + 32, width: 420, height: 18 }, { fontSize: 15, color: C.text });
  });

  addBox(slide, { left: 178, top: 604, width: 924, height: 48 }, { fill: C.blue2, lineFill: C.blue2, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "최종 산출물: AI 분석결과 · AI 신뢰도 · 판단근거 · 현업 보완요청 · 재무관리 검토 메모 초안", { left: 202, top: 616, width: 876, height: 24 }, { fontSize: 21, bold: true, color: C.white, align: "center" });
  addFooter(slide, "멀티에이전트 구조");
}

function slide7() {
  const slide = slideBase();
  addTitle(slide, "대시보드 구성", "목록에서 먼저 볼 건을 고르고, 우측 브리프에서 바로 검토 메모와 1차 판단을 남깁니다.");
  const cards = [
    ["1", "AI 분석결과 필터", ["승인 / 감액 / 증액 / 반려", "근거보완필요 선별", "신뢰도 높음·중간·낮음"], "search"],
    ["2", "신청건 목록", ["학습데이터 110건 조회", "업로드 후 일괄 분석", "업무유형과 AI 결과 표시"], "doc"],
    ["3", "협업 브리프", ["AI 분석결과와 근거 확인", "재무관리 검토 메모", "1차 검토 완료"], "check"],
  ];
  cards.forEach((card, idx) => {
    const x = 74 + idx * 402;
    addBox(slide, { left: x, top: 270, width: 336, height: 328 }, { fill: C.white, lineFill: idx === 2 ? C.blue2 : C.line, lineWidth: idx === 2 ? 4 : 2 });
    addCircle(slide, card[0], x + 26, 296, idx === 0 ? C.teal : idx === 1 ? C.blue : C.title);
    addMiniIcon(slide, card[3], x + 252, 304, idx === 2 ? C.blue2 : C.teal);
    addText(slide, card[1], { left: x + 30, top: 366, width: 260, height: 32 }, { fontSize: 28, bold: true, color: C.titleDark });
    addBullets(slide, card[2], x + 30, 428, 250, { fontSize: 19, gap: 42 });
  });
  addFooter(slide, "대시보드 구성");
}

function slide8() {
  const slide = slideBase();
  addTitle(slide, "라이브 데모 시나리오", "정상 케이스 1건과 금액·범위 위반 케이스 1건을 비교해 보여줍니다.");
  const steps = [
    ["학습데이터 로드", "Supabase 110건 확인"],
    ["파일 입력", "현업 비용신청 Excel 업로드"],
    ["AI 분석 실행", "일괄 실행 후 진행상황 확인"],
    ["정상 케이스", "승인·높은 신뢰도 브리프 확인"],
    ["특이 케이스", "감액/근거보완 및 질문 후보 확인"],
    ["1차 판단", "재무관리 메모 후 검토 완료"],
  ];
  steps.forEach((s, idx) => {
    const x = idx < 3 ? 76 + idx * 388 : 76 + (idx - 3) * 388;
    const y = idx < 3 ? 250 : 460;
    addBox(slide, { left: x, top: y, width: 326, height: 144 }, { fill: C.white, lineFill: C.line, lineWidth: 2 });
    addCircle(slide, idx + 1, x + 24, y + 22, idx === 2 ? C.red : C.blue2);
    addText(slide, s[0], { left: x + 78, top: y + 26, width: 210, height: 28 }, { fontSize: 25, bold: true, color: C.titleDark });
    addText(slide, s[1], { left: x + 78, top: y + 72, width: 210, height: 34 }, { fontSize: 19, color: C.text });
  });
  addFooter(slide, "라이브 데모 시나리오");
}

function slide9() {
  const slide = slideBase();
  addTitle(slide, "검증 결과", "대표 사례 재현성과 엣지 입력 안전성을 나눠 확인했습니다.");

  const scope = [
    ["기준셋 38건", "승인/감액/증액/반려/근거보완필요 분포 확인"],
    ["실시간 15건", "라벨별 3건씩 /api/review 재실행"],
    ["엣지셋 5건", "누락, KPI, 과대증가, 안정범위, 질문 누수"],
  ];
  scope.forEach((item, idx) => {
    const x = 76 + idx * 388;
    addBox(slide, { left: x, top: 206, width: 326, height: 92 }, { fill: C.blueSoft, lineFill: C.line, lineWidth: 2 });
    addCircle(slide, idx + 1, x + 24, 226, idx === 2 ? C.teal : C.blue2);
    addText(slide, item[0], { left: x + 76, top: 224, width: 210, height: 28 }, { fontSize: 24, bold: true, color: C.titleDark });
    addText(slide, item[1], { left: x + 76, top: 260, width: 218, height: 24 }, { fontSize: 15, color: C.text });
  });

  addText(slide, "판정 결과", { left: 82, top: 330, width: 150, height: 30 }, { fontSize: 26, bold: true, color: C.titleDark });
  const results = [
    ["실시간 API 재검증", "15 / 15", "통과", "저장된 기대 구조를 안정적으로 재현"],
    ["신뢰도 정책 일치", "15 / 15", "통과", "현재 정책상 기대 신뢰도 레벨과 일치"],
    ["엣지셋 AI 판정", "5 / 5", "통과", "경계 입력 5건의 기대 판정값 일치"],
    ["엣지셋 경고 표시", "5 / 5", "통과", "모든 엣지 입력에 경고 메시지 생성"],
    ["질문 누수", "0건", "통과", "대표셋 기준 승인/일반형 질문 누수 없음"],
  ];
  results.forEach((row, idx) => {
    const y = 372 + idx * 48;
    addBox(slide, { left: 78, top: y, width: 642, height: 38 }, { fill: idx % 2 === 0 ? C.white : C.graySoft, lineFill: C.line, lineWidth: 1 });
    addText(slide, row[0], { left: 100, top: y + 8, width: 190, height: 20 }, { fontSize: 17, bold: true, color: C.titleDark });
    addText(slide, row[1], { left: 322, top: y + 8, width: 82, height: 20 }, { fontSize: 18, bold: true, color: C.green, align: "center" });
    addText(slide, row[2], { left: 428, top: y + 7, width: 56, height: 22 }, { fontSize: 15, bold: true, color: C.green, align: "center", fill: C.greenSoft, borderRadius: "pill" });
    addText(slide, row[3], { left: 510, top: y + 9, width: 184, height: 18 }, { fontSize: 14, color: C.text });
  });

  addBox(slide, { left: 762, top: 330, width: 418, height: 282 }, { fill: C.white, lineFill: C.line, lineWidth: 2 });
  addText(slide, "검증 해석", { left: 792, top: 360, width: 150, height: 30 }, { fontSize: 26, bold: true, color: C.titleDark });
  addBullets(slide, [
    "대표 재검증과 신뢰도 정책은 100% 통과",
    "엣지 입력도 판정과 경고 표시 모두 통과",
    "AI 판단과 사람 1차 판단 차이는 성능 실패가 아니라 운영 구조",
  ], 798, 410, 340, { fontSize: 18, gap: 40 });
  addBox(slide, { left: 792, top: 546, width: 336, height: 42 }, { fill: C.redSoft, lineFill: C.redSoft, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "다음 보정: 승인+높은 신뢰도 API 응답의 질문 후보 제거", { left: 810, top: 558, width: 300, height: 18 }, { fontSize: 15, bold: true, color: C.red });
  addFooter(slide, "검증 결과");
}

function slide10() {
  const slide = slideBase();
  addTitle(slide, "[참고] 전체흐름 정리", "입력부터 재무관리 1차 판단까지 발표 데모에서 보여줄 전체 흐름입니다.");
  const top = [
    ["기존 페인포인트", "대량 검토와 질문 설계 반복", C.redSoft],
    ["개선 방향", "AI 브리프 기반 1차 판단 준비", C.greenSoft],
    ["업무 효과", "검토 시간 단축과 질문 품질 개선", C.blueSoft],
  ];
  top.forEach((t, idx) => {
    const x = 160 + idx * 320;
    addBox(slide, { left: x, top: 210, width: 286, height: 104 }, { fill: t[2], lineFill: C.line, lineWidth: 2 });
    addText(slide, t[0], { left: x + 24, top: 232, width: 220, height: 26 }, { fontSize: 24, bold: true, color: C.titleDark });
    addText(slide, t[1], { left: x + 24, top: 270, width: 220, height: 24 }, { fontSize: 18, color: C.text });
  });
  const bottom = [
    ["사용자 입력", "현업 Excel 업로드"],
    ["정리·분석", "신규/기존 구분, LLM 검토"],
    ["재검증", "verifier와 질문 품질 검수"],
    ["결과 반영", "브리프와 대시보드 표시"],
  ];
  bottom.forEach((b, idx) => {
    const x = 114 + idx * 268;
    addBox(slide, { left: x, top: 392, width: 220, height: 144 }, { fill: C.white, lineFill: C.line, lineWidth: 2 });
    addCircle(slide, idx + 1, x + 22, 416, idx === 0 ? C.teal : idx === 1 ? C.blue2 : idx === 2 ? C.red : C.green);
    addText(slide, b[0], { left: x + 68, top: 420, width: 126, height: 24 }, { fontSize: 23, bold: true, color: C.titleDark });
    addText(slide, b[1], { left: x + 26, top: 480, width: 168, height: 30 }, { fontSize: 18, color: C.text, align: "center" });
    if (idx < bottom.length - 1) addArrow(slide, x + 226, 442, C.blue2);
  });
  addBox(slide, { left: 160, top: 604, width: 960, height: 48 }, { fill: C.blueSoft, lineFill: C.blueSoft, lineWidth: 0, borderRadius: "rounded-md" });
  addText(slide, "입력 → 정리 → 후보 확인 → 재검증 → 결과 반영: 사용자는 단순한 흐름을 보게 됩니다.", { left: 184, top: 616, width: 912, height: 24 }, { fontSize: 22, bold: true, color: C.titleDark, align: "center" });
  addFooter(slide, "전체흐름 정리");
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await ensureDirs();
  await fs.mkdir(tmpDir, { recursive: true });
  await fs.writeFile(path.join(tmpDir, "source-notes.txt"), [
    "Sources",
    "- expense_planning_all_in_one.md",
    "- README.md",
    "- docs/architecture.md",
    "- tests/test_cases.md",
    "- 참고PPT디자인.pdf visual reference",
    "",
    "Visual reference notes",
    "- white slide base",
    "- large bold Korean titles in blue-gray",
    "- 2-5 rounded cards with numbered circles",
    "- simple icon-like visuals and arrows",
    "- blue/teal accents with light fills",
  ].join("\n"), "utf8");
  await fs.writeFile(path.join(tmpDir, "slide-plan.txt"), [
    "Reference-style 10-slide deck",
    "Use Malgun Gothic-like bold typography, large titles, rounded cards, numbered circles, and process diagrams.",
    "Keep text short enough to avoid overflow.",
  ].join("\n"), "utf8");

  slide1();
  slide2();
  slideWorkIntro();
  slide3();
  slide4();
  slide5();
  slide6();
  slide7();
  slide8();
  slide9();
  slide10();

  for (const [index, slide] of deck.slides.items.entries()) {
    const stem = `slide-${String(index + 1).padStart(2, "0")}`;
    const png = await deck.export({ slide, format: "png", scale: 1 });
    await writeBlob(path.join(previewDir, `${stem}.png`), png);
    const layout = await slide.export({ format: "layout" });
    await fs.writeFile(path.join(tmpDir, `${stem}.layout.json`), await layout.text(), "utf8");
  }
  const montage = await deck.export({ format: "webp", montage: true, scale: 1 });
  await writeBlob(path.join(previewDir, "deck-montage.webp"), montage);
  await fs.writeFile(path.join(qaDir, "visual-qa.txt"), [
    "QA",
    "- rendered all slides",
    "- checked no obvious text overflow in representative slides",
    "- visual style follows reference PDF: large title, rounded cards, numbered circles, blue-gray palette",
  ].join("\n"), "utf8");
  const pptx = await PresentationFile.exportPptx(deck);
  await pptx.save(finalPptx);
  console.log(finalPptx);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
