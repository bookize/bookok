import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { bookSearchQuerySchema, type BookDetail, type BookSearchResult, type BookSummary } from "@bookok/shared";
import { createCache } from "../lib/cache.js";
import { env } from "../lib/env.js";
import { createYes24Client, Yes24Error, type Yes24Client } from "../lib/yes24.js";
import { rateLimit } from "../middleware/rate-limit.js";

const HOUR = 60 * 60 * 1000;

export function booksRoutes(getClient: () => Yes24Client = defaultClient) {
  const r = new Hono();
  const searchCache = createCache<BookSearchResult>(10 * 60 * 1000);
  const detailCache = createCache<BookDetail>(6 * HOUR);
  const homeCache = createCache<BookSummary[]>(HOUR);

  r.use("*", rateLimit(60, 60_000));

  r.get("/search", async (c) => {
    const parsed = bookSearchQuerySchema.safeParse(c.req.query());
    if (!parsed.success) {
      throw new HTTPException(400, { message: parsed.error.issues[0]?.message ?? "잘못된 요청입니다." });
    }
    const { q, page } = parsed.data;
    const key = `${q}|${page}`;
    const hit = searchCache.get(key);
    if (hit) return c.json(hit);
    const result = await upstream(() => getClient().search(q, page));
    searchCache.set(key, result);
    return c.json(result);
  });

  // 라우트 순서 주의: "/:isbn" 보다 먼저 등록해야 "home"이 ISBN으로 해석되지 않는다.
  r.get("/home", async (c) => {
    const kind = c.req.query("kind") === "new" ? "new" : "bestseller";
    let items = homeCache.get(kind);
    if (!items) {
      items = await upstream(() => getClient().list(kind, env.yes24HomeCategory, 10));
      homeCache.set(kind, items);
    }
    return c.json({ items });
  });

  r.get("/:isbn", async (c) => {
    const isbn = c.req.param("isbn");
    if (!/^(\d{13}|\d{9}[\dXx])$/.test(isbn)) {
      throw new HTTPException(400, { message: "ISBN 형식이 올바르지 않습니다." });
    }
    const hit = detailCache.get(isbn);
    if (hit) return c.json(hit);
    const book = await upstream(() => getClient().lookup(isbn));
    if (!book) throw new HTTPException(404, { message: "도서를 찾을 수 없습니다." });
    detailCache.set(isbn, book);
    return c.json(book);
  });

  return r;
}

export async function upstream<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HTTPException) throw err;
    console.error("YES24 upstream error:", err instanceof Yes24Error ? err.message : err);
    throw new HTTPException(502, { message: "도서 정보를 불러오지 못했습니다. 잠시 후 다시 시도해주세요." });
  }
}

let client: Yes24Client | null = null;
export function defaultClient(): Yes24Client {
  if (!env.yes24ApiKey) throw new HTTPException(503, { message: "도서 검색이 아직 설정되지 않았습니다." });
  client ??= createYes24Client({ apiKey: env.yes24ApiKey });
  return client;
}
