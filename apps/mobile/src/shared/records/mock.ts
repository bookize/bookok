/**
 * 목 데이터 구현. Firebase 설정 파일이 없는 빌드(목업 로그인)나 서버 주소가 없는 개발 환경에서만 쓴다.
 * 앱 메모리의 샘플 기록을 읽고 쓰며, 앱을 다시 켜면 처음 상태로 돌아간다.
 */
import { ApiError } from "../api/http";
import { getBook } from "../mock/books";
import { computeStatsFrom } from "../mock/stats";
import { storeBridge } from "../mock/store";
import type { MockRecord } from "../mock/types";
import type { RecordEntry, RecordsSource } from "./types";

const DELAY_MS = 300;
const delay = <T>(fn: () => T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(fn()), DELAY_MS));

const store = () => {
  if (!storeBridge.current) throw new Error("MockStoreProvider 가 아직 마운트되지 않았어요.");
  return storeBridge.current;
};

function toEntry(r: MockRecord): RecordEntry {
  const book = getBook(r.isbn13);
  return {
    id: r.id,
    isbn13: r.isbn13,
    title: book?.title ?? "알 수 없는 책",
    author: book?.author ?? "",
    coverUrl: book?.coverUrl,
    coverColor: book?.coverColor ?? "#9CA3AF",
    readDate: r.readDate,
    rating: r.rating,
    review: r.review,
    category: r.categoryCode,
  };
}

export const mockSource: RecordsSource = {
  list: (filters) =>
    delay(() => {
      const items = store()
        .records.filter((r) => {
          if (filters.year && Number(r.readDate.slice(0, 4)) !== filters.year) return false;
          if (filters.year && filters.month && Number(r.readDate.slice(5, 7)) !== filters.month) return false;
          if (filters.category && r.categoryCode !== filters.category) return false;
          if (filters.isbn13 && r.isbn13 !== filters.isbn13) return false;
          return true;
        })
        .map(toEntry);
      return { items, nextCursor: null };
    }),

  create: (input) =>
    delay(() => {
      const s = store();
      if (s.records.some((r) => r.isbn13 === input.isbn13 && r.readDate === input.readDate)) {
        throw new ApiError(409, "duplicate_record", null, null);
      }
      const record = s.addRecord({ isbn13: input.isbn13, readDate: input.readDate, rating: input.rating, review: input.review ?? null });
      if (input.categoryOverride && input.categoryOverride !== record.categoryCode) {
        // 목 저장소의 패치 타입에는 카테고리가 없지만 런타임에서는 그대로 반영된다.
        s.updateRecord(record.id, { categoryCode: input.categoryOverride } as never);
        return toEntry({ ...record, categoryCode: input.categoryOverride });
      }
      return toEntry(record);
    }),

  update: (id, patch) =>
    delay(() => {
      const s = store();
      const current = s.records.find((r) => r.id === id);
      if (!current) throw new ApiError(404, "not_found", null, null);
      const nextDate = patch.readDate ?? current.readDate;
      if (s.records.some((r) => r.id !== id && r.isbn13 === current.isbn13 && r.readDate === nextDate)) {
        throw new ApiError(409, "duplicate_record", null, null);
      }
      const next = {
        ...(patch.readDate !== undefined ? { readDate: patch.readDate } : {}),
        ...(patch.rating !== undefined ? { rating: patch.rating } : {}),
        ...(patch.review !== undefined ? { review: patch.review } : {}),
        ...(patch.categoryOverride ? { categoryCode: patch.categoryOverride } : {}),
      };
      s.updateRecord(id, next as never);
      return toEntry({ ...current, ...next });
    }),

  remove: (id) => delay(() => store().deleteRecord(id)),

  stats: (query) => delay(() => computeStatsFrom(store().records, query)),
};
