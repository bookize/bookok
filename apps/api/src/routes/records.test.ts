import { before, test } from "node:test";
import assert from "node:assert/strict";
import { listRecordsResponseSchema, recordItemSchema, todayKst, type BookDetail, type CategoryCode } from "@bookok/shared";
import type { Db } from "../lib/db.js";
import type { Yes24Client } from "../lib/yes24.js";
import { createTestDb, testApp } from "../test/pglite.js";
import { meRoutes } from "./me.js";
import { recordsRoutes } from "./records.js";

const isbn = (n: number) => `97911000000${String(n).padStart(2, "0")}`;

function detail(n: number, categoryCode: CategoryCode = "NOVEL", pageCount: number | undefined = 200): BookDetail {
  return {
    isbn13: isbn(n),
    title: `책 ${n}`,
    author: "김작가",
    publisher: "출판사",
    coverUrl: "https://image.yes24.com/goods/x.jpg",
    pubDate: "2021-04-14",
    categoryCode,
    sourceCategory: "국내도서>소설/시/희곡>한국소설",
    pageCount,
    buyUrl: "https://www.yes24.com/p/1",
    description: "",
    toc: "",
  };
}

/** isbn 끝 두 자리 99 는 YES24 장애, 98 은 결과 없음 */
const lookups: string[] = [];
const fakeYes24 = {
  async lookup(i: string) {
    lookups.push(i);
    const n = Number(i.slice(-2));
    if (n === 99) throw new Error("upstream down");
    if (n === 98) return null;
    return detail(n, n >= 50 ? "SCIENCE" : "NOVEL");
  },
} as unknown as Yes24Client;

let db: Db;
let app: ReturnType<typeof testApp>;

before(async () => {
  ({ db } = await createTestDb());
  app = testApp((a) => {
    a.route("/records", recordsRoutes({ db, getYes24: () => fakeYes24 }));
    a.route("/me", meRoutes({ db }));
  });
});

function call(uid: string, method: string, path: string, body?: unknown) {
  return app.request(path, {
    method,
    headers: { "x-test-uid": uid, ...(body !== undefined ? { "content-type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function create(uid: string, n: number, readDate: string, extra: Record<string, unknown> = {}) {
  const res = await call(uid, "POST", "/records", { isbn13: isbn(n), readDate, rating: 4, ...extra });
  assert.equal(res.status, 201, await res.clone().text());
  return recordItemSchema.parse(await res.json());
}

test("POST: YES24에서 책을 가져와 books에 저장하고, 두 번째부터는 DB의 책을 쓴다", async () => {
  lookups.length = 0;
  const item = await create("u-create", 1, "2026-03-05", { rating: 4.5, review: "  좋았다  " });
  assert.equal(item.readDate, "2026-03-05");
  assert.equal(item.rating, 4.5);
  assert.equal(item.review, "좋았다");
  assert.equal(item.category, "NOVEL");
  assert.equal(item.categoryOverride, null);
  assert.deepEqual(item.book.authors, ["김작가"]);
  assert.equal(item.book.pageCount, 200);
  assert.deepEqual(lookups, [isbn(1)]);

  const other = await create("u-create2", 1, "2026-03-06", { categoryOverride: "POEM_ESSAY" });
  assert.equal(other.category, "POEM_ESSAY");
  assert.equal(other.book.id, item.book.id);
  assert.deepEqual(lookups, [isbn(1)], "이미 있는 책은 YES24를 다시 부르지 않는다");
});

test("POST: 같은 책·같은 날짜 중복은 409, 다른 날짜(재독)는 허용", async () => {
  await create("u-dup", 2, "2026-01-10");
  const dup = await call("u-dup", "POST", "/records", { isbn13: isbn(2), readDate: "2026-01-10", rating: 3 });
  assert.equal(dup.status, 409);
  assert.equal(((await dup.json()) as { error: string }).error, "같은 날짜에 이미 기록한 책입니다.");
  await create("u-dup", 2, "2026-02-10");
  // 다른 사용자는 같은 책·같은 날짜 가능
  await create("u-dup-other", 2, "2026-01-10");
});

test("POST: 입력 검증과 YES24 오류", async () => {
  const bad = async (body: unknown, status: number) => {
    const res = await call("u-val", "POST", "/records", body);
    assert.equal(res.status, status, JSON.stringify(body));
  };
  await bad({ isbn13: isbn(3), readDate: "2999-01-01", rating: 4 }, 400); // 미래
  await bad({ isbn13: isbn(3), readDate: "2026-02-30", rating: 4 }, 400); // 없는 날짜
  await bad({ isbn13: isbn(3), readDate: "2026-01-01", rating: 4.3 }, 400);
  await bad({ isbn13: "123", readDate: "2026-01-01", rating: 4 }, 400);
  await bad({ isbn13: isbn(3), readDate: "2026-01-01", rating: 4, categoryOverride: "NOPE" }, 400);
  await bad({ isbn13: isbn(98), readDate: "2026-01-01", rating: 4 }, 404);
  await bad({ isbn13: isbn(99), readDate: "2026-01-01", rating: 4 }, 502);
  const notJson = await app.request("/records", { method: "POST", headers: { "x-test-uid": "u-val" }, body: "{" });
  assert.equal(notJson.status, 400);
  // 오늘(KST)은 허용
  await create("u-val", 3, todayKst());
});

test("RLS: 다른 사용자의 기록은 조회·수정·삭제할 수 없다 (API 필터 + DB 정책)", async () => {
  const mine = await create("u-alice", 4, "2026-05-01");
  for (const [method, body] of [["GET"], ["PATCH", { rating: 1 }], ["DELETE"]] as const) {
    const res = await call("u-bob", method, `/records/${mine.id}`, body);
    assert.equal(res.status, 404, method);
  }
  const list = listRecordsResponseSchema.parse(await (await call("u-bob", "GET", "/records")).json());
  assert.equal(list.items.length, 0);

  // API의 user_id 조건 없이도 DB 정책이 막는지: bob 범위 트랜잭션에서 필터 없이 조회
  const bobId = (await db.query("SELECT id FROM users WHERE firebase_uid = 'u-bob'")).rows[0].id as string;
  const seen = await db.withUser(bobId, async (tx) => (await tx.query("SELECT id FROM reading_records")).rows);
  assert.equal(seen.length, 0);
  const updated = await db.withUser(bobId, async (tx) =>
    (await tx.query("UPDATE reading_records SET rating = 1 RETURNING id")).rows,
  );
  assert.equal(updated.length, 0);
  // bob 이 alice 의 user_id 로 기록을 넣는 것도 WITH CHECK 가 막는다
  const aliceId = (await db.query("SELECT id FROM users WHERE firebase_uid = 'u-alice'")).rows[0].id as string;
  await assert.rejects(
    db.withUser(bobId, (tx) =>
      tx.query("INSERT INTO reading_records (user_id, book_id, read_date, rating) VALUES ($1, $2, '2026-01-01', 3)", [
        aliceId,
        mine.book.id,
      ]),
    ),
    /row-level security/,
  );
  const still = await call("u-alice", "GET", `/records/${mine.id}`);
  assert.equal(((await still.json()) as { rating: number }).rating, 4);
});

test("GET 목록: (read_date DESC, id DESC) 키셋 페이지네이션", async () => {
  const uid = "u-page";
  const dates = ["2026-01-05", "2026-03-01", "2026-03-01", "2026-03-01", "2025-12-31", "2026-02-14"];
  for (const [i, d] of dates.entries()) await create(uid, 10 + i, d);

  const seen: { readDate: string; id: string }[] = [];
  let cursor: string | null = null;
  let pages = 0;
  do {
    const qs: string = `?limit=2${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const res = await call(uid, "GET", `/records${qs}`);
    assert.equal(res.status, 200);
    const body = listRecordsResponseSchema.parse(await res.json());
    seen.push(...body.items.map((x) => ({ readDate: x.readDate, id: x.id })));
    cursor = body.nextCursor;
    pages++;
  } while (cursor && pages < 10);

  assert.equal(pages, 3);
  assert.equal(seen.length, dates.length);
  assert.equal(new Set(seen.map((s) => s.id)).size, dates.length, "중복·누락 없음");
  const sorted = [...seen].sort((a, b) => (a.readDate === b.readDate ? (a.id < b.id ? 1 : -1) : a.readDate < b.readDate ? 1 : -1));
  assert.deepEqual(seen, sorted);
  assert.equal(seen[0].readDate, "2026-03-01");
  assert.equal(seen.at(-1)!.readDate, "2025-12-31");

  // 정확히 limit 개만 남으면 nextCursor 없음
  const exact = listRecordsResponseSchema.parse(await (await call(uid, "GET", "/records?limit=6")).json());
  assert.equal(exact.items.length, 6);
  assert.equal(exact.nextCursor, null);

  assert.equal((await call(uid, "GET", "/records?cursor=garbage")).status, 400);
  assert.equal((await call(uid, "GET", "/records?limit=0")).status, 400);
  assert.equal((await call(uid, "GET", "/records?month=3")).status, 400); // 연도 없이 월만
});

test("GET 목록: 연·월 기간과 카테고리(사용자 지정 우선) 필터", async () => {
  const uid = "u-filter";
  await create(uid, 51, "2026-03-31"); // SCIENCE
  await create(uid, 20, "2026-04-01"); // NOVEL
  await create(uid, 21, "2026-03-01", { categoryOverride: "SCIENCE" }); // NOVEL → SCIENCE
  await create(uid, 22, "2025-03-15"); // NOVEL

  const get = async (qs: string) =>
    listRecordsResponseSchema.parse(await (await call(uid, "GET", `/records${qs}`)).json()).items.map((x) => x.readDate);
  assert.deepEqual(await get("?year=2026&month=3"), ["2026-03-31", "2026-03-01"]);
  assert.deepEqual(await get("?year=2026"), ["2026-04-01", "2026-03-31", "2026-03-01"]);
  assert.deepEqual(await get("?category=SCIENCE"), ["2026-03-31", "2026-03-01"]);
  assert.deepEqual(await get("?category=NOVEL"), ["2026-04-01", "2025-03-15"]);
  assert.deepEqual(await get("?year=2025&category=NOVEL"), ["2025-03-15"]);
});

test("PATCH: 부분 수정, null/빈 값으로 지우기, updated_at 갱신, 날짜 변경 시 중복 409", async () => {
  const uid = "u-patch";
  const a = await create(uid, 30, "2026-06-01", { review: "처음", categoryOverride: "HISTORY" });
  await create(uid, 30, "2026-06-02");
  // RLS 테이블은 withUser 밖에서 읽을 수 없다 (app.user_id 가 '' 이면 uuid 캐스트 오류로 닫힌다)
  const userId = (await db.query("SELECT id FROM users WHERE firebase_uid = $1", [uid])).rows[0].id as string;
  const updatedAt = () =>
    db.withUser(userId, async (tx) =>
      (await tx.query("SELECT updated_at FROM reading_records WHERE id = $1", [a.id])).rows[0].updated_at as Date,
    );
  const before = await updatedAt();

  let res = await call(uid, "PATCH", `/records/${a.id}`, { rating: 2.5 });
  assert.equal(res.status, 200);
  let item = recordItemSchema.parse(await res.json());
  assert.equal(item.rating, 2.5);
  assert.equal(item.review, "처음");
  assert.equal(item.category, "HISTORY");

  res = await call(uid, "PATCH", `/records/${a.id}`, { review: "", categoryOverride: null });
  item = recordItemSchema.parse(await res.json());
  assert.equal(item.review, null);
  assert.equal(item.categoryOverride, null);
  assert.equal(item.category, "NOVEL");

  const after = await updatedAt();
  assert.ok(after.getTime() > before.getTime(), "updated_at 갱신");

  assert.equal((await call(uid, "PATCH", `/records/${a.id}`, { readDate: "2026-06-02" })).status, 409);
  assert.equal((await call(uid, "PATCH", `/records/${a.id}`, { rating: 7 })).status, 400);
  assert.equal((await call(uid, "PATCH", `/records/${a.id}`, {})).status, 400);
  assert.equal((await call(uid, "PATCH", `/records/not-a-uuid`, { rating: 3 })).status, 404);
});

test("DELETE 기록: 204 후 404", async () => {
  const uid = "u-del";
  const a = await create(uid, 31, "2026-07-01");
  assert.equal((await call(uid, "DELETE", `/records/${a.id}`)).status, 204);
  assert.equal((await call(uid, "GET", `/records/${a.id}`)).status, 404);
  assert.equal((await call(uid, "DELETE", `/records/${a.id}`)).status, 404);
});

test("DELETE /me: 소프트 삭제 후 사용자 데이터 접근은 403", async () => {
  const uid = "u-leave";
  await create(uid, 32, "2026-07-01");
  assert.equal((await call(uid, "DELETE", "/me")).status, 204);
  const row = (await db.query("SELECT deleted_at FROM users WHERE firebase_uid = $1", [uid])).rows[0];
  assert.ok(row.deleted_at);
  const res = await call(uid, "GET", "/records");
  assert.equal(res.status, 403);
  assert.equal(((await res.json()) as { error: string }).error, "탈퇴 처리된 계정입니다.");
  // 행이 없는 사용자도 204
  assert.equal((await call("u-never", "DELETE", "/me")).status, 204);
});
