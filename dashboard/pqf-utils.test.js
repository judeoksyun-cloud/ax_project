const test = require("node:test");
const assert = require("node:assert/strict");

const { buildPqfFromInputs } = require("./pqf-utils");

test("빈 값은 미입력 대상으로 분류한다", () => {
  const pqf = buildPqfFromInputs({
    pPrice: "",
    qQuantity: null,
    fFrequency: undefined,
  });

  assert.equal(pqf.p.present, false);
  assert.equal(pqf.p.rawValue, null);
  assert.equal(pqf.q.present, false);
  assert.equal(pqf.f.present, false);
  assert.equal(pqf.dominant, "P/Q/F 미입력");
});

test("숫자 0은 실제 입력값으로 유지한다", () => {
  const pqf = buildPqfFromInputs({
    pPrice: 0,
    qQuantity: "3",
    fFrequency: "12",
  });

  assert.equal(pqf.p.present, true);
  assert.equal(pqf.p.rawValue, 0);
  assert.equal(pqf.q.present, true);
  assert.equal(pqf.q.rawValue, 3);
  assert.equal(pqf.f.present, true);
  assert.equal(pqf.f.rawValue, 12);
});

test("입력된 실제값 기준으로 상대 폭과 중심 항목을 계산한다", () => {
  const pqf = buildPqfFromInputs({
    pPrice: "50",
    qQuantity: "10",
    fFrequency: "5",
  });

  assert.equal(pqf.p.rawValue, 50);
  assert.equal(pqf.q.rawValue, 10);
  assert.equal(pqf.f.rawValue, 5);
  assert.equal(pqf.p.relativeWidth, 1);
  assert.equal(pqf.q.relativeWidth, 0.2);
  assert.equal(pqf.f.relativeWidth, 0.1);
  assert.equal(pqf.dominant, "가격(P) 입력값 중심");
});
