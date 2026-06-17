const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getActivityLogsToDisplay,
  getActivityLogToggleLabel,
  shouldShowActivityLogToggle,
} = require("./activity-log-utils");

test("기본 접힘 상태에서는 최근 로그만 보여준다", () => {
  const logs = ["1", "2", "3", "4", "5"];
  assert.deepEqual(getActivityLogsToDisplay(logs, false, 3), ["3", "4", "5"]);
});

test("펼침 상태에서는 전체 로그를 보여준다", () => {
  const logs = ["1", "2", "3", "4"];
  assert.deepEqual(getActivityLogsToDisplay(logs, true, 3), ["1", "2", "3", "4"]);
});

test("로그가 적으면 토글 버튼을 숨긴다", () => {
  assert.equal(shouldShowActivityLogToggle(["1", "2"], 3), false);
  assert.equal(shouldShowActivityLogToggle(["1", "2", "3", "4"], 3), true);
});

test("토글 버튼 문구는 접힘/펼침 상태에 맞게 바뀐다", () => {
  const logs = ["1", "2", "3", "4"];
  assert.equal(getActivityLogToggleLabel(logs, false, 3), "전체 로그 보기");
  assert.equal(getActivityLogToggleLabel(logs, true, 3), "로그 접기");
});
