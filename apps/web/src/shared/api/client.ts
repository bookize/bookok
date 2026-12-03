/**
 * API 서버(Cloud Run) 호출 클라이언트.
 *
 * shared 레이어는 상위 레이어(features/auth)를 import 할 수 없으므로, 로그인 토큰은
 * `setAuthTokenGetter`로 AuthProvider가 등록해 두고 여기서는 함수만 호출한다.
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");

type TokenGetter = () => Promise<string | null>;
let tokenGetter: TokenGetter | null = null;

export function setAuthTokenGetter(getter: TokenGetter | null) {
    tokenGetter = getter;
}

export class ApiError extends Error {
    constructor(message: string, public readonly status: number) {
        super(message);
        this.name = "ApiError";
    }
}

interface ApiFetchInit {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
}

export async function apiFetch<T>(path: string, init: ApiFetchInit = {}): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (init.body !== undefined) headers["Content-Type"] = "application/json";

    // 로그인 상태면 토큰을 붙인다 (공개 API도 무해). 토큰을 못 얻으면 비로그인으로 호출한다.
    try {
        const token = tokenGetter ? await tokenGetter() : null;
        if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
        /* 비로그인으로 진행 */
    }

    let res: Response;
    try {
        res = await fetch(`${API_BASE_URL}${path}`, {
            method: init.method ?? "GET",
            headers,
            body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
            signal: init.signal,
        });
    } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        throw new ApiError("서버에 연결할 수 없습니다. 네트워크를 확인해주세요.", 0);
    }

    if (!res.ok) {
        let message = "요청을 처리하지 못했습니다.";
        try {
            const data = (await res.json()) as { error?: string };
            if (data?.error) message = data.error;
        } catch {
            /* 본문 없음 */
        }
        throw new ApiError(message, res.status);
    }
    // 204 등 본문 없는 성공 응답(삭제 API)도 허용한다.
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
}
