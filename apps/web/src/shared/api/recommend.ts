/**
 * 추천 API(bookok-api, FastAPI) 클라이언트.
 * 계약: bookok-api openapi.json / docs/03-api-spec.md.
 *
 * NEXT_PUBLIC_RECOMMEND_API_URL 이 비어 있으면 데모 데이터(MOCK)를 돌려준다.
 * 고민(concern) 원문은 로그·분석 이벤트에 남기지 않는다.
 */

export type AgeCode = "8" | "14" | "20" | "30" | "40" | "50" | "60";
export type KdcCode = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
export type PageRange = "0-200" | "201-350" | "351+" | "any";
export type Vote = "like" | "already_read" | "dislike";

export interface RecommendRequest {
    ageGroup: AgeCode;
    kdc: KdcCode[];
    pageRange: PageRange;
    concern: string;
}

export interface RecommendItem {
    isbn: string;
    title: string;
    author: string;
    coverUrl: string;
    pages: number | null;
    reason: string;
    reasonType: "llm" | "template";
    buyUrl: string;
}

export interface RelaxSuggestion {
    field: string;
    value: string;
    extraCount: number;
}

export interface RecommendResponse {
    requestId: string;
    concernApplied: boolean;
    items: RecommendItem[];
    relaxSuggestions: RelaxSuggestion[];
}

export type RecommendErrorCode = "invalid_input" | "rate_limited" | "unavailable" | "timeout" | "network";

export class RecommendApiError extends Error {
    constructor(
        public readonly code: RecommendErrorCode,
        message: string,
    ) {
        super(message);
        this.name = "RecommendApiError";
    }
}

const BASE_URL = (process.env.NEXT_PUBLIC_RECOMMEND_API_URL || "").replace(/\/+$/, "");
const TIMEOUT_MS = 45_000;

/** 추천 API 주소가 없으면 데모(MOCK) 모드 */
export const isRecommendMock = BASE_URL === "";

function toError(res: Response): RecommendApiError {
    if (res.status === 400 || res.status === 422) {
        return new RecommendApiError("invalid_input", "입력한 조건을 다시 확인해 주세요.");
    }
    if (res.status === 429) {
        return new RecommendApiError("rate_limited", "요청이 많아 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요.");
    }
    return new RecommendApiError("unavailable", "추천 서버와 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.");
}

interface RawResponse {
    requestId: string;
    concernApplied: boolean;
    items?: RecommendItem[];
    relaxSuggestions?: RelaxSuggestion[];
}

/** POST /api/recommendations */
export async function fetchRecommendations(req: RecommendRequest): Promise<RecommendResponse> {
    if (isRecommendMock) {
        await new Promise((r) => setTimeout(r, 900));
        return getMockRecommendations(req);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const res = await fetch(`${BASE_URL}/api/recommendations`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req),
            signal: controller.signal,
        });
        if (!res.ok) throw toError(res);
        const raw = (await res.json()) as RawResponse;
        return {
            requestId: raw.requestId,
            concernApplied: raw.concernApplied,
            items: (raw.items ?? []).slice(0, 3),
            relaxSuggestions: raw.relaxSuggestions ?? [],
        };
    } catch (err) {
        if (err instanceof RecommendApiError) throw err;
        if (err instanceof DOMException && err.name === "AbortError") {
            throw new RecommendApiError("timeout", "추천이 평소보다 오래 걸리고 있어요. 다시 시도해 주세요.");
        }
        throw new RecommendApiError("network", "네트워크 연결이 불안정해요. 잠시 후 다시 시도해 주세요.");
    } finally {
        clearTimeout(timer);
    }
}

/** POST /api/feedback — 실패해도 화면 흐름을 막지 않는다. 데모 모드에서는 호출하지 않는다. */
export async function sendFeedback(requestId: string, isbn: string, vote: Vote): Promise<void> {
    if (isRecommendMock) return;
    try {
        await fetch(`${BASE_URL}/api/feedback`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ requestId, isbn, vote }),
        });
    } catch {
        /* 무시 */
    }
}

/** POST /api/clicks (구매 링크). 데모 모드에서는 호출하지 않는다. */
export async function sendBuyClick(requestId: string, isbn: string): Promise<void> {
    if (isRecommendMock) return;
    try {
        await fetch(`${BASE_URL}/api/clicks`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ requestId, isbn, target: "buy" }),
            keepalive: true,
        });
    } catch {
        /* 무시 */
    }
}

/* ───────────── MOCK (데모 데이터) ───────────── */

const MOCK_ITEMS: RecommendItem[] = [
    {
        isbn: "9791165341909",
        title: "일 잘하는 사람은 단순하게 합니다",
        author: "박소연",
        coverUrl: "https://image.yes24.com/goods/96674941/XL",
        pages: 280,
        reason: "복잡한 일을 단순한 구조로 정리하는 방법을 다뤄서, 요즘 고민에 바로 적용해 볼 만한 책이에요. (데모 문구)",
        reasonType: "template",
        buyUrl: "https://www.yes24.com/Product/Search?domain=BOOK&query=%EC%9D%BC+%EC%9E%98%ED%95%98%EB%8A%94+%EC%82%AC%EB%9E%8C%EC%9D%80+%EB%8B%A8%EC%88%9C%ED%95%98%EA%B2%8C+%ED%95%A9%EB%8B%88%EB%8B%A4",
    },
    {
        isbn: "9791191043723",
        title: "거인의 노트",
        author: "김익한",
        coverUrl: "https://image.yes24.com/goods/117761522/XL",
        pages: 312,
        reason: "기록으로 생각을 정리하는 습관을 만들어 주는 책이에요. (데모 문구)",
        reasonType: "template",
        buyUrl: "https://www.yes24.com/Product/Search?domain=BOOK&query=%EA%B1%B0%EC%9D%B8%EC%9D%98+%EB%85%B8%ED%8A%B8",
    },
    {
        isbn: "9791190030847",
        title: "기브 앤 테이크",
        author: "애덤 그랜트",
        coverUrl: "https://image.yes24.com/goods/11064415/XL",
        pages: 344,
        reason: "관계와 성과의 균형을 데이터로 짚어 주는 책이에요. (데모 문구)",
        reasonType: "template",
        buyUrl: "https://www.yes24.com/Product/Search?domain=BOOK&query=%EA%B8%B0%EB%B8%8C+%EC%95%A4+%ED%85%8C%EC%9D%B4%ED%81%AC",
    },
];

/** 데모 응답. 분량을 "200쪽 이하"로 고르면 2권 + 조건 완화 제안을 돌려줘 상태 화면을 확인할 수 있다. */
function getMockRecommendations(req: RecommendRequest): RecommendResponse {
    const requestId = `mock-${Date.now()}`;
    if (req.pageRange === "0-200") {
        return {
            requestId,
            concernApplied: true,
            items: MOCK_ITEMS.slice(0, 2),
            relaxSuggestions: [{ field: "pageRange", value: "any", extraCount: 1 }],
        };
    }
    return { requestId, concernApplied: true, items: MOCK_ITEMS, relaxSuggestions: [] };
}
