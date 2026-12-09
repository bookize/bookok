import { getBook, homeShelves, searchBooks } from "./books";
import { storeBridge } from "./store";
import type { MockBook, MockRecord, MockShelf, NewRecordInput, RecordPatch, StatsParams, StatsResponse } from "./types";
import { computeStatsFrom } from "./stats";

/**
 * 실제 API 클라이언트가 들어올 자리. 화면은 이 모듈만 호출해 로딩 상태를 그린다.
 * 모든 함수는 ~300ms 뒤에 resolve 되는 Promise 를 돌려준다.
 */
const DELAY_MS = 300;
const delay = <T>(fn: () => T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(fn()), DELAY_MS));
const store = () => {
  if (!storeBridge.current) throw new Error("MockStoreProvider 가 아직 마운트되지 않았어요.");
  return storeBridge.current;
};

export const api = {
  searchBooks: (q: string): Promise<MockBook[]> => delay(() => searchBooks(q)),
  getBook: (isbn13: string): Promise<MockBook | null> => delay(() => getBook(isbn13) ?? null),
  homeShelves: (): Promise<MockShelf[]> => delay(() => homeShelves()),
  listRecords: (): Promise<MockRecord[]> => delay(() => store().records),
  getRecord: (id: string): Promise<MockRecord | null> => delay(() => store().records.find((r) => r.id === id) ?? null),
  addRecord: (input: NewRecordInput): Promise<MockRecord> => delay(() => store().addRecord(input)),
  updateRecord: (id: string, patch: RecordPatch): Promise<void> => delay(() => store().updateRecord(id, patch)),
  deleteRecord: (id: string): Promise<void> => delay(() => store().deleteRecord(id)),
  getStats: (params: StatsParams): Promise<StatsResponse> => delay(() => computeStatsFrom(store().records, params)),
};
