import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clickRequestSchema,
  feedbackRequestSchema,
  recommendRequestSchema,
  recommendResponseSchema,
} from "./recommend-api.js";

const valid = { ageGroup: "30", kdc: ["1", "8"], pageRange: "201-350", concern: "이직을 고민 중인데 용기가 나지 않아요" };
const requestId = "6f1c2e7a-1b2c-4d3e-8f90-123456789abc";
const isbn = "9791162544327";

function firstMessage(input: unknown): string | undefined {
  const r = recommendRequestSchema.safeParse(input);
  return r.success ? undefined : r.error.issues[0]?.message;
}

test("정상 추천 요청은 통과하고 고민 앞뒤 공백은 지운다", () => {
  assert.deepEqual(recommendRequestSchema.parse(valid), valid);
  assert.equal(recommendRequestSchema.parse({ ...valid, concern: "  고민  " }).concern, "고민");
});

test("연령대: 초등(8)은 허용하지 않고, 14~60만 받는다", () => {
  for (const age of ["14", "20", "30", "40", "50", "60"]) {
    assert.equal(recommendRequestSchema.safeParse({ ...valid, ageGroup: age }).success, true, age);
  }
  for (const age of ["8", "10", "70", "", 30]) {
    assert.equal(firstMessage({ ...valid, ageGroup: age }), "연령대를 선택해주세요.", String(age));
  }
});

test("분야: 1~3개, 중복 없음, KDC 대주제 코드만", () => {
  assert.equal(firstMessage({ ...valid, kdc: [] }), "분야를 1개 이상 선택해주세요.");
  assert.equal(firstMessage({ ...valid, kdc: ["1", "2", "3", "4"] }), "분야는 3개까지 선택할 수 있어요.");
  assert.equal(firstMessage({ ...valid, kdc: ["1", "1"] }), "같은 분야를 두 번 선택할 수 없어요.");
  assert.equal(firstMessage({ ...valid, kdc: ["10"] }), "분야를 다시 선택해주세요.");
  assert.equal(firstMessage({ ...valid, kdc: ["x"] }), "분야를 다시 선택해주세요.");
});

test("분량은 정해진 값만", () => {
  for (const range of ["0-200", "201-350", "351+", "any"]) {
    assert.equal(recommendRequestSchema.safeParse({ ...valid, pageRange: range }).success, true, range);
  }
  assert.equal(firstMessage({ ...valid, pageRange: "500+" }), "분량을 선택해주세요.");
});

test("고민: 비었거나 공백뿐이거나 없거나 500자 초과면 거부", () => {
  assert.equal(firstMessage({ ...valid, concern: "" }), "고민을 입력해주세요.");
  assert.equal(firstMessage({ ...valid, concern: "   \n " }), "고민을 입력해주세요.");
  assert.equal(firstMessage({ ...valid, concern: undefined }), "고민을 입력해주세요.");
  assert.equal(firstMessage({ ...valid, concern: 123 }), "고민을 입력해주세요.");
  assert.equal(recommendRequestSchema.safeParse({ ...valid, concern: "가".repeat(500) }).success, true);
  assert.equal(firstMessage({ ...valid, concern: "가".repeat(501) }), "고민은 500자까지 입력할 수 있어요.");
});

test("모르는 필드는 버린다(업스트림에 그대로 넘기지 않기 위해)", () => {
  const parsed = recommendRequestSchema.parse({ ...valid, userId: "u1", extra: true });
  assert.deepEqual(Object.keys(parsed).sort(), ["ageGroup", "concern", "kdc", "pageRange"]);
});

test("추천 응답: 3권 이하, relaxSuggestions 없으면 빈 배열", () => {
  const item = {
    isbn,
    title: "책",
    author: "저자",
    coverUrl: "https://image.yes24.com/x.jpg",
    pages: null,
    reason: "이유",
    reasonType: "template",
    buyUrl: "https://www.yes24.com/p/1",
  };
  const ok = recommendResponseSchema.parse({ requestId, concernApplied: false, items: [item] });
  assert.deepEqual(ok.relaxSuggestions, []);
  assert.equal(recommendResponseSchema.safeParse({ requestId, concernApplied: true, items: [item, item, item, item] }).success, false);
  assert.equal(recommendResponseSchema.safeParse({ requestId: "x", concernApplied: true, items: [] }).success, false);
  assert.equal(recommendResponseSchema.safeParse({ requestId, concernApplied: true, items: [{ ...item, reasonType: "?" }] }).success, false);
});

test("피드백: 세 가지 의견만, 요청 ID·ISBN 형식 확인", () => {
  for (const vote of ["like", "already_read", "dislike"]) {
    assert.equal(feedbackRequestSchema.safeParse({ requestId, isbn, vote }).success, true, vote);
  }
  assert.equal(feedbackRequestSchema.safeParse({ requestId, isbn, vote: "up" }).success, false);
  assert.equal(feedbackRequestSchema.safeParse({ requestId: "x", isbn, vote: "like" }).success, false);
  assert.equal(feedbackRequestSchema.safeParse({ requestId, isbn: "123", vote: "like" }).success, false);
});

test("클릭: 구매 링크(buy)만 기록", () => {
  assert.equal(clickRequestSchema.safeParse({ requestId, isbn, target: "buy" }).success, true);
  assert.equal(clickRequestSchema.safeParse({ requestId, isbn, target: "library" }).success, false);
});
