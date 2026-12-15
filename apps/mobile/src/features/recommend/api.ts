import { ApiError, bookokApi, describeError, LIVE_API } from "@/shared/api";
import { fetchMockRecommendations } from "./mock";
import type { RecommendItem, RecommendRequest, RecommendResponse, Vote } from "./types";

const COVER_COLORS = ["#2E5A44", "#3B6E8F", "#8A5A44", "#5B4B8A", "#A0522D", "#2F4F4F"];
function coverColorFor(isbn: string): string {
  let h = 0;
  for (const ch of isbn) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_COLORS[h % COVER_COLORS.length];
}

const isServerRequest = (requestId: string): boolean => !requestId.startsWith("mock_");

export async function fetchRecommendations(req: RecommendRequest): Promise<RecommendResponse> {
  if (!LIVE_API) return fetchMockRecommendations(req);
  const res = await bookokApi.postRecommendations({
    ageGroup: req.ageGroup,
    kdc: req.kdc,
    pageRange: req.pageRange,
    concern: req.concern,
  });
  const items: RecommendItem[] = res.items.map((item) => ({
    isbn: item.isbn,
    title: item.title,
    author: item.author,
    pages: item.pages,
    reason: item.reason,
    reasonType: item.reasonType,
    buyUrl: item.buyUrl,
    coverColor: coverColorFor(item.isbn),
    coverUrl: item.coverUrl || undefined,
  }));
  return {
    requestId: res.requestId,
    concernApplied: res.concernApplied,
    items,
    relaxSuggestions: res.relaxSuggestions ?? [],
  };
}

export function describeRecommendError(err: unknown): string {
  if (err instanceof ApiError && err.status === 400) {
    if (err.field === "concern") return "고민 내용을 1자 이상 500자 이하로 입력해 주세요.";
    if (err.field === "kdc") return "관심 분야를 1~3개 선택해 주세요.";
  }
  return describeError(err);
}

export async function sendFeedback(requestId: string, isbn: string, vote: Vote): Promise<void> {
  if (!LIVE_API || !isServerRequest(requestId)) return;
  try {
    await bookokApi.postFeedback({ requestId, isbn, vote });
  } catch (e) {
    // 이미 제출한 경우(409)는 조용히 무시
    if (e instanceof ApiError && e.status === 409) return;
  }
}

export function trackBuyClick(requestId: string, isbn: string): void {
  if (!LIVE_API || !isServerRequest(requestId)) return;
  void bookokApi.postClick({ requestId, isbn, target: "buy" }).catch(() => {});
}
