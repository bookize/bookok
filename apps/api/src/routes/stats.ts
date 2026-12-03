import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { CATEGORY_CODES, periodToRange, statsPeriodSchema, type CategoryCode, type StatsResponse } from "@bookok/shared";
import { resolveUserId } from "../lib/users.js";
import type { AuthVars } from "../middleware/auth.js";
import type { UserDataDeps } from "./records.js";

const pad = (n: number) => String(n).padStart(2, "0");
const RATING_STEPS = Array.from({ length: 10 }, (_, i) => (i + 1) / 2);

/** read_date 는 KST 달력 날짜(date)라 SQL에서 타임존 변환 없이 그대로 연·월·일을 뽑는다. */
export function statsRoutes({ db }: Pick<UserDataDeps, "db">) {
  const r = new Hono<{ Variables: AuthVars }>();

  r.get("/", async (c) => {
    const query = c.req.query();
    const parsed = statsPeriodSchema.safeParse({ ...query, period: query.period ?? "all" });
    if (!parsed.success) {
      throw new HTTPException(400, { message: "통계 기간이 올바르지 않습니다." });
    }
    const p = parsed.data;
    const range = periodToRange(p);
    const userId = await resolveUserId(db, c.get("firebaseUid"), c.get("authProvider"));

    const params: unknown[] = [userId];
    let filter = "r.user_id = $1";
    if (range) {
      params.push(range.from, range.to);
      filter += " AND r.read_date >= $2::date AND r.read_date < $3::date";
    }
    const bucketExpr = p.period === "all" ? "year" : p.period === "year" ? "month" : "day";

    const data = await db.withUser(userId, async (tx) => {
      const totals = await tx.query(
        `SELECT count(*)::int AS total, avg(r.rating)::float8 AS avg, COALESCE(sum(b.page_count), 0)::int AS pages
         FROM reading_records r JOIN books b ON b.id = r.book_id WHERE ${filter}`,
        params,
      );
      const buckets = await tx.query(
        `SELECT extract(${bucketExpr} FROM r.read_date)::int AS k, count(*)::int AS n
         FROM reading_records r WHERE ${filter} GROUP BY 1`,
        params,
      );
      const cats = await tx.query(
        `SELECT COALESCE(r.category_override, b.category_code) AS category, count(*)::int AS n
         FROM reading_records r JOIN books b ON b.id = r.book_id WHERE ${filter} GROUP BY 1`,
        params,
      );
      const ratings = await tx.query(
        `SELECT r.rating::float8 AS rating, count(*)::int AS n FROM reading_records r WHERE ${filter} GROUP BY 1`,
        params,
      );
      const years = await tx.query(
        `SELECT DISTINCT extract(year FROM r.read_date)::int AS y FROM reading_records r WHERE r.user_id = $1 ORDER BY 1 DESC`,
        [userId],
      );
      return { totals: totals.rows[0], buckets: buckets.rows, cats: cats.rows, ratings: ratings.rows, years: years.rows };
    });

    const totalCount = Number(data.totals?.total ?? 0);
    const avg = data.totals?.avg;
    const counts = new Map<number, number>(data.buckets.map((b) => [Number(b.k), Number(b.n)]));

    let keys: number[];
    if (p.period === "year") keys = Array.from({ length: 12 }, (_, i) => i + 1);
    else if (p.period === "month") {
      const days = new Date(Date.UTC(p.year, p.month, 0)).getUTCDate();
      keys = Array.from({ length: days }, (_, i) => i + 1);
    } else {
      // 기록이 있는 첫 해부터 마지막 해까지 빈 해 없이 오름차순
      const ys = [...counts.keys()];
      keys = ys.length ? Array.from({ length: Math.max(...ys) - Math.min(...ys) + 1 }, (_, i) => Math.min(...ys) + i) : [];
    }

    const order = (code: string) => CATEGORY_CODES.indexOf(code as CategoryCode);
    const ratingCounts = new Map<number, number>(data.ratings.map((x) => [Number(x.rating), Number(x.n)]));

    const body: StatsResponse = {
      period: p,
      totalCount,
      avgRating: totalCount > 0 && avg != null ? Math.round(Number(avg) * 10) / 10 : null,
      totalPages: Number(data.totals?.pages ?? 0),
      buckets: keys.map((k) => ({ key: p.period === "all" ? String(k) : pad(k), count: counts.get(k) ?? 0 })),
      byCategory: data.cats
        .map((x) => ({ category: x.category as CategoryCode, count: Number(x.n), ratio: totalCount ? Number(x.n) / totalCount : 0 }))
        .sort((a, b) => b.count - a.count || order(a.category) - order(b.category)),
      ratingDistribution: RATING_STEPS.map((rating) => ({ rating, count: ratingCounts.get(rating) ?? 0 })),
      availableYears: data.years.map((y) => Number(y.y)),
    };
    return c.json(body);
  });

  return r;
}
