import { getBook } from "@/shared/mock";
import type { RecommendItem, RecommendRequest, RecommendResponse } from "./types";

/** 데모 문구. 공유 목 도서(shared/mock)를 사용하며 실제 추천이 아니다. */
const DEMO: { isbn: string; reason: string }[] = [
  { isbn: "9791100000127", reason: "작은 반복으로 변화를 만드는 방법을 다뤄서, 요즘 고민에 바로 적용해 볼 만한 책이에요. (데모 문구)" },
  { isbn: "9791100000059", reason: "혼자만의 시간을 따스하게 돌아보게 해 주는 책이에요. (데모 문구)" },
  { isbn: "9791100000240", reason: "가볍게 읽으며 마음의 쉼표를 찍기 좋은 책이에요. (데모 문구)" },
];

const ITEMS: RecommendItem[] = DEMO.flatMap(({ isbn, reason }) => {
  const b = getBook(isbn);
  if (!b) return [];
  return [{ isbn, title: b.title, author: b.author, pages: b.pageCount, reason, reasonType: "template" as const, buyUrl: b.buyUrl, coverColor: b.coverColor }];
});

/** 데모 응답. 분량 "200쪽 이하"이면 200쪽 이하 책만(2권) + 조건 완화 제안. 사용자 입력은 저장·기록하지 않는다. */
export function getMockRecommendations(req: RecommendRequest): RecommendResponse {
  const requestId = `mock-${Date.now()}`;
  if (req.pageRange === "0-200") {
    const items = ITEMS.filter((i) => (i.pages ?? 0) <= 200).slice(0, 2);
    return { requestId, concernApplied: true, items, relaxSuggestions: [{ field: "pageRange", value: "any", extraCount: ITEMS.length - items.length }] };
  }
  return { requestId, concernApplied: true, items: ITEMS, relaxSuggestions: [] };
}

export function fetchMockRecommendations(req: RecommendRequest): Promise<RecommendResponse> {
  return new Promise((resolve) => setTimeout(() => resolve(getMockRecommendations(req)), 900));
}
