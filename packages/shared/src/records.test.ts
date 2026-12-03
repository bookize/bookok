import { test } from "node:test";
import assert from "node:assert/strict";
import { createRecordSchema, periodToRange, ratingSchema } from "./records.js";
import { isValidIsoDate, todayKst } from "./dates.js";

const bookId = "7d0d3c1e-4b0a-4f5e-9a4f-3f1b2c3d4e5f";

test("평점은 0.5 단위 0.5~5.0만 허용", () => {
  for (const ok of [0.5, 1, 3.5, 5]) assert.equal(ratingSchema.safeParse(ok).success, true);
  for (const bad of [0, 0.3, 5.5, 4.25]) assert.equal(ratingSchema.safeParse(bad).success, false);
});

test("미래 날짜와 없는 날짜는 거부", () => {
  assert.equal(createRecordSchema.safeParse({ bookId, readDate: "2999-01-01", rating: 4 }).success, false);
  assert.equal(createRecordSchema.safeParse({ bookId, readDate: "2026-02-30", rating: 4 }).success, false);
  assert.equal(createRecordSchema.safeParse({ bookId, readDate: todayKst(), rating: 4 }).success, true);
});

test("빈 서평은 undefined로 정규화", () => {
  const r = createRecordSchema.parse({ bookId, readDate: "2026-01-01", rating: 4, review: "   " });
  assert.equal(r.review, undefined);
});

test("기간 → 날짜 범위 (12월은 다음 해로 넘어감)", () => {
  assert.deepEqual(periodToRange({ period: "year", year: 2026 }), { from: "2026-01-01", to: "2027-01-01" });
  assert.deepEqual(periodToRange({ period: "month", year: 2026, month: 12 }), { from: "2026-12-01", to: "2027-01-01" });
  assert.equal(periodToRange({ period: "all" }), null);
});

test("KST 날짜 경계: UTC 15:00은 KST 다음 날", () => {
  assert.equal(todayKst(new Date("2026-12-31T15:00:00Z")), "2027-01-01");
  assert.equal(isValidIsoDate("2028-02-29"), true);
});
