import type { RecommendRequest } from "@shared/api/recommend";

// 정적 export에서도 동작하도록 조건을 sessionStorage로 /recommend/result 에 넘긴다. (탭을 닫으면 사라진다)
const KEY = "bookok.recommend.request";

export function saveRequest(req: RecommendRequest) {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(req));
    } catch {
        /* 저장소를 못 쓰면 결과 화면에서 다시 입력하도록 안내한다 */
    }
}

export function loadRequest(): RecommendRequest | null {
    try {
        const raw = sessionStorage.getItem(KEY);
        return raw ? (JSON.parse(raw) as RecommendRequest) : null;
    } catch {
        return null;
    }
}
