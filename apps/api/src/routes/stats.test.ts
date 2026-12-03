import { before, test } from "node:test";
import assert from "node:assert/strict";
import { statsResponseSchema, type BookDetail, type StatsResponse } from "@bookok/shared";
import type { Yes24Client } from "../lib/yes24.js";
import { createTestDb, testApp } from "../test/pglite.js";
import { recordsRoutes } from "./records.js";
import { statsRoutes } from "./stats.js";

const isbn = (n: number) => `97912000000${String(n).padStart(2, "0")}`;

/** n>=50 → SCIENCE, 40~49 → 쪽수 없음, 나머지 NOVEL 200쪽 */
const fakeYes24 = {
  async lookup(i: string): Promise<BookDetail> {
    const n = Number(i.slice(-2));
    return {
      isbn13: i,
      title: `책 ${n}`,
      author: "작가",
      publisher: "",
      coverUrl: "",
      pubDate: "",
      categoryCode: n >= 50 ? "SCIENCE" : "NOVEL",
      sourceCategory: "",
      pageCount: n >= 40 && n < 50 ? undefined : 200,
      buyUrl: "",
      description: "",
      toc: "",
    };
  },
} as unknown as Yes24Client;

let app: ReturnType<typeof testApp>;
const UID = "s-main";

before(async () => {
  const { db } = await createTestDb();
  app = testApp((a) => {
    a.route("/records", recordsRoutes({ db, getYes24: () => fakeYes24 }));
    a.route("/stats", statsRoutes({ db }));
  });
  const rows: [string, number, string, number, string?][] = [
    [UID, 1, "2026-01-15", 4],
    [UID, 51, "2026-01-20", 3.5],
    [UID, 2, "2026-03-31", 5, "HISTORY"],
    [UID, 41, "2026-02-28", 0.5],
    [UID, 3, "2025-12-31", 3],
    [UID, 4, "2024-07-01", 4],
    [UID, 5, "2024-02-29", 4],
    ["s-other", 6, "2026-01-15", 1], // 다른 사용자 기록은 섞이면 안 된다
  ];
  for (const [uid, n, readDate, rating, categoryOverride] of rows) {
    const res = await app.request("/records", {
      method: "POST",
      headers: { "x-test-uid": uid, "content-type": "application/json" },
      body: JSON.stringify({ isbn13: isbn(n), readDate, rating, categoryOverride }),
    });
    assert.equal(res.status, 201, await res.clone().text());
  }
});

async function stats(qs: string, uid = UID): Promise<StatsResponse> {
  const res = await app.request(`/stats${qs}`, { headers: { "x-test-uid": uid } });
  assert.equal(res.status, 200, await res.clone().text());
  return statsResponseSchema.parse(await res.json());
}

const counts = (s: StatsResponse) => Object.fromEntries(s.buckets.filter((b) => b.count).map((b) => [b.key, b.count]));

test("period=year: 12개월 버킷, 합계·평균·쪽수·카테고리·평점 분포", async () => {
  const s = await stats("?period=year&year=2026");
  assert.deepEqual(s.period, { period: "year", year: 2026 });
  assert.equal(s.totalCount, 4); // 2025-12-31 은 제외 (경계)
  assert.equal(s.avgRating, 3.3); // (4+3.5+5+0.5)/4 = 3.25 → 소수 1자리
  assert.equal(s.totalPages, 600); // 쪽수 없는 책은 0으로
  assert.deepEqual(s.buckets.map((b) => b.key), ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]);
  assert.deepEqual(counts(s), { "01": 2, "02": 1, "03": 1 });
  // count desc, 동률은 표준 카테고리 순서 (SCIENCE → HISTORY)
  assert.deepEqual(s.byCategory, [
    { category: "NOVEL", count: 2, ratio: 0.5 },
    { category: "SCIENCE", count: 1, ratio: 0.25 },
    { category: "HISTORY", count: 1, ratio: 0.25 },
  ]);
  assert.deepEqual(s.ratingDistribution.map((r) => r.rating), [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
  assert.deepEqual(
    s.ratingDistribution.filter((r) => r.count).map((r) => [r.rating, r.count]),
    [[0.5, 1], [3.5, 1], [4, 1], [5, 1]],
  );
  assert.deepEqual(s.availableYears, [2026, 2025, 2024]);
});

test("period=month: 그 달의 실제 일수만큼 일별 버킷 (윤년 2월 29일)", async () => {
  const feb = await stats("?period=month&year=2024&month=2");
  assert.equal(feb.buckets.length, 29);
  assert.equal(feb.buckets[28].key, "29");
  assert.deepEqual(counts(feb), { "29": 1 });
  assert.equal(feb.totalCount, 1);

  assert.equal((await stats("?period=month&year=2026&month=2")).buckets.length, 28);
  const mar = await stats("?period=month&year=2026&month=3");
  assert.equal(mar.buckets.length, 31);
  assert.deepEqual(counts(mar), { "31": 1 });
  assert.deepEqual(mar.period, { period: "month", year: 2026, month: 3 });
  assert.equal((await stats("?period=month&year=2026&month=4")).buckets.length, 30);
});

test("period=all(기본값): 연도별 오름차순, 빈 해도 0으로 채운다", async () => {
  const s = await stats("");
  assert.deepEqual(s.period, { period: "all" });
  assert.equal(s.totalCount, 7);
  assert.deepEqual(s.buckets, [
    { key: "2024", count: 2 },
    { key: "2025", count: 1 },
    { key: "2026", count: 4 },
  ]);
  assert.equal(s.avgRating, 3.4); // 24/7 = 3.43
  assert.equal(s.totalPages, 1200);
  const sum = s.byCategory.reduce((a, b) => a + b.ratio, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test("기록 없는 사용자: 0과 null, 평점 분포는 10칸 0", async () => {
  const s = await stats("?period=all", "s-empty");
  assert.equal(s.totalCount, 0);
  assert.equal(s.avgRating, null);
  assert.equal(s.totalPages, 0);
  assert.deepEqual(s.buckets, []);
  assert.deepEqual(s.byCategory, []);
  assert.equal(s.ratingDistribution.length, 10);
  assert.ok(s.ratingDistribution.every((r) => r.count === 0));
  assert.deepEqual(s.availableYears, []);
  assert.equal((await stats("?period=year&year=2026", "s-empty")).buckets.length, 12);
});

test("잘못된 기간은 400", async () => {
  for (const qs of ["?period=year", "?period=month&year=2026", "?period=month&year=2026&month=13", "?period=week"]) {
    const res = await app.request(`/stats${qs}`, { headers: { "x-test-uid": UID } });
    assert.equal(res.status, 400, qs);
  }
});
