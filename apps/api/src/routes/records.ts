import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import {
  createRecordByIsbnSchema,
  createRecordSchema,
  isValidIsoDate,
  listRecordsQuerySchema,
  periodToRange,
  updateRecordSchema,
  type BookDetail,
  type CategoryCode,
  type ListRecordsResponse,
  type RecordItem,
} from "@bookok/shared";
import { pgErrorCode, type Db, type Queryable, type Row } from "../lib/db.js";
import { resolveUserId } from "../lib/users.js";
import type { Yes24Client } from "../lib/yes24.js";
import type { AuthVars } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rate-limit.js";
import { defaultClient, upstream } from "./books.js";

export interface UserDataDeps {
  db: Db;
  getYes24?: () => Yes24Client;
}

/** POST /v1/records 본문: isbn13 + 기록 필드 */
export const createRecordBodySchema = createRecordSchema.omit({ bookId: true }).merge(createRecordByIsbnSchema);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 기록 + 책 요약. 카테고리는 사용자 지정 우선. 날짜는 to_char로 문자열화해 타임존 변환을 피한다. */
const RECORD_SELECT = `
  SELECT r.id, to_char(r.read_date, 'YYYY-MM-DD') AS read_date, r.rating::float8 AS rating, r.review,
         COALESCE(r.category_override, b.category_code) AS category, r.category_override, r.created_at,
         b.id AS book_id, b.isbn13, b.title, b.authors, b.publisher, b.cover_url, b.page_count
  FROM reading_records r JOIN books b ON b.id = r.book_id`;

function toItem(row: Row): RecordItem {
  const created = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
  return {
    id: row.id,
    readDate: row.read_date,
    rating: Number(row.rating),
    review: row.review ?? null,
    category: row.category as CategoryCode,
    categoryOverride: (row.category_override ?? null) as CategoryCode | null,
    createdAt: created.toISOString(),
    book: {
      id: row.book_id,
      isbn13: row.isbn13 ?? null,
      title: row.title,
      authors: row.authors ?? [],
      publisher: row.publisher ?? null,
      coverUrl: row.cover_url ?? null,
      pageCount: row.page_count ?? null,
    },
  };
}

export function encodeCursor(readDate: string, id: string): string {
  return Buffer.from(`${readDate}|${id}`, "utf8").toString("base64url");
}

function decodeCursor(cursor: string): { readDate: string; id: string } {
  const [readDate, id] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  if (!readDate || !id || !isValidIsoDate(readDate) || !UUID_RE.test(id)) {
    throw new HTTPException(400, { message: "잘못된 커서입니다." });
  }
  return { readDate, id };
}

function badRequest(issues: { message: string }[]): never {
  throw new HTTPException(400, { message: issues[0]?.message ?? "잘못된 요청입니다." });
}

async function readJson(c: { req: { json: () => Promise<unknown> } }): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new HTTPException(400, { message: "요청 본문이 올바르지 않습니다." });
  }
}

const notFound = () => new HTTPException(404, { message: "기록을 찾을 수 없습니다." });

async function fetchRecord(c: Queryable, userId: string, id: string): Promise<RecordItem | null> {
  const { rows } = await c.query(`${RECORD_SELECT} WHERE r.id = $1 AND r.user_id = $2`, [id, userId]);
  return rows[0] ? toItem(rows[0]) : null;
}

async function upsertBook(c: Queryable, d: BookDetail): Promise<string> {
  const { rows } = await c.query<{ id: string }>(
    `INSERT INTO books (isbn13, title, authors, publisher, published_at, cover_url, page_count,
                        category_code, source_category, source, refreshed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'yes24', now())
     ON CONFLICT (isbn13) DO UPDATE SET
       title = EXCLUDED.title, authors = EXCLUDED.authors, publisher = EXCLUDED.publisher,
       published_at = EXCLUDED.published_at, cover_url = EXCLUDED.cover_url, page_count = EXCLUDED.page_count,
       category_code = EXCLUDED.category_code, source_category = EXCLUDED.source_category, refreshed_at = now()
     RETURNING id`,
    [
      d.isbn13,
      d.title.slice(0, 300) || "제목 없음",
      d.author && d.author !== "저자 미상" ? [d.author] : [],
      d.publisher || null,
      isValidIsoDate(d.pubDate) ? d.pubDate : null,
      d.coverUrl || null,
      d.pageCount ?? null,
      d.categoryCode,
      d.sourceCategory || null,
    ],
  );
  return rows[0].id;
}

export function recordsRoutes({ db, getYes24 = defaultClient }: UserDataDeps) {
  const r = new Hono<{ Variables: AuthVars }>();
  const user = (c: { get: (k: "firebaseUid" | "authProvider") => string }) =>
    resolveUserId(db, c.get("firebaseUid"), c.get("authProvider"));

  r.get("/", async (c) => {
    const parsed = listRecordsQuerySchema.safeParse(c.req.query());
    if (!parsed.success) badRequest(parsed.error.issues);
    const q = parsed.data;
    if (q.month !== undefined && q.year === undefined) {
      throw new HTTPException(400, { message: "월을 지정하려면 연도도 함께 지정해주세요." });
    }
    const range =
      q.year === undefined
        ? null
        : periodToRange(q.month === undefined ? { period: "year", year: q.year } : { period: "month", year: q.year, month: q.month });
    const cursor = q.cursor ? decodeCursor(q.cursor) : null;
    const userId = await user(c);

    const params: unknown[] = [userId];
    const where = ["r.user_id = $1"];
    if (range) {
      params.push(range.from, range.to);
      where.push(`r.read_date >= $${params.length - 1}::date AND r.read_date < $${params.length}::date`);
    }
    if (q.category) {
      params.push(q.category);
      where.push(`COALESCE(r.category_override, b.category_code) = $${params.length}`);
    }
    if (cursor) {
      params.push(cursor.readDate, cursor.id);
      where.push(`(r.read_date, r.id) < ($${params.length - 1}::date, $${params.length}::uuid)`);
    }
    params.push(q.limit + 1);
    const sql = `${RECORD_SELECT} WHERE ${where.join(" AND ")} ORDER BY r.read_date DESC, r.id DESC LIMIT $${params.length}`;

    const rows = await db.withUser(userId, async (tx) => (await tx.query(sql, params)).rows);
    const items = rows.slice(0, q.limit).map(toItem);
    const last = items[items.length - 1];
    const body: ListRecordsResponse = {
      items,
      nextCursor: rows.length > q.limit && last ? encodeCursor(last.readDate, last.id) : null,
    };
    return c.json(body);
  });

  // 새 ISBN은 YES24를 호출하므로 생성만 따로 제한한다.
  r.post("/", rateLimit(30, 60_000), async (c) => {
    const parsed = createRecordBodySchema.safeParse(await readJson(c));
    if (!parsed.success) badRequest(parsed.error.issues);
    const input = parsed.data;
    const userId = await user(c);

    let bookId = await db.withUser(userId, async (tx) => {
      const { rows } = await tx.query<{ id: string }>("SELECT id FROM books WHERE isbn13 = $1", [input.isbn13]);
      return rows[0]?.id ?? null;
    });
    // 외부 호출은 트랜잭션 밖에서 (DB 연결을 붙잡지 않는다)
    let detail: BookDetail | null = null;
    if (!bookId) {
      detail = await upstream(() => getYes24().lookup(input.isbn13));
      if (!detail || detail.isbn13 !== input.isbn13) throw new HTTPException(404, { message: "도서를 찾을 수 없습니다." });
    }

    try {
      const item = await db.withUser(userId, async (tx) => {
        bookId ??= await upsertBook(tx, detail!);
        const { rows } = await tx.query<{ id: string }>(
          `INSERT INTO reading_records (user_id, book_id, read_date, rating, review, category_override)
           VALUES ($1, $2, $3::date, $4, $5, $6) RETURNING id`,
          [userId, bookId, input.readDate, input.rating, input.review ?? null, input.categoryOverride ?? null],
        );
        return fetchRecord(tx, userId, rows[0].id);
      });
      return c.json(item, 201);
    } catch (err) {
      if (pgErrorCode(err) === "23505") {
        throw new HTTPException(409, { message: "같은 날짜에 이미 기록한 책입니다." });
      }
      throw err;
    }
  });

  r.get("/:id", async (c) => {
    const id = c.req.param("id");
    if (!UUID_RE.test(id)) throw notFound();
    const userId = await user(c);
    const item = await db.withUser(userId, (tx) => fetchRecord(tx, userId, id));
    if (!item) throw notFound();
    return c.json(item);
  });

  r.patch("/:id", async (c) => {
    const id = c.req.param("id");
    if (!UUID_RE.test(id)) throw notFound();
    const raw = await readJson(c);
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new HTTPException(400, { message: "요청 본문이 올바르지 않습니다." });
    }
    // review·categoryOverride 는 null(또는 빈 후기)로 지울 수 있다. 나머지는 updateRecordSchema 로 검증.
    const body = { ...(raw as Record<string, unknown>) };
    const clear = new Set<string>();
    for (const k of ["review", "categoryOverride"] as const) {
      if (k in body && (body[k] === null || (k === "review" && typeof body[k] === "string" && !(body[k] as string).trim()))) {
        clear.add(k);
        delete body[k];
      }
    }
    const parsed = updateRecordSchema.safeParse(body);
    if (!parsed.success) badRequest(parsed.error.issues);
    const input = parsed.data;

    const sets: string[] = [];
    const params: unknown[] = [];
    const set = (col: string, value: unknown, cast = "") => {
      params.push(value);
      sets.push(`${col} = $${params.length}${cast}`);
    };
    if (input.readDate !== undefined) set("read_date", input.readDate, "::date");
    if (input.rating !== undefined) set("rating", input.rating);
    if (input.review !== undefined || clear.has("review")) set("review", input.review ?? null);
    if (input.categoryOverride !== undefined || clear.has("categoryOverride")) {
      set("category_override", input.categoryOverride ?? null);
    }
    if (sets.length === 0) throw new HTTPException(400, { message: "수정할 내용이 없습니다." });

    const userId = await user(c);
    params.push(id, userId);
    try {
      const item = await db.withUser(userId, async (tx) => {
        const { rows } = await tx.query(
          `UPDATE reading_records SET ${sets.join(", ")}, updated_at = now()
           WHERE id = $${params.length - 1} AND user_id = $${params.length} RETURNING id`,
          params,
        );
        return rows[0] ? fetchRecord(tx, userId, id) : null;
      });
      if (!item) throw notFound();
      return c.json(item);
    } catch (err) {
      if (pgErrorCode(err) === "23505") {
        throw new HTTPException(409, { message: "같은 날짜에 이미 기록한 책입니다." });
      }
      throw err;
    }
  });

  r.delete("/:id", async (c) => {
    const id = c.req.param("id");
    if (!UUID_RE.test(id)) throw notFound();
    const userId = await user(c);
    const deleted = await db.withUser(userId, async (tx) => {
      const { rows } = await tx.query("DELETE FROM reading_records WHERE id = $1 AND user_id = $2 RETURNING id", [id, userId]);
      return rows.length > 0;
    });
    if (!deleted) throw notFound();
    return c.body(null, 204);
  });

  return r;
}
