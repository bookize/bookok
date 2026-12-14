/**
 * bookok-api(Cloud Run) 호출 클라이언트. 모든 경로는 `/api/`로 시작한다.
 *
 * shared 레이어는 상위 레이어(features/auth)를 import 할 수 없으므로, 로그인 토큰은
 * `setAuthTokenGetter`로 AuthProvider가 등록해 두고 여기서는 함수만 호출한다.
 * 서버가 허용하는 출처(`CORS_ORIGINS`)에 이 앱의 웹·Capacitor 출처가 들어 있어야 호출할 수 있다.
 */
import { apiErrorMessage } from "./errors";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");

type TokenGetter = () => Promise<string | null>;
let tokenGetter: TokenGetter | null = null;

export function setAuthTokenGetter(getter: TokenGetter | null) {
    tokenGetter = getter;
}

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        /** 서버의 오류 코드(`duplicate_record`, `reauth_required` 등). 본문이 없으면 undefined */
        public readonly code?: string,
        /** 입력 오류(`invalid_input`)에서 문제가 된 필드 */
        public readonly field?: string | null,
    ) {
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
        let code: string | undefined;
        let field: string | null | undefined;
        try {
            const data = (await res.json()) as { error?: unknown; field?: unknown };
            if (typeof data?.error === "string") code = data.error;
            if (typeof data?.field === "string") field = data.field;
        } catch {
            /* 본문 없음 */
        }
        throw new ApiError(apiErrorMessage(code, res.status), res.status, code, field);
    }
    // 204 등 본문 없는 성공 응답(삭제 API)도 허용한다.
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
}
