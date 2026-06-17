const test = require("node:test");
const assert = require("node:assert/strict");

const { shouldShowFollowupQuestions, humanizeMemoNote } = require("./detail-utils");

test("승인이고 신뢰도가 높으면 추가 질문 섹션을 숨긴다", () => {
  const visible = shouldShowFollowupQuestions({
    aiLevel: "승인",
    aiConfidence: "높음",
  });

  assert.equal(visible, false);
});

test("승인이어도 신뢰도가 중간이면 추가 질문 섹션을 유지한다", () => {
  const visible = shouldShowFollowupQuestions({
    aiLevel: "승인",
    aiConfidence: "중간",
  });

  assert.equal(visible, true);
});

test("높은 신뢰도여도 승인 외 결과면 추가 질문 섹션을 유지한다", () => {
  const visible = shouldShowFollowupQuestions({
    aiLevel: "감액",
    aiConfidence: "높음",
  });

  assert.equal(visible, true);
});

test("영문 증가율 메모를 실무자용 한글 표현으로 바꾼다", () => {
  const text = humanizeMemoNote("requestGrowth 20.5%, historicalGrowth 6.4%, benchmark 2.5%, excess 14.1%p.");

  assert.equal(
    text,
    "익년도 신청 증가율 20.5%, 과거 증가율 6.4%, 비교 기준 2.5%, 신청 초과폭 14.1%p입니다.",
  );
});

test("reference_cases 관련 메모를 자연스러운 한글 표현으로 바꾼다", () => {
  const text = humanizeMemoNote("reference_cases는 포맷 참고용으로만 사용하고 결론을 그대로 복제하지 않음.");

  assert.equal(
    text,
    "유사 검토 참고사례는 형식 참고용으로만 사용하며, 결론을 그대로 복제하지 않습니다.",
  );
});
