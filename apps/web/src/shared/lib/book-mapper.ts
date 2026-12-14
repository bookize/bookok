import { CATEGORIES, type BookDetail, type BookSummary } from "@bookok/shared";
import type { Book } from "@shared/types";

const CATEGORY_NAME = new Map<string, string>(CATEGORIES.map((c) => [c.code, c.name]));

/** API 응답(요약 또는 상세) → 화면용 Book */
export function toBook(item: BookSummary | BookDetail): Book {
    const detail = item as Partial<BookDetail>;
    return {
        id: item.isbn13,
        bookid: item.isbn13,
        isbn13: item.isbn13,
        title: item.title,
        author: item.author,
        publisher: item.publisher,
        imgsrc: item.coverUrl,
        coverUrl: item.coverUrl,
        category: CATEGORY_NAME.get(item.categoryCode) ?? "기타",
        categoryCode: item.categoryCode,
        pubDate: item.pubDate || undefined,
        // bookok-api는 값이 없으면 null을 내려준다. 화면 모델은 undefined로 통일한다
        pageCount: item.pageCount ?? undefined,
        rating: item.rating ?? undefined,
        purchaseUrl: item.buyUrl || undefined,
        description: detail.description || undefined,
        toc: detail.toc || undefined,
    };
}
