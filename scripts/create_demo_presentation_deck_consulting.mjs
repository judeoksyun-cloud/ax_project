import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const threadId = "demo-presentation-consulting-20260618";
const taskSlug = "expense-planning-15min-demo-consulting";
const scratchRoot = path.join(os.tmpdir(), "codex-presentations", threadId, taskSlug);
const tmpDir = path.join(scratchRoot, "tmp");
const previewDir = path.join(tmpDir, "preview");
const qaDir = path.join(tmpDir, "qa");
const outputDir = path.join(projectRoot, "outputs", "demo-presentation-20260618");
const finalPptx = path.join(outputDir, "expense_planning_demo_15min_consulting_style.pptx");

const deck = Presentation.create({
  slideSize: { width: 1280, height: 720 },
});

const c = {
  ink: "#111827",
  ink2: "#1f2937",
  body: "#4b5563",
  mute: "#6b7280",
  line: "#d1d5db",
  panel: "#f8fafc",
  white: "#ffffff",
  blue: "#1d4ed8",
  blueSoft: "#dbeafe",
  teal: "#0f766e",
  tealSoft: "#ccfbf1",
  amber: "#b45309",
  amberSoft: "#fef3c7",
  red: "#dc2626",
  redSoft: "#fee2e2",
  purple: "#6d28d9",
  purpleSoft: "#ede9fe",
  dark: "#0f172a",
};

async function ensureDirs() {
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(qaDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });
}

function slideBase(bg = c.white) {
  const slide = deck.slides.add();
  slide.background.fill = bg;
  return slide;
}

function addRect(slide, position, fill, lineFill = fill, lineWidth = 0, geometry = "rect") {
  return slide.shapes.add({
    geometry,
    position,
    fill,
    line: { style: "solid", fill: lineFill, width: lineWidth },
  });
}

function addCard(slide, position, fill = c.white, lineFill = c.line, lineWidth = 1) {
  return slide.shapes.add({
    geometry: "roundRect",
    position,
    fill,
    line: { style: "solid", fill: lineFill, width: lineWidth },
    borderRadius: "rounded-xl",
    shadow: "shadow-sm",
  });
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
    fontFace: style.fontFace || "Aptos",
    fontSize: style.fontSize || 18,
    color: style.color || c.ink,
    bold: Boolean(style.bold),
    align: style.align || "left",
    valign: style.valign || "top",
  };
  return shape;
}

function addPill(slide, text, position, options = {}) {
  addCard(slide, position, options.fill || c.blueSoft, options.lineFill || options.fill || c.blueSoft, 0.5);
  addText(slide, text, position, {
    fontSize: options.fontSize || 13,
    color: options.color || c.blue,
    bold: true,
    align: "center",
    valign: "middle",
  });
}

function addTitle(slide, page, title, subtitle, section = "Expense Planning Review AI") {
  const pageLabel = String(page).padStart(2, "0");
  addRect(slide, { left: 72, top: 42, width: 56, height: 4 }, c.blue);
  addText(slide, pageLabel, { left: 72, top: 58, width: 40, height: 18 }, {
    fontSize: 12, color: c.mute, bold: true,
  });
  addText(slide, title, { left: 72, top: 86, width: 980, height: 44 }, {
    fontSize: 31, bold: true, color: c.ink,
  });
  if (subtitle) {
    addText(slide, subtitle, { left: 72, top: 132, width: 980, height: 26 }, {
      fontSize: 16, color: c.body,
    });
  }
  addText(slide, section, { left: 988, top: 56, width: 220, height: 18 }, {
    fontSize: 11, color: c.mute, align: "right",
  });
}

function addTakeaway(slide, text) {
  addRect(slide, { left: 72, top: 172, width: 1136, height: 44 }, c.panel, c.line, 1);
  addText(slide, "Key takeaway", { left: 90, top: 184, width: 120, height: 18 }, {
    fontSize: 12, color: c.blue, bold: true,
  });
  addText(slide, text, { left: 214, top: 182, width: 966, height: 22 }, {
    fontSize: 18, color: c.ink, bold: true,
  });
}

function addFooter(slide, text) {
  addText(slide, text, { left: 72, top: 688, width: 420, height: 16 }, {
    fontSize: 10, color: c.mute,
  });
}

function addBullets(slide, items, left, top, width, fontSize = 17, lineGap = 42, color = c.body) {
  items.forEach((item, idx) => {
    addText(slide, `• ${item}`, { left, top: top + idx * lineGap, width, height: lineGap - 6 }, {
      fontSize,
      color,
    });
  });
}

function slide1() {
  const slide = slideBase(c.white);
  addRect(slide, { left: 0, top: 0, width: 516, height: 720 }, c.dark);
  addRect(slide, { left: 516, top: 0, width: 764, height: 720 }, "#f7f9fc");

  addPill(slide, "15분 발표 / 조별 데모", { left: 72, top: 86, width: 156, height: 28 }, {
    fill: "#1e3a8a", lineFill: "#1e3a8a", color: "#dbeafe",
  });
  addText(slide, "비용계획 검토 병목을 줄이는\n협업형 AI 검토 시스템", { left: 72, top: 150, width: 360, height: 150 }, {
    fontSize: 40, bold: true, color: c.white,
  });
  addText(slide, "AI가 비용을 자동 승인하는 시스템이 아니라,\n재무관리 담당자의 1차 검토 준비를 더 빠르고 일관되게 만드는 협업형 대시보드", { left: 72, top: 334, width: 360, height: 88 }, {
    fontSize: 19, color: "#cbd5e1",
  });

  addRect(slide, { left: 72, top: 500, width: 360, height: 1 }, "#334155");
  addText(slide, "Core thesis", { left: 72, top: 522, width: 120, height: 18 }, {
    fontSize: 12, color: "#93c5fd", bold: true,
  });
  addText(slide, "검토 자동화가 아니라\n검토 준비 자동화", { left: 72, top: 554, width: 220, height: 66 }, {
    fontSize: 28, bold: true, color: c.white,
  });

  addText(slide, "이번 발표에서 보여줄 것", { left: 580, top: 92, width: 220, height: 24 }, {
    fontSize: 24, bold: true,
  });
  const blocks = [
    ["As-Is", "누가 병목인지, 왜 시간이 오래 걸리는지"],
    ["To-Be", "입력-처리-출력 구조와 에이전트 역할"],
    ["Live demo", "업로드 → AI 분석 → 브리프 → 1차 판단"],
    ["Proof", "검증 결과와 사람 승인 경계"],
  ];
  blocks.forEach((b, idx) => {
    const y = 154 + idx * 110;
    addRect(slide, { left: 580, top: y, width: 548, height: 88 }, c.white, c.line, 1);
    addText(slide, b[0], { left: 606, top: y + 18, width: 120, height: 20 }, {
      fontSize: 16, bold: true, color: idx === 0 ? c.red : idx === 1 ? c.blue : idx === 2 ? c.teal : c.purple,
    });
    addText(slide, b[1], { left: 606, top: y + 44, width: 472, height: 22 }, {
      fontSize: 24, bold: true, color: c.ink2,
    });
  });
  addFooter(slide, "Cover / Executive summary");
}

function slide2() {
  const slide = slideBase();
  addTitle(slide, 2, "왜 이 문제를 풀어야 하나", "비용계획 실무의 병목은 입력 누락보다, 검토자가 직접 선별하고 질문을 설계하는 반복 업무에 있다.");
  addTakeaway(slide, "재무관리 담당자 1명이 수십~수백 건을 읽고 비교하고 질문을 정리하는 구조 자체가 병목이다.");

  addRect(slide, { left: 72, top: 250, width: 340, height: 350 }, c.white, c.line, 1);
  addText(slide, "Workload", { left: 96, top: 280, width: 100, height: 18 }, {
    fontSize: 13, color: c.blue, bold: true,
  });
  addText(slide, "수십~수백 건\n수작업 검토", { left: 96, top: 320, width: 180, height: 90 }, {
    fontSize: 36, bold: true,
  });
  addBullets(slide, [
    "모든 신청건을 처음부터 다시 읽기",
    "무엇을 먼저 볼지 우선순위 정하기",
    "답변이 오면 다시 비교하고 다시 판단하기",
  ], 96, 436, 276, 17, 44);

  addRect(slide, { left: 442, top: 250, width: 328, height: 350 }, "#fbfcff", c.line, 1);
  addText(slide, "Data context", { left: 466, top: 280, width: 110, height: 18 }, {
    fontSize: 13, color: c.teal, bold: true,
  });
  addText(slide, "110", { left: 466, top: 318, width: 120, height: 54 }, {
    fontSize: 54, bold: true, color: c.ink2,
  });
  addText(slide, "학습데이터 / Supabase 적재", { left: 466, top: 382, width: 220, height: 22 }, {
    fontSize: 18, color: c.body,
  });
  addRect(slide, { left: 466, top: 432, width: 260, height: 1 }, c.line);
  addBullets(slide, [
    "현업 신청 + 재무관리 검토이력 반영",
    "승인/감액/증액/반려/근거보완 분포 포함",
    "학습데이터와 업로드 분석을 동일 화면에서 조회",
  ], 466, 456, 240, 16, 40);

  addRect(slide, { left: 800, top: 250, width: 408, height: 350 }, c.white, c.line, 1);
  addText(slide, "Practical pain", { left: 824, top: 280, width: 120, height: 18 }, {
    fontSize: 13, color: c.red, bold: true,
  });
  const pain = [
    ["현업", "이미 적은 내용을 다시 설명하는 재질의 반복", c.amberSoft, c.amber],
    ["재무", "기존/신규, 과거 추이, 전사 기준 판단을 경험에 의존", c.redSoft, c.red],
    ["공통", "검토 속도와 질문 품질이 담당자 역량에 따라 달라짐", c.blueSoft, c.blue],
  ];
  pain.forEach((p, idx) => {
    const y = 320 + idx * 82;
    addCard(slide, { left: 824, top: y, width: 336, height: 62 }, p[2], p[2], 0.5);
    addText(slide, p[0], { left: 842, top: y + 14, width: 42, height: 18 }, {
      fontSize: 14, bold: true, color: p[3],
    });
    addText(slide, p[1], { left: 894, top: y + 14, width: 244, height: 34 }, {
      fontSize: 15, color: c.ink2,
    });
  });
  addFooter(slide, "Problem framing / bottleneck and evidence");
}

function slide3() {
  const slide = slideBase();
  addTitle(slide, 3, "AS-IS 업무흐름", "현업은 Excel 요약본과 첨부 보고서를 제출하고, 재무관리 담당자는 원문 확인과 재질의를 반복한다.");
  addTakeaway(slide, "시간이 가장 오래 걸리는 지점은 누락 탐지가 아니라 원문 재확인, 특이건 선별, 질문 설계다.");

  const labels = [
    ["1", "현업 작성", "Excel 요약본\n+ Word/PPT 첨부", c.teal],
    ["2", "제출/취합", "신청건 일괄 수신", c.blue],
    ["3", "원문 확인", "요약본과 첨부 비교", c.amber],
    ["4", "특이사항 판단", "기존/신규, 추이, 기준 비교", c.red],
    ["5", "질의/회신", "재질의·답변 대기·재검토", c.amber],
    ["6", "1차 판단", "승인/감액/증액/반려 준비", c.blue],
  ];
  labels.forEach((step, idx) => {
    const x = 72 + idx * 188;
    addRect(slide, { left: x, top: 286, width: 150, height: 112 }, c.white, c.line, 1);
    addText(slide, step[0], { left: x, top: 238, width: 24, height: 24 }, {
      fontSize: 22, bold: true, color: step[3],
    });
    addText(slide, step[1], { left: x + 30, top: 238, width: 120, height: 22 }, {
      fontSize: 18, bold: true,
    });
    addText(slide, step[2], { left: x + 16, top: 314, width: 118, height: 52 }, {
      fontSize: 15, color: c.body,
      align: "center",
    });
    if (idx < labels.length - 1) {
      addText(slide, "→", { left: x + 156, top: 322, width: 26, height: 22 }, {
        fontSize: 20, bold: true, color: c.mute, align: "center",
      });
    }
  });

  addRect(slide, { left: 72, top: 470, width: 1136, height: 126 }, "#fffdf8", c.line, 1);
  addText(slide, "Time sink", { left: 96, top: 496, width: 100, height: 18 }, {
    fontSize: 13, color: c.red, bold: true,
  });
  addBullets(slide, [
    "현업 설명이 Excel과 별도 보고서로 분산되어 있어 검토자가 직접 원문을 다시 읽어야 함",
    "기존/신규, 과거 추이, 전사 기준, CPI 비교를 담당자 경험과 관행에 의존해 판단함",
    "특이건 선별과 질문 작성이 수작업이라 동일한 판단을 반복하고 재질의 왕복으로 시간이 누적됨",
  ], 96, 528, 1010, 17, 28, c.body);
  addFooter(slide, "As-Is workflow");
}

function slide4() {
  const slide = slideBase();
  addTitle(slide, 4, "To-Be: 협업형 AI 검토 흐름", "입력-처리-출력 구조로 재무관리 담당자의 1차 판단 준비를 자동화한다.");
  addTakeaway(slide, "AI는 결론을 자동 확정하지 않고, 사람이 더 빨리 판단할 수 있는 검토 브리프를 만든다.");

  const colY = 260;
  addRect(slide, { left: 72, top: colY, width: 222, height: 296 }, c.white, c.line, 1);
  addText(slide, "Input", { left: 96, top: colY + 28, width: 70, height: 18 }, {
    fontSize: 13, color: c.teal, bold: true,
  });
  addText(slide, "현업 예산신청\nExcel", { left: 96, top: colY + 72, width: 160, height: 74 }, {
    fontSize: 27, bold: true,
  });
  addBullets(slide, [
    "정해진 양식의 요약본",
    "세부 설명은 첨부 보고서",
    "학습데이터와 함께 비교",
  ], 96, colY + 182, 150, 16, 36);

  addText(slide, "→", { left: 316, top: 388, width: 28, height: 26 }, {
    fontSize: 24, bold: true, color: c.mute, align: "center",
  });

  addRect(slide, { left: 362, top: colY, width: 514, height: 296 }, "#fbfcff", c.line, 1);
  addText(slide, "Process", { left: 386, top: colY + 28, width: 90, height: 18 }, {
    fontSize: 13, color: c.blue, bold: true,
  });
  const process = [
    ["1. 신규/기존 구분", c.blueSoft, c.blue],
    ["2. 추세 비교 / 기준 계산", c.amberSoft, c.amber],
    ["3. 메인 LLM AI 1차 검토", c.purpleSoft, c.purple],
    ["4. verifier 재검증", c.blueSoft, c.blue],
    ["5. 질문 품질 검수", c.redSoft, c.red],
  ];
  process.forEach((p, idx) => {
    const y = colY + 70 + idx * 42;
    addRect(slide, { left: 386, top: y, width: 466, height: 30 }, p[1], p[1], 0);
    addText(slide, p[0], { left: 402, top: y + 6, width: 420, height: 18 }, {
      fontSize: 17, bold: true, color: p[2],
    });
  });

  addText(slide, "→", { left: 894, top: 388, width: 28, height: 26 }, {
    fontSize: 24, bold: true, color: c.mute, align: "center",
  });

  addRect(slide, { left: 940, top: colY, width: 268, height: 296 }, c.white, c.line, 1);
  addText(slide, "Output", { left: 964, top: colY + 28, width: 80, height: 18 }, {
    fontSize: 13, color: c.red, bold: true,
  });
  addBullets(slide, [
    "AI 분석결과",
    "AI 신뢰도",
    "재무관리 메모",
    "현업 보완요청",
    "상세 브리프",
  ], 964, colY + 78, 210, 17, 44, c.ink2);
  addFooter(slide, "To-Be operating model");
}

function slide5() {
  const slide = slideBase();
  addTitle(slide, 5, "멀티에이전트 구조", "메인 LLM이 최종 AI 분석결과를 판단하고, verifier와 질문 검수 에이전트가 실무 사용성을 보강한다.");
  addTakeaway(slide, "핵심은 ‘좋은 결과’뿐 아니라 ‘현업에 바로 보낼 수 있는 질문’을 만드는 것이다.");

  addRect(slide, { left: 80, top: 280, width: 180, height: 76 }, c.tealSoft, c.tealSoft, 0);
  addText(slide, "입력 데이터", { left: 102, top: 296, width: 120, height: 18 }, { fontSize: 17, bold: true, color: c.teal });
  addText(slide, "신청 원문 / KPI /\n세부내역", { left: 102, top: 322, width: 136, height: 32 }, { fontSize: 13, color: c.ink2 });

  addText(slide, "→", { left: 278, top: 308, width: 24, height: 20 }, { fontSize: 22, bold: true, color: c.mute, align: "center" });

  addRect(slide, { left: 320, top: 280, width: 194, height: 76 }, c.blueSoft, c.blueSoft, 0);
  addText(slide, "Baseline signal", { left: 342, top: 296, width: 132, height: 18 }, { fontSize: 17, bold: true, color: c.blue });
  addText(slide, "구분 / 증가율 /\n기준 계산", { left: 342, top: 322, width: 152, height: 32 }, { fontSize: 13, color: c.ink2 });

  addText(slide, "→", { left: 532, top: 308, width: 24, height: 20 }, { fontSize: 22, bold: true, color: c.mute, align: "center" });

  addRect(slide, { left: 556, top: 248, width: 260, height: 116 }, c.purpleSoft, c.purpleSoft, 0);
  addText(slide, "메인 LLM 판단", { left: 580, top: 268, width: 210, height: 20 }, { fontSize: 20, bold: true, color: c.purple });
  addBullets(slide, ["AI 분석결과 결정", "신뢰도 점수 판단", "질문 후보 생성"], 580, 306, 200, 13, 20, c.ink2);

  addText(slide, "↓", { left: 674, top: 376, width: 24, height: 20 }, { fontSize: 22, bold: true, color: c.mute, align: "center" });

  addRect(slide, { left: 556, top: 412, width: 250, height: 76 }, c.blueSoft, c.blueSoft, 0);
  addText(slide, "verifier 재검증", { left: 580, top: 434, width: 180, height: 18 }, { fontSize: 18, bold: true, color: c.blue });
  addText(slide, "유사사례 / 정책 정합성 확인", { left: 580, top: 458, width: 200, height: 18 }, { fontSize: 13, color: c.ink2 });

  addText(slide, "→", { left: 818, top: 436, width: 24, height: 20 }, { fontSize: 22, bold: true, color: c.mute, align: "center" });

  addRect(slide, { left: 856, top: 412, width: 210, height: 76 }, c.redSoft, c.redSoft, 0);
  addText(slide, "질문 품질 검수", { left: 880, top: 434, width: 160, height: 18 }, { fontSize: 17, bold: true, color: c.red });
  addText(slide, "중복 질문 제거 / 재작성", { left: 880, top: 458, width: 166, height: 18 }, { fontSize: 13, color: c.ink2 });

  addText(slide, "→", { left: 1074, top: 436, width: 24, height: 20 }, { fontSize: 22, bold: true, color: c.mute, align: "center" });

  addRect(slide, { left: 1110, top: 412, width: 98, height: 76 }, c.amberSoft, c.amberSoft, 0);
  addText(slide, "브리프", { left: 1122, top: 434, width: 74, height: 18 }, { fontSize: 17, bold: true, color: c.amber, align: "center" });
  addText(slide, "반영", { left: 1122, top: 458, width: 74, height: 18 }, { fontSize: 13, color: c.ink2, align: "center" });

  addRect(slide, { left: 80, top: 544, width: 1128, height: 66 }, c.panel, c.line, 1);
  addText(slide, "Difference", { left: 102, top: 566, width: 80, height: 16 }, { fontSize: 12, color: c.red, bold: true });
  addText(slide, "단순 규칙 엔진이 아니라, 메인 판단 + 재검증 + 질문 품질 보정까지 포함한 실무형 검토 에이전트 구조", { left: 194, top: 562, width: 980, height: 22 }, {
    fontSize: 19, bold: true,
  });
  addFooter(slide, "Multi-agent architecture");
}

function slide6() {
  const slide = slideBase();
  addTitle(slide, 6, "대시보드와 사용자 흐름", "메일 왕복이 아니라 한 화면에서 목록 선별, 브리프 확인, 1차 판단까지 연결한다.");
  addTakeaway(slide, "재무관리 담당자는 목록에서 먼저 볼 건을 고르고, 우측 브리프에서 바로 검토 메모와 1차 판단을 남긴다.");

  addRect(slide, { left: 72, top: 256, width: 1136, height: 350 }, c.white, c.line, 1);
  const lanes = [
    { x: 92, w: 218, title: "1. Filter", label: "AI 분석 결과 / 신뢰도", color: c.blue },
    { x: 338, w: 372, title: "2. List", label: "신청건 목록 / 업무 흐름", color: c.teal },
    { x: 738, w: 450, title: "3. Brief", label: "협업 브리프 / 1차 판단", color: c.purple },
  ];
  lanes.forEach((lane) => {
    addRect(slide, { left: lane.x, top: 278, width: lane.w, height: 306 }, "#fbfcff", c.line, 1);
    addText(slide, lane.title, { left: lane.x + 18, top: 296, width: 100, height: 18 }, {
      fontSize: 14, color: lane.color, bold: true,
    });
    addText(slide, lane.label, { left: lane.x + 18, top: 324, width: lane.w - 36, height: 28 }, {
      fontSize: 24, bold: true,
    });
  });
  addBullets(slide, [
    "전체 / 승인 / 감액 / 증액 / 반려 / 근거보완",
    "높음 / 중간 / 낮음",
    "먼저 볼 건 우선 선별",
  ], 110, 380, 176, 15, 48);
  addBullets(slide, [
    "학습데이터 110건 로드",
    "업로드 후 AI 분석 일괄 실행",
    "상태와 결과가 목록에 반영",
    "업무유형 / AI 결과 / 신뢰도 확인",
  ], 356, 380, 320, 15, 44);
  addBullets(slide, [
    "AI 분석결과 / AI 신뢰도 / 근거",
    "AI 종합 코멘트 / 현업 보완요청",
    "재무관리 검토 메모",
    "재무관리 1차 검토 완료",
  ], 756, 380, 380, 15, 44);
  addRect(slide, { left: 754, top: 514, width: 404, height: 44 }, c.tealSoft, c.tealSoft, 0);
  addText(slide, "브리프 안에서 바로 1차 판단까지 닫힌다", { left: 774, top: 526, width: 364, height: 20 }, {
    fontSize: 17, bold: true, color: c.teal,
  });
  addFooter(slide, "Dashboard operating view");
}

function slide7() {
  const slide = slideBase();
  addTitle(slide, 7, "라이브 데모 시나리오", "실제 발표에서는 정상 케이스 1건과 특이 케이스 1건을 비교해 보여준다.");
  addTakeaway(slide, "데모의 핵심은 AI 분석이 실제 검토 행동으로 이어지는지, 그리고 정상/특이 케이스가 명확히 구분되는지 보여주는 것이다.");

  addRect(slide, { left: 72, top: 252, width: 628, height: 352 }, c.white, c.line, 1);
  addText(slide, "Demo path", { left: 96, top: 278, width: 120, height: 18 }, { fontSize: 13, color: c.blue, bold: true });
  const steps = [
    "학습데이터 110건이 로드된 대시보드 확인",
    "현업 비용신청 파일 입력",
    "AI 분석 일괄 실행",
    "정상 케이스 1건 브리프 확인",
    "특이 케이스 1건 브리프 확인",
    "재무관리 1차 검토 완료",
  ];
  steps.forEach((step, idx) => {
    const y = 316 + idx * 42;
    addText(slide, `${idx + 1}`, { left: 98, top: y, width: 20, height: 18 }, { fontSize: 16, bold: true, color: c.blue });
    addRect(slide, { left: 126, top: y - 4, width: 540, height: 28 }, idx === 2 || idx === 5 ? c.blueSoft : c.panel, idx === 2 || idx === 5 ? c.blueSoft : c.panel, 0);
    addText(slide, step, { left: 142, top: y + 2, width: 504, height: 18 }, { fontSize: 16, bold: idx === 2 || idx === 5 });
  });

  addRect(slide, { left: 736, top: 252, width: 472, height: 164 }, c.tealSoft, c.tealSoft, 0);
  addText(slide, "정상 케이스", { left: 762, top: 278, width: 120, height: 20 }, { fontSize: 22, bold: true, color: c.teal });
  addBullets(slide, [
    "AI 분석결과: 승인",
    "AI 신뢰도: 높음",
    "불필요한 보완질문 없음",
  ], 762, 320, 400, 17, 34, c.ink2);

  addRect(slide, { left: 736, top: 440, width: 472, height: 164 }, c.redSoft, c.redSoft, 0);
  addText(slide, "특이 케이스", { left: 762, top: 466, width: 120, height: 20 }, { fontSize: 22, bold: true, color: c.red });
  addBullets(slide, [
    "AI 분석결과: 감액 또는 근거보완필요",
    "AI 신뢰도: 중간/낮음",
    "증가율 초과 또는 산출근거 부족 확인",
  ], 762, 508, 400, 17, 34, c.ink2);
  addFooter(slide, "Live demo path");
}

function slide8() {
  const slide = slideBase();
  addTitle(slide, 8, "실무 적용 가치", "전체 자동화보다 검토 병목 구간을 먼저 줄이는 것이 현실적인 적용 전략이다.");
  addTakeaway(slide, "업무 전체 자동화보다, 먼저 볼 건을 고르고 질문을 잘 만드는 자동화가 더 빠르게 실무 가치를 만든다.");

  addRect(slide, { left: 72, top: 252, width: 540, height: 350 }, c.white, c.line, 1);
  addText(slide, "Before", { left: 96, top: 280, width: 100, height: 22 }, { fontSize: 26, bold: true, color: c.red });
  addBullets(slide, [
    "담당자가 모든 신청건을 처음부터 다시 읽음",
    "특이건 선별과 질문 설계를 수작업으로 반복",
    "메일/문서 왕복으로 답변 대기와 재검토 발생",
    "검토 품질이 담당자 경험에 크게 의존",
  ], 96, 338, 450, 18, 58, c.body);

  addRect(slide, { left: 668, top: 252, width: 540, height: 350 }, "#fbfcff", c.line, 1);
  addText(slide, "After", { left: 692, top: 280, width: 100, height: 22 }, { fontSize: 26, bold: true, color: c.teal });
  addBullets(slide, [
    "AI가 먼저 볼 건을 선별하고 우선순위를 정리",
    "기존/신규별 다른 검토 프레임을 일관되게 적용",
    "브리프에서 질문·근거·메모를 한 번에 확인",
    "재무관리 1차 판단 기록이 구조화됨",
  ], 692, 338, 450, 18, 58, c.body);
  addFooter(slide, "Business value");
}

function slide9() {
  const slide = slideBase();
  addTitle(slide, 9, "검증과 안전장치", "실무에 쓰기 위해서는 정확도뿐 아니라 재현성과 사람 승인 경계가 분명해야 한다.");
  addTakeaway(slide, "대표 검증셋 기준 재현성과 질문 품질은 통과했지만, 엣지 입력 해석은 추가 보정이 필요하다.");

  addRect(slide, { left: 72, top: 252, width: 572, height: 344 }, c.white, c.line, 1);
  addText(slide, "Validation scorecard", { left: 96, top: 278, width: 180, height: 18 }, { fontSize: 13, color: c.blue, bold: true });
  const rows = [
    ["실시간 API 재검증", "15 / 15 = 100.0%", c.teal],
    ["신뢰도 정책 일치", "15 / 15 = 100.0%", c.teal],
    ["승인건 질문 누수", "0건", c.teal],
    ["일반형 질문 누수", "0건", c.teal],
    ["엣지셋 통과율", "2 / 5 = 40.0%", c.red],
  ];
  rows.forEach((row, idx) => {
    const y = 320 + idx * 50;
    addRect(slide, { left: 96, top: y, width: 524, height: 34 }, idx === 4 ? c.redSoft : c.panel, idx === 4 ? c.redSoft : c.panel, 0);
    addText(slide, row[0], { left: 112, top: y + 8, width: 260, height: 18 }, { fontSize: 16, bold: true });
    addText(slide, row[1], { left: 390, top: y + 8, width: 210, height: 18 }, { fontSize: 16, bold: true, color: row[2], align: "right" });
  });

  addRect(slide, { left: 676, top: 252, width: 532, height: 344 }, "#fbfcff", c.line, 1);
  addText(slide, "Safety principles", { left: 700, top: 278, width: 160, height: 18 }, { fontSize: 13, color: c.purple, bold: true });
  addBullets(slide, [
    "최종 승인/감액/증액/반려를 자동 확정하지 않음",
    "메인 LLM 결과를 verifier가 다시 확인",
    "같은 입력은 캐시 재사용으로 결과 안정화",
    "질문 검수 에이전트가 중복 질문 제거",
    "LLM 실패 시 baseline signal 기반 fallback 가능",
  ], 700, 320, 450, 17, 52, c.body);
  addFooter(slide, "Validation / guardrails");
}

function slide10() {
  const slide = slideBase();
  addTitle(slide, 10, "한계와 다음 단계", "완성형 자동화가 아니라, 가장 병목인 검토 준비 구간을 먼저 줄이는 MVP다.");
  addTakeaway(slide, "이 프로토타입의 가치는 ‘모든 것을 다 했다’가 아니라 ‘가장 병목인 구간을 실제로 줄인다’는 데 있다.");

  const cols = [
    ["Now", "지금 구현한 것", ["학습데이터 110건 로드", "업로드형 AI 분석", "협업 브리프 생성", "재무관리 1차 검토 완료"], c.teal],
    ["Next", "아직 안 만든 것", ["ERP/회계 시스템 연동", "메일/알림 자동 발송", "첨부 원문 고도화 파싱", "부서별 정책 학습 고도화"], c.amber],
    ["Later", "다음 단계", ["엣지셋 해석 규칙 보정", "실제 업로드 시연 안정화", "대표 데모 케이스 고정", "실무 피드백 기반 질문 정제"], c.blue],
  ];
  cols.forEach((col, idx) => {
    const x = 72 + idx * 380;
    addRect(slide, { left: x, top: 256, width: 344, height: 326 }, c.white, c.line, 1);
    addText(slide, col[0], { left: x + 24, top: 280, width: 70, height: 20 }, { fontSize: 15, bold: true, color: col[3] });
    addText(slide, col[1], { left: x + 24, top: 314, width: 240, height: 26 }, { fontSize: 24, bold: true });
    addBullets(slide, col[2], x + 24, 366, 280, 16, 46, c.body);
  });
  addRect(slide, { left: 72, top: 620, width: 1136, height: 52 }, c.dark, c.dark, 0);
  addText(slide, "Conclusion", { left: 96, top: 636, width: 90, height: 16 }, { fontSize: 12, color: "#93c5fd", bold: true });
  addText(slide, "AI는 비용검토를 대신하지 않지만, 재무관리 담당자의 검토 병목은 실질적으로 줄일 수 있다.", { left: 202, top: 632, width: 960, height: 22 }, {
    fontSize: 22, bold: true, color: c.white,
  });
  addFooter(slide, "Roadmap / close");
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await ensureDirs();

  const sourceNotes = [
    "Main sources",
    "- expense_planning_all_in_one.md",
    "- README.md",
    "- docs/architecture.md",
    "- tests/test_cases.md",
    "",
    "Design intent",
    "- consulting-style, executive storyline",
    "- stronger hierarchy, lower color count, sharper layouts",
    "- preserve content while upgrading presentation quality",
  ].join("\n");

  const slidePlan = [
    "Deck structure",
    "1. Cover",
    "2. Why now",
    "3. As-Is workflow",
    "4. To-Be operating model",
    "5. Multi-agent architecture",
    "6. Dashboard and user flow",
    "7. Live demo path",
    "8. Business value",
    "9. Validation and guardrails",
    "10. Limits and next steps",
  ].join("\n");

  await fs.mkdir(tmpDir, { recursive: true });
  await fs.writeFile(path.join(tmpDir, "source-notes.txt"), sourceNotes, "utf8");
  await fs.writeFile(path.join(tmpDir, "slide-plan.txt"), slidePlan, "utf8");

  slide1();
  slide2();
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
  }
  const montage = await deck.export({ format: "webp", montage: true, scale: 1 });
  await writeBlob(path.join(previewDir, "deck-montage.webp"), montage);
  await fs.writeFile(
    path.join(qaDir, "visual-qa.txt"),
    [
      "QA checks",
      "- headline hierarchy strong enough for presentation distance",
      "- no text clipping",
      "- consulting-style restraint preserved",
      "- content fidelity retained from source docs",
    ].join("\n"),
    "utf8"
  );

  const pptx = await PresentationFile.exportPptx(deck);
  await pptx.save(finalPptx);
  console.log(finalPptx);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
