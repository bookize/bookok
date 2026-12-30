import type { ApiStatsResponse } from "../api/bookok";
import type { CategoryCode } from "../mock/categories";

/** 화면이 쓰는 독서 기록 한 건. 서버 응답(`ApiRecordItem`)과 목 데이터를 같은 모양으로 맞춘 것이다. */
export interface RecordEntry {
  id: string;
  /** 직접 입력한 도서는 null */
  isbn13: string | null;
  title: string;
  /** 저자들을 ", "로 이은 문자열 */
  author: string;
  coverUrl?: string;
  /** 표지 이미지가 없을 때의 대체 타일 색 */
  coverColor: string;
  readDate: string; // YYYY-MM-DD (KST 달력 날짜)
  rating: number; // 0.5~5, 0.5 단위
  review: string | null;
  /** 최종 카테고리(직접 지정했으면 그 값) */
  category: CategoryCode;
}

export interface RecordFilters {
  year?: number;
  /** 월은 연도와 함께만 보낸다 */
  month?: number;
  category?: CategoryCode;
  /** 한 책의 기록만. 숫자 13자리(하이픈 없음). 직접 입력한 도서(ISBN 없음)는 이 필터에서 나오지 않는다 */
  isbn13?: string;
}

export interface RecordsPage {
  items: RecordEntry[];
  /** 더 없으면 null */
  nextCursor: string | null;
}

export interface NewRecordInput {
  isbn13: string;
  readDate: string;
  rating: number;
  review?: string | null;
  /** 책의 기본 카테고리와 다르게 지정할 때만 보낸다 */
  categoryOverride?: CategoryCode | null;
}

/** 보낸 필드만 바꾼다. 서평은 null로 지운다. */
export interface RecordPatch {
  readDate?: string;
  rating?: number;
  review?: string | null;
  categoryOverride?: CategoryCode;
}

export type StatsData = ApiStatsResponse;

export interface StatsQuery {
  period: "all" | "year" | "month";
  year?: number;
  month?: number;
}

export interface ListOptions {
  cursor?: string;
  /** 한 번에 받을 건수(서버 최대 50) */
  limit?: number;
}

/** 서버 또는 목 데이터. 화면은 이 모양만 안다. */
export interface RecordsSource {
  list(filters: RecordFilters, options?: ListOptions): Promise<RecordsPage>;
  create(input: NewRecordInput): Promise<RecordEntry>;
  update(id: string, patch: RecordPatch): Promise<RecordEntry>;
  remove(id: string): Promise<void>;
  stats(query: StatsQuery): Promise<StatsData>;
}
