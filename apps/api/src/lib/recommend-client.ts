import { HTTPException } from "hono/http-exception";

/**
 * bookok-api(고민 기반 3권 추천) 호출 클라이언트. 서버 간 호출 전용이다.
 *
 * - 공유 시크릿을 `X-Gateway-Secret` 헤더로 보낸다(브라우저 번들에는 두지 않는다).
 * - 사용자 식별자·IP는 넘기지 않는다(bookok-api 는 익명으로만 기록한다).
 * - 리다이렉트는 따라가지 않는다: 따라가면 시크릿 헤더가 다른 주소로 새어 나갈 수 있다.
 * - 오류 메시지에는 원인 종류만 담는다. 주소·본문(고민 원문)·시크릿은 넣지 않는다.
 */

type Fetch = typeof fetch;

export const SECRET_HEADER = "x-gateway-secret";
export const RECOMMEND_TIMEOUT_MS = 30_000; // 임베딩·LLM·예스24 호출이 이어져 10~25초 걸릴 수 있다
export const ENGAGEMENT_TIMEOUT_MS = 10_000;

/** 네트워크 오류·타임아웃·리다이렉트·응답 형식 오류. 메시지는 원인 종류뿐이다. */
export class RecommendUpstreamError extends Error {}

export interface UpstreamReply {
  status: number;
  /** JSON 본문. 본문이 없거나(204) JSON이 아니면 undefined */
  body: unknown;
}

export interface RecommendClient {
  post(path: "/api/recommendations" | "/api/feedback" | "/api/clicks", body: unknown, timeoutMs: number): Promise<UpstreamReply>;
}

export function createRecommendClient(opts: { baseUrl: string; secret: string; fetchImpl?: Fetch }): RecommendClient {
  const doFetch = opts.fetchImpl ?? fetch;
  return {
    async post(path, body, timeoutMs) {
      let res: Response;
      try {
        res = await doFetch(`${opts.baseUrl}${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", [SECRET_HEADER]: opts.secret },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(timeoutMs),
          redirect: "error",
        });
      } catch (err) {
        // err.message 에 URL이 들어갈 수 있어 원인 종류만 남긴다.
        const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
        throw new RecommendUpstreamError(timedOut ? "timeout" : "network");
      }
      let parsed: unknown;
      try {
        const text = await res.text();
        parsed = text ? JSON.parse(text) : undefined;
      } catch {
        parsed = undefined; // JSON 이 아닌 본문은 쓰지 않는다
      }
      return { status: res.status, body: parsed };
    },
  };
}

/** bookok-api 의 오류 본문 `{"error": "not_found"}` 에서 코드를 꺼낸다. */
export function upstreamErrorCode(body: unknown): string | undefined {
  if (typeof body === "object" && body !== null && "error" in body) {
    const code = (body as { error: unknown }).error;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

const UNAVAILABLE = "추천을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.";

/**
 * bookok-api 의 오류 응답을 사용자에게 보여줄 한글 문장과 상태 코드로 바꾼다.
 * - 401(공유 시크릿 불일치)은 우리 설정 문제라 사용자에게는 외부 장애(502)로 보이게 하고 운영자용 로그만 남긴다.
 * - 5xx·그 밖의 예상 밖 상태는 모두 502.
 */
export function mapUpstreamError(status: number): HTTPException {
  switch (status) {
    case 400:
      return new HTTPException(400, { message: "요청 내용을 확인해주세요." });
    case 404:
      return new HTTPException(404, { message: "추천 결과를 찾을 수 없습니다. 다시 추천을 받아주세요." });
    case 409:
      return new HTTPException(409, { message: "이미 의견을 남기셨어요." });
    case 429:
      return new HTTPException(429, { message: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요." });
    case 401:
      console.error("추천 서버가 게이트웨이 공유 시크릿을 거절했습니다. RECOMMEND_API_SECRET 설정을 확인하세요.");
      return new HTTPException(502, { message: UNAVAILABLE });
    default:
      return new HTTPException(502, { message: UNAVAILABLE });
  }
}

export { UNAVAILABLE as RECOMMEND_UNAVAILABLE_MESSAGE };
