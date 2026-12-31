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
  // 서버는 고민만 본다. 입력 화면의 연령·분야·분량은 서버가 받아도 무시하므로 보내지 않는다(bookok-api `RecommendRequest`).
  const res = await bookokApi.postRecommendations({ concern: req.concern.trim() });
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
    // 서버는 분량 완화 제안을 주지 않는다(조건이 고민 하나라서). 목업 모드의 미리보기에서만 나타난다.
    relaxSuggestions: [],
  };
}

export function describeRecommendError(err: unknown): string {
  // 서버가 검증하는 입력은 고민(`concern`) 하나다. 분야(`kdc`) 등 옛 조건은 보내지 않으니 그 필드의 400은 오지 않는다.
  if (err instanceof ApiError && err.status === 400 && err.field === "concern") {
    return "고민 내용을 1자 이상 500자 이하로 입력해 주세요.";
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
