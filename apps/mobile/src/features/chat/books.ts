import type { ApiLibrarianBook } from "@/shared/api";
import { coverColorFor } from "@/shared/api/catalog";
import type { MockBook } from "@/shared/mock";

/**
 * 사서가 추천한 책(서버 카드)을 홈 선반과 같은 `BookCard`가 그릴 수 있는 모양으로 바꾼다.
 * 카드에는 제목·저자·표지·평점·ISBN(상세 이동)만 쓰이고, 나머지(쪽수·분야·소개)는 상세 화면이 서버에서 다시 받는다.
 */
export function toChatBook(b: ApiLibrarianBook): MockBook {
  return {
    isbn13: b.isbn13,
    title: b.title,
    author: b.author ?? "",
    publisher: b.publisher ?? "",
    pubDate: "",
    pageCount: 0,
    categoryCode: "ETC",
    coverColor: coverColorFor(b.isbn13),
    coverUrl: b.coverUrl ?? undefined,
    rating: b.displayRating ?? 0,
    description: "",
    buyUrl: b.buyUrl ?? "",
  };
}
