import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { booksRoutes } from "./books.js";
import { createYes24Client, cleanAuthor, isbn10To13, toSummary } from "../lib/yes24.js";

const raw = {
  isbn13: "9791161571188",
  title: "불편한 편의점 - 김호연 장편소설",
  author: "김호연 지음",
  publisher: "나무옆의자",
  cover: "https://image.yes24.com/goods/1.jpg",
  publishDate: "20210414",
  goodsSortNm: "국내도서>소설/시/희곡>한국소설",
  starScore: 9.2,
  pages: 268,
  addOnLink: "https://www.yes24.com/addon?x=1",
  link: "https://www.yes24.com/p/1",
  contentDetail: { bookIntroduction: "소개", tableOfContents: "1장" },
};

/** 호출 기록을 남기는 가짜 YES24 */
function fakeYes24(handler: (url: string) => { status?: number; body?: unknown }) {
  const calls: string[] = [];
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    const { status = 200, body = {} } = handler(url);
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return { calls, client: createYes24Client({ apiKey: "secret", fetchImpl }) };
}

function appWith(client: ReturnType<typeof createYes24Client>) {
  const app = new Hono();
  app.route("/books", booksRoutes(() => client));
  app.onError((err, c) => (err instanceof HTTPException ? c.json({ error: err.message }, err.status) : c.json({ error: "x" }, 500)));
  return app;
}

test("원본 → 요약 변환: 평점 5점 환산, 날짜·저자·카테고리 정리", () => {
  const s = toSummary(raw)!;
  assert.equal(s.title, "불편한 편의점");
  assert.equal(s.author, "김호연");
  assert.equal(s.pubDate, "2021-04-14");
  assert.equal(s.categoryCode, "NOVEL");
  assert.equal(s.rating, 4.5); // 9.2 → round(9.2)=9 → 4.5
  assert.equal(s.pageCount, 268);
  assert.equal(s.buyUrl, "https://www.yes24.com/addon?x=1"); // 애드온 링크 우선, 가공 없음
});

test("ISBN13이 없는 상품은 제외, 평점 0은 평점 없음", () => {
  assert.equal(toSummary({ ...raw, isbn13: "" }), null);
  assert.equal(toSummary({ ...raw, starScore: 0 })!.rating, undefined);
});

test("저자 정리와 ISBN10→13", () => {
  assert.equal(cleanAuthor("홍길동 지음 / 김철수 옮김"), "홍길동");
  assert.equal(cleanAuthor(undefined), "저자 미상");
  assert.equal(isbn10To13("8932473900"), "9788932473901");
});

test("검색: 인증키 접두어, 결과 변환, 같은 검색은 캐시", async () => {
  const f = fakeYes24(() => ({ body: { data: { totalCount: 1, items: [raw] } } }));
  const app = appWith(f.client);
  const res = await app.request("/books/search?q=불편한");
  assert.equal(res.status, 200);
  const body = (await res.json()) as { totalResults: number; items: Array<{ isbn13: string }> };
  assert.equal(body.totalResults, 1);
  assert.equal(body.items[0].isbn13, "9791161571188");
  await app.request("/books/search?q=불편한");
  assert.equal(f.calls.length, 1, "두 번째 호출은 캐시에서 응답");
  assert.match(f.calls[0], /query=%EB%B6%88%ED%8E%B8%ED%95%9C/);
});

test("검색어가 비면 400, 업스트림 장애는 502(내부 오류 문구 노출 없음)", async () => {
  const bad = fakeYes24(() => ({ status: 500 }));
  const app = appWith(bad.client);
  assert.equal((await app.request("/books/search?q=")).status, 400);
  const res = await app.request("/books/search?q=책");
  assert.equal(res.status, 502);
  assert.doesNotMatch(JSON.stringify(await res.json()), /YES24 \/goods/);
});

test("상세: 없는 책은 404, 잘못된 ISBN은 400, 10자리는 13자리로 변환", async () => {
  const f = fakeYes24((url) => (url.includes("query=9788932473901") ? { body: { data: { items: [{ ...raw, isbn13: "9788932473901" }] } } } : { status: 404 }));
  const app = appWith(f.client);
  assert.equal((await app.request("/books/abc")).status, 400);
  assert.equal((await app.request("/books/9791161571188")).status, 404);
  const ok = await app.request("/books/8932473900");
  assert.equal(ok.status, 200);
  const body = (await ok.json()) as { description: string; toc: string };
  assert.equal(body.description, "소개");
  assert.equal(body.toc, "1장");
});

test("/home 은 ISBN 라우트에 가려지지 않는다", async () => {
  const f = fakeYes24(() => ({ body: { data: { items: [raw] } } }));
  const app = appWith(f.client);
  const res = await app.request("/books/home");
  assert.equal(res.status, 200);
  assert.match(f.calls[0], /category\/bestseller/);
});

test("검색 호출 제한: 분당 60회 초과 시 429", async () => {
  const f = fakeYes24(() => ({ body: { data: { items: [] } } }));
  const app = appWith(f.client);
  let last = 200;
  for (let i = 0; i < 61; i++) last = (await app.request(`/books/search?q=a${i}`)).status;
  assert.equal(last, 429);
});
