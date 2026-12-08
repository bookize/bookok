import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import {
  clickRequestSchema,
  feedbackRequestSchema,
  recommendRequestSchema,
  recommendResponseSchema,
} from "@bookok/shared";
import { env } from "../lib/env.js";
import {
  createRecommendClient,
  ENGAGEMENT_TIMEOUT_MS,
  mapUpstreamError,
  RECOMMEND_TIMEOUT_MS,
  RECOMMEND_UNAVAILABLE_MESSAGE,
  RecommendUpstreamError,
  type RecommendClient,
  type UpstreamReply,
} from "../lib/recommend-client.js";
import type { AuthVars } from "../middleware/auth.js";
import { rateLimitByUser } from "../middleware/rate-limit.js";

/**
 * 사용자(로그인)당 한도. bookok-api 에는 호출량 상한이 없어 이 값이 추천 호출 비용의 상한이다.
 * 추천 1회에 OpenAI(임베딩·LLM)와 예스24 최대 30회가 나간다.
 */
export const RECOMMEND_LIMIT = { limit: 10, windowMs: 10 * 60_000 };
/** 피드백·클릭은 사람이 누르는 속도로는 닿지 않는 값. 두 라우트가 한도를 함께 쓴다. */
export const ENGAGEMENT_LIMIT = { limit: 60, windowMs: 60_000 };
/** 고민은 최대 500자라 이보다 훨씬 작다. 큰 본문은 읽기 전에 거절한다. */
const MAX_BODY_BYTES = 16 * 1024;

interface Parser<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: Array<{ message: string }> } };
}

/** JSON 본문을 읽어 스키마로 검증한다. 업스트림을 부르기 전에 잘못된 입력을 거른다. */
async function readBody<T>(c: Context, schema: Parser<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new HTTPException(400, { message: "요청 형식이 올바르지 않습니다." });
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new HTTPException(400, { message: parsed.error.issues[0]?.message ?? "요청 내용을 확인해주세요." });
  }
  return parsed.data;
}

/** 업스트림 호출. 실패 원인은 종류만 로그에 남기고(고민 원문·주소·시크릿 없음) 사용자에게는 502. */
async function callUpstream(
  client: RecommendClient,
  path: Parameters<RecommendClient["post"]>[0],
  body: unknown,
  timeoutMs: number,
): Promise<UpstreamReply> {
  try {
    return await client.post(path, body, timeoutMs);
  } catch (err) {
    if (err instanceof RecommendUpstreamError) {
      console.error(`추천 서버 호출 실패: ${err.message}`);
      throw new HTTPException(502, { message: RECOMMEND_UNAVAILABLE_MESSAGE });
    }
    throw err;
  }
}

let client: RecommendClient | null = null;
export function defaultClient(): RecommendClient {
  if (!env.recommendApiUrl || !env.recommendApiSecret) {
    throw new HTTPException(503, { message: "추천 기능이 아직 설정되지 않았습니다." });
  }
  client ??= createRecommendClient({ baseUrl: env.recommendApiUrl, secret: env.recommendApiSecret });
  return client;
}

/**
 * bookok-api 추천 프록시. 모든 라우트는 로그인이 필요하다(app.ts 에서 requireAuth 를 건다).
 * 사용자 식별자·IP는 bookok-api 로 넘기지 않는다(익명 유지).
 */
export function recommendRoutes(getClient: () => RecommendClient = defaultClient) {
  const r = new Hono<{ Variables: AuthVars }>();
  const tooLarge = (c: Context) => c.json({ error: "요청이 너무 큽니다." }, 413);
  r.use("*", bodyLimit({ maxSize: MAX_BODY_BYTES, onError: tooLarge }));

  const engagementLimit = rateLimitByUser(ENGAGEMENT_LIMIT.limit, ENGAGEMENT_LIMIT.windowMs);

  r.post("/", rateLimitByUser(RECOMMEND_LIMIT.limit, RECOMMEND_LIMIT.windowMs), async (c) => {
    const input = await readBody(c, recommendRequestSchema);
    const reply = await callUpstream(getClient(), "/api/recommendations", input, RECOMMEND_TIMEOUT_MS);
    if (reply.status !== 200) throw mapUpstreamError(reply.status);

    // 약속과 다른 응답이 화면까지 가지 않게 한다. 모르는 필드는 버린다.
    const parsed = recommendResponseSchema.safeParse(reply.body);
    if (!parsed.success) {
      console.error("추천 서버 응답이 계약과 다릅니다.");
      throw new HTTPException(502, { message: RECOMMEND_UNAVAILABLE_MESSAGE });
    }
    return c.json(parsed.data);
  });

  r.post("/feedback", engagementLimit, async (c) => {
    const input = await readBody(c, feedbackRequestSchema);
    const reply = await callUpstream(getClient(), "/api/feedback", input, ENGAGEMENT_TIMEOUT_MS);
    if (reply.status !== 204) throw mapUpstreamError(reply.status);
    return c.body(null, 204);
  });

  r.post("/clicks", engagementLimit, async (c) => {
    const input = await readBody(c, clickRequestSchema);
    const reply = await callUpstream(getClient(), "/api/clicks", input, ENGAGEMENT_TIMEOUT_MS);
    if (reply.status !== 204) throw mapUpstreamError(reply.status);
    return c.body(null, 204);
  });

  return r;
}
