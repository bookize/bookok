import { API_BASE_URL } from "./config";

/** bookok-api 오류 본문: `{"error": "invalid_input", "field": "kdc"}`, `{"error": "rate_limited", "reason": "daily"}` 등 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly body: Record<string, unknown> | null,
    readonly retryAfter: number | null,
  ) {
    super(`bookok-api ${status} ${code}`);
    this.name = "ApiError";
  }

  get field(): string | undefined {
    return typeof this.body?.field === "string" ? this.body.field : undefined;
  }

  get reason(): string | undefined {
    return typeof this.body?.reason === "string" ? this.body.reason : undefined;
  }
}

/** 서버에 닿지 못함(오프라인, DNS, 시간 초과) */
export class NetworkError extends Error {
  constructor(readonly timedOut: boolean) {
    super(timedOut ? "bookok-api timeout" : "bookok-api network error");
    this.name = "NetworkError";
  }
}

/** 추천 호출 제한용 익명 세션 ID(`X-Session-Id`, `[A-Za-z0-9_-]` 8~64자). 기기에 저장하지 않는다. */
const SESSION_ID = (() => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let id = "app_";
  for (let i = 0; i < 28; i++) id += alphabet[Math.floor(Math.random() * alphabet.length)];
  return id;
})();

type TokenProvider = () => Promise<string | null>;
let tokenProvider: TokenProvider | null = null;

/** Firebase Auth 연결 지점. 연결되면 `setAuthTokenProvider(() => user.getIdToken())` 로 등록한다. */
export function setAuthTokenProvider(fn: TokenProvider | null): void {
  tokenProvider = fn;
}

export function hasAuthTokenProvider(): boolean {
  return tokenProvider !== null;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  auth?: boolean;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const qs = Object.entries(query ?? {})
    .filter((e): e is [string, string | number] => e[1] !== undefined && e[1] !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `${API_BASE_URL}${path}${qs ? `?${qs}` : ""}`;
}

/** 토큰을 받다 실패한 오류를 사용자에게 알릴 수 있는 형태로 바꾼다: 네트워크 문제는 `NetworkError`, 나머지는 다시 로그인이 필요한 401. */
function tokenError(e: unknown): Error {
  const code = typeof (e as { code?: unknown } | null)?.code === "string" ? (e as { code: string }).code : "";
  return code === "auth/network-request-failed" ? new NetworkError(false) : new ApiError(401, "unauthenticated", null, null);
}

/** bookok-api 호출. 2xx 가 아니면 `ApiError`, 서버에 닿지 못하면 `NetworkError`. 204 는 `undefined`. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, auth = false, timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const headers: Record<string, string> = { Accept: "application/json", "X-Session-Id": SESSION_ID, "X-App": "adult" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && tokenProvider) {
    let token: string | null;
    try {
      token = await tokenProvider();
    } catch (e) {
      // 만료된 토큰을 새로 받아야 하는데 인터넷이 없거나(auth/network-request-failed), 계정이 더는 유효하지 않을 때(auth/user-token-expired 등)
      // Firebase가 던지는 오류다. 그대로 올리면 화면이 "알 수 없는 문제"만 보여 준다.
      throw tokenError(e);
    }
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  // 시간 제한은 응답 헤더를 받은 뒤 본문을 다 읽을 때까지 유지한다. fetch는 헤더만 받고 먼저 끝날 수 있어서(스트리밍 구현),
  // 제한을 거기서 풀면 본문이 멈췄을 때 `res.text()`가 영영 끝나지 않고 호출한 화면이 멈춘다. 시간이 지나면 abort로 본문 읽기도
  // 실패하게(구현이 abort에 반응하지 않아도 되도록 경쟁시켜) NetworkError로 알린다.
  const aborted = new Promise<never>((_, reject) => controller.signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true }));
  aborted.catch(() => undefined); // 아무도 기다리지 않을 때(헤더 단계에서 abort) 처리되지 않은 거부로 남지 않게 한다

  let res: Response;
  let text = "";
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    if (res.status !== 204) text = await Promise.race([res.text(), aborted]);
  } catch {
    throw new NetworkError(timedOut);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return undefined as T;

  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const obj = json && typeof json === "object" ? (json as Record<string, unknown>) : null;
    const code = typeof obj?.error === "string" ? obj.error : `http_${res.status}`;
    const retry = Number(res.headers.get("Retry-After"));
    throw new ApiError(res.status, code, obj, Number.isFinite(retry) && retry > 0 ? retry : null);
  }
  return json as T;
}
