import type { CategoryCode } from "@bookok/shared";

/** 화면에서 쓰는 도서 모델. API의 BookSummary/BookDetail 을 `toBook()`으로 바꿔 만든다. */
export interface Book {
    /** ISBN13 (라우팅·목록 key로 사용) */
    id: string;
    bookid: string;
    isbn13: string;
    title: string;
    author: string;
    imgsrc: string;
    coverUrl?: string;
    /** 표시용 카테고리 이름 (예: "소설") */
    category: string;
    categoryCode: CategoryCode;
    pubDate?: string;
    description?: string;
    toc?: string;
    publisher?: string;
    pageCount?: number;
    /** 0.5~5.0 */
    rating?: number;
    /** 예스24 구매 링크(애드온 링크 포함) */
    purchaseUrl?: string;
}
