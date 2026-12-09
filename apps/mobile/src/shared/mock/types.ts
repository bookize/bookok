import type { CategoryCode } from "./categories";

export interface MockBook {
  isbn13: string;
  title: string;
  author: string;
  publisher: string;
  pubDate: string; // YYYY-MM-DD
  pageCount: number;
  categoryCode: CategoryCode;
  /** 표지 대체 타일 배경색 (네트워크 이미지를 쓰지 않는다) */
  coverColor: string;
  coverUrl?: string;
  rating: number; // 0~5 (평균 별점, 소수 1자리)
  description: string;
  toc?: string[];
  buyUrl: string;
}

export interface MockRecord {
  id: string;
  isbn13: string;
  readDate: string; // YYYY-MM-DD (KST 달력 날짜)
  rating: number; // 0.5~5, 0.5 단위
  review: string | null;
  categoryCode: CategoryCode;
}

export interface MockUser {
  displayName: string;
  email: string;
}

export interface MockShelf {
  key: string;
  title: string;
  books: MockBook[];
}

export type StatsPeriod = "all" | "year" | "month";
export interface StatsParams {
  period: StatsPeriod;
  year?: number;
  month?: number;
}

/** packages/shared/src/record-api.ts 의 StatsResponse 와 같은 모양 */
export interface StatsResponse {
  period: { period: StatsPeriod; year?: number; month?: number };
  totalCount: number;
  avgRating: number | null;
  totalPages: number;
  /** year → 12개월("01"~"12"), month → 일별("01"~), all → 연도별("2025") */
  buckets: { key: string; count: number }[];
  byCategory: { category: CategoryCode; count: number; ratio: number }[];
  ratingDistribution: { rating: number; count: number }[];
  availableYears: number[];
}

export type NewRecordInput = {
  isbn13: string;
  readDate: string;
  rating: number;
  review?: string | null;
};
export type RecordPatch = Partial<Pick<MockRecord, "readDate" | "rating" | "review">>;
