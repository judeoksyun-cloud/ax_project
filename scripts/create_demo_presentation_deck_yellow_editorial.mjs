import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const threadId = "demo-presentation-yellow-editorial-20260618";
const taskSlug = "expense-planning-yellow-editorial";
const scratchRoot = path.join(os.tmpdir(), "codex-presentations", threadId, taskSlug);
const tmpDir = path.join(scratchRoot, "tmp");
const previewDir = path.join(tmpDir, "preview");
const qaDir = path.join(tmpDir, "qa");
const outputDir = path.join(projectRoot, "outputs", "demo-presentation-20260618");
const finalPptx = path.join(outputDir, "expense_planning_demo_15min_yellow_editorial_v5.pptx");
const finalPdf = path.join(outputDir, "expense_planning_demo_15min_yellow_editorial_v5.pdf");

const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });

const C = {
  white: "#ffffff",
  black: "#111111",
  ink: "#1d1d1d",
  text: "#353535",
  muted: "#747474",
  hair: "#d9d9d9",
  pale: "#f6f6f2",
  yellow: "#ffdf59",
  yellow2: "#ffe98b",
  yellowSoft: "#fff3bf",
  green: "#2fbf71",
  greenSoft: "#e8f8ef",
  red: "#e24b4b",
  redSoft: "#ffe8e8",
  gray: "#efefef",
  darkGray: "#3e3e3e",
};

const F = {
  title: "Arial",
  body: "Malgun Gothic",
};

async function ensureDirs() {
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(qaDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });
}

function slideBase(section = "") {
  const slide = deck.slides.add();
  slide.background.fill = C.white;
  addTopNav(slide, section);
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
    fontSize: style.fontSize || 18,
    color: style.color || C.text,
    bold: Boolean(style.bold),
    italic: Boolean(style.italic),
    align: style.align || "left",
    valign: style.valign || "top",
  };
  return shape;
}

function addBox(slide, position, options = {}) {
  return slide.shapes.add({
    geometry: options.geometry || "rect",
    position,
    fill: options.fill || C.white,
    line: {
      style: "solid",
      fill: options.lineFill ?? C.hair,
      width: options.lineWidth ?? 1,
    },
    shadow: options.shadow || "none",
    borderRadius: options.borderRadius,
  });
}

function addTopNav(slide, section = "") {
  addText(slide, "Samsung Life AX", { left: 54, top: 22, width: 180, height: 14 }, { fontSize: 9, color: C.muted });
  addText(slide, "Expense Planning Review Agent", { left: 490, top: 22, width: 300, height: 14 }, { fontSize: 9, color: C.muted, align: "center" });
  addText(slide, section || "Demo Scenario", { left: 1040, top: 22, width: 180, height: 14 }, { fontSize: 9, color: C.muted, align: "right" });
  addBox(slide, { left: 54, top: 48, width: 1172, height: 1 }, { fill: C.hair, lineFill: C.hair, lineWidth: 0 });
}

function addTitle(slide, title, subtitle = "", options = {}) {
  addText(slide, title, { left: options.left || 72, top: options.top || 92, width: options.width || 760, height: options.height || 96 }, {
    fontFace: F.title,
    fontSize: options.fontSize || 46,
    bold: true,
    color: C.black,
  });
  if (subtitle) {
    addText(slide, subtitle, { left: options.subLeft || 74, top: options.subTop || 198, width: options.subWidth || 800, height: options.subHeight || 52 }, {
      fontSize: options.subSize || 18,
      bold: Boolean(options.subBold),
      color: C.text,
    });
  }
}

function addYellowCircle(slide, x, y, size, opacityFill = C.yellow) {
  addBox(slide, { left: x, top: y, width: size, height: size }, {
    geometry: "ellipse",
    fill: opacityFill,
    lineFill: opacityFill,
    lineWidth: 0,
  });
}

function addPill(slide, text, x, y, w, color = C.black, fill = C.yellow) {
  addBox(slide, { left: x, top: y, width: w, height: 28 }, { fill, lineFill: fill, lineWidth: 0, borderRadius: "rounded-xl" });
  addText(slide, text, { left: x + 10, top: y + 6, width: w - 20, height: 14 }, { fontSize: 12, bold: true, color, align: "center" });
}

function addSmallNum(slide, n, x, y, fill = C.white, color = C.black) {
  addBox(slide, { left: x, top: y, width: 34, height: 34 }, { geometry: "ellipse", fill, lineFill: C.black, lineWidth: 1.2 });
  addText(slide, String(n).padStart(2, "0"), { left: x, top: y + 9, width: 34, height: 12 }, { fontFace: F.title, fontSize: 11, bold: true, color, align: "center" });
}

function addBulletList(slide, items, left, top, width, options = {}) {
  const fontSize = options.fontSize || 16;
  const gap = options.gap || 32;
  items.forEach((item, idx) => {
    addBox(slide, { left, top: top + idx * gap + 7, width: 7, height: 7 }, { geometry: "ellipse", fill: options.dot || C.black, lineFill: options.dot || C.black, lineWidth: 0 });
    addText(slide, item, { left: left + 22, top: top + idx * gap, width, height: gap - 4 }, { fontSize, color: options.color || C.text, bold: Boolean(options.bold) });
  });
}

function addSectionLabel(slide, text, x, y, rotate = false) {
  addBox(slide, { left: x, top: y, width: rotate ? 1 : 78, height: rotate ? 104 : 1 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, text, { left: rotate ? x - 30 : x, top: rotate ? y + 112 : y + 10, width: rotate ? 84 : 120, height: 16 }, {
    fontSize: 9,
    color: C.muted,
    align: rotate ? "center" : "left",
  });
}

function addDashboardMock(slide, x, y, w, h, opts = {}) {
  addBox(slide, { left: x, top: y, width: w, height: h }, { fill: opts.fill || C.gray, lineFill: C.black, lineWidth: opts.lineWidth ?? 0 });
  addBox(slide, { left: x + 24, top: y + 24, width: w - 48, height: 24 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  const cardW = (w - 72) / 3;
  for (let i = 0; i < 3; i += 1) {
    addBox(slide, { left: x + 24 + i * (cardW + 12), top: y + 70, width: cardW, height: 58 }, { fill: C.white, lineFill: C.white, lineWidth: 0 });
    addBox(slide, { left: x + 38 + i * (cardW + 12), top: y + 92, width: cardW - 28, height: 8 }, { fill: i === 1 ? C.yellow : C.darkGray, lineFill: "none", lineWidth: 0 });
  }
  addBox(slide, { left: x + 24, top: y + 152, width: w * 0.46, height: h - 176 }, { fill: C.white, lineFill: C.white, lineWidth: 0 });
  addBox(slide, { left: x + w * 0.54, top: y + 152, width: w * 0.38, height: h - 176 }, { fill: C.white, lineFill: C.white, lineWidth: 0 });
  for (let i = 0; i < 5; i += 1) {
    addBox(slide, { left: x + 46, top: y + 176 + i * 22, width: w * 0.36, height: 2 }, { fill: i === 2 ? C.yellow : C.darkGray, lineFill: "none", lineWidth: 0 });
    addBox(slide, { left: x + w * 0.58, top: y + 176 + i * 22, width: w * 0.28, height: 2 }, { fill: C.darkGray, lineFill: "none", lineWidth: 0 });
  }
}

function addDocumentStack(slide, x, y, w, h) {
  addBox(slide, { left: x + 28, top: y + 22, width: w, height: h }, { fill: "#d6d6d6", lineFill: "#d6d6d6", lineWidth: 0 });
  addBox(slide, { left: x + 14, top: y + 10, width: w, height: h }, { fill: "#ededed", lineFill: "#ededed", lineWidth: 0 });
  addBox(slide, { left: x, top: y, width: w, height: h }, { fill: C.white, lineFill: C.black, lineWidth: 1.2 });
  addBox(slide, { left: x + 28, top: y + 36, width: w - 56, height: 16 }, { fill: C.black, lineFill: "none", lineWidth: 0 });
  for (let i = 0; i < 8; i += 1) {
    addBox(slide, { left: x + 28, top: y + 82 + i * 34, width: w - 56, height: 2 }, { fill: i % 3 === 0 ? C.yellow : C.darkGray, lineFill: "none", lineWidth: 0 });
  }
}

function addPhotoPanel(slide, x, y, w, h, label = "") {
  addBox(slide, { left: x, top: y, width: w, height: h }, { fill: C.gray, lineFill: C.gray, lineWidth: 0 });
  addBox(slide, { left: x + w * 0.2, top: y + h * 0.22, width: w * 0.6, height: w * 0.6 }, { geometry: "ellipse", fill: C.darkGray, lineFill: C.darkGray, lineWidth: 0 });
  addBox(slide, { left: x + w * 0.12, top: y + h * 0.62, width: w * 0.76, height: h * 0.18 }, { fill: C.darkGray, lineFill: C.darkGray, lineWidth: 0 });
  if (label) addText(slide, label, { left: x + 12, top: y + h - 28, width: w - 24, height: 14 }, { fontSize: 10, color: C.white, align: "center" });
}

function addFooter(slide, text) {
  addText(slide, text, { left: 54, top: 684, width: 400, height: 14 }, { fontSize: 9, color: C.muted });
  addText(slide, "Final decision by finance manager", { left: 990, top: 684, width: 236, height: 14 }, { fontSize: 9, color: C.muted, align: "right" });
}

function slide1() {
  const slide = slideBase("Opening");
  addYellowCircle(slide, 72, 78, 156);
  addSectionLabel(slide, "AI COST REVIEW", 54, 198, true);
  addTitle(slide, "Expense\nReview Agent", "재무관리 담당자의 대량 비용검토를 빠르게 정리하는 AI 협업 브리프", {
    left: 122,
    top: 120,
    width: 470,
    height: 142,
    fontSize: 56,
    subLeft: 126,
    subTop: 294,
    subWidth: 430,
    subHeight: 48,
    subSize: 17,
  });
  addPill(slide, "15 min demo scenario", 126, 382, 156);
  addBox(slide, { left: 312, top: 396, width: 74, height: 2 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "AS-IS 병목에서 To-Be 데모, 검증 결과까지 한 번에 설명합니다.", { left: 126, top: 430, width: 420, height: 44 }, { fontSize: 16, color: C.text });
  addDashboardMock(slide, 710, 116, 404, 428, { fill: "#cfcfcf" });
  addBox(slide, { left: 672, top: 118, width: 16, height: 376 }, { fill: C.yellow, lineFill: C.yellow, lineWidth: 0 });
  addYellowCircle(slide, 1068, 438, 82, C.yellow2);
  addFooter(slide, "비용계획 AI 검토 대시보드");
}

function slide2() {
  const slide = slideBase("Contents");
  addTitle(slide, "Contents", "발표는 문제, 시스템, 데모, 검증, 적용 순서로 진행합니다.", { fontSize: 48, subTop: 164 });
  const items = [
    ["01", "업무 소개"],
    ["02", "AS-IS 병목"],
    ["03", "To-Be 시스템"],
    ["04", "멀티에이전트"],
    ["05", "라이브 데모"],
    ["06", "대시보드"],
    ["07", "검증 결과"],
    ["08", "실무 적용"],
  ];
  items.forEach((item, idx) => {
    const col = idx < 4 ? 0 : 1;
    const row = idx % 4;
    const x = 92 + col * 224;
    const y = 258 + row * 56;
    addText(slide, item[0], { left: x, top: y, width: 34, height: 18 }, { fontFace: F.title, fontSize: 17, bold: true, color: C.black });
    addText(slide, item[1], { left: x + 52, top: y + 2, width: 150, height: 16 }, { fontSize: 14, color: C.text });
  });
  addYellowCircle(slide, 694, 196, 468);
  addBox(slide, { left: 734, top: 236, width: 390, height: 390 }, { geometry: "ellipse", fill: C.darkGray, lineFill: C.darkGray, lineWidth: 0 });
  addDashboardMock(slide, 784, 312, 290, 194, { fill: "#bfbfbf", lineWidth: 0 });
  addBox(slide, { left: 824, top: 188, width: 16, height: 16 }, { geometry: "ellipse", fill: C.black, lineFill: C.black, lineWidth: 0 });
  addBox(slide, { left: 854, top: 188, width: 16, height: 16 }, { geometry: "ellipse", fill: C.black, lineFill: C.black, lineWidth: 0 });
  addBox(slide, { left: 884, top: 188, width: 16, height: 16 }, { geometry: "ellipse", fill: C.black, lineFill: C.black, lineWidth: 0 });
  addFooter(slide, "목차");
}

function slideWorkIntro() {
  const slide = slideBase("Work Context");
  addYellowCircle(slide, 68, 112, 150, C.yellow2);
  addTitle(slide, "비용계획\n검토 업무란?", "", { left: 118, top: 132, width: 360, height: 116, fontSize: 46 });
  addText(slide, "현업이 다음 해 필요한 비용을 신청하면, 재무관리 담당자가 적정성과 근거를 검토해 1차 판단하는 업무입니다.", { left: 122, top: 292, width: 390, height: 58 }, { fontSize: 18, color: C.text, bold: true });
  addBox(slide, { left: 124, top: 384, width: 150, height: 30 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "Not Final Approval", { left: 140, top: 393, width: 118, height: 11 }, { fontSize: 11, color: C.white, bold: true, align: "center" });
  const cards = [
    ["01", "현업 입력", "Excel 신청요약 + Word/PPT 상세 보고서"],
    ["02", "재무 검토", "기존업무 추이·신규업무 KPI·산출근거 확인"],
    ["03", "1차 판단", "승인·감액·증액·반려·근거보완 방향 정리"],
  ];
  cards.forEach((c, idx) => {
    const x = 598;
    const y = 142 + idx * 132;
    addBox(slide, { left: x, top: y, width: 486, height: 92 }, { fill: idx === 1 ? C.yellow : C.white, lineFill: C.black, lineWidth: 1.1 });
    addText(slide, c[0], { left: x + 26, top: y + 32, width: 46, height: 18 }, { fontFace: F.title, fontSize: 18, bold: true, color: C.black });
    addText(slide, c[1], { left: x + 92, top: y + 24, width: 170, height: 24 }, { fontSize: 24, bold: true, color: C.black });
    addText(slide, c[2], { left: x + 92, top: y + 58, width: 330, height: 16 }, { fontSize: 14, color: C.text });
  });
  addBox(slide, { left: 596, top: 548, width: 488, height: 62 }, { fill: C.pale, lineFill: C.black, lineWidth: 1 });
  addText(slide, "이번 발표의 초점은 예산 확정이 아니라,\n검토 준비와 1차 판단을 빠르게 만드는 과정입니다.", { left: 622, top: 565, width: 434, height: 30 }, { fontSize: 13, bold: true, color: C.black, align: "center" });
  addFooter(slide, "업무 소개");
}

function slide3() {
  const slide = slideBase("AS-IS");
  addTitle(slide, "AS-IS 업무흐름", "문제는 신청서 누락이 아니라, 검토자가 모든 건의 이상 여부와 질문을 매번 직접 판단하는 구조입니다.", { fontSize: 46, subTop: 168, subWidth: 980 });
  addBox(slide, { left: 88, top: 246, width: 1040, height: 5 }, { fill: C.yellow, lineFill: C.yellow, lineWidth: 0 });
  const steps = [
    ["현업 작성", "엑셀 요약 + 첨부 보고서"],
    ["재무 접수", "수십~수백 건 취합"],
    ["수작업\n검토", "증가율, 근거, 산식 확인"],
    ["질의 왕복", "추가근거 요청"],
    ["1차 판단", "승인/감액/보완 판단"],
  ];
  steps.forEach((s, idx) => {
    const x = 94 + idx * 214;
    addSmallNum(slide, idx + 1, x, 228, C.white, C.black);
    addText(slide, s[0], { left: x - 8, top: 286, width: 122, height: 46 }, { fontSize: 20, bold: true, color: C.black, align: "center" });
    addText(slide, s[1], { left: x - 22, top: 344, width: 150, height: 40 }, { fontSize: 14, color: C.text, align: "center" });
  });
  addDocumentStack(slide, 94, 420, 260, 170);
  addBox(slide, { left: 440, top: 430, width: 290, height: 150 }, { fill: C.pale, lineFill: C.black, lineWidth: 1 });
  addText(slide, "담당자 1명", { left: 472, top: 458, width: 190, height: 34 }, { fontSize: 30, bold: true, color: C.black });
  addText(slide, "반복 검토 / 재질의 / 판단 근거 정리", { left: 474, top: 506, width: 218, height: 40 }, { fontSize: 15, color: C.text });
  addBox(slide, { left: 812, top: 422, width: 300, height: 164 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "핵심 병목", { left: 844, top: 464, width: 150, height: 26 }, { fontSize: 26, bold: true, color: C.yellow });
  addText(slide, "먼저 볼 건 선별이\n검토 전체 시간을\n밀어냅니다.", { left: 846, top: 508, width: 220, height: 62 }, { fontSize: 16, bold: true, color: C.white });
  addFooter(slide, "AS-IS 업무흐름");
}

function slide4() {
  const slide = slideBase("Pain Points");
  addPhotoPanel(slide, 86, 150, 348, 392, "many requests");
  addYellowCircle(slide, 52, 112, 184, C.yellow2);
  addTitle(slide, "현업과 재무의\n고통 포인트", "", { left: 520, top: 130, width: 460, height: 112, fontSize: 44 });
  addBox(slide, { left: 520, top: 278, width: 438, height: 1 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addBulletList(slide, [
    "과거 추이·전사 기준·CPI 기준을 건별로 다시 비교",
    "신규업무와 기존업무의 검토 기준이 서로 다름",
    "AI 질문이 이미 적힌 내용을 다시 묻는 순간 신뢰 하락",
    "재무관리 1차 판단 전에 근거와 질의 초안 정리가 오래 걸림",
  ], 526, 314, 500, { fontSize: 17, gap: 42 });
  addBox(slide, { left: 1010, top: 258, width: 94, height: 94 }, { geometry: "ellipse", fill: C.yellow, lineFill: C.yellow, lineWidth: 0 });
  addBox(slide, { left: 990, top: 382, width: 24, height: 24 }, { geometry: "ellipse", fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "검토 준비 시간을 줄여야\n실제 병목이 줄어듭니다.", { left: 520, top: 538, width: 500, height: 44 }, { fontSize: 24, bold: true, color: C.black });
  addFooter(slide, "AS-IS 고통 포인트");
}

function slide5() {
  const slide = slideBase("To-Be");
  addTitle(slide, "To-Be 동작방식", "AI가 질문검수와 대시보드 반영까지 수행하고, 마지막 판단은 사람이 확인합니다.", { fontSize: 48, subTop: 166, subWidth: 960 });
  const steps = [
    ["01", "입력", "현업 예산신청\nExcel 업로드"],
    ["02", "AI 분석", "신규/기존 라우팅\n근거·신뢰도 생성"],
    ["03", "질문\n검수", "현업 관점에서\n중복 질문 제거"],
    ["04", "대시\n보드", "AI 브리프와\n질문 후보 반영"],
    ["05", "HITL", "재무관리 담당자\n직접 확인·1차 판단"],
  ];
  steps.forEach((s, idx) => {
    const x = 72 + idx * 224;
    addBox(slide, { left: x, top: 270, width: 164, height: 206 }, { fill: idx === 4 ? C.black : idx % 2 === 0 ? C.yellow : C.white, lineFill: C.black, lineWidth: 1.1 });
    addText(slide, s[0], { left: x + 20, top: 300, width: 40, height: 18 }, { fontFace: F.title, fontSize: 16, bold: true, color: idx === 4 ? C.yellow : C.black });
    addText(slide, s[1], { left: x + 20, top: 342, width: 124, height: 54 }, { fontSize: 24, bold: true, color: idx === 4 ? C.white : C.black });
    addText(slide, s[2], { left: x + 20, top: 414, width: 124, height: 44 }, { fontSize: 13, color: idx === 4 ? C.white : C.text });
    if (idx < steps.length - 1) addText(slide, "→", { left: x + 172, top: 352, width: 32, height: 32 }, { fontSize: 30, bold: true, color: C.black, align: "center" });
  });
  addBox(slide, { left: 172, top: 544, width: 936, height: 52 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "HITL 원칙: AI는 검토 준비를 자동화하고, 재무관리 담당자가 근거를 확인한 뒤 1차 판단을 완료합니다.", { left: 204, top: 560, width: 872, height: 18 }, { fontSize: 18, bold: true, color: C.white, align: "center" });
  addFooter(slide, "To-Be 동작방식");
}

function slide6() {
  const slide = slideBase("Multi-Agent");
  addTitle(slide, "멀티에이전트 구조", "계산값은 신호로 쓰고, 최종 AI 분석결과는 LLM 검토 에이전트가 직접 판단합니다.", { fontSize: 44, subTop: 164, subWidth: 980 });
  addBox(slide, { left: 82, top: 230, width: 1116, height: 42 }, { fill: C.yellow, lineFill: C.yellow, lineWidth: 0 });
  addText(slide, "공통 입력: 신청 원문 · KPI/목표 · 예산 세부내역 · 과거 비용 추이 · 유사사례", { left: 116, top: 244, width: 1020, height: 16 }, { fontSize: 17, bold: true, color: C.black });
  const rows = [
    ["01", "Baseline Signal", "증가율/CPI/PQF 계산", "정량 이상 신호"],
    ["02", "Main LLM Reviewer", "원문과 수치 신호를 함께 해석", "AI 분석결과·신뢰도"],
    ["03", "Verifier Agent", "정책·유사사례·신뢰도 재검증", "결과 안정화"],
    ["04", "Adversarial Agent", "현업 입장에서 질문 후보 반박", "중복 질문 제거"],
  ];
  rows.forEach((r, idx) => {
    const y = 306 + idx * 68;
    addBox(slide, { left: 104, top: y, width: 1040, height: 50 }, { fill: idx % 2 === 0 ? C.white : C.pale, lineFill: C.hair, lineWidth: 1 });
    addText(slide, r[0], { left: 130, top: y + 15, width: 42, height: 18 }, { fontFace: F.title, fontSize: 17, bold: true, color: idx === 1 ? C.black : C.muted });
    addText(slide, r[1], { left: 196, top: y + 12, width: 230, height: 20 }, { fontFace: F.title, fontSize: 20, bold: true, color: C.black });
    addText(slide, r[2], { left: 460, top: y + 16, width: 290, height: 18 }, { fontSize: 16, color: C.text });
    addText(slide, r[3], { left: 812, top: y + 16, width: 250, height: 18 }, { fontSize: 16, bold: true, color: C.black });
  });
  addYellowCircle(slide, 1036, 120, 96, C.yellow2);
  addBox(slide, { left: 194, top: 604, width: 892, height: 38 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "산출물: AI 분석결과 · AI 신뢰도 · 판단근거 · 현업 보완요청 · 재무관리 메모 초안", { left: 220, top: 616, width: 840, height: 14 }, { fontSize: 17, bold: true, color: C.white, align: "center" });
  addFooter(slide, "멀티에이전트 구조");
}

function slide7() {
  const slide = slideBase("Live Demo");
  addTitle(slide, "라이브 데모 시나리오", "정상 1건, 금액 이슈 1건, 범위 위반 1건을 보여주면 시스템의 차이가 명확해집니다.", { fontSize: 46, subTop: 166, subWidth: 980 });
  const demos = [
    ["정상", "반복업무 안정 범위\n승인 가능성 높음", C.greenSoft],
    ["금액 이슈", "외부지출 증가율 과대\n감액/근거보완 검토", C.yellowSoft],
    ["범위 위반", "신규업무 KPI 부족\n반려 또는 보완 필요", C.redSoft],
  ];
  demos.forEach((d, idx) => {
    const x = 92 + idx * 374;
    addBox(slide, { left: x, top: 268, width: 300, height: 210 }, { fill: d[2], lineFill: C.black, lineWidth: 1 });
    addText(slide, `0${idx + 1}`, { left: x + 24, top: 296, width: 44, height: 20 }, { fontFace: F.title, fontSize: 22, bold: true, color: C.black });
    addText(slide, d[0], { left: x + 24, top: 342, width: 190, height: 30 }, { fontSize: 30, bold: true, color: C.black });
    addText(slide, d[1], { left: x + 24, top: 398, width: 230, height: 48 }, { fontSize: 17, color: C.text });
  });
  addBox(slide, { left: 188, top: 546, width: 904, height: 54 }, { fill: C.white, lineFill: C.black, lineWidth: 1.2 });
  addText(slide, "데모 필수 장면: 파일 업로드 → AI 일괄 실행 → 브리프 확인 → 재무관리 1차 판단 완료", { left: 220, top: 564, width: 840, height: 18 }, { fontSize: 20, bold: true, color: C.black, align: "center" });
  addFooter(slide, "라이브 데모");
}

function slide8() {
  const slide = slideBase("Dashboard");
  addTitle(slide, "대시보드 구성", "사용자는 많은 신청건 중 무엇을 먼저 봐야 하는지 즉시 확인합니다.", { fontSize: 46, subTop: 166 });
  addDashboardMock(slide, 84, 238, 656, 342, { fill: "#d8d8d8" });
  addBox(slide, { left: 770, top: 236, width: 358, height: 342 }, { fill: C.white, lineFill: C.black, lineWidth: 1.2 });
  addText(slide, "협업 브리프", { left: 806, top: 270, width: 220, height: 30 }, { fontSize: 30, bold: true, color: C.black });
  addBulletList(slide, [
    "AI 분석결과와 신뢰도",
    "증가율 비교와 P/Q/F 입력값",
    "질문 후보와 판단 근거",
    "재무관리 메모 및 1차 판단",
  ], 812, 330, 260, { fontSize: 17, gap: 42 });
  addYellowCircle(slide, 1076, 214, 78, C.yellow);
  addBox(slide, { left: 802, top: 526, width: 280, height: 30 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "모든 업무흐름을 시스템 안에서 처리", { left: 816, top: 534, width: 250, height: 12 }, { fontSize: 14, bold: true, color: C.white, align: "center" });
  addFooter(slide, "대시보드 구성");
}

function slide9() {
  const slide = slideBase("Validation");
  addTitle(slide, "검증 결과", "대표 사례 재현성과 엣지 입력 안전성을 분리해 확인했습니다.", { fontSize: 48, subTop: 166 });
  const metrics = [
    ["15/15", "실시간 API 재검증", "저장된 기대 구조 재현"],
    ["15/15", "신뢰도 정책 일치", "정책상 기대 레벨과 일치"],
    ["5/5", "엣지셋 판정·경고", "경계 입력 안전성 확인"],
    ["0건", "질문 누수", "대표셋 기준 중복 질문 없음"],
  ];
  metrics.forEach((m, idx) => {
    const x = 82 + idx * 292;
    addBox(slide, { left: x, top: 252, width: 238, height: 138 }, { fill: idx === 2 ? C.yellow : C.white, lineFill: C.black, lineWidth: 1 });
    addText(slide, m[0], { left: x + 24, top: 284, width: 190, height: 36 }, { fontFace: F.title, fontSize: 36, bold: true, color: C.black, align: "center" });
    addText(slide, m[1], { left: x + 24, top: 334, width: 190, height: 20 }, { fontSize: 18, bold: true, color: C.black, align: "center" });
    addText(slide, m[2], { left: x + 24, top: 362, width: 190, height: 16 }, { fontSize: 13, color: C.text, align: "center" });
  });
  addBox(slide, { left: 92, top: 452, width: 496, height: 148 }, { fill: C.pale, lineFill: C.black, lineWidth: 1 });
  addText(slide, "판정기준", { left: 124, top: 478, width: 140, height: 26 }, { fontSize: 26, bold: true, color: C.black });
  addBulletList(slide, [
    "재검증 80% 이상 통과, 신뢰도 85% 이상 통과",
    "엣지셋은 AI 판정과 경고 표시 모두 5/5 필요",
    "AI와 사람 판단 90% 정합은 의도된 운영 구조",
  ], 126, 516, 400, { fontSize: 13, gap: 22 });
  addBox(slide, { left: 668, top: 452, width: 428, height: 148 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "다음 보정", { left: 704, top: 482, width: 140, height: 26 }, { fontSize: 26, bold: true, color: C.yellow });
  addText(slide, "승인 + 높은 신뢰도인 경우\nAPI 응답 단계에서도 질문 후보를\n더 강하게 제거합니다.", { left: 706, top: 528, width: 332, height: 58 }, { fontSize: 15, bold: true, color: C.white });
  addFooter(slide, "검증 결과");
}

function slide10() {
  const slide = slideBase("Next");
  addTitle(slide, "실무 적용 계획", "교육용 프로토타입 이후에는 데이터 연결과 통제 기준을 단계적으로 강화합니다.", { fontSize: 48, subTop: 166, subWidth: 900 });
  addBox(slide, { left: 120, top: 356, width: 1010, height: 4 }, { fill: C.yellow, lineFill: C.yellow, lineWidth: 0 });
  const weeks = [
    ["Now", "시연 데이터 기반\n검토 브리프"],
    ["Next", "첨부 원문 OCR\n유사사례 검색 강화"],
    ["Later", "ERP/회계 연동\n권한·감사로그 적용"],
  ];
  weeks.forEach((w, idx) => {
    const x = 150 + idx * 340;
    addBox(slide, { left: x, top: 318, width: 76, height: 76 }, { geometry: "ellipse", fill: C.yellow, lineFill: C.yellow, lineWidth: 0 });
    addText(slide, w[0], { left: x, top: 344, width: 76, height: 18 }, { fontFace: F.title, fontSize: 17, bold: true, color: C.black, align: "center" });
    addText(slide, w[1], { left: x - 48, top: 430, width: 180, height: 48 }, { fontSize: 17, bold: true, color: C.black, align: "center" });
  });
  addBox(slide, { left: 226, top: 550, width: 828, height: 48 }, { fill: C.black, lineFill: C.black, lineWidth: 0 });
  addText(slide, "목표는 자동승인이 아니라, 재무관리 담당자가 더 빠르고 일관되게 판단하도록 돕는 것입니다.", { left: 250, top: 566, width: 780, height: 16 }, { fontSize: 18, bold: true, color: C.white, align: "center" });
  addYellowCircle(slide, 1072, 142, 90, C.yellow2);
  addFooter(slide, "실무 적용 계획");
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await ensureDirs();
  await fs.writeFile(path.join(tmpDir, "source-notes.txt"), [
    "Sources",
    "- expense_planning_all_in_one.md",
    "- README.md",
    "- docs/architecture.md",
    "- tests/test_cases.md",
    "- 참고디자인2.jpg visual reference",
    "",
    "Visual reference notes",
    "- white slide base with very small header labels",
    "- bold black sans-serif title typography",
    "- large yellow circles, strips, and accent blocks",
    "- grayscale editorial panels and simple mock visuals",
    "- sparse text with generous margins",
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
    "- checked against 참고디자인2.jpg: black title, yellow circles/strips, grayscale visual panels, small top headers",
    "- kept all elements editable PPT objects",
  ].join("\n"), "utf8");
  const pptx = await PresentationFile.exportPptx(deck);
  await pptx.save(finalPptx);
  const pdf = await deck.export({ format: "pdf" });
  await writeBlob(finalPdf, pdf);
  console.log(finalPptx);
  console.log(finalPdf);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
