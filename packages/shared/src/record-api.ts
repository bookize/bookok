import { z } from "zod";
import { CATEGORY_CODES } from "./categories.js";

/** 기록 + 책 요약 (목록/상세 응답 한 항목). category는 category_override ?? books.category_code */
export const recordItemSchema = z.object({
  id: z.string().uuid(),
  readDate: z.string(), // YYYY-MM-DD (KST)
  rating: z.number(),
  review: z.string().nullable(),
  category: z.enum(CATEGORY_CODES),
  categoryOverride: z.enum(CATEGORY_CODES).nullable(),
  createdAt: z.string(),
  book: z.object({
    id: z.string().uuid(),
    isbn13: z.string().nullable(),
    /** 예스24 조회에 실패한 ISBN 도서는 null이다(기록은 그대로 내려온다). ISBN으로 다시 조회할 수 있다. */
    title: z.string().nullable(),
    authors: z.array(z.string()),
    publisher: z.string().nullable(),
    coverUrl: z.string().nullable(),
    pageCount: z.number().nullable(),
    /** 예스24 상품 상세 링크(출처 표기용). 직접 입력 도서는 null이고, 옛 Hono 응답에는 없다. */
    buyUrl: z.string().nullish(),
  }),
});
export type RecordItem = z.infer<typeof recordItemSchema>;

/** GET /v1/records 쿼리. year/month로 기간, category로 필터. 커서는 "readDate|id" 불투명 문자열 */
export const listRecordsQuerySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  category: z.enum(CATEGORY_CODES).optional(),
  /** 한 번에 받는 기록 수. ISBN 도서마다 예스24를 조회하므로 최대 50이다(bookok-api). */
  limit: z.coerce.number().int().min(1).max(50).default(30),
  cursor: z.string().max(100).optional(),
});
export type ListRecordsQuery = z.infer<typeof listRecordsQuerySchema>;

export const listRecordsResponseSchema = z.object({
  items: z.array(recordItemSchema),
  nextCursor: z.string().nullable(),
});
export type ListRecordsResponse = z.infer<typeof listRecordsResponseSchema>;

/** POST /v1/records 본문: 기존 createRecordSchema(bookId) 대신 isbn13으로 책을 지정(없으면 서버가 YES24에서 가져와 books에 upsert) */
export const createRecordByIsbnSchema = z.object({
  isbn13: z.string().regex(/^\d{13}$/),
});

/** GET /v1/stats 응답 */
export const statsResponseSchema = z.object({
  period: z.object({ period: z.enum(["all", "year", "month"]), year: z.number().optional(), month: z.number().optional() }),
  totalCount: z.number(),
  avgRating: z.number().nullable(), // 소수 1자리
  /** 제거됨: bookok-api는 쪽수를 저장하지 않아 내려주지 않는다. Hono(apps/api)를 걷어낼 때 함께 지운다. */
  totalPages: z.number().optional(),
  /** period=year → 12개월(월별), period=month → 해당 월 일수(일별), period=all → 연도별 */
  buckets: z.array(z.object({ key: z.string(), count: z.number() })),
  byCategory: z.array(z.object({ category: z.enum(CATEGORY_CODES), count: z.number(), ratio: z.number() })), // count desc
  ratingDistribution: z.array(z.object({ rating: z.number(), count: z.number() })), // 0.5~5.0 10칸 전부
  /** 기록이 있는 연도 목록(내림차순) — 연 선택 UI용 */
  availableYears: z.array(z.number()),
});
export type StatsResponse = z.infer<typeof statsResponseSchema>;
