import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(
  "C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json",
);
const { SpreadsheetFile, Workbook } = require("@oai/artifact-tool");

const outDir = "C:/Users/user/Desktop/ax_project/data/agent_demo_3000";
const corpIncreasePp = 2.0;
const corpIncrease = corpIncreasePp / 100;
const cpiGrowthPp = 3.1;
const cpiGrowth = cpiGrowthPp / 100;

const seedRows = [
  ["REQ-001", "기존", "독립팀", "소비자보호팀", "300639", "고객정책P", "이진영", "[시상제도] 고객중심경영 대상 시상금", "시상/포상", "내부운영", "N", "51123990", "회의비-기타", 82000, 1, 1, 81000, 83000, 83000, "고객중심경영 우수 활동 정례 포상", "전년과 동일한 대상 1건, 시상금 82,000천원 편성", "수상자 선정 1회, 임직원 참여율 90% 이상", "고객중심경영_시상운영계획.docx"],
  ["REQ-002", "기존", "독립팀", "소비자보호팀", "300639", "고객정책P", "이진영", "[시상제도] 고객중심경영 대상 상패 제작", "시상/포상", "외부제작", "Y", "51163990", "잡비-기타", 209, 29, 1, 4800, 4950, 4950, "고객중심경영 대상 수상자 상패 제작", "단가 209천원, 수량 29개로 확대 편성", "상패 제작 29건, 행사 만족도 4.5점 이상", "고객중심경영_상패제작_견적서.pptx"],
  ["REQ-003", "신규", "고객지원실", "디지털상담사업부", "301114", "디지털상담P", "김민서", "모바일 상담 시스템 사용성 개선", "시스템개선", "외부용역", "Y", "51210910", "전산개발비", 18000, 1, 2, null, null, null, "모바일 상담 이탈률 감소를 위한 화면/프로세스 개선", "외부 UX 진단 1회, 개선 개발 1회 수행", "상담 전환율 +5%p, 평균 처리시간 -10%", "모바일상담_사용성개선_기획안.pptx"],
  ["REQ-004", "기존", "고객지원실", "고객응대사업부", "301115", "고객응대P", "박서준", "대외기관 위탁용역 수수료", "위탁용역", "외부위탁", "Y", "51240990", "지급수수료-기타", 55000, 2, 1, 89000, 92000, 95000, "대외 민원 분석 및 고객응대 품질 진단 위탁", "기관 단가 상승 및 분석 범위 확대 반영", "분석 리포트 2회, 개선과제 10건 도출", "대외기관_위탁용역_제안요청서.docx"],
  ["REQ-005", "기존", "마케팅실", "고객커뮤니케이션팀", "301210", "고객커뮤니케이션P", "최유라", "고객 안내문 발송비", "고객안내", "외부발송", "Y", "51170910", "우편통신비", 820, 50, 10, 388000, 396000, 398000, "보험계약 주요 안내문 정기 발송", "발송건수 유지, 우편 단가 인상분 일부 반영", "법정 안내문 발송 누락 0건", "고객안내문_발송계획.docx"],
  ["REQ-006", "기존", "영업지원실", "교육지원팀", "302011", "FC교육P", "정하늘", "FC 교육 콘텐츠 제작", "교육", "외부제작", "Y", "51150220", "교육훈련비", 12000, 3, 1, 25000, 27000, 28000, "상품 개정 및 민원예방 교육 콘텐츠 제작", "기존 2종에서 3종으로 제작 범위 확대", "콘텐츠 3종 제작, 수료율 95% 이상", "FC교육콘텐츠_제작계획.pptx"],
  ["REQ-007", "신규", "고객지원실", "품질관리팀", "301118", "상담품질P", "이도윤", "AI 상담품질 모니터링 파일럿", "AI파일럿", "외부솔루션", "Y", "51210910", "전산개발비", 15000, 1, 3, null, null, null, "상담 녹취 기반 품질 모니터링 자동화 가능성 검증", "파일럿 3개월 라이선스 및 모델 튜닝 비용", "샘플 5,000건 분석, 수작업 점검시간 30% 절감", "AI상담품질_파일럿_제안서.pptx"],
  ["REQ-008", "기존", "IT실", "인프라팀", "303001", "클라우드운영P", "장우진", "클라우드 사용료", "IT운영", "외부서비스", "Y", "51230110", "전산운영비", 7200, 12, 1, 79000, 83000, 85000, "상담/고객 데이터 처리 시스템 클라우드 운영", "월 평균 사용량 증가 및 백업 정책 강화 반영", "월 가용성 99.9%, 장애 복구시간 2시간 이내", "클라우드사용료_산출근거.xlsx"],
  ["REQ-009", "기존", "준법감시실", "내부통제팀", "304015", "내부통제P", "윤지호", "내부통제 교육 운영", "교육", "내부운영", "N", "51150220", "교육훈련비", 3200, 4, 1, 11800, 12200, 12400, "임직원 내부통제 및 금융소비자보호 교육", "분기별 교육 4회 운영", "필수교육 이수율 98% 이상", "내부통제교육_운영계획.docx"],
  ["REQ-010", "기존", "마케팅실", "광고심의팀", "301230", "광고심의P", "강다은", "광고심의 시스템 유지보수", "시스템유지보수", "외부용역", "Y", "51230110", "전산운영비", 4200, 12, 1, 47000, 48200, 49200, "광고심의 신청/승인 시스템 안정 운영", "월 유지보수 단가 소폭 인상", "장애 2시간 내 복구, 심의 리드타임 10% 단축", "광고심의시스템_유지보수계약.docx"],
  ["REQ-011", "기존", "고객지원실", "품질관리팀", "301118", "상담품질P", "이도윤", "상담사 평가 운영", "품질평가", "외부용역", "Y", "51240990", "지급수수료-기타", 1450, 80, 1, 101000, 106000, 108000, "상담 품질 평가 및 코칭 리포트 제공", "평가 대상 상담사 80명 기준 운영", "상담 품질점수 +3점, 재문의율 -5%", "상담사평가_운영계획.docx"],
  ["REQ-012", "기존", "고객전략실", "VOC분석팀", "301330", "VOC분석P", "한소희", "VOC 정기 조사 비용", "고객조사", "외부조사", "Y", "51240990", "지급수수료-기타", 10500, 2, 1, 20000, 20500, 20800, "고객 불편요인 및 서비스 만족도 정기 조사", "상하반기 각 1회 조사 수행", "VOC 개선과제 8건 도출, NPS +2점", "VOC조사_제안서.pptx"],
  ["REQ-013", "기존", "경영지원실", "총무팀", "305011", "총무P", "오현우", "사무환경 개선 소모품비", "일반운영", "내부운영", "N", "51163990", "잡비-기타", 250, 120, 1, 28500, 29200, 29800, "부서 공용 소모품 및 사무환경 개선", "소모품 단가 및 수량 소폭 증가", "분기별 재고 부족 0건", "사무환경개선_소모품계획.xlsx"],
  ["REQ-014", "기존", "리스크관리실", "모델검증팀", "306021", "리스크모델P", "문채원", "리스크 모델 검증 자문료", "전문자문", "외부자문", "Y", "51240990", "지급수수료-기타", 28000, 2, 1, 43000, 47000, 50000, "리스크 모델 정합성 및 규제 대응 검증", "검증 대상 모델 2건으로 확대", "검증보고서 2건, 개선권고 이행률 100%", "리스크모델검증_자문계획.docx"],
  ["REQ-015", "신규", "ESG실", "ESG전략팀", "307010", "ESG전략P", "배수빈", "탄소배출 데이터 관리 체계 구축", "ESG", "외부용역", "Y", "51210910", "전산개발비", 22000, 1, 2, null, null, null, "탄소배출 산정 및 보고 데이터 관리체계 구축", "현황 진단 1회, 관리 템플릿/대시보드 구축 1회", "보고 소요시간 30% 단축, 누락 항목 0건", "탄소배출데이터_구축기획서.pptx"],
  ["REQ-016", "기존", "인사실", "복지팀", "305120", "임직원복지P", "노지민", "임직원 복지포인트", "복리후생", "내부운영", "N", "51180110", "복리후생비", 650, 1200, 1, 740000, 760000, 768000, "임직원 복지포인트 정기 지급", "대상 인원 증가 및 포인트 단가 일부 조정", "지급 정확도 100%, 문의 처리 3영업일 이내", "복지포인트_편성근거.xlsx"],
  ["REQ-017", "기존", "마케팅실", "디지털마케팅팀", "301250", "디지털마케팅P", "송지안", "앱 푸시 캠페인 운영비", "마케팅운영", "외부서비스", "Y", "51140220", "광고선전비", 850, 100, 4, 270000, 292000, 310000, "앱 기반 고객 안내 및 캠페인 운영", "캠페인 횟수 3회에서 4회로 확대", "캠페인 클릭률 4.0% 이상, 유지율 +2%p", "앱푸시캠페인_운영계획.pptx"],
  ["REQ-018", "기존", "소비자보호실", "민원예방팀", "300640", "민원예방P", "류준영", "고객 민원 예방 콘텐츠 제작", "민원예방", "외부제작", "Y", "51140220", "광고선전비", 9000, 4, 1, 30000, 33000, 34500, "반복 민원 유형에 대한 예방 콘텐츠 제작", "콘텐츠 4종 제작, 채널별 활용", "반복 민원 5% 감소, 콘텐츠 조회 10만건", "민원예방콘텐츠_기획서.pptx"],
  ["REQ-019", "기존", "고객전략실", "데이터분석팀", "301331", "고객데이터P", "서아린", "고객 세그먼트 분석툴 라이선스", "데이터분석", "외부서비스", "Y", "51230110", "전산운영비", 6800, 12, 1, 72000, 75500, 79000, "고객 세그먼트 분석 및 캠페인 타깃팅 고도화", "월 라이선스 비용 6,800천원", "타깃 캠페인 반응률 +3%p", "세그먼트분석툴_라이선스근거.docx"],
  ["REQ-020", "기존", "보험운영실", "지급심사팀", "308022", "지급심사P", "임도현", "보험금 지급심사 외부 감정료", "심사감정", "외부위탁", "Y", "51240990", "지급수수료-기타", 520, 260, 1, 122000, 126000, 128000, "고액/분쟁 건 외부 전문 감정 수행", "감정 단가 인상 및 예상 건수 증가 반영", "감정 리드타임 7영업일 이내", "외부감정료_산출근거.xlsx"],
  ["REQ-021", "기존", "IT실", "보안팀", "303050", "정보보안P", "차예린", "정보보안 취약점 진단", "정보보안", "외부용역", "Y", "51240990", "지급수수료-기타", 18500, 2, 1, 35000, 36000, 36500, "대외서비스 및 내부 시스템 취약점 진단", "진단 범위 2회 유지, 단가 인상 반영", "고위험 취약점 조치율 100%", "정보보안진단_견적비교.xlsx"],
  ["REQ-022", "신규", "영업지원실", "채널전략팀", "302070", "채널전략P", "권태민", "영업채널 성과 시뮬레이터 구축", "분석도구", "외부개발", "Y", "51210910", "전산개발비", 30000, 1, 1, null, null, null, "채널별 성과와 비용을 비교하는 시뮬레이터 구축", "프로토타입 개발 및 사용자 테스트 1회", "채널별 예측 리포트 월 1회, 수작업 40% 절감", "성과시뮬레이터_구축기획.pptx"],
  ["REQ-023", "기존", "재무관리실", "예산관리팀", "309001", "예산관리P", "홍서연", "예산관리 워크숍 운영비", "워크숍", "내부운영", "N", "51123990", "회의비-기타", 180, 80, 1, 13200, 13900, 14200, "예산 프로세스 개선 워크숍 운영", "참석자 80명 기준 장소/식음료 비용", "개선과제 5건 도출, 만족도 4.3점 이상", "예산관리워크숍_운영안.docx"],
  ["REQ-024", "기존", "브랜드실", "브랜드전략팀", "301410", "브랜드전략P", "김나은", "브랜드 캠페인 영상 제작", "브랜드", "외부제작", "Y", "51140220", "광고선전비", 26000, 3, 1, 62000, 65000, 67000, "브랜드 인지도 제고를 위한 캠페인 영상 제작", "영상 2편에서 3편으로 확대 제작", "영상 조회 50만회, 브랜드 호감도 +2%p", "브랜드영상_제작계획.pptx"],
];

function cagr(start, end, periods) {
  if (!start || !end || start <= 0 || end <= 0) return null;
  return Math.pow(end / start, 1 / periods) - 1;
}

function pct(value) {
  return value == null || Number.isNaN(value) ? null : Math.round(value * 1000) / 10;
}

function classify(row) {
  const requestAmount = Math.round(row.p * row.q * row.f);
  const histCagr = cagr(row.y2023, row.y2025, 2);
  const requestGrowth = row.y2025 ? requestAmount / row.y2025 - 1 : null;
  const historyGap = histCagr == null || requestGrowth == null ? null : requestGrowth - histCagr;
  const excessVsCorp = historyGap == null ? null : historyGap - corpIncrease;
  const cpiExcess = row.external === "Y" && requestGrowth != null ? requestGrowth - cpiGrowth : null;

  let level = "승인";
  let basis = "과거 연평균증가율 + 전사 집행률 증가폭";
  let reason = "과거 추이와 전사 사업비집행률 증가폭 범위 내";
  let confidence = "높음";
  let confidenceReason = "과거 데이터 기반 증감폭이 명확하게 수학적으로 검증됨";

  if (row.newType === "신규") {
    level = "근거보완필요";
    basis = "신규업무 검토 기준";
    reason = "과거 실적이 없어 사업 필요성, 1회성/반복성, 견적 타당성 확인 필요";
    confidence = "낮음";
    confidenceReason = "과거 실적이 없는 신규 사업이므로 사람의 주관적 판단이 필수적임";
  } else {
    if (excessVsCorp != null && excessVsCorp >= 0.08) {
      level = "감액";
      reason = "익년도 신청 증가율이 과거 연평균 증가율과 전사 집행률 증가폭을 크게 초과";
    } else if (excessVsCorp != null && excessVsCorp >= 0.01) {
      level = "근거보완필요";
      reason = "익년도 신청 증가율이 과거 추이 대비 높아 추가 근거 확인 필요";
    }

    if (row.external === "Y") {
      confidence = "중간";
      confidenceReason = "증감 계산은 수치상 정상이나, 외부 견적서 및 용역 계약의 타당성을 눈으로 확인 요망";
      
      if (cpiExcess != null && cpiExcess >= 0.02) {
        level = "감액";
        basis = "CPI 상승률 + 1~2%p 허용범위";
        reason = "외부지출 단가/용역비 증가율이 CPI 기준을 2%p 이상 초과";
      } else if (cpiExcess != null && cpiExcess >= 0.01 && level !== "감액") {
        level = "근거보완필요";
        basis = "CPI 상승률 + 1~2%p 허용범위";
        reason = "외부지출 증가율이 CPI 기준을 1%p 이상 초과";
      }
    }
  }

  const baseScore = { 승인: 25, 증액: 45, 근거보완필요: 65, 감액: 85, 반려: 95 }[level] || 50;
  const riskScore = Math.min(99, Math.round(baseScore + Math.max(0, excessVsCorp || 0) * 100));
  let recommended = requestAmount;
  if (row.newType === "신규") {
    recommended = Math.round(requestAmount * 0.85);
  } else if (row.external === "Y" && cpiExcess != null && cpiExcess > 0.01) {
    recommended = Math.round(row.y2025 * (1 + cpiGrowth + 0.01));
  } else if (excessVsCorp != null && excessVsCorp > 0.01) {
    recommended = Math.round(row.y2025 * (1 + (histCagr || 0) + corpIncrease + 0.01));
  }
  recommended = Math.min(requestAmount, Math.max(0, recommended));

  return { requestAmount, histCagr, requestGrowth, historyGap, excessVsCorp, cpiExcess, level, confidence, confidenceReason, basis, reason, riskScore, recommended };
}

function rootCause(row, calc) {
  if (row.newType === "신규") return "신규업무로 과거 실적 없음";
  if (row.external === "Y" && calc.cpiExcess != null && calc.cpiExcess >= 0.01) return "외부지출 단가/용역비 상승";
  if (calc.requestGrowth != null && calc.requestGrowth > 0.1) return "P/Q/F 중 신청 세부 산식 변동 확인 필요";
  return "전년 수준 유지 또는 소폭 증감";
}

function questions(row, calc) {
  if (row.newType === "신규") {
    return [
      "기존 유사업무 또는 타 부서 수행업무로 대체할 수 없는 이유는 무엇입니까?",
      "해당 비용은 2026년 1회성입니까, 2027년 이후 반복비용으로 이어집니까?",
      "성과를 판단할 KPI와 목표값 산출 근거는 무엇입니까?",
      "외부 견적 또는 벤치마크는 몇 건을 비교했습니까?",
      "파일럿 또는 축소 범위로 수행할 경우 필요한 최소 예산은 얼마입니까?",
    ];
  }
  if (row.external === "Y" && calc.cpiExcess != null && calc.cpiExcess >= 0.01) {
    return [
      "단가 또는 용역비 증가율이 CPI 상승률을 초과하는 계약·견적 근거는 무엇입니까?",
      "전년과 비교해 업무 범위, 산출물, 투입 인력, 수행 기간이 동일합니까?",
      "경쟁견적 또는 기존 계약 단가와 비교했을 때 신청 단가가 적정한 근거는 무엇입니까?",
      "필수 범위와 선택 범위를 분리하면 삭감 가능한 금액은 얼마입니까?",
      "계약 변경, 물량 증가, 추가 과업 등으로 2026년 중 추가 증액 가능성이 있습니까?",
    ];
  }
  if (calc.level === "위험" || calc.level === "주의") {
    return [
      "증가분은 P(단가), Q(물량), F(횟수) 중 어느 요인이 주도합니까?",
      "과거 3개년 실적 추이보다 높은 증가율이 필요한 사업상 근거는 무엇입니까?",
      "전년 실적 수준으로 편성할 경우 수행 불가능한 업무 범위는 무엇입니까?",
      "신청금액 중 계약 확정분과 추정분을 구분하면 각각 얼마입니까?",
      "하반기 추가 집행 또는 불용 가능성을 판단할 수 있는 선행지표는 무엇입니까?",
    ];
  }
  return [
    "전년 실적 대비 동일 수준으로 집행 가능한지 확인 부탁드립니다.",
    "P/Q/F 산식 중 전년 대비 변경된 항목이 있는지 확인 부탁드립니다.",
    "불용 가능성이 있는 선택 항목 또는 예비성 비용이 포함되어 있습니까?",
    "기대효과 KPI의 측정 방법과 담당자는 확정되어 있습니까?",
    "첨부 보고서의 산출근거와 신청 요약 금액이 일치합니까?",
  ];
}

function priority(level) {
  return { 정상: 1, 주의: 2, 신규검토: 3, 위험: 4 }[level] || 0;
}

const generatedRows = [];
let reqCounter = 1;

for (let i = 0; i < 3000; i++) {
  const seed = seedRows[Math.floor(Math.random() * seedRows.length)];
  const r = [...seed];
  
  // ID
  r[0] = `REQ-${String(reqCounter++).padStart(4, '0')}`;
  
  // Jitter +/- 15%
  const noise = () => 0.85 + Math.random() * 0.30;
  
  // Amounts and quantites
  if (typeof r[13] === 'number') r[13] = Math.max(1, Math.round(r[13] * noise())); // p
  if (typeof r[14] === 'number') r[14] = Math.max(1, Math.round(r[14] * noise())); // q
  // f is usually small, maybe keep it same or occasionally +1
  if (typeof r[15] === 'number' && Math.random() > 0.8) r[15] += 1;
  
  if (r[16] != null) r[16] = Math.round(r[16] * noise()); // y2023
  if (r[17] != null) r[17] = Math.round(r[17] * noise()); // y2024
  if (r[18] != null) r[18] = Math.round(r[18] * noise()); // y2025
  
  const [
    id, newType, division, team, deptCode, dept, owner, work, category, spendType, external, acct, acctName,
    p, q, f, y2023, y2024, y2025, purpose, detail, kpi, report,
  ] = r;
  
  const base = { id, newType, division, team, deptCode, dept, owner, work, category, spendType, external, acct, acctName, p, q, f, y2023, y2024, y2025, purpose, detail, kpi, report };
  const calc = classify(base);
  const qs = questions(base, calc);
  
  generatedRows.push({
    ...base,
    ...calc,
    matchKey: `${deptCode}_${category}_${acct}`,
    rootCause: rootCause(base, calc),
    priority: priority(calc.level),
    questions: qs,
    status: calc.level === "정상" ? "AI검토완료" : "재무관리 검토필요",
    delta: calc.requestAmount - calc.recommended,
  });
}

const rows = generatedRows.sort((a, b) => b.priority - a.priority || b.requestAmount - a.requestAmount);

function csvCell(value) {
  if (value == null) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function writeCsv(fileName, headers, bodyRows) {
  const csv = [headers, ...bodyRows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  await fs.writeFile(path.join(outDir, fileName), "\uFEFF" + csv, "utf8");
}

function colName(index) {
  let n = index;
  let s = "";
  while (n > 0) {
    n -= 1;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

function addSheet(workbook, name, title, headers, bodyRows, tableName) {
  const ws = workbook.worksheets.add(name);
  ws.showGridLines = false;
  const cols = headers.length;
  const endCol = colName(cols);
  ws.getRange(`A1:${endCol}1`).merge();
  ws.getRange("A1").values = [[title]];
  ws.getRange("A1").format = { fill: "#16324F", font: { bold: true, color: "#FFFFFF", size: 14 } };
  ws.getRangeByIndexes(2, 0, 1, cols).values = [headers];
  if (bodyRows.length) ws.getRangeByIndexes(3, 0, bodyRows.length, cols).values = bodyRows;
  ws.getRangeByIndexes(2, 0, 1, cols).format = {
    fill: "#E8F1FA",
    font: { bold: true, color: "#102A43" },
    borders: { preset: "all", style: "thin", color: "#B7C7D6" },
    wrapText: true,
  };
  ws.getRangeByIndexes(3, 0, Math.max(1, bodyRows.length), cols).format = {
    borders: { preset: "all", style: "thin", color: "#D9E2EC" },
    wrapText: true,
    font: { size: 10 },
  };
  ws.getRangeByIndexes(0, 0, Math.max(4, bodyRows.length + 3), cols).format.columnWidthPx = 128;
  try {
    ws.freezePanes.freezeRows(3);
  } catch {}
  try {
    ws.tables.add(`A3:${endCol}${bodyRows.length + 3}`, true, tableName);
  } catch {}
  return ws;
}

const requestHeaders = ["신청ID", "신규구분", "본부/실", "팀/사업부", "담당부서코드", "담당부서명", "담당자", "업무명", "업무유형", "지출성격", "외부지출여부", "계정코드", "계정명", "P_가격_천원", "Q_수량", "F_빈도", "신청금액_천원", "전년편성금액_천원", "전년실적금액_천원", "업무목적_요약", "편성세부내역", "기대효과_KPI", "첨부보고서명", "매칭키", "입력상태"];
const requestBody = rows.map((r) => [r.id, r.newType, r.division, r.team, r.deptCode, r.dept, r.owner, r.work, r.category, r.spendType, r.external, r.acct, r.acctName, r.p, r.q, r.f, r.requestAmount, r.y2025, r.y2025, r.purpose, r.detail, r.kpi, r.report, r.matchKey, "정상입력"]);

const trendHeaders = ["매칭키", "신청ID", "업무명", "업무유형", "외부지출여부", "2023실적_천원", "2024실적_천원", "2025전망_천원", "과거연평균증가율_%", "2026신청금액_천원", "2026신청증가율_%", "과거추이대비초과_%p", "전사집행률증가폭_%p", "CPI상승률_%", "CPI대비초과_%p", "비교기준", "이상레벨", "주요원인", "검토우선순위"];
const trendBody = rows.map((r) => [r.matchKey, r.id, r.work, r.category, r.external, r.y2023, r.y2024, r.y2025, pct(r.histCagr), r.requestAmount, pct(r.requestGrowth), pct(r.historyGap), corpIncreasePp, cpiGrowthPp, pct(r.cpiExcess), r.basis, r.level, r.rootCause, r.priority]);

const benchmarkHeaders = ["구분", "지표명", "2023", "2024", "2025", "2026판정기준", "단위", "Agent_적용방법"];
const benchmarkBody = [
  ["전사기준", "사업비집행률", 96.0, 98.0, 100.0, corpIncreasePp, "%p", "과거 연평균 증가율 대비 익년도 신청 증가율의 추가 초과폭 판단"],
  ["외부기준", "소비자물가지수 상승률", 3.6, 3.2, 3.1, cpiGrowthPp, "%", "외부지출 단가/용역비 증가가 CPI +1~2%p를 초과하는지 판단"],
  ["판정룰", "정상 기준", "", "", "", "초과폭 < +1%p", "rule", "과거추이+전사기준 또는 CPI 기준 내"],
  ["판정룰", "주의 기준", "", "", "", "+1%p 이상", "rule", "재무관리 담당자 확인 질문 생성"],
  ["판정룰", "위험 기준", "", "", "", "+8%p 이상 또는 CPI +2%p 이상", "rule", "우선 검토 및 근거자료 확인 필요"],
  ["판정룰", "신규검토 기준", "", "", "", "과거 실적 없음", "rule", "유사업무, 1회성/반복성, KPI, 견적 타당성 확인"],
];

const aiHeaders = ["신청ID", "업무명", "담당부서명", "신청금액_천원", "AI이상레벨", "리스크점수", "판단요약", "비교기준", "과거연평균증가율_%", "신청증가율_%", "전사/CPI초과_%p", "P_Q_F_검토포인트", "예상질의_1", "예상질의_2", "예상질의_3", "예상질의_4", "예상질의_5", "재무관리_권고액_천원", "조정가능액_천원", "대시보드상태"];
const aiBody = rows.map((r) => [r.id, r.work, r.dept, r.requestAmount, r.level, r.riskScore, r.reason, r.basis, pct(r.histCagr), pct(r.requestGrowth), r.external === "Y" ? pct(r.cpiExcess) : pct(r.excessVsCorp), r.rootCause, ...r.questions, r.recommended, r.delta, r.status]);

const financeHeaders = ["신청ID", "업무명", "AI이상레벨", "재무관리_검토상태", "심의금액_천원", "현업통보금액_천원", "지원팀버퍼_A_천원", "지원팀버퍼_B_천원", "심의내용", "전년실적比_천원", "현업요청比_천원", "현업질의필요여부", "담당프로"];
const financeBody = rows.map((r) => {
  const bufferA = r.level === "위험" ? Math.round(r.delta * 0.5) : 0;
  const bufferB = r.level === "신규검토" ? Math.round(r.requestAmount * 0.1) : 0;
  const notified = Math.max(0, r.recommended - bufferA - bufferB);
  const review = r.level === "정상" ? "전년 수준 또는 기준 범위 내 편성 가능" : r.level === "신규검토" ? "신규업무 근거 확인 후 조건부 편성 검토" : "증가요인 확인 전까지 보수 편성";
  return [r.id, r.work, r.level, r.level === "정상" ? "검토완료" : "질의대기", r.recommended, notified, bufferA, bufferB, review, r.y2025 ? r.recommended - r.y2025 : "", r.recommended - r.requestAmount, r.level === "정상" ? "N" : "Y", "재무관리P"];
});

const qaHeaders = ["신청ID", "업무명", "질의번호", "현업에게_보낼_질문", "현업답변_샘플", "재검토포인트", "반영상태"];
const qaBody = rows.flatMap((r) =>
  r.questions.map((question, index) => [
    r.id,
    r.work,
    index + 1,
    question,
    r.level === "정상" ? "전년과 동일한 범위이며 첨부 산출근거와 신청 요약 금액이 일치합니다." : r.level === "신규검토" ? "기존 업무로 대체하기 어렵고 2026년 파일럿 결과에 따라 반복 여부를 재검토하겠습니다." : "단가 상승분과 물량 확대분을 구분한 추가 견적 자료를 제출하겠습니다.",
    "답변 근거가 금액 조정 또는 유지 판단에 충분한지 확인",
    "샘플",
  ]),
);

const dashboardHeaders = ["신청ID", "업무명", "담당부서", "신청금액_천원", "AI레벨", "리스크점수", "검토상태", "주요원인", "핵심질의", "재무관리권고액_천원", "조정가능액_천원", "우선순위"];
const dashboardBody = rows.map((r) => [r.id, r.work, r.dept, r.requestAmount, r.level, r.riskScore, r.status, r.rootCause, r.questions[0], r.recommended, r.delta, r.priority]);

const dictHeaders = ["파일/시트", "필드명", "한글의미", "예시", "Agent사용여부"];
const dictBody = [
  ["01_현업_예산신청", "신청ID", "예산신청 건별 고유 식별자", "REQ-004", "Y"],
  ["01_현업_예산신청", "P_가격_천원", "단가 또는 1회 비용, 천원 단위", "55,000", "Y"],
  ["01_현업_예산신청", "Q_수량", "대상 수량 또는 물량", "2", "Y"],
  ["01_현업_예산신청", "F_빈도", "발생 횟수 또는 기간", "1", "Y"],
  ["01_현업_예산신청", "신청금액_천원", "P*Q*F로 계산되는 신청금액", "110,000", "Y"],
  ["02_과거비용추이", "과거연평균증가율_%", "2023~2025 실적 기준 CAGR", "3.3", "Y"],
  ["02_과거비용추이", "2026신청증가율_%", "2025 전망 대비 2026 신청 증가율", "15.8", "Y"],
  ["03_판정기준", "CPI상승률", "외부지출 단가 검토용 소비자물가지수 상승률", "3.1%", "Y"],
  ["04_AI_검토결과", "AI이상레벨", "정상/주의/위험/신규검토 레벨", "위험", "Y"],
  ["04_AI_검토결과", "예상질의_1~5", "현업 확인을 위해 재무관리P에게 제시할 질문", "단가 상승 근거는?", "Y"],
  ["07_대시보드_입력", "검토상태", "대시보드 칸반/리스트 표시 상태", "재무관리 검토필요", "Y"],
];

await fs.mkdir(outDir, { recursive: true });
await writeCsv("budget_requests_2026.csv", requestHeaders, requestBody);
await writeCsv("expense_trends_3yr.csv", trendHeaders, trendBody);
await writeCsv("corp_execution_rate_and_cpi.csv", benchmarkHeaders, benchmarkBody);
await writeCsv("expected_ai_review_results.csv", aiHeaders, aiBody);
await writeCsv("finance_review_reply_2026.csv", financeHeaders, financeBody);
await writeCsv("question_answer_samples.csv", qaHeaders, qaBody);
await writeCsv("dashboard_input.csv", dashboardHeaders, dashboardBody);

const levelCounts = ["위험", "주의", "신규검토", "정상"].map((level) => [
  level,
  rows.filter((r) => r.level === level).length,
  rows.filter((r) => r.level === level).reduce((sum, r) => sum + r.requestAmount, 0),
]);
const totalAsk = rows.reduce((sum, r) => sum + r.requestAmount, 0);

const dataDictionary = `# Agent 개발·시연용 데이터 사전

이 데이터팩은 현업 예산신청 샘플과 재무관리 검토회신 샘플의 구조를 바탕으로 만든 더미 데이터입니다. 실제 내부 데이터가 아니며, 목요일 발표용 Agent 시연 흐름에 맞게 입력·기준·AI 기대결과·대시보드 입력을 분리했습니다.

## 파일 구성

| 파일 | 용도 |
|---|---|
| agent_demo_dataset.xlsx | 전체 데이터 통합 확인용 Excel |
| budget_requests_2026.csv | Agent 입력: 현업 예산신청 24건 |
| expense_trends_3yr.csv | 과거 3개년 비용 추이 및 증가율 기준 |
| corp_execution_rate_and_cpi.csv | 전사 사업비집행률 증가폭 및 CPI 기준 |
| expected_ai_review_results.csv | AI 검토 기대결과와 예상질의 |
| finance_review_reply_2026.csv | 재무관리 검토회신 데모 데이터 |
| question_answer_samples.csv | 현업 질의응답 샘플 |
| dashboard_input.csv | 대시보드 표시용 최소 입력 |

## 핵심 판정 기준

1. 기존 업무는 과거 3개년 연평균 비용증가율 대비 2026년 신청 증가율을 비교합니다.
2. 전사 사업비집행률 증가폭은 +${corpIncreasePp}%p로 두고, 이 기준을 과도하게 초과하는지 확인합니다.
3. 외부지출은 CPI 상승률 ${cpiGrowthPp}% 대비 +1~2%p 이상 초과하는지 별도 판단합니다.
4. 신규업무는 과거 실적이 없으므로 유사업무 대체 가능성, 1회성/반복성, KPI, 견적 타당성 중심으로 질의합니다.
`;
await fs.writeFile(path.join(outDir, "DATA_DICTIONARY.md"), dataDictionary, "utf8");

const workbook = Workbook.create();
const summary = workbook.worksheets.add("00_데모_요약");
summary.showGridLines = false;
summary.getRange("A1:H1").merge();
summary.getRange("A1").values = [["비용계획 사전검토 Agent 데모 데이터팩"]];
summary.getRange("A1").format = { fill: "#16324F", font: { bold: true, color: "#FFFFFF", size: 16 } };
summary.getRange("A3:B8").values = [
  ["항목", "내용"],
  ["데이터 목적", "목요일 발표용 Agent 개발·시연 입력 데이터"],
  ["신청 건수", `${rows.length}건`],
  ["총 신청금액", `${totalAsk.toLocaleString("ko-KR")}천원`],
  ["레벨 구성", levelCounts.map((x) => `${x[0]} ${x[1]}건`).join(", ")],
  ["원본 샘플", "현업 예산신청 양식 + 재무관리 검토회신 양식 기반 더미 확장"],
];
summary.getRange("A10:C14").values = [["AI레벨", "건수", "신청금액_천원"], ...levelCounts];
summary.getRange("E3:H9").values = [
  ["판정 기준", "정상", "주의", "위험"],
  ["기존업무", "초과폭 < +1%p", "+1%p 이상", "+8%p 이상"],
  ["외부지출", "CPI 이내", "CPI +1%p 이상", "CPI +2%p 이상"],
  ["신규업무", "해당없음", "해당없음", "신규검토로 분리"],
  ["출력", "검토완료", "근거확인 질의", "우선 검토"],
  ["목표", "단순 통과", "검토시간 단축", "재질의 감소"],
  ["주의", "최종판단 아님", "AI 브리프", "재무관리P 판단"],
];
summary.getRange("A3:B3").format = { fill: "#E8F1FA", font: { bold: true, color: "#102A43" }, borders: { preset: "all", style: "thin", color: "#B7C7D6" } };
summary.getRange("A4:B8").format = { borders: { preset: "all", style: "thin", color: "#D9E2EC" }, wrapText: true };
summary.getRange("A10:C10").format = { fill: "#E8F1FA", font: { bold: true, color: "#102A43" }, borders: { preset: "all", style: "thin", color: "#B7C7D6" } };
summary.getRange("A11:C14").format = { borders: { preset: "all", style: "thin", color: "#D9E2EC" } };
summary.getRange("E3:H9").format = { borders: { preset: "all", style: "thin", color: "#D9E2EC" }, wrapText: true };
summary.getRange("A1:H20").format.columnWidthPx = 145;
try {
  const chart = summary.charts.add("bar", summary.getRange("A10:B14"));
  chart.title = "AI 레벨별 신청 건수";
  chart.hasLegend = false;
  chart.setPosition("E11", "H24");
} catch {}

addSheet(workbook, "01_현업_예산신청", "Agent 입력 데이터: 현업 예산신청 정규화", requestHeaders, requestBody, "T_BudgetRequests");
addSheet(workbook, "02_과거비용추이", "과거 3개년 비용 추이 및 이상 레벨링 계산 근거", trendHeaders, trendBody, "T_ExpenseTrends");
addSheet(workbook, "03_판정기준", "전사 사업비집행률 증가폭 및 CPI 기준", benchmarkHeaders, benchmarkBody, "T_Benchmarks");
addSheet(workbook, "04_AI_검토결과", "Agent 기대 출력: 1차 검토 브리프 및 현업 예상질의", aiHeaders, aiBody, "T_AIResults");
addSheet(workbook, "05_재무관리_회신", "재무관리 담당자 검토회신 데모 데이터", financeHeaders, financeBody, "T_FinanceReply");
addSheet(workbook, "06_질의응답_샘플", "현업 확인 단계 질의응답 샘플", qaHeaders, qaBody, "T_QA");
addSheet(workbook, "07_대시보드_입력", "대시보드 표시용 통합 입력", dashboardHeaders, dashboardBody, "T_DashboardInput");
addSheet(workbook, "99_데이터사전", "한글 데이터 사전", dictHeaders, dictBody, "T_DataDictionary");

const errorScan = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 50 },
  maxChars: 1000,
});

const renderSizes = ["Skipped PNG rendering for 3000 rows"];

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(path.join(outDir, "agent_demo_dataset_3000.xlsx"));
await fs.rm(path.join(outDir, "agent_demo_dataset_3000.xlsx.inspect.ndjson"), { force: true });

console.log(JSON.stringify({
  outDir,
  requestCount: rows.length,
  qaCount: qaBody.length,
  levelCounts,
  renderSizes,
  errorScan: errorScan.ndjson || "no formula error matches",
}, null, 2));

