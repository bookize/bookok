import type { Context, MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AuthVars } from "./auth.js";

/**
 * 인스턴스 메모리 기반 슬라이딩 윈도우 제한. 외부 API(YES24·추천) 호출량 보호가 목적이다.
 * Cloud Run이 여러 인스턴스로 늘어나면 한도는 인스턴스별로 적용된다(느슨한 보호).
 */
function slidingWindow(limit: number, windowMs: number, keyOf: (c: Context) => string): MiddlewareHandler {
  const buckets = new Map<string, number[]>();
  return async (c, next) => {
    const key = keyOf(c);
    const now = Date.now();
    const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      throw new HTTPException(429, { message: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." });
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
    }
    await next();
  };
}

/** IP 기준. 로그인 전 공개 API(도서 검색 등)에 쓴다. */
export function rateLimit(limit: number, windowMs: number): MiddlewareHandler {
  return slidingWindow(limit, windowMs, (c) => c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous");
}

/**
 * 로그인 사용자(Firebase uid) 기준. `requireAuth` 뒤에 둔다.
 * IP는 쓰지 않으므로 같은 망의 다른 사용자에게 영향이 없고, 헤더를 바꿔 한도를 피할 수도 없다.
 * bookok-api 에는 호출량 상한이 없어 이 제한이 추천 호출 비용(OpenAI·예스24)의 유일한 방어선이다.
 */
export function rateLimitByUser(limit: number, windowMs: number): MiddlewareHandler<{ Variables: AuthVars }> {
  return slidingWindow(limit, windowMs, (c) => {
    const uid = (c as Context<{ Variables: AuthVars }>).get("firebaseUid");
    // 인증 미들웨어보다 먼저 걸리면 사용자를 알 수 없다. 제한을 건너뛰지 않고 막는다.
    if (!uid) throw new HTTPException(401, { message: "로그인이 필요합니다." });
    return uid;
  });
}
