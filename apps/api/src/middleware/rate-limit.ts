import type { MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";

/**
 * 인스턴스 메모리 기반 슬라이딩 윈도우 제한. 외부 API(YES24) 호출량 보호가 목적이다.
 * Cloud Run이 여러 인스턴스로 늘어나면 한도는 인스턴스별로 적용된다(느슨한 보호).
 */
export function rateLimit(limit: number, windowMs: number): MiddlewareHandler {
  const buckets = new Map<string, number[]>();
  return async (c, next) => {
    const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
    const now = Date.now();
    const recent = (buckets.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      throw new HTTPException(429, { message: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." });
    }
    recent.push(now);
    buckets.set(ip, recent);
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
    }
    await next();
  };
}
