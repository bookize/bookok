/**
 * 테스트 전용: PGlite(인메모리 Postgres)에 실제 마이그레이션을 적용하고,
 * 앱 역할(bookok_api)로 전환해 RLS·GRANT까지 운영과 같은 조건에서 검증한다.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { Db, Queryable } from "../lib/db.js";
import type { AuthVars } from "../middleware/auth.js";

const MIGRATIONS = fileURLToPath(new URL("../../migrations/", import.meta.url));

export async function createTestDb(): Promise<{ db: Db; pg: PGlite }> {
  const pg = new PGlite();
  for (const f of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await pg.exec(readFileSync(join(MIGRATIONS, f), "utf8"));
  }
  // 슈퍼유저는 RLS를 우회하므로 반드시 앱 역할로 전환한다.
  await pg.exec("SET ROLE bookok_api");
  const wrap = (q: Pick<PGlite, "query">): Queryable => ({
    query: async (text, params) => ({ rows: (await q.query(text, params as unknown[])).rows as never[] }),
  });
  const db: Db = {
    query: (text, params) => wrap(pg).query(text, params),
    withUser: (userId, fn) =>
      pg.transaction(async (tx) => {
        await tx.query("SELECT set_config('app.user_id', $1, true)", [userId]);
        return fn(wrap(tx));
      }),
  };
  return { db, pg };
}

/** x-test-uid 헤더를 Firebase uid로 쓰는 가짜 인증 + app.ts 와 같은 오류 처리 */
export function testApp(mount: (app: Hono<{ Variables: AuthVars }>) => void) {
  const app = new Hono<{ Variables: AuthVars }>();
  app.use("*", async (c, next) => {
    const uid = c.req.header("x-test-uid");
    if (!uid) throw new HTTPException(401, { message: "로그인이 필요합니다." });
    c.set("firebaseUid", uid);
    c.set("authProvider", "google.com");
    await next();
  });
  mount(app);
  app.onError((err, c) => {
    if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
    console.error(err);
    return c.json({ error: "서버 오류가 발생했습니다." }, 500);
  });
  return app;
}
