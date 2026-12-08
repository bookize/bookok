import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { CATEGORIES } from "@bookok/shared";
import { env } from "./lib/env.js";
import { requireAuth, type AuthVars } from "./middleware/auth.js";
import { pgDb } from "./lib/db.js";
import { booksRoutes } from "./routes/books.js";
import { meRoutes } from "./routes/me.js";
import { recommendRoutes } from "./routes/recommend.js";
import { recordsRoutes } from "./routes/records.js";
import { statsRoutes } from "./routes/stats.js";

export const app = new Hono<{ Variables: AuthVars }>();

app.use("*", cors({ origin: env.corsOrigins, allowHeaders: ["authorization", "content-type"] }));

app.get("/healthz", (c) => c.json({ ok: true }));

const v1 = new Hono<{ Variables: AuthVars }>();

// 공개
v1.get("/categories", (c) => c.json({ items: CATEGORIES }));
v1.route("/books", booksRoutes());

// 인증 필요
// Hono의 "/x/*" 는 "/x" 자체도 포함한다 (app.test.ts 에서 확인)
v1.use("/records/*", requireAuth);
v1.use("/stats/*", requireAuth);
v1.use("/me/*", requireAuth);
v1.use("/recommend/*", requireAuth);
v1.route("/records", recordsRoutes({ db: pgDb }));
v1.route("/stats", statsRoutes({ db: pgDb }));
v1.route("/me", meRoutes({ db: pgDb }));
v1.route("/recommend", recommendRoutes());

app.route("/v1", v1);

app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  console.error(err);
  return c.json({ error: "서버 오류가 발생했습니다." }, 500);
});
