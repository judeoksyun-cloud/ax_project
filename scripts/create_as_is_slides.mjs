import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const outputDir = path.join(projectRoot, "outputs", "as-is-slides-20260618");
const tmpDir = path.join(outputDir, "tmp");
const previewDir = path.join(tmpDir, "preview");
const qaDir = path.join(tmpDir, "qa");
const finalPptx = path.join(outputDir, "expense_planning_as_is_bottleneck_slides.pptx");

const deck = Presentation.create({
  slideSize: { width: 1280, height: 720 },
});

const palette = {
  navy: "#0f172a",
  blue: "#2563eb",
  blueSoft: "#dbeafe",
  skySoft: "#eff6ff",
  slate: "#475569",
  slateSoft: "#94a3b8",
  line: "#dbe2f0",
  bg: "#f8fafc",
  white: "#ffffff",
  red: "#ef4444",
  redSoft: "#fee2e2",
  amber: "#f59e0b",
  amberSoft: "#fef3c7",
  emerald: "#10b981",
  emeraldSoft: "#dcfce7",
};

async function ensureDirs() {
  await fs.mkdir(previewDir, { recursive: true });
  await fs.mkdir(qaDir, { recursive: true });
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
    color: style.color || palette.navy,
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
    fill: options.fill || palette.white,
    line: {
      style: "solid",
      fill: options.lineFill || palette.line,
      width: options.lineWidth || 1,
    },
    borderRadius: options.borderRadius || "rounded-xl",
    shadow: options.shadow || "shadow-sm",
  });
}

function addBadge(slide, text, position, options = {}) {
  addCard(slide, position, {
    fill: options.fill || palette.skySoft,
    lineFill: options.lineFill || options.fill || palette.skySoft,
    shadow: "none",
    borderRadius: "rounded-xl",
  });
  addText(slide, text, position, {
    fontSize: options.fontSize || 14,
    bold: true,
    color: options.color || palette.blue,
    align: "center",
    valign: "middle",
  });
}

function slideOne() {
  const slide = deck.slides.add();
  slide.background.fill = palette.bg;

  addText(
    slide,
    "AS-IS 업무흐름: 예산신청 검토가 느려지는 구조",
    { left: 64, top: 42, width: 860, height: 44 },
    { fontSize: 30, bold: true }
  );
  addText(
    slide,
    "현업은 Excel 요약본과 별도 보고서를 제출하고, 재무관리 담당자는 건별로 원문 확인·비교·질의를 반복합니다.",
    { left: 64, top: 88, width: 1040, height: 28 },
    { fontSize: 16, color: palette.slate }
  );
  addBadge(slide, "핵심 병목: 예산담당 1명이 수십~수백 건 수작업 검토", {
    left: 976,
    top: 44,
    width: 236,
    height: 34,
  }, {
    fill: palette.redSoft,
    lineFill: palette.redSoft,
    color: palette.red,
    fontSize: 13,
  });

  const stepY = 208;
  const cardW = 166;
  const gap = 18;
  const startX = 56;
  const steps = [
    {
      title: "1. 현업 작성",
      lines: ["Excel 요약본 작성", "Word/PPT 첨부 설명"],
      tone: palette.emerald,
      toneSoft: palette.emeraldSoft,
    },
    {
      title: "2. 제출/취합",
      lines: ["신청건 일괄 수신", "건수 증가"],
      tone: palette.blue,
      toneSoft: palette.blueSoft,
    },
    {
      title: "3. 원문 확인",
      lines: ["요약본 + 첨부 비교", "필요 근거 직접 탐색"],
      tone: palette.amber,
      toneSoft: palette.amberSoft,
    },
    {
      title: "4. 특이사항 판단",
      lines: ["기존/신규 구분", "증가율·근거 적정성 검토"],
      tone: palette.red,
      toneSoft: palette.redSoft,
    },
    {
      title: "5. 질의/회신",
      lines: ["현업 재질의", "답변 대기·재검토 반복"],
      tone: palette.amber,
      toneSoft: palette.amberSoft,
    },
    {
      title: "6. 1차 판단",
      lines: ["승인/감액/증액/반려", "사람이 최종 검토 준비"],
      tone: palette.blue,
      toneSoft: palette.blueSoft,
    },
  ];

  steps.forEach((step, index) => {
    const x = startX + index * (cardW + gap);
    addCard(slide, { left: x, top: stepY, width: cardW, height: 204 });
    addBadge(
      slide,
      step.title,
      { left: x + 16, top: stepY + 16, width: cardW - 32, height: 30 },
      {
        fill: step.toneSoft,
        lineFill: step.toneSoft,
        color: step.tone,
        fontSize: 14,
      }
    );
    addText(
      slide,
      step.lines[0],
      { left: x + 18, top: stepY + 72, width: cardW - 36, height: 48 },
      { fontSize: 18, bold: true }
    );
    addText(
      slide,
      step.lines[1],
      { left: x + 18, top: stepY + 126, width: cardW - 36, height: 50 },
      { fontSize: 15, color: palette.slate }
    );
    if (index < steps.length - 1) {
      addText(
        slide,
        "→",
        { left: x + cardW + 2, top: stepY + 78, width: 16, height: 36 },
        { fontSize: 22, bold: true, color: palette.slateSoft, align: "center" }
      );
    }
  });

  addCard(slide, { left: 64, top: 504, width: 1152, height: 152 }, {
    fill: palette.white,
    lineFill: palette.line,
  });
  addText(
    slide,
    "왜 느린가?",
    { left: 88, top: 528, width: 140, height: 28 },
    { fontSize: 22, bold: true }
  );
  const reasons = [
    "현업 설명이 Excel과 별도 보고서로 분산되어 있어 검토자가 직접 원문을 다시 읽어야 함",
    "기존업무/신규업무, 과거 추이, 전사 기준, CPI 비교를 담당자 경험과 관행에 의존해 판단함",
    "특이건 선별과 질문 작성이 수작업이라 동일한 판단을 반복하고, 재질의 왕복으로 시간이 누적됨",
  ];
  reasons.forEach((reason, idx) => {
    addText(
      slide,
      `• ${reason}`,
      { left: 88 + idx * 356, top: 570, width: 320, height: 64 },
      { fontSize: 16, color: palette.slate }
    );
  });
}

function slideTwo() {
  const slide = deck.slides.add();
  slide.background.fill = palette.bg;

  addText(
    slide,
    "AS-IS 고통포인트: 병목과 비효율이 재무관리 담당자에게 집중됨",
    { left: 64, top: 42, width: 980, height: 44 },
    { fontSize: 30, bold: true }
  );
  addText(
    slide,
    "핵심 문제는 신청서 누락보다, 어디가 특이한지 먼저 찾고 어떤 질문을 해야 하는지 매번 다시 판단해야 한다는 점입니다.",
    { left: 64, top: 88, width: 1050, height: 28 },
    { fontSize: 16, color: palette.slate }
  );

  addCard(slide, { left: 64, top: 146, width: 478, height: 496 });
  addText(slide, "현업 입장", { left: 92, top: 174, width: 120, height: 28 }, { fontSize: 22, bold: true });
  const leftItems = [
    {
      badge: "자료 분산",
      text: "요약 Excel과 상세 Word/PPT가 분리돼 있어,\n신청 논리가 한눈에 정리되지 않음",
      color: palette.amber,
      bg: palette.amberSoft,
    },
    {
      badge: "반복 재질의",
      text: "이미 적은 내용을 다시 설명하거나,\n근거를 추가 제출하는 왕복이 반복됨",
      color: palette.red,
      bg: palette.redSoft,
    },
    {
      badge: "기준 불명확",
      text: "어떤 수준이면 승인·보완요청이 되는지\n현업이 사전에 예측하기 어려움",
      color: palette.blue,
      bg: palette.blueSoft,
    },
  ];
  leftItems.forEach((item, idx) => {
    const top = 226 + idx * 124;
    addCard(slide, { left: 92, top, width: 422, height: 100 }, { fill: item.bg, lineFill: item.bg, shadow: "none" });
    addBadge(slide, item.badge, { left: 112, top: top + 18, width: 94, height: 28 }, { fill: palette.white, lineFill: palette.white, color: item.color, fontSize: 13 });
    addText(slide, item.text, { left: 112, top: top + 48, width: 372, height: 46 }, { fontSize: 16, color: palette.navy });
  });

  addCard(slide, { left: 570, top: 146, width: 646, height: 496 });
  addText(slide, "재무관리 담당자 입장", { left: 598, top: 174, width: 280, height: 28 }, { fontSize: 20, bold: true });

  const bottlenecks = [
    {
      title: "병목 1. 대량 검토",
      body: "예산담당 1명이 수십~수백 건을 직접 읽고 비교해야 함",
      x: 598, y: 226, w: 274, h: 114,
    },
    {
      title: "병목 2. 특이건 선별",
      body: "기존/신규, 과거 3~5개년 추이, 전사 기준, CPI 초과 여부를 직접 판단",
      x: 894, y: 226, w: 294, h: 114,
    },
    {
      title: "병목 3. 질문 설계",
      body: "무엇을 더 물어야 할지 경험에 의존해 정리하고 현업에 재질의",
      x: 598, y: 364, w: 274, h: 114,
    },
    {
      title: "병목 4. 반복 재검토",
      body: "답변이 오면 다시 읽고, 또 비교하고, 다시 판단하는 루프 발생",
      x: 894, y: 364, w: 294, h: 114,
    },
  ];
  bottlenecks.forEach((item) => {
    addCard(slide, { left: item.x, top: item.y, width: item.w, height: item.h }, { fill: palette.white, lineFill: palette.line });
    addText(slide, item.title, { left: item.x + 18, top: item.y + 18, width: item.w - 36, height: 24 }, { fontSize: 18, bold: true });
    addText(slide, item.body, { left: item.x + 18, top: item.y + 52, width: item.w - 36, height: 50 }, { fontSize: 15, color: palette.slate });
  });

  addCard(slide, { left: 598, top: 514, width: 590, height: 92 }, { fill: palette.redSoft, lineFill: palette.redSoft, shadow: "none" });
  addText(slide, "결론", { left: 620, top: 536, width: 72, height: 24 }, { fontSize: 18, bold: true, color: palette.red });
  addText(
    slide,
    "AS-IS의 진짜 비효율은 누락 탐지보다, 검토자가 먼저 볼 건을 선별하고 질문을 만드는 데 시간이 과도하게 든다는 점이다.",
    { left: 620, top: 566, width: 540, height: 32 },
    { fontSize: 16, color: palette.navy }
  );
}

async function writeBlob(filePath, blob) {
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await ensureDirs();

  const sourceNotes = `출처: expense_planning_all_in_one.md, samsung_life_expense_planning_as_is.md\n핵심 근거:\n- 병목은 신청서 누락이 아니라 대량 신청건 1차 선별과 질문 정리\n- 현업은 Excel 요약본 + Word/PPT 첨부 구조\n- 재무관리 담당자 1명이 수십~수백 건 검토\n- 기존/신규, 과거 추이, 전사 기준, CPI 비교를 경험과 관행에 의존\n`;
  const slidePlan = `슬라이드 1: AS-IS 업무흐름도\n- 흐름: 현업 작성 → 제출/취합 → 원문 확인 → 특이사항 판단 → 질의/회신 → 1차 판단\n- 발표 메시지: 왜 느린지 한눈에 보이게\n\n슬라이드 2: AS-IS 고통포인트\n- 좌측: 현업 pain\n- 우측: 재무관리 bottleneck\n- 하단: 결론 요약\n\n스타일\n- 배경: #f8fafc\n- 메인 컬러: #2563eb\n- 강조 컬러: #ef4444, #f59e0b, #10b981\n- 폰트: Aptos\n`;

  await fs.writeFile(path.join(tmpDir, "source-notes.txt"), sourceNotes, "utf8");
  await fs.writeFile(path.join(tmpDir, "slide-plan.txt"), slidePlan, "utf8");

  slideOne();
  slideTwo();

  for (const [index, slide] of deck.slides.items.entries()) {
    const stem = `slide-${String(index + 1).padStart(2, "0")}`;
    const png = await deck.export({ slide, format: "png", scale: 1 });
    await writeBlob(path.join(previewDir, `${stem}.png`), png);
  }

  const montage = await deck.export({ format: "webp", montage: true, scale: 1 });
  await writeBlob(path.join(previewDir, "deck-montage.webp"), montage);

  await fs.writeFile(
    path.join(qaDir, "visual-qa.txt"),
    "QA 확인 항목\n- 슬라이드 1: 업무흐름 6단계와 병목 배지가 한 화면에 보이는지\n- 슬라이드 2: 현업 pain과 재무관리 bottleneck이 좌우로 구분되는지\n- 본문 텍스트가 잘리지 않는지\n- 발표용으로 숫자/문장 밀도가 과하지 않은지\n",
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
