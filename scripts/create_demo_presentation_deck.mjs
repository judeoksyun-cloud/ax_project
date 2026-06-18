import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const threadId = "demo-presentation-20260618";
const taskSlug = "expense-planning-15min-demo";
const scratchRoot = path.join(os.tmpdir(), "codex-presentations", threadId, taskSlug);
const tmpDir = path.join(scratchRoot, "tmp");
const previewDir = path.join(tmpDir, "preview");
const qaDir = path.join(tmpDir, "qa");
const outputDir = path.join(projectRoot, "outputs", "demo-presentation-20260618");
const finalPptx = path.join(outputDir, "expense_planning_demo_15min.pptx");

const deck = Presentation.create({
  slideSize: { width: 1280, height: 720 },
});

const colors = {
  navy: "#0f172a",
  blue: "#2563eb",
  blue2: "#1d4ed8",
  blueSoft: "#dbeafe",
  skySoft: "#eff6ff",
  slate: "#475569",
  slate2: "#64748b",
  slateSoft: "#94a3b8",
  line: "#dbe2f0",
  bg: "#f8fafc",
  white: "#ffffff",
  red: "#ef4444",
  redSoft: "#fee2e2",
  amber: "#f59e0b",
  amberSoft: "#fef3c7",
  green: "#10b981",
  greenSoft: "#dcfce7",
  purple: "#8b5cf6",
  purpleSoft: "#ede9fe",
};

async function ensureDirs() {
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(qaDir, { recursive: true });
  await fs.mkdir(outputDir, { recursive: true });
}

function baseSlide() {
  const slide = deck.slides.add();
  slide.background.fill = colors.bg;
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
    fontFace: style.fontFace || "Aptos",
    fontSize: style.fontSize || 18,
    color: style.color || colors.navy,
    bold: Boolean(style.bold),
    align: style.align || "left",
    valign: style.valign || "top",
  };
  return shape;
}

function addCard(slide, position, options = {}) {
  return slide.shapes.add({
    geometry: options.geometry || "roundRect",
    position,
    fill: options.fill || colors.white,
    line: {
      style: "solid",
      fill: options.lineFill || colors.line,
      width: options.lineWidth || 1,
    },
    borderRadius: options.borderRadius || "rounded-xl",
    shadow: options.shadow || "shadow-sm",
  });
}

function addBadge(slide, text, position, options = {}) {
  addCard(slide, position, {
    fill: options.fill || colors.skySoft,
    lineFill: options.lineFill || options.fill || colors.skySoft,
    lineWidth: 0.5,
    shadow: "none",
    borderRadius: "rounded-xl",
  });
  addText(slide, text, position, {
    fontSize: options.fontSize || 13,
    bold: true,
    color: options.color || colors.blue,
    align: "center",
    valign: "middle",
  });
}

function addHeader(slide, slideNo, title, subtitle) {
  addBadge(slide, `0${slideNo}`, { left: 72, top: 42, width: 44, height: 28 }, {
    fill: colors.blueSoft,
    lineFill: colors.blueSoft,
    color: colors.blue2,
    fontSize: 13,
  });
  addText(slide, title, { left: 72, top: 82, width: 1040, height: 42 }, {
    fontSize: 30,
    bold: true,
  });
  if (subtitle) {
    addText(slide, subtitle, { left: 72, top: 126, width: 1060, height: 26 }, {
      fontSize: 16,
      color: colors.slate,
    });
  }
  addText(slide, "비용계획 협업형 AI 검토 시스템", { left: 1010, top: 48, width: 200, height: 22 }, {
    fontSize: 12,
    color: colors.slateSoft,
    align: "right",
  });
}

function addFooter(slide, label) {
  addText(slide, label, { left: 72, top: 684, width: 500, height: 18 }, {
    fontSize: 11,
    color: colors.slateSoft,
  });
}

function addBulletList(slide, items, left, top, width, options = {}) {
  const fontSize = options.fontSize || 17;
  const lineGap = options.lineGap || 56;
  items.forEach((item, idx) => {
    addText(slide, `• ${item}`, { left, top: top + idx * lineGap, width, height: lineGap - 8 }, {
      fontSize,
      color: options.color || colors.navy,
    });
  });
}

function slide1() {
  const slide = baseSlide();
  addCard(slide, { left: 64, top: 56, width: 1152, height: 600 }, {
    fill: colors.white,
    lineFill: colors.line,
    borderRadius: "rounded-2xl",
  });
  addBadge(slide, "15분 발표 / 조별 데모 시나리오", { left: 96, top: 96, width: 198, height: 32 }, {
    fill: colors.blueSoft, lineFill: colors.blueSoft, color: colors.blue2, fontSize: 14,
  });
  addText(slide, "비용계획 검토 병목을 줄이는\n협업형 AI 검토 시스템", { left: 96, top: 152, width: 620, height: 140 }, {
    fontSize: 38,
    bold: true,
  });
  addText(slide, "AI가 비용을 자동 승인하는 시스템이 아니라,\n재무관리 담당자의 1차 검토 준비를 더 빠르고 일관되게 만드는 대시보드입니다.", { left: 96, top: 314, width: 560, height: 80 }, {
    fontSize: 20,
    color: colors.slate,
  });
  addCard(slide, { left: 96, top: 454, width: 524, height: 120 }, {
    fill: colors.skySoft,
    lineFill: colors.blueSoft,
    shadow: "none",
  });
  addText(slide, "핵심 메시지", { left: 120, top: 476, width: 120, height: 24 }, {
    fontSize: 18, bold: true, color: colors.blue2,
  });
  addText(slide, "검토 자동화가 아니라 검토 준비 자동화\n최종 판단은 사람 수행", { left: 120, top: 512, width: 420, height: 48 }, {
    fontSize: 22, bold: true,
  });

  addCard(slide, { left: 720, top: 112, width: 432, height: 462 }, {
    fill: "#f8fbff",
    lineFill: colors.line,
  });
  const points = [
    ["병목 재정의", "신청서 누락보다 특이건 선별과 질문 설계"],
    ["시스템 구조", "메인 LLM + verifier + 질문 검수"],
    ["사용 흐름", "학습데이터 로드 → 업로드 분석 → 브리프 확인"],
    ["사람 경계", "승인/감액/증액/반려 확정은 자동화하지 않음"],
  ];
  points.forEach((point, idx) => {
    const y = 144 + idx * 96;
    addBadge(slide, point[0], { left: 748, top: y, width: 94, height: 28 }, {
      fill: colors.white, lineFill: colors.line, color: colors.navy,
    });
    addText(slide, point[1], { left: 748, top: y + 38, width: 360, height: 48 }, {
      fontSize: 20, bold: true, color: idx === 0 ? colors.red : colors.navy,
    });
  });
  addFooter(slide, "비용계획 협업 검토 대시보드 / 발표 표지");
}

function slide2() {
  const slide = baseSlide();
  addHeader(slide, 2, "왜 이 문제를 풀어야 하나", "비용계획 실무의 병목은 입력이 아니라 재무관리 담당자의 반복 검토 업무에 있다.");
  addCard(slide, { left: 72, top: 182, width: 358, height: 432 });
  addText(slide, "현재 반복되는 업무", { left: 96, top: 212, width: 180, height: 28 }, { fontSize: 22, bold: true });
  addBulletList(slide, [
    "모든 신청건을 처음부터 다시 읽기",
    "무엇을 먼저 볼지 우선순위 정하기",
    "과거 추이·전사 기준·CPI를 함께 비교하기",
    "현업에 보낼 질문을 직접 설계하기",
    "답변이 오면 다시 읽고 다시 판단하기",
  ], 96, 266, 290, { fontSize: 18, lineGap: 62 });

  addCard(slide, { left: 460, top: 182, width: 340, height: 432 });
  addText(slide, "데이터 근거", { left: 484, top: 212, width: 160, height: 28 }, { fontSize: 22, bold: true });
  addText(slide, "학습데이터 110건\nSupabase 적재 완료", { left: 484, top: 274, width: 280, height: 72 }, { fontSize: 30, bold: true, color: colors.blue2 });
  addText(slide, "재무관리 1차 판단 분포\n승인 / 감액 / 증액 / 반려 / 근거보완필요", { left: 484, top: 384, width: 260, height: 60 }, { fontSize: 18, color: colors.slate });
  addCard(slide, { left: 484, top: 486, width: 248, height: 94 }, { fill: colors.redSoft, lineFill: colors.redSoft, shadow: "none" });
  addText(slide, "가장 큰 병목", { left: 506, top: 506, width: 120, height: 20 }, { fontSize: 16, bold: true, color: colors.red });
  addText(slide, "예산담당 1명이 수십~수백 건을\n수작업으로 검토", { left: 506, top: 532, width: 200, height: 40 }, { fontSize: 22, bold: true });

  addCard(slide, { left: 830, top: 182, width: 378, height: 432 });
  addText(slide, "실무 pain", { left: 854, top: 212, width: 140, height: 28 }, { fontSize: 22, bold: true });
  const pain = [
    ["현업", "이미 적은 내용을 다시 설명하는 재질의가 반복됨", colors.amberSoft, colors.amber],
    ["재무", "기존/신규, 과거 추이, 기준 초과 여부를 경험에 의존", colors.redSoft, colors.red],
    ["공통", "검토 속도와 질문 품질이 담당자 역량에 따라 달라짐", colors.blueSoft, colors.blue2],
  ];
  pain.forEach((p, idx) => {
    const y = 260 + idx * 110;
    addCard(slide, { left: 854, top: y, width: 310, height: 84 }, { fill: p[2], lineFill: p[2], shadow: "none" });
    addBadge(slide, p[0], { left: 876, top: y + 18, width: 52, height: 24 }, { fill: colors.white, lineFill: colors.white, color: p[3] });
    addText(slide, p[1], { left: 876, top: y + 44, width: 260, height: 30 }, { fontSize: 16 });
  });
  addFooter(slide, "As-Is 문제 정의 / 병목과 데이터 근거");
}

function slide3() {
  const slide = baseSlide();
  addHeader(slide, 3, "AS-IS 업무흐름: 왜 검토가 느린가", "현업은 Excel 요약본과 첨부 보고서를 제출하고, 재무관리 담당자는 원문 확인과 재질의를 반복한다.");
  const stepY = 230;
  const cardW = 166;
  const gap = 18;
  const startX = 56;
  const steps = [
    ["1. 현업 작성", "Excel 요약본 작성", "Word/PPT 첨부 설명", colors.greenSoft, colors.green],
    ["2. 제출/취합", "신청건 일괄 수신", "건수 증가", colors.blueSoft, colors.blue2],
    ["3. 원문 확인", "요약본 + 첨부 비교", "필요 근거 직접 탐색", colors.amberSoft, colors.amber],
    ["4. 특이사항 판단", "기존/신규 구분", "증가율·근거 적정성 검토", colors.redSoft, colors.red],
    ["5. 질의/회신", "현업 재질의", "답변 대기·재검토 반복", colors.amberSoft, colors.amber],
    ["6. 1차 판단", "승인/감액/증액/반려", "사람이 최종 검토 준비", colors.blueSoft, colors.blue2],
  ];
  steps.forEach((s, idx) => {
    const x = startX + idx * (cardW + gap);
    addCard(slide, { left: x, top: stepY, width: cardW, height: 200 });
    addBadge(slide, s[0], { left: x + 16, top: stepY + 14, width: cardW - 32, height: 28 }, { fill: s[3], lineFill: s[3], color: s[4] });
    addText(slide, s[1], { left: x + 18, top: stepY + 70, width: cardW - 36, height: 44 }, { fontSize: 18, bold: true });
    addText(slide, s[2], { left: x + 18, top: stepY + 122, width: cardW - 36, height: 52 }, { fontSize: 15, color: colors.slate });
    if (idx < steps.length - 1) {
      addText(slide, "→", { left: x + cardW + 2, top: stepY + 76, width: 16, height: 36 }, { fontSize: 22, bold: true, color: colors.slateSoft, align: "center" });
    }
  });
  addCard(slide, { left: 72, top: 494, width: 1136, height: 126 });
  addText(slide, "왜 느린가?", { left: 96, top: 520, width: 120, height: 26 }, { fontSize: 22, bold: true });
  addBulletList(slide, [
    "현업 설명이 Excel과 별도 보고서로 분산되어 있어 검토자가 직접 원문을 다시 읽어야 함",
    "기존/신규, 과거 추이, 전사 기준, CPI 비교를 담당자 경험과 관행에 의존해 판단함",
    "특이건 선별과 질문 작성이 수작업이라 동일한 판단을 반복하고 재질의 왕복으로 시간이 누적됨",
  ], 96, 562, 1000, { fontSize: 17, lineGap: 28, color: colors.slate });
  addFooter(slide, "As-Is 업무흐름도");
}

function slide4() {
  const slide = baseSlide();
  addHeader(slide, 4, "To-Be: 협업형 AI 검토 흐름", "입력-처리-출력 구조로 재무관리 담당자의 1차 판단 준비를 자동화한다.");
  addCard(slide, { left: 72, top: 190, width: 230, height: 420 });
  addBadge(slide, "입력", { left: 96, top: 214, width: 72, height: 28 }, { fill: colors.greenSoft, lineFill: colors.greenSoft, color: colors.green });
  addText(slide, "현업 예산신청 Excel", { left: 96, top: 270, width: 180, height: 34 }, { fontSize: 24, bold: true });
  addBulletList(slide, [
    "정해진 양식의 요약본",
    "세부 설명은 첨부 보고서로 제출",
    "학습데이터 110건과 함께 비교 가능",
  ], 96, 338, 180, { fontSize: 16, lineGap: 48, color: colors.slate });

  addText(slide, "→", { left: 318, top: 366, width: 36, height: 36 }, { fontSize: 30, bold: true, color: colors.slateSoft, align: "center" });

  addCard(slide, { left: 358, top: 190, width: 548, height: 420 });
  addBadge(slide, "처리", { left: 382, top: 214, width: 72, height: 28 }, { fill: colors.blueSoft, lineFill: colors.blueSoft, color: colors.blue2 });
  const process = [
    ["1. 신규/기존 구분", colors.blueSoft, colors.blue2],
    ["2. 추세 비교 / 기준 계산", colors.amberSoft, colors.amber],
    ["3. 메인 LLM AI 1차 검토", colors.purpleSoft, colors.purple],
    ["4. verifier 재검증", colors.skySoft, colors.blue2],
    ["5. 질문 품질 검수", colors.redSoft, colors.red],
  ];
  process.forEach((p, idx) => {
    const y = 266 + idx * 62;
    addCard(slide, { left: 382, top: y, width: 500, height: 46 }, { fill: p[1], lineFill: p[1], shadow: "none" });
    addText(slide, p[0], { left: 402, top: y + 11, width: 430, height: 22 }, { fontSize: 18, bold: true, color: p[2] });
  });

  addText(slide, "→", { left: 922, top: 366, width: 36, height: 36 }, { fontSize: 30, bold: true, color: colors.slateSoft, align: "center" });

  addCard(slide, { left: 962, top: 190, width: 246, height: 420 });
  addBadge(slide, "출력", { left: 986, top: 214, width: 72, height: 28 }, { fill: colors.redSoft, lineFill: colors.redSoft, color: colors.red });
  addBulletList(slide, [
    "AI 분석결과",
    "AI 신뢰도",
    "재무관리 검토 메모",
    "현업 보완요청",
    "상세 브리프",
  ], 986, 280, 170, { fontSize: 20, lineGap: 54 });
  addFooter(slide, "To-Be 입력 → 처리 → 출력");
}

function slide5() {
  const slide = baseSlide();
  addHeader(slide, 5, "멀티에이전트 구조", "메인 LLM이 최종 AI 분석결과를 판단하고, verifier와 질문 검수 에이전트가 실무 사용성을 보강한다.");
  const nodes = [
    { x: 102, y: 260, w: 170, h: 78, title: "입력 데이터", body: "신청 원문\nKPI\n세부내역", fill: colors.greenSoft, color: colors.green },
    { x: 320, y: 260, w: 190, h: 78, title: "baseline signal", body: "구분 / 증가율 / 기준 계산", fill: colors.blueSoft, color: colors.blue2 },
    { x: 560, y: 226, w: 220, h: 104, title: "메인 LLM 검토 에이전트", body: "AI 분석결과 직접 판단\n신뢰도 점수\n질문 후보 생성", fill: colors.purpleSoft, color: colors.purple },
    { x: 560, y: 360, w: 220, h: 92, title: "verifier 에이전트", body: "유사사례·정책 정합성 재확인", fill: colors.skySoft, color: colors.blue2 },
    { x: 828, y: 260, w: 210, h: 78, title: "질문 검수 에이전트", body: "이미 적힌 내용 재질문 제거", fill: colors.redSoft, color: colors.red },
    { x: 1080, y: 260, w: 130, h: 78, title: "협업 브리프", body: "결과 반영", fill: colors.amberSoft, color: colors.amber },
  ];
  nodes.forEach((n) => {
    addCard(slide, { left: n.x, top: n.y, width: n.w, height: n.h }, { fill: n.fill, lineFill: n.fill, shadow: "none" });
    addText(slide, n.title, { left: n.x + 14, top: n.y + 14, width: n.w - 28, height: 24 }, { fontSize: 18, bold: true, color: n.color });
    addText(slide, n.body, { left: n.x + 14, top: n.y + 40, width: n.w - 28, height: n.h - 44 }, { fontSize: 15 });
  });
  addText(slide, "→", { left: 284, top: 282, width: 22, height: 30 }, { fontSize: 22, bold: true, color: colors.slateSoft, align: "center" });
  addText(slide, "→", { left: 520, top: 282, width: 22, height: 30 }, { fontSize: 22, bold: true, color: colors.slateSoft, align: "center" });
  addText(slide, "↓", { left: 655, top: 334, width: 30, height: 24 }, { fontSize: 24, bold: true, color: colors.slateSoft, align: "center" });
  addText(slide, "→", { left: 792, top: 282, width: 22, height: 30 }, { fontSize: 22, bold: true, color: colors.slateSoft, align: "center" });
  addText(slide, "→", { left: 1048, top: 282, width: 22, height: 30 }, { fontSize: 22, bold: true, color: colors.slateSoft, align: "center" });

  addCard(slide, { left: 96, top: 512, width: 1080, height: 104 });
  addText(slide, "핵심 차별점", { left: 120, top: 538, width: 140, height: 22 }, { fontSize: 18, bold: true });
  addText(slide, "좋은 결과만 만드는 것이 아니라, 현업에 바로 보낼 수 있는 질문 품질과 재무관리 담당자의 신뢰 경계를 함께 관리한다.", { left: 120, top: 570, width: 1020, height: 26 }, { fontSize: 20, bold: true, color: colors.navy });
  addFooter(slide, "메인 LLM + verifier + 질문 검수");
}

function slide6() {
  const slide = baseSlide();
  addHeader(slide, 6, "대시보드와 사용자 흐름", "메일 왕복이 아니라 한 화면에서 목록 선별, 브리프 확인, 1차 판단까지 연결한다.");
  addCard(slide, { left: 72, top: 186, width: 1136, height: 430 });
  const cols = [
    { x: 104, w: 242, badge: "좌측", title: "AI 분석 결과 / 신뢰도 필터", items: ["전체 / 승인 / 감액 / 증액 / 반려 / 근거보완", "높음 / 중간 / 낮음", "먼저 볼 건 우선 선별"] },
    { x: 382, w: 360, badge: "중앙", title: "신청건 목록 + 업무 흐름", items: ["학습데이터 110건 로드", "업로드 후 AI 분석 일괄 실행", "상태와 결과가 목록에 반영"] },
    { x: 780, w: 368, badge: "우측", title: "협업 브리프", items: ["AI 분석결과 / 신뢰도 / 근거", "재무관리 검토 메모", "재무관리 1차 검토 완료"] },
  ];
  cols.forEach((c, idx) => {
    addCard(slide, { left: c.x, top: 220, width: c.w, height: 352 }, { fill: idx === 1 ? "#fbfdff" : colors.white, lineFill: colors.line });
    addBadge(slide, c.badge, { left: c.x + 20, top: 242, width: 60, height: 24 }, { fill: colors.blueSoft, lineFill: colors.blueSoft, color: colors.blue2 });
    addText(slide, c.title, { left: c.x + 20, top: 282, width: c.w - 40, height: 54 }, { fontSize: 24, bold: true });
    addBulletList(slide, c.items, c.x + 20, 366, c.w - 40, { fontSize: 17, lineGap: 62, color: colors.slate });
  });
  addCard(slide, { left: 882, top: 516, width: 232, height: 40 }, { fill: colors.greenSoft, lineFill: colors.greenSoft, shadow: "none" });
  addText(slide, "브리프 안에서 바로 1차 판단 가능", { left: 896, top: 526, width: 204, height: 18 }, { fontSize: 15, bold: true, color: colors.green });
  addFooter(slide, "협업형 대시보드 구조");
}

function slide7() {
  const slide = baseSlide();
  addHeader(slide, 7, "라이브 데모 시나리오", "실제 발표에서는 정상 케이스 1건과 특이 케이스 1건을 비교해 보여준다.");
  const steps = [
    "학습데이터 110건이 로드된 대시보드 확인",
    "현업 비용신청 파일 입력",
    "AI 분석 일괄 실행",
    "정상 케이스 1건 브리프 확인",
    "금액/범위 위반 1건 브리프 확인",
    "재무관리 1차 검토 완료",
  ];
  steps.forEach((s, idx) => {
    const y = 200 + idx * 62;
    addBadge(slide, `${idx + 1}`, { left: 96, top: y + 6, width: 32, height: 32 }, { fill: colors.blueSoft, lineFill: colors.blueSoft, color: colors.blue2 });
    addCard(slide, { left: 150, top: y, width: 610, height: 44 }, { fill: colors.white, lineFill: colors.line, shadow: "none" });
    addText(slide, s, { left: 172, top: y + 10, width: 560, height: 22 }, { fontSize: 18, bold: idx === 2 || idx === 5 });
  });
  addCard(slide, { left: 814, top: 196, width: 332, height: 162 }, { fill: colors.greenSoft, lineFill: colors.greenSoft, shadow: "none" });
  addText(slide, "정상 케이스", { left: 838, top: 220, width: 120, height: 24 }, { fontSize: 22, bold: true, color: colors.green });
  addBulletList(slide, [
    "AI 분석결과: 승인",
    "AI 신뢰도: 높음",
    "불필요한 보완질문 없음",
  ], 838, 260, 260, { fontSize: 17, lineGap: 34 });

  addCard(slide, { left: 814, top: 392, width: 332, height: 186 }, { fill: colors.redSoft, lineFill: colors.redSoft, shadow: "none" });
  addText(slide, "특이 케이스", { left: 838, top: 416, width: 120, height: 24 }, { fontSize: 22, bold: true, color: colors.red });
  addBulletList(slide, [
    "AI 분석결과: 감액 또는 근거보완필요",
    "AI 신뢰도: 중간/낮음",
    "증가율 초과 또는 산출근거 부족 확인",
    "재무관리 담당자가 질문과 메모 확인",
  ], 838, 454, 270, { fontSize: 16, lineGap: 32 });
  addFooter(slide, "데모 클릭 순서");
}

function slide8() {
  const slide = baseSlide();
  addHeader(slide, 8, "실무 적용 가치", "전체 자동화보다 검토 병목 구간을 먼저 줄이는 것이 현실적인 적용 전략이다.");
  addCard(slide, { left: 72, top: 200, width: 532, height: 366 });
  addText(slide, "Before", { left: 96, top: 226, width: 100, height: 26 }, { fontSize: 26, bold: true, color: colors.red });
  addBulletList(slide, [
    "담당자가 모든 신청건을 처음부터 다시 읽음",
    "특이건 선별과 질문 설계를 수작업으로 반복",
    "메일/문서 왕복으로 답변 대기와 재검토 발생",
    "검토 품질이 담당자 경험에 크게 의존",
  ], 96, 284, 450, { fontSize: 18, lineGap: 58, color: colors.slate });

  addCard(slide, { left: 676, top: 200, width: 532, height: 366 }, { fill: "#fbfdff", lineFill: colors.line });
  addText(slide, "After", { left: 700, top: 226, width: 100, height: 26 }, { fontSize: 26, bold: true, color: colors.green });
  addBulletList(slide, [
    "AI가 먼저 볼 건을 선별하고 우선순위를 정리",
    "기존/신규별 다른 검토 프레임을 일관되게 적용",
    "브리프에서 질문·근거·메모를 한 번에 확인",
    "재무관리 1차 판단 기록이 구조화됨",
  ], 700, 284, 450, { fontSize: 18, lineGap: 58, color: colors.slate });

  addCard(slide, { left: 198, top: 594, width: 884, height: 54 }, { fill: colors.blueSoft, lineFill: colors.blueSoft, shadow: "none" });
  addText(slide, "업무 전체 자동화보다, 먼저 볼 건을 고르고 질문을 잘 만드는 자동화가 더 빠르게 실무 가치를 만든다.", { left: 226, top: 610, width: 828, height: 22 }, { fontSize: 20, bold: true, color: colors.blue2, align: "center" });
  addFooter(slide, "실무 적용 가치");
}

function slide9() {
  const slide = baseSlide();
  addHeader(slide, 9, "검증과 안전장치", "실무에 쓰기 위해서는 정확도뿐 아니라 재현성과 사람 승인 경계가 분명해야 한다.");
  addCard(slide, { left: 72, top: 194, width: 576, height: 382 });
  addText(slide, "검증 결과", { left: 96, top: 222, width: 120, height: 26 }, { fontSize: 24, bold: true });
  const rows = [
    ["실시간 API 재검증", "15 / 15 = 100.0%", colors.green],
    ["신뢰도 정책 일치", "15 / 15 = 100.0%", colors.green],
    ["승인건 질문 누수", "0건", colors.green],
    ["일반형 질문 누수", "0건", colors.green],
    ["엣지셋 통과율", "2 / 5 = 40.0%", colors.red],
  ];
  rows.forEach((r, idx) => {
    const y = 274 + idx * 56;
    addCard(slide, { left: 96, top: y, width: 528, height: 42 }, { fill: colors.white, lineFill: colors.line, shadow: "none" });
    addText(slide, r[0], { left: 114, top: y + 10, width: 260, height: 20 }, { fontSize: 17, bold: true });
    addText(slide, r[1], { left: 404, top: y + 10, width: 190, height: 20 }, { fontSize: 17, bold: true, color: r[2], align: "right" });
  });

  addCard(slide, { left: 682, top: 194, width: 526, height: 382 });
  addText(slide, "안전 원칙", { left: 706, top: 222, width: 120, height: 26 }, { fontSize: 24, bold: true });
  addBulletList(slide, [
    "최종 승인/감액/증액/반려를 자동 확정하지 않음",
    "메인 LLM 결과를 verifier가 다시 확인",
    "같은 입력은 캐시 재사용으로 결과 안정화",
    "질문 검수 에이전트가 중복 질문 제거",
    "LLM 실패 시 baseline signal 기반 fallback 가능",
  ], 706, 282, 450, { fontSize: 17, lineGap: 52, color: colors.slate });
  addFooter(slide, "검증 / 안전 / 사람 승인 경계");
}

function slide10() {
  const slide = baseSlide();
  addHeader(slide, 10, "이번 프로토타입의 한계와 다음 단계", "완성형 자동화가 아니라, 가장 병목인 검토 준비 구간을 먼저 줄이는 MVP다.");
  const sections = [
    { x: 72, title: "지금 구현한 것", fill: colors.greenSoft, color: colors.green, items: ["학습데이터 110건 로드", "업로드형 AI 분석", "협업 브리프 생성", "재무관리 1차 검토 완료"] },
    { x: 442, title: "아직 안 만든 것", fill: colors.amberSoft, color: colors.amber, items: ["ERP/회계 시스템 연동", "메일/알림 자동 발송", "첨부 원문 고도화 파싱", "부서별 정책 학습 고도화"] },
    { x: 812, title: "다음 단계", fill: colors.blueSoft, color: colors.blue2, items: ["엣지셋 해석 규칙 보정", "실제 업로드 시연 안정화", "발표용 대표 케이스 고정", "실무 피드백 기반 질문 정제"] },
  ];
  sections.forEach((s) => {
    addCard(slide, { left: s.x, top: 214, width: 320, height: 332 }, { fill: colors.white, lineFill: colors.line });
    addBadge(slide, s.title, { left: s.x + 24, top: 238, width: 126, height: 28 }, { fill: s.fill, lineFill: s.fill, color: s.color });
    addBulletList(slide, s.items, s.x + 24, 296, 268, { fontSize: 17, lineGap: 54, color: colors.slate });
  });
  addCard(slide, { left: 154, top: 590, width: 972, height: 58 }, { fill: colors.redSoft, lineFill: colors.redSoft, shadow: "none" });
  addText(slide, "결론: AI는 비용검토를 대신하지 않지만, 재무관리 담당자의 검토 병목은 실질적으로 줄일 수 있다.", { left: 184, top: 608, width: 912, height: 22 }, { fontSize: 22, bold: true, color: colors.red, align: "center" });
  addFooter(slide, "마무리 / 적용계획");
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await ensureDirs();

  const sourceNotes = [
    "주요 출처",
    "- expense_planning_all_in_one.md",
    "- README.md",
    "- docs/architecture.md",
    "- tests/test_cases.md",
    "",
    "반영 포인트",
    "- 목적: 자동 승인이 아니라 검토 준비 자동화",
    "- 데이터셋: Supabase 학습데이터 110건",
    "- 에이전트 구조: 메인 LLM + verifier + 질문 검수",
    "- 검증 결과: 실시간 재검증 15/15, 신뢰도 정책 일치 15/15, 질문 누수 0건, 엣지셋 2/5",
  ].join("\n");

  const slidePlan = [
    "슬라이드 계획",
    "1. 표지",
    "2. 문제 정의와 데이터 근거",
    "3. AS-IS 흐름도",
    "4. To-Be 입력/처리/출력",
    "5. 멀티에이전트 구조",
    "6. 대시보드와 사용자 흐름",
    "7. 라이브 데모 시나리오",
    "8. 실무 적용 가치",
    "9. 검증과 안전장치",
    "10. 한계와 다음 단계",
  ].join("\n");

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
      "QA 체크",
      "- 10장 모두 텍스트 잘림 없는지",
      "- 흐름도와 에이전트 구조가 한 화면에 읽히는지",
      "- 검증 수치가 문서와 일치하는지",
      "- 과도한 본문 밀집 없이 발표용 위계가 유지되는지",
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
