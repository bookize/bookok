import { z } from "zod";
import { CATEGORY_CODES } from "./categories.js";

/** 검색·목록에 쓰는 도서 요약. 앱과 API가 같은 모양을 쓴다. */
export const bookSummarySchema = z.object({
  isbn13: z.string().regex(/^\d{13}$/),
  title: z.string(),
  author: z.string(),
  publisher: z.string(),
  coverUrl: z.string(),
  pubDate: z.string(), // YYYY-MM-DD 또는 빈 문자열
  categoryCode: z.enum(CATEGORY_CODES),
  /** 원본(YES24) 분류 경로. 매핑 규칙을 바꿔도 다시 분류할 수 있도록 함께 내려준다. */
  sourceCategory: z.string(),
  /** 0.5~5.0 환산 평점, 없으면 null(bookok-api) 또는 생략(옛 Hono) */
  rating: z.number().nullish(),
  pageCount: z.number().int().positive().nullish(),
  /** 예스24 상품 상세 링크(제휴 링크 아님). 가공하지 않고 그대로 쓴다. */
  buyUrl: z.string(),
});
export type BookSummary = z.infer<typeof bookSummarySchema>;

export const bookDetailSchema = bookSummarySchema.extend({
  description: z.string(),
  toc: z.string(),
});
export type BookDetail = z.infer<typeof bookDetailSchema>;

export interface BookSearchResult {
  totalResults: number;
  page: number;
  pageSize: number;
  items: BookSummary[];
}
