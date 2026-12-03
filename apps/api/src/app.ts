import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { CATEGORIES } from "@bookok/shared";
import { env } from "./lib/env.js";
import { requireAuth, type AuthVars } from "./middleware/auth.js";
import { booksRoutes } from "./routes/books.js";

export const app = new Hono<{ Variables: AuthVars }>();

app.use("*", cors({ origin: env.corsOrigins, allowHeaders: ["authorization", "content-type"] }));

app.get("/healthz", (c) => c.json({ ok: true }));

const v1 = new Hono<{ Variables: AuthVars }>();

// 공개
v1.get("/categories", (c) => c.json({ items: CATEGORIES }));
v1.route("/books", booksRoutes());

// 인증 필요
v1.use("/records/*", requireAuth);
v1.use("/stats/*", requireAuth);
v1.get("/me", requireAuth, (c) => c.json({ firebaseUid: c.get("firebaseUid"), provider: c.get("authProvider") }));

// TODO(P2): records, stats 라우트 — docs/plan.md §7

app.route("/v1", v1);

app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  console.error(err);
  return c.json({ error: "서버 오류가 발생했습니다." }, 500);
});
