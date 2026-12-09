import type { RecommendRequest } from "./types";

/** 폼 → 결과 화면 전달용 메모리 보관. 디스크·로그에 남기지 않으며 앱을 끄면 사라진다. */
let current: RecommendRequest | null = null;

export const saveRequest = (req: RecommendRequest) => {
  current = req;
};
export const loadRequest = (): RecommendRequest | null => current;
