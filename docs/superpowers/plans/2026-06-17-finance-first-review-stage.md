# Finance First Review Stage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** AI 검토가 끝난 비용건에 대해 재무관리 담당자가 1차 판단을 선택하고, 완료 시 업무흐름을 `재무관리 검토완료` 단계로 넘긴다.

**Architecture:** 브리프 UI에 `재무관리 1차 판단` 선택과 완료 액션을 추가하고, 순수 유틸 함수로 상태 전환 규칙을 분리한다. 대시보드 렌더링은 기존 `workflowStatus`/`nextAction` 체계를 유지하되, 새 상태 `재무관리 검토완료`를 보드와 표시에 반영한다.

**Tech Stack:** Vanilla JS, HTML, CSS, Node test

---

### Task 1: 상태 전환 유틸 추가

**Files:**
- Create: `dashboard/finance-review-utils.js`
- Create: `dashboard/finance-review-utils.test.js`

- [ ] `AI 검토완료` 상태에서만 1차 검토 완료를 허용하는 순수 함수 추가
- [ ] 판단값별 다음 액션(`담당자 확정`/`질의 발송`)을 계산하는 순수 함수 추가
- [ ] 완료 시 `workflowStatus`, `financeDecision`, `memoNotes`를 반영하는 순수 함수 추가
- [ ] `node --test dashboard\finance-review-utils.test.js`로 검증

### Task 2: 브리프 UI와 버튼 연결

**Files:**
- Modify: `dashboard/index.html`
- Modify: `dashboard/styles.css`
- Modify: `dashboard/app.js`

- [ ] 브리프 메모 카드에 `재무관리 1차 판단` 선택 UI 추가
- [ ] 하단 액션에 `재무관리 1차 검토 완료` 버튼 id 부여 및 상태별 문구 조정
- [ ] 선택값/완료 상태를 렌더링하고 버튼 활성화 조건 연결
- [ ] 완료 클릭 시 선택 기록, 메모 반영, 상태 전환, 로그 기록 처리

### Task 3: 업무흐름/표시 반영

**Files:**
- Modify: `dashboard/index.html`
- Modify: `dashboard/app.js`

- [ ] 상단 workflow strip에 `재무관리 완료` 단계 반영
- [ ] 업무 흐름 보드와 상태 배지에 `재무관리 검토완료` 상태 추가
- [ ] 새 상태의 다음 액션과 필터 동작이 기존 보드/목록과 맞게 렌더링되도록 연결

### Task 4: 문서 및 검증

**Files:**
- Modify: `progress.md`

- [ ] `node --test dashboard\finance-review-utils.test.js` 재실행
- [ ] `node --check dashboard\app.js` 재실행
- [ ] 브라우저에서 `AI 검토완료 → 재무관리 검토완료` 상태 전환 확인
- [ ] `progress.md`에 상태 전환 기능 반영
