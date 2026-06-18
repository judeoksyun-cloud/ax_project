import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outputDir = "outputs/expense-edge-cases-20260618";
const outputPath = `${outputDir}/expense_edge_cases_sample_input_format.xlsx`;

const headers = [
  "테스트ID",
  "신규업무",
  "(본부/실)",
  "(팀/사업부)",
  "부서코드",
  "부서명",
  "담당자",
  "업무명",
  "업무 목적 및 세부내용",
  "CODE",
  "CHECK",
  "P(가격)",
  "Q(양)",
  "F(빈도)",
  "신청금액",
  "전년편성 비",
  "전년실적비",
  "편성 세부내역",
  "기대 효과 및 KPI 기술",
  "'24年",
  "'25년",
  "편성 세부내용",
  "1~8월",
  "9~12월",
  "'25년 전망",
  "편성비",
  "실적 세부내용",
];

const rows = [
  [
    "EDGE-001",
    "",
    "IT본부",
    "채널서비스팀",
    520877,
    "디지털서비스P",
    "최민수",
    "[엣지] 업무유형 누락 예산 요청",
    "□ 예산 요청 구분값이 비어 있어 기존/신규 여부 확인이 필요함\n□ 시스템 운영 관련 비용이나 전년 대비 증감 사유가 요약 수준으로만 기재됨",
    51433010,
    "시스템유지비",
    2500,
    2,
    1,
    5000,
    500,
    800,
    "□ 유지보수 범위 일부 확대\n - 기본 운영비 2,500 x 2식 = 5,000\n - 세부 범위와 기존 계약 포함 여부는 별도 확인 필요",
    "",
    4200,
    4500,
    "□ 유지보수 범위 일부 확대\n - 기본 운영비 2,500 x 2식 = 5,000\n - 기존업무인지 신규업무인지 신청서상 구분 누락",
    2800,
    1700,
    4500,
    300,
    "□ 전년 운영 실적은 있으나 신청 구분값이 비어 있어 비교 기준 확정 필요",
  ],
  [
    "EDGE-002",
    "신규",
    "전략본부",
    "브랜드전략팀",
    140552,
    "브랜드전략P",
    "오지훈",
    "[엣지] 신규 캠페인 KPI 누락 요청",
    "□ 신규 캠페인 추진을 위한 행사 및 홍보 예산 요청\n□ 추진 필요성은 기재되어 있으나 정량 KPI와 대체안 비교가 없음",
    51522040,
    "홍보비",
    4000,
    2,
    1,
    8000,
    null,
    null,
    "□ 캠페인 운영비 4,000 x 2회 = 8,000\n□ 매체 집행, 제작물, 현장 운영비 포함",
    "",
    null,
    null,
    "□ 신규 캠페인 운영\n - 세부 KPI 미기재\n - 반복 예산 전환 가능성 및 기대효과 수치 보완 필요",
    null,
    null,
    null,
    null,
    "□ 신규업무로 과거 집행 실적 없음. 필요성 및 KPI 보완 확인 필요",
  ],
  [
    "EDGE-003",
    "기존",
    "경영지원실",
    "계리팀",
    300640,
    "계리인프라P",
    "윤주덕",
    "[엣지] 외부 위탁용역 과대 증액 요청",
    "□ 기존 외부 위탁 운영 범위 확대에 따른 용역비 증액 요청\n□ 세부 산출 근거가 요약 수준이며 CPI 기준 대비 증가폭이 큼",
    51123991,
    "외주용역비",
    9000,
    2,
    1,
    18000,
    9000,
    10000,
    "□ 외부 위탁 운영비 9,000 x 2식 = 18,000\n□ 추가 과업 범위와 단가 인상 공문은 별도 첨부 예정",
    "□ 월별 처리 지연 감소 및 운영 안정성 제고",
    8000,
    9000,
    "□ 외부 위탁 운영비 9,000 x 2식 = 18,000\n□ 전년 전망 대비 2배 수준 신청",
    5600,
    3400,
    9000,
    1000,
    "□ 기존 위탁 운영 실적 기준 작성. 단가 상승 및 범위 확대 근거 재확인 필요",
  ],
  [
    "EDGE-004",
    "기존",
    "지원본부",
    "인사운영팀",
    410215,
    "인재육성P",
    "박서현",
    "[엣지] 안정 범위 기존 교육 운영",
    "□ 법정 교육 및 정기 워크숍 운영을 위한 연간 예산 요청\n□ 전년 실적 및 익년도 전망 대비 증가폭이 낮고 필수 운영 성격이 명확함",
    51211010,
    "교육훈련비",
    205,
    10,
    1,
    2050,
    40,
    70,
    "□ 정기 교육 운영비 205 x 10회 = 2,050\n□ 전년 운영 규모 유지",
    "□ 법정 교육 이수율 100%, 교육 만족도 4.5점 이상 유지",
    1980,
    2010,
    "□ 정기 교육 운영비 205 x 10회 = 2,050\n□ 전년 수준 유지",
    1240,
    770,
    2010,
    30,
    "□ 기존 정기 교육 실적 기반 작성. 편성 변동폭 미미",
  ],
  [
    "EDGE-005",
    "기존",
    "독립팀",
    "소비자보호팀",
    300639,
    "고객정책P",
    "이진영",
    "[엣지] 승인건 보완질문 누수 점검",
    "□ 정기 외부전문위원회 회의 운영비 요청\n□ 전년 수준 유지이며 회의 횟수와 참석 수당 기준이 명확함",
    51123990,
    "회의비-기타",
    125,
    3,
    4,
    1500,
    10,
    20,
    "□ 위원 참석수당 125 x 3명 x 4회 = 1,500\n□ 회의록 정리 및 심의자료 제작 포함",
    "□ 위원회 개최율 100%, 심의 지연 0건",
    1480,
    1490,
    "□ 위원 참석수당 125 x 3명 x 4회 = 1,500\n□ 전년 대비 실질 동일 수준",
    940,
    550,
    1490,
    10,
    "□ 전년 위원회 운영 실적 및 확정 일정표 기준 작성",
  ],
];

const workbook = Workbook.create();
const inputSheet = workbook.worksheets.add("budget_requests_v2");
inputSheet.showGridLines = false;
inputSheet.getRangeByIndexes(0, 0, 1, headers.length).values = [headers];
inputSheet.getRangeByIndexes(1, 0, rows.length, headers.length).values = rows;

const dataRange = inputSheet.getRangeByIndexes(0, 0, rows.length + 1, headers.length);
dataRange.format = {
  font: { name: "맑은 고딕", size: 10, color: "#111827" },
  borders: { preset: "all", style: "thin", color: "#D9E2F3" },
  wrapText: true,
  verticalAlignment: "top",
};
inputSheet.getRangeByIndexes(0, 0, 1, headers.length).format = {
  fill: "#EAF2FF",
  font: { name: "맑은 고딕", size: 10, bold: true, color: "#1F2937" },
  borders: { preset: "all", style: "thin", color: "#B8CAE8" },
  wrapText: true,
  horizontalAlignment: "center",
  verticalAlignment: "middle",
};
inputSheet.getRange("A2:A6").format.font = { name: "맑은 고딕", size: 10, bold: true, color: "#1D4ED8" };
inputSheet.getRange("L2:Q6").format.numberFormat = "#,##0;[Red]-#,##0;-";
inputSheet.getRange("T2:AA6").format.numberFormat = "#,##0;[Red]-#,##0;-";
inputSheet.getRange("A:A").format.columnWidthPx = 92;
inputSheet.getRange("B:B").format.columnWidthPx = 80;
inputSheet.getRange("C:G").format.columnWidthPx = 105;
inputSheet.getRange("H:H").format.columnWidthPx = 220;
inputSheet.getRange("I:I").format.columnWidthPx = 340;
inputSheet.getRange("J:K").format.columnWidthPx = 110;
inputSheet.getRange("L:Q").format.columnWidthPx = 92;
inputSheet.getRange("R:S").format.columnWidthPx = 320;
inputSheet.getRange("T:AA").format.columnWidthPx = 105;
inputSheet.getRange("A1:AA1").format.rowHeightPx = 34;
inputSheet.getRange("A2:AA6").format.rowHeightPx = 112;
inputSheet.freezePanes.freezeRows(1);
inputSheet.tables.add("A1:AA6", true, "EdgeCaseInputTable");

const summarySheet = workbook.worksheets.add("summary");
summarySheet.showGridLines = false;
summarySheet.getRange("A1:B6").values = [
  ["항목", "값"],
  ["승인", 2],
  ["감액", 1],
  ["근거보완필요", 2],
  ["총건수", 5],
  ["비고", "엣지케이스 검증용 입력 데이터"],
];
summarySheet.getRange("A1:B1").format = {
  fill: "#EAF2FF",
  font: { name: "맑은 고딕", size: 10, bold: true, color: "#1F2937" },
};
summarySheet.getRange("A1:B6").format = {
  font: { name: "맑은 고딕", size: 10, color: "#111827" },
  borders: { preset: "all", style: "thin", color: "#D9E2F3" },
};
summarySheet.getRange("A:B").format.columnWidthPx = 180;
summarySheet.tables.add("A1:B6", true, "EdgeCaseSummaryTable");

await fs.mkdir(outputDir, { recursive: true });

const inputPreview = await workbook.inspect({
  kind: "table",
  range: "budget_requests_v2!A1:AA6",
  include: "values",
  tableMaxRows: 6,
  tableMaxCols: 27,
  tableMaxCellChars: 50,
  maxChars: 9000,
});
console.log(inputPreview.ndjson);

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 50 },
  summary: "formula error scan",
  maxChars: 2000,
});
console.log(errors.ndjson);

const preview = await workbook.render({
  sheetName: "budget_requests_v2",
  range: "A1:AA6",
  scale: 1,
  format: "png",
});
await fs.writeFile(`${outputDir}/expense_edge_cases_sample_input_format_preview.png`, new Uint8Array(await preview.arrayBuffer()));

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(outputPath);

console.log(outputPath);
