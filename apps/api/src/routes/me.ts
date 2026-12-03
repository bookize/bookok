import { Hono } from "hono";
import type { Db } from "../lib/db.js";
import type { AuthVars } from "../middleware/auth.js";

/** /v1/me — requireAuth 뒤에 마운트한다. */
export function meRoutes({ db }: { db: Db }) {
  const r = new Hono<{ Variables: AuthVars }>();

  r.get("/", (c) => c.json({ firebaseUid: c.get("firebaseUid"), provider: c.get("authProvider") }));

  // 계정 삭제: 즉시 소프트 삭제(deleted_at), 7일 뒤 배치가 영구 삭제한다(0001_init.sql 주석).
  // users 행이 없으면(기록 없이 탈퇴) 지울 것이 없으므로 그대로 204.
  r.delete("/", async (c) => {
    await db.query("UPDATE users SET deleted_at = now() WHERE firebase_uid = $1 AND deleted_at IS NULL", [
      c.get("firebaseUid"),
    ]);
    return c.body(null, 204);
  });

  return r;
}
