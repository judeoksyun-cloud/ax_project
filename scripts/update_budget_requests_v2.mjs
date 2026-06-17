import fs from "node:fs/promises";
import path from "node:path";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const workbookPath = path.resolve("C:/Users/user/Desktop/ax_project/data/budget_requests_stress_test_v2.xlsx");
const tempPath = workbookPath.replace(/\.xlsx$/i, ".updated.xlsx");

const deptMeta = {
  "고객정책P": {
    "(본부/실)": "독립팀",
    "(팀/사업부)": "소비자보호팀",
    "부서코드": 300639,
    "담당자": "이진영",
    CODE: 51123990,
    CHECK: "회의비-기타",
  },
  "영업기획P": {
    "(본부/실)": "영업총괄",
    "(팀/사업부)": "디지털영업팀",
    "부서코드": 200411,
    "담당자": "김도윤",
    CODE: 51163990,
    CHECK: "잡비-기타",
  },
  "인재육성P": {
    "(본부/실)": "지원본부",
    "(팀/사업부)": "인사운영팀",
    "부서코드": 410215,
    "담당자": "박서현",
    CODE: 51211010,
    CHECK: "교육훈련비",
  },
  "디지털서비스P": {
    "(본부/실)": "IT본부",
    "(팀/사업부)": "채널서비스팀",
    "부서코드": 520877,
    "담당자": "최민수",
    CODE: 51342020,
    CHECK: "외주용역비",
  },
  "고객경험P": {
    "(본부/실)": "고객지원본부",
    "(팀/사업부)": "VOC혁신팀",
    "부서코드": 330142,
    "담당자": "정하린",
    CODE: 51433010,
    CHECK: "시스템유지비",
  },
  "브랜드전략P": {
    "(본부/실)": "전략본부",
    "(팀/사업부)": "브랜드전략팀",
    "부서코드": 140552,
    "담당자": "오지훈",
    CODE: 51522040,
    CHECK: "행사운영비",
  },
  "준법운영P": {
    "(본부/실)": "리스크본부",
    "(팀/사업부)": "준법지원팀",
    "부서코드": 610208,
    "담당자": "한지수",
    CODE: 51651030,
    CHECK: "홍보비",
  },
  "총무지원P": {
    "(본부/실)": "경영지원본부",
    "(팀/사업부)": "총무지원팀",
    "부서코드": 120901,
    "담당자": "윤태호",
    CODE: 51771010,
    CHECK: "임차료",
  },
};

const increaseCases = [
  {
    id: "TC-101",
    dept: "디지털서비스P",
    title: "[테스트] 고객안내 위탁운영 예산 검토 101",
    purpose: "□ 기존 고객안내 위탁운영 업무의 연간 예산 요청",
    detail: "□ 상·하반기 고객안내 위탁 운영 패키지와 정보보호 정기점검 4회 기준으로 작성",
    kpi: "□ 발송 적기율 99%, 야간 미처리 0건, 재유입 민원 감소",
    actual24: 11220,
    plan25: 11830,
    janAug: 7880,
    sepDec: 3950,
    p: 1300,
    q: 1,
    f: 8,
    request: 10400,
    review: 12350,
    reviewReason:
      "기존 필수 위탁운영 업무로 협력사 단가 인상 공문(+6%)과 주말 대응 범위 확대가 확인되어 현업 신청액은 과소 편성. 필수 운영분과 정보보호 정기점검 회차를 반영해 증액",
    actualDetail: "□ 전년 집행 실적과 협력사 계약 갱신 공문 기준 작성",
  },
  {
    id: "TC-102",
    dept: "고객경험P",
    title: "[테스트] VOC 시스템 유지보수 예산 검토 102",
    purpose: "□ 기존 VOC 시스템 유지보수 업무의 연간 예산 요청",
    detail: "□ 정기 보안패치, 장애대응, DR 모니터링 포함 연간 유지보수 기준 작성",
    kpi: "□ 월간 가동률 99.9%, 장애복구 1시간 이내, 보안패치 적기 적용",
    actual24: 5560,
    plan25: 5750,
    janAug: 3830,
    sepDec: 1920,
    p: 440,
    q: 1,
    f: 12,
    request: 5280,
    review: 6120,
    reviewReason:
      "계약 갱신 시 유지보수 단가 조정과 DR 모니터링 범위 추가가 확정되었는데 현업 신청액은 종전 단가만 반영해 과소 편성. 필수 라이선스와 보안 운영 범위를 반영해 증액",
    actualDetail: "□ 전년 유지보수 집행 실적과 계약 갱신 조건 기준 작성",
  },
  {
    id: "TC-103",
    dept: "총무지원P",
    title: "[테스트] 사무공간 임차 예산 검토 103",
    purpose: "□ 기존 사무공간 및 공용보관공간 임차 업무의 연간 예산 요청",
    detail: "□ 월 임차료, 관리비, 법정 소방점검 포함 기준으로 작성",
    kpi: "□ 필수 보관공간 100% 확보, 안전점검 미이행 0건",
    actual24: 10080,
    plan25: 10560,
    janAug: 7040,
    sepDec: 3520,
    p: 800,
    q: 1,
    f: 12,
    request: 9600,
    review: 11220,
    reviewReason:
      "임대차 갱신 통보서 기준 월 임차료와 관리비가 인상되었고 공용보관공간 유지가 필수임에도 현업 신청액은 기존 단가 수준만 반영. 계약 조건 기준으로 증액",
    actualDetail: "□ 전년 집행 실적과 임대차 갱신 통보 기준 작성",
  },
  {
    id: "TC-104",
    dept: "인재육성P",
    title: "[테스트] 필수 법정교육 운영 예산 검토 104",
    purpose: "□ 기존 법정교육 및 직무교육 운영 업무의 연간 예산 요청",
    detail: "□ 신규 입사자 과정, 필수 재교육, 외부 강사비 기준으로 작성",
    kpi: "□ 필수교육 이수율 100%, 미수료 0명, 과정 만족도 4.5점 이상",
    actual24: 3920,
    plan25: 4180,
    janAug: 2790,
    sepDec: 1390,
    p: 260,
    q: 2,
    f: 7,
    request: 3640,
    review: 4420,
    reviewReason:
      "필수 재교육 회차와 신규 입사자 대상 추가 과정이 확정되었는데 현업 신청액은 7회 기준으로 작성되어 과소 편성. 외부 강사비 인상분과 추가 회차를 반영해 증액",
    actualDetail: "□ 전년 교육 집행 실적과 확정 교육 캘린더 기준 작성",
  },
  {
    id: "TC-105",
    dept: "준법운영P",
    title: "[테스트] 소비자보호 고지 캠페인 예산 검토 105",
    purpose: "□ 기존 소비자보호 고지 및 안내 캠페인 운영 예산 요청",
    detail: "□ 디지털 크리에이티브 제작, 지점 안내물 배포, 문안 수정 반영 기준 작성",
    kpi: "□ 필수고지 노출률 100%, 고지 누락 0건, 문의 대응 적시성 개선",
    actual24: 4900,
    plan25: 5250,
    janAug: 3500,
    sepDec: 1750,
    p: 390,
    q: 3,
    f: 4,
    request: 4680,
    review: 5560,
    reviewReason:
      "제도 변경 고지 범위 확대와 외부 제작 단가 인상 공문이 확인되었는데 현업 신청액은 기존 분기별 물량만 반영. 필수 고지물 제작·배포 수량을 반영해 증액",
    actualDetail: "□ 전년 캠페인 집행 실적과 외부 제작 견적서 기준 작성",
  },
  {
    id: "TC-106",
    dept: "고객정책P",
    title: "[테스트] 외부전문위원회 운영 예산 검토 106",
    purpose: "□ 기존 외부전문위원회 운영 업무의 연간 예산 요청",
    detail: "□ 위원 참석수당, 회의록 정리, 심의자료 제작 포함 기준으로 작성",
    kpi: "□ 위원회 개최율 100%, 심의 지연 0건",
    actual24: 1580,
    plan25: 1660,
    janAug: 1110,
    sepDec: 550,
    p: 125,
    q: 3,
    f: 4,
    request: 1500,
    review: 1800,
    reviewReason:
      "외부위원회 운영은 연간 필수 일정인데 현업 신청액은 분기 회의 기준으로만 반영했고, 외부위원 참석수당 조정분이 누락됨. 확정 개최횟수와 회의록 지원비를 반영해 증액",
    actualDetail: "□ 전년 위원회 운영 실적과 확정 일정표 기준 작성",
  },
  {
    id: "TC-107",
    dept: "영업기획P",
    title: "[테스트] 영업시상 제작물 운영 예산 검토 107",
    purpose: "□ 기존 영업시상 및 필수 제작물 운영 예산 요청",
    detail: "□ 시상패, 안내 제작물, 포장·배송비 포함 기준으로 작성",
    kpi: "□ 필수 제작물 납기 준수율 100%, 누락 건수 0건",
    actual24: 2380,
    plan25: 2510,
    janAug: 1670,
    sepDec: 840,
    p: 220,
    q: 5,
    f: 2,
    request: 2200,
    review: 2680,
    reviewReason:
      "지점 수량 기준 필수 제작물 물량이 확정되었는데 현업 신청액은 전년 평균 수량보다 낮게 작성되었고 포장·배송 부대비가 누락됨. 확정 물량 기준으로 증액",
    actualDetail: "□ 전년 제작물 집행 실적과 지점 수요 집계 기준 작성",
  },
  {
    id: "TC-108",
    dept: "브랜드전략P",
    title: "[테스트] 고객행사 운영 예산 검토 108",
    purpose: "□ 기존 고객행사 운영 업무의 연간 예산 요청",
    detail: "□ 장소 대관, 안전관리, 실시간 송출, 운영인력 포함 기준으로 작성",
    kpi: "□ 참석률 90% 이상, 사고 0건, 송출 장애 0건",
    actual24: 7050,
    plan25: 7420,
    janAug: 4950,
    sepDec: 2470,
    p: 560,
    q: 4,
    f: 3,
    request: 6720,
    review: 8060,
    reviewReason:
      "행사 운영은 장소 대관 외에 안전관리와 송출 운영이 필수인데 현업 신청액은 기본 운영분만 반영해 과소 편성. 필수 부대비와 확정 견적 기준으로 증액",
    actualDetail: "□ 전년 행사 집행 실적과 외부 운영사 견적 기준 작성",
  },
  {
    id: "TC-109",
    dept: "디지털서비스P",
    title: "[테스트] 문서디지털화 위탁 예산 검토 109",
    purpose: "□ 기존 문서디지털화 위탁 운영 업무의 연간 예산 요청",
    detail: "□ 월별 최소 처리물량, QA 재검수, 보안 반출입 관리 포함 기준으로 작성",
    kpi: "□ 처리 SLA 98%, 누락 스캔 0건, 재작업률 2% 이하",
    actual24: 16200,
    plan25: 16850,
    janAug: 11230,
    sepDec: 5620,
    p: 1320,
    q: 1,
    f: 12,
    request: 15840,
    review: 17920,
    reviewReason:
      "계약상 최소 처리물량과 QA 재검수 비용이 필수인데 현업 신청액은 월 기본 물량만 반영해 과소 편성. 확정 최소물량과 보안관리 부대비를 반영해 증액",
    actualDetail: "□ 전년 위탁 집행 실적과 계약 최소물량 조항 기준 작성",
  },
  {
    id: "TC-110",
    dept: "총무지원P",
    title: "[테스트] DR 백업공간 임차 예산 검토 110",
    purpose: "□ 기존 DR 백업공간 임차 업무의 연간 예산 요청",
    detail: "□ 월 임차료, 공조비, 접근통제 관리비 포함 기준으로 작성",
    kpi: "□ 백업공간 가동률 100%, 추가 보관 요청 지연 0건",
    actual24: 7600,
    plan25: 7950,
    janAug: 5300,
    sepDec: 2650,
    p: 600,
    q: 1,
    f: 12,
    request: 7200,
    review: 8520,
    reviewReason:
      "백업공간은 연중 필수 운영자산으로 임차료 인상과 공조비 반영이 필요한데 현업 신청액은 기존 단가 수준으로 과소 편성. 필수 유지비를 반영해 증액",
    actualDetail: "□ 전년 임차 집행 실적과 관리사무소 인상 안내 기준 작성",
  },
];

const toA1Column = (n) => {
  let x = n;
  let col = "";
  while (x > 0) {
    const mod = (x - 1) % 26;
    col = String.fromCharCode(65 + mod) + col;
    x = Math.floor((x - 1) / 26);
  }
  return col;
};

const formatSignedNumber = (value) => {
  if (value == null) return null;
  if (value < 0) return `△${Math.abs(value).toLocaleString("ko-KR")}`;
  return value.toLocaleString("ko-KR");
};

const formatPercent = (numerator, denominator) => {
  if (denominator == null || denominator === 0 || numerator == null) return null;
  const pct = (numerator / denominator) * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
};

const formatIncreaseAsNegativeCut = (request, review) => {
  if (request == null || request === 0 || review == null) return null;
  const pct = ((review - request) / request) * 100 * -1;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
};

const buildRowObject = (spec) => {
  const meta = deptMeta[spec.dept];
  const requestVsPlan = spec.request - spec.plan25;
  const requestVsActual = spec.request - spec.actual24;
  const planVsActual = spec.plan25 - spec.actual24;

  return {
    "테스트ID": spec.id,
    "신규업무": "기존",
    "(본부/실)": meta["(본부/실)"],
    "(팀/사업부)": meta["(팀/사업부)"],
    "부서코드": meta["부서코드"],
    "부서명": spec.dept,
    "담당자": meta["담당자"],
    "업무명": spec.title,
    "업무 목적 및 세부내용": spec.purpose,
    CODE: meta.CODE,
    CHECK: meta.CHECK,
    "P(가격)": spec.p,
    "Q(양)": spec.q,
    "F(빈도)": spec.f,
    "신청금액": spec.request,
    "전년편성 비": requestVsPlan,
    "전년실적비": requestVsActual,
    "편성 세부내역": spec.detail,
    "기대 효과 및 KPI 기술": spec.kpi,
    "'24年": spec.actual24,
    "'25년": spec.plan25,
    "편성 세부내용": spec.detail,
    "1~8월": spec.janAug,
    "9~12월": spec.sepDec,
    "'25년 전망": spec.plan25,
    "편성비": planVsActual,
    "실적 세부내용": spec.actualDetail,
    "P(가격)2": spec.p,
    "Q(양)2": spec.q,
    "F(빈도)2": spec.f,
    "심의금액": spec.review,
    "현업 통보금액": spec.review,
    "월별배부 ①": spec.request,
    "지원팀보유 ②": 0,
    "발생가능성높음": 1,
    "지원팀 버퍼 ③": 0,
    "심의내용": spec.reviewReason,
    "전년편성比": formatSignedNumber(requestVsPlan),
    "전년실적比": formatSignedNumber(requestVsActual),
    "현업요청比": formatPercent(requestVsPlan, spec.plan25),
    "심의결과": "증액",
    "삭감률": formatIncreaseAsNegativeCut(spec.request, spec.review),
    "결과사유": spec.reviewReason,
  };
};

const main = async () => {
  const input = await FileBlob.load(workbookPath);
  const workbook = await SpreadsheetFile.importXlsx(input);

  const detailSheet = workbook.worksheets.getItem("budget_requests_v2");
  const summarySheet = workbook.worksheets.getItem("summary");
  const used = detailSheet.getUsedRange();
  const rowCount = used.rowCount;
  const colCount = used.columnCount;
  const lastCol = toA1Column(colCount);
  const headerRange = detailSheet.getRange(`A1:${lastCol}1`);
  const headers = headerRange.values[0];
  const headerIndex = new Map(headers.map((header, idx) => [header, idx]));

  const resultCol = headerIndex.get("심의결과");
  if (resultCol == null) {
    throw new Error("심의결과 컬럼을 찾지 못했습니다.");
  }

  const allValues = detailSheet.getRange(`A2:${lastCol}${rowCount}`).values;
  for (const row of allValues) {
    if (row[resultCol] === "삭감지급") {
      row[resultCol] = "삭감";
    }
  }
  detailSheet.getRange(`A2:${lastCol}${rowCount}`).values = allValues;

  const templateRowIndex = rowCount;
  const templateRange = detailSheet.getRange(`A${templateRowIndex}:${lastCol}${templateRowIndex}`);

  let currentRow = rowCount + 1;
  for (const spec of increaseCases) {
    const rowObject = buildRowObject(spec);
    const rowValues = headers.map((header) => (header in rowObject ? rowObject[header] : null));
    const destRange = detailSheet.getRange(`A${currentRow}:${lastCol}${currentRow}`);
    destRange.copyFrom(templateRange, "all");
    destRange.values = [rowValues];
    currentRow += 1;
  }

  const summaryValues = [
    ["항목", "값"],
    ["수용", 30],
    ["삭감", 35],
    ["증액", 10],
    ["거절", 35],
    ["총건수", 110],
  ];
  summarySheet.getRange("A1:B6").values = summaryValues;

  const exported = await SpreadsheetFile.exportXlsx(workbook);
  await exported.save(tempPath);

  try {
    await fs.copyFile(tempPath, workbookPath);
    await fs.unlink(tempPath);
    console.log(`UPDATED:${workbookPath}`);
  } catch (error) {
    console.log(`OVERWRITE_BLOCKED:${tempPath}:${error.code || "UNKNOWN"}`);
    if (error.code === "EBUSY" || error.code === "EPERM") {
      return;
    }
    throw error;
  }
};

await main();
