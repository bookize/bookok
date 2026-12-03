import type { MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { env } from "../lib/env.js";

export type AuthVars = { firebaseUid: string; authProvider: string };

function firebaseAuth() {
  // Cloud Run에서는 서비스 계정의 ADC를 사용하므로 키 파일이 필요 없다.
  if (getApps().length === 0) initializeApp({ projectId: env.firebaseProjectId || undefined });
  return getAuth();
}

/** Authorization: Bearer <Firebase ID token> 를 검증한다. 클라이언트가 보낸 user id는 절대 믿지 않는다. */
export const requireAuth: MiddlewareHandler<{ Variables: AuthVars }> = async (c, next) => {
  const header = c.req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HTTPException(401, { message: "로그인이 필요합니다." });
  try {
    const decoded = await firebaseAuth().verifyIdToken(token, true);
    c.set("firebaseUid", decoded.uid);
    c.set("authProvider", decoded.firebase?.sign_in_provider ?? "unknown");
  } catch {
    throw new HTTPException(401, { message: "인증이 만료되었습니다. 다시 로그인해주세요." });
  }
  await next();
};
