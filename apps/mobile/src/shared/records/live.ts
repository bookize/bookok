/** 운영 서버(`/api/v1/reading-records*`) 구현. 로그인 토큰은 `setAuthTokenProvider`가 붙인다. */
import { coverColorFor } from "../api/catalog";
import { createRecord, deleteRecord, getStats, listRecords, updateRecord, type ApiRecordItem } from "../api/bookok";
import type { RecordEntry, RecordsSource } from "./types";

const DEFAULT_PAGE_SIZE = 30;

function toEntry(item: ApiRecordItem): RecordEntry {
  const book = item.book;
  return {
    id: item.id,
    isbn13: book.isbn13,
    // 예스24를 쓸 수 없어 책 정보를 채우지 못하면 title이 null로 온다.
    title: book.title ?? "알 수 없는 책",
    author: book.authors.join(", "),
    coverUrl: book.coverUrl || undefined,
    coverColor: coverColorFor(book.isbn13 ?? book.id),
    readDate: item.readDate,
    rating: item.rating,
    review: item.review,
    category: item.category,
  };
}

export const liveSource: RecordsSource = {
  async list(filters, options = {}) {
    const res = await listRecords({
      year: filters.year,
      // 월은 연도와 함께일 때만 보낸다(서버 규칙).
      month: filters.year ? filters.month : undefined,
      category: filters.category,
      isbn13: filters.isbn13,
      limit: options.limit ?? DEFAULT_PAGE_SIZE,
      cursor: options.cursor,
    });
    return { items: res.items.map(toEntry), nextCursor: res.nextCursor };
  },

  async create(input) {
    const item = await createRecord({
      isbn13: input.isbn13,
      readDate: input.readDate,
      rating: input.rating,
      review: input.review ?? null,
      ...(input.categoryOverride ? { categoryOverride: input.categoryOverride } : {}),
    });
    return toEntry(item);
  },

  async update(id, patch) {
    return toEntry(await updateRecord(id, patch));
  },

  async remove(id) {
    await deleteRecord(id);
  },

  stats: (query) => getStats(query),
};
