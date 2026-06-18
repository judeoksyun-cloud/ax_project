# 비용계획 협업 검토 대시보드

재무관리 담당자가 대량의 비용신청을 더 빠르고 일관되게 검토할 수 있도록 만든 협업형 AI 검토 시스템이다.  
이 프로젝트의 목적은 `자동 승인`이 아니라 `검토 준비 자동화`다. 즉, 수십~수백 건의 신청 중에서 무엇을 먼저 봐야 하는지 선별하고, 왜 더 봐야 하는지 설명하고, 현업에 어떤 질문을 해야 하는지 정리하고, 재무관리 담당자가 1차 판단까지 더 빠르게 진행할 수 있게 돕는다.

## 배포 URL

- 운영 대시보드: [https://axproject-delta.vercel.app/dashboard/](https://axproject-delta.vercel.app/dashboard/)
- 설정 확인 API: [https://axproject-delta.vercel.app/api/config](https://axproject-delta.vercel.app/api/config)

## 이 제품이 해결하려는 문제

비용계획 실무의 병목은 신청서 누락이 아니라, 재무관리 담당자가 아래 작업을 반복하는 데 많은 시간을 쓴다는 점이다.

1. 모든 신청건을 처음부터 다 읽기
2. 어떤 건을 먼저 볼지 우선순위 정하기
3. 과거 비용 추이, 전사 기준, CPI 기준, 설명 텍스트를 함께 비교하기
4. 현업에 보낼 질문을 직접 정리하기
5. 검토 메모와 1차 판단을 남기기

이 시스템은 이 병목을 줄이기 위해 설계됐다.

## 제품 한 줄 소개

`AI 1차 분석 + 질문 품질 검수 + 재무관리 1차 판단`을 한 화면에서 수행하는 비용계획 협업 검토 대시보드

## 핵심 가치

### 재무관리 담당자에게 주는 가치

- 먼저 볼 건을 빠르게 선별
- AI 분석결과와 신뢰도로 중점 검토 대상을 정렬
- 판단 근거를 짧게 확인하고 바로 1차 검토 시작
- 현업에 보낼 질문 품질 개선
- 브리프 안에서 메모와 1차 판단 완료

### 현업 담당자에게 주는 가치

- 왜 보완 요청이 왔는지 더 분명하게 이해
- 이미 적어둔 내용을 반복 질문받는 상황 감소

### 팀 리드에게 주는 가치

- 검토 출발점의 일관성 확보
- AI가 사람 판단을 침범하지 않는 구조 확인
- 발표/시연 가능한 화면과 흐름 확보

## 현재 구현된 기능

### 1. 학습데이터 로드

- Supabase에 적재된 110건 학습데이터 로드
- 신청건 목록, 상태, AI 분석결과, AI 신뢰도, 담당자, 업무유형 표시

### 2. AI 1차 분석

건별 재실행 또는 업로드형 일괄 분석 시 아래를 생성한다.

- `신규/기존` 라우팅
- `5단계 권고 액션`
  - 승인
  - 감액
  - 증액
  - 반려
  - 근거보완필요
- `AI 신뢰도`
  - 내부 계산: 1~10점
  - UI 표시: 높음 / 중간 / 낮음
- 판단 근거
- 요약 코멘트
- 현업 질문 후보
- 유사사례 참고

### 3. 질문 품질 검수 멀티에이전트

메인 AI가 만든 질문을 별도 검수 에이전트가 다시 본다.

검수 목적:

- 이미 신청서에 적힌 내용을 다시 묻지 않기
- 질문을 더 짧고 실행 가능한 형태로 바꾸기
- 현업 입장에서 불필요한 반감을 줄이기

### 4. 협업 브리프

선택 건 브리프에서 아래를 확인할 수 있다.

- AI 검토 상태
- AI 1차 분석 결과
- AI 신뢰도 `레벨 + 점수`
- AI 종합 코멘트
- AI 판단 근거
- 증가율 비교
- P/Q/F 입력값
- 재무관리 검토 메모
- 현업 보완 요청
- 유사사례 / 현업 답변

### 5. 재무관리 1차 검토

브리프 안에서 담당자가 아래를 수행할 수 있다.

- 검토 메모 입력
- `승인/감액/증액/반려/근거보완필요` 중 1차 판단 선택
- `재무관리 1차 검토 완료`
- 상태 이동 및 보드 반영

### 6. 업로드형 분석 흐름

- `현업 비용신청 파일 입력`
- 다중 파일 선택
- `AI 분석 일괄 실행`
- 진행 로그 확인
- 결과가 목록과 브리프에 반영

### 7. Vercel 배포

- 대시보드 정적 화면 배포
- `/api/config`, `/api/review` 서버 핸들러 배포
- 외부 접속 가능한 시연 환경 제공

## 현재 시스템 구조

```mermaid
flowchart LR
    A["Supabase 학습데이터"] --> B["대시보드"]
    C["업로드 Excel"] --> D["정규화"]
    D --> E["메인 AI 검토 에이전트"]
    E --> F["질문 품질 검수 에이전트"]
    F --> B
    B --> G["재무관리 메모"]
    G --> H["재무관리 1차 판단"]
```

## 에이전트 구조

### 메인 AI 검토 에이전트

역할:

- 신규/기존 구분
- 5단계 권고 액션 생성
- AI 신뢰도 점수 계산
- 판단 근거 생성
- 질문 후보 생성

### 질문 품질 검수 에이전트

역할:

- 본문에 이미 있는 내용을 다시 묻는 질문 제거
- 질문 재작성
- 더 실무적인 질문으로 정제

## AI 판단 원칙

### 기존업무

- 익년도 신청 증가율
- 가용 과거 증가율
- 신청 초과폭
- 전사 사업비집행률 기준 `2.5%`
- 외부지출 CPI 기준 `3.1%`

을 비교해 검토한다.

### 신규업무

- 사업 필요성
- KPI 명확성
- 비용 산출 근거
- 반복 비용 가능성

을 중심으로 검토한다.

### 신뢰도 해석

- `높음 (8~10점)`: AI 판단을 출발점으로 삼아도 비교적 안정적
- `중간 (4~7점)`: 수치는 볼 수 있지만 사람이 교차 검증해야 함
- `낮음 (1~3점)`: 사람이 직접 더 깊게 봐야 하는 건

중요한 점은, 신뢰도는 “자동 결정 확신”이 아니라 “사람이 어디에 더 시간을 써야 하는지”를 알려주는 신호라는 것이다.

## 사람 판단 경계

이 시스템은 아래를 하지 않는다.

- 최종 승인 자동화
- 최종 반려 자동화
- 감액/증액 자동 확정
- ERP 실연동
- 사람 승인 없는 자동 회신

AI는 어디까지나 `재무관리 1차 검토 브리프`를 만든다.  
최종 판단은 사람 수행이다.

## 기술 구성

- 프론트엔드: 정적 HTML / CSS / Vanilla JS
- 서버: `server.mjs`
- 데이터: Supabase
- AI 호출: BizRouter 호환 OpenAI API
- 배포: Vercel

## 주요 파일

```text
ax_project/
  AGENTS.md
  README.md
  progress.md
  server.mjs
  dashboard/
    index.html
    styles.css
    app.js
  public/
    dashboard/
  docs/
    prd.md
    customer.md
    architecture.md
    ai_review_agent_metaprompt.md
    validation_dataset_plan.md
```

## 로컬 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경변수 준비

`.env`에 아래 계열 값이 필요하다.

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` 또는 `SUPABASE_ANON_KEY`
- `BIZROUTER_API_KEY`
- `BIZROUTER_BASE_URL`
- `BIZROUTER_MODEL`

### 3. 서버 실행

```bash
node server.mjs
```

기본 로컬 주소:

- 대시보드: `http://127.0.0.1:4174/dashboard/`
- 설정 API: `http://127.0.0.1:4174/api/config`

## 시연 흐름

1. 대시보드 접속
2. 학습데이터 110건 로드 확인
3. AI 분석결과 / AI 신뢰도 기준으로 대상건 선별
4. 특정 건 브리프 열기
5. AI 재실행 또는 업로드형 일괄 실행
6. 브리프에서 메모 입력
7. `재무관리 1차 검토 완료`

## 문서

- 제품 방향: [docs/prd.md](C:\Users\user\Desktop\ax_project\docs\prd.md)
- 사용자 관점: [docs/customer.md](C:\Users\user\Desktop\ax_project\docs\customer.md)
- 구조 설명: [docs/architecture.md](C:\Users\user\Desktop\ax_project\docs\architecture.md)
- 프롬프트 설명: [docs/ai_review_agent_metaprompt.md](C:\Users\user\Desktop\ax_project\docs\ai_review_agent_metaprompt.md)
- 검증 설계: [docs/validation_dataset_plan.md](C:\Users\user\Desktop\ax_project\docs\validation_dataset_plan.md)
- 진행 기록: [progress.md](C:\Users\user\Desktop\ax_project\progress.md)

## 한 줄 결론

이 프로젝트는 “AI가 예산을 대신 승인하는 시스템”이 아니라, `재무관리 담당자가 더 빨리, 덜 흔들리며, 더 덜 중복되게 검토하도록 돕는 협업형 비용검토 시스템`이다.
