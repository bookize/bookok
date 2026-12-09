import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useReducer, type ReactNode } from "react";
import { MOCK_USER, INITIAL_RECORDS } from "./data";
import { getBook, homeShelves, searchBooks } from "./books";
import { computeStatsFrom } from "./stats";
import type { MockBook, MockRecord, MockShelf, MockUser, NewRecordInput, RecordPatch, StatsParams, StatsResponse } from "./types";

interface State {
  user: MockUser | null;
  records: MockRecord[];
  nextId: number;
}

type Action =
  | { type: "signIn" }
  | { type: "signOut" }
  | { type: "add"; record: MockRecord }
  | { type: "update"; id: string; patch: RecordPatch }
  | { type: "delete"; id: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "signIn":
      return { ...state, user: MOCK_USER };
    case "signOut":
      return { ...state, user: null };
    case "add":
      return { ...state, records: [action.record, ...state.records], nextId: state.nextId + 1 };
    case "update":
      return { ...state, records: state.records.map((r) => (r.id === action.id ? { ...r, ...action.patch } : r)) };
    case "delete":
      return { ...state, records: state.records.filter((r) => r.id !== action.id) };
  }
}

export interface MockStore {
  user: MockUser | null;
  signIn: (provider: "google" | "apple") => void;
  signOut: () => void;
  /** 읽은 날짜 내림차순 */
  records: MockRecord[];
  addRecord: (input: NewRecordInput) => MockRecord;
  updateRecord: (id: string, patch: RecordPatch) => void;
  deleteRecord: (id: string) => void;
  getBook: (isbn13: string) => MockBook | undefined;
  searchBooks: (q: string) => MockBook[];
  homeShelves: () => MockShelf[];
  computeStats: (params: StatsParams) => StatsResponse;
}

const Ctx = createContext<MockStore | null>(null);

/** api.ts 가 (React 밖에서) 같은 메모리 상태를 읽고 쓰도록 하는 연결고리 */
export const storeBridge: { current: MockStore | null } = { current: null };

function sortRecords(records: MockRecord[]): MockRecord[] {
  return [...records].sort((a, b) => b.readDate.localeCompare(a.readDate) || b.id.localeCompare(a.id));
}

export function MockStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { user: null, records: INITIAL_RECORDS, nextId: 100 });
  const sorted = useMemo(() => sortRecords(state.records), [state.records]);

  const signIn = useCallback(() => dispatch({ type: "signIn" }), []);
  const signOut = useCallback(() => dispatch({ type: "signOut" }), []);
  const addRecord = useCallback(
    (input: NewRecordInput) => {
      const record: MockRecord = {
        id: `rec-${state.nextId}`,
        isbn13: input.isbn13,
        readDate: input.readDate,
        rating: input.rating,
        review: input.review ?? null,
        categoryCode: getBook(input.isbn13)?.categoryCode ?? "ETC",
      };
      dispatch({ type: "add", record });
      return record;
    },
    [state.nextId],
  );
  const updateRecord = useCallback((id: string, patch: RecordPatch) => dispatch({ type: "update", id, patch }), []);
  const deleteRecord = useCallback((id: string) => dispatch({ type: "delete", id }), []);
  const computeStats = useCallback((params: StatsParams) => computeStatsFrom(state.records, params), [state.records]);

  const value = useMemo<MockStore>(
    () => ({ user: state.user, signIn, signOut, records: sorted, addRecord, updateRecord, deleteRecord, getBook, searchBooks, homeShelves, computeStats }),
    [state.user, sorted, signIn, signOut, addRecord, updateRecord, deleteRecord, computeStats],
  );
  useLayoutEffect(() => {
    storeBridge.current = value;
  }, [value]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMockStore(): MockStore {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMockStore 는 MockStoreProvider 안에서만 쓸 수 있어요.");
  return v;
}
