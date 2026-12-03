import { HTTPException } from "hono/http-exception";
import type { Db } from "./db.js";

/**
 * Firebase 토큰에서 얻은 uid로 users 행을 보장하고 users.id 를 돌려준다.
 * 클라이언트가 보낸 user id는 쓰지 않는다. 탈퇴 처리된 계정은 403.
 */
export async function resolveUserId(db: Db, firebaseUid: string, authProvider: string): Promise<string> {
  // 공급자가 그대로면 UPDATE 하지 않아(WHERE) 요청마다 행을 다시 쓰지 않는다. 그 경우 RETURNING이 비므로 SELECT로 보충.
  const upserted = await db.query<{ id: string; deleted_at: Date | string | null }>(
    `INSERT INTO users (firebase_uid, auth_provider) VALUES ($1, $2)
     ON CONFLICT (firebase_uid) DO UPDATE SET auth_provider = EXCLUDED.auth_provider
       WHERE users.auth_provider IS DISTINCT FROM EXCLUDED.auth_provider
     RETURNING id, deleted_at`,
    [firebaseUid, authProvider],
  );
  const row =
    upserted.rows[0] ??
    (await db.query<{ id: string; deleted_at: Date | string | null }>(
      "SELECT id, deleted_at FROM users WHERE firebase_uid = $1",
      [firebaseUid],
    )).rows[0];
  if (!row) throw new HTTPException(500, { message: "사용자 정보를 확인하지 못했습니다." });
  if (row.deleted_at) throw new HTTPException(403, { message: "탈퇴 처리된 계정입니다." });
  return row.id;
}
