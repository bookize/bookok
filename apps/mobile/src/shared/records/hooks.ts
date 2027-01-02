import { useEffect, useRef, useState } from "react";
import { ApiError, LIVE_API } from "../api";
import { useAuth } from "../auth";
import { shareInFlight } from "../lib/singleFlight";
import { notifyRecordsChanged, useRecordsVersion } from "./changes";
import { liveSource } from "./live";
import { mockSource } from "./mock";
import type { NewRecordInput, RecordEntry, RecordFilters, RecordPatch, RecordsSource, StatsData, StatsQuery } from "./types";

/**
 * 로그인한 회원에게는 서버 데이터를, 목업 로그인(설정 파일이 없는 빌드)이나 서버 주소가 없는 환경에는 샘플 데이터를 쓴다.
 * `scope`는 어떤 회원·어떤 출처의 데이터인지 가르는 값이다. 로그아웃 뒤 다른 계정으로 들어와도 앞 계정의 기록이 남지 않게
 * 모든 조회의 키에 넣는다. 로그인하지 않았으면 null이고, 이때는 아무것도 불러오지 않는다.
 */
function useRecordsSource(): { source: RecordsSource; scope: string | null } {
  const { user } = useAuth();
  if (!user) return { source: mockSource, scope: null };
  const live = LIVE_API && user.method !== "mock";
  return { source: live ? liveSource : mockSource, scope: `${live ? "live" : "mock"}:${user.uid}` };
}

/** 같은 id의 기록은 앞의 것을 남기고 중복을 뺀다(더 불러오는 사이 서버 순서가 바뀌어도 한 번만 보이게). */
function mergeById(prev: RecordEntry[], next: RecordEntry[]): RecordEntry[] {
  const seen = new Set(prev.map((r) => r.id));
  return [...prev, ...next.filter((r) => !seen.has(r.id))];
}

/* ───────────── 목록(서재) ───────────── */

/** 저장·삭제 뒤 다시 받을 때 펼쳐 둔 건수를 채우려고 이어 받는 쪽 수의 상한(30건 × 5쪽 = 150건) */
const RELOAD_MAX_PAGES = 5;

interface ListData {
  key: string;
  items: RecordEntry[];
  nextCursor: string | null;
  error: unknown | null;
}

export interface UseRecordList {
  items: RecordEntry[];
  /** 처음 불러오는 중(필터가 바뀐 직후 포함). 저장·삭제 뒤 다시 불러올 때는 기존 목록을 그대로 둔다 */
  loading: boolean;
  /** 마지막 요청의 오류. 목록이 있으면 더 불러오기에 실패한 것이다 */
  error: unknown | null;
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => void;
  reload: () => void;
}

export function useRecordList(filters: RecordFilters): UseRecordList {
  const { source, scope } = useRecordsSource();
  const version = useRecordsVersion();
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<ListData | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const moreBusy = useRef(false);
  /** 다시 불러올 때마다 올린다. 이전 세대에서 시작한 "더 보기" 결과(옛 커서로 받은 쪽)는 새 목록에 붙이지 않는다. */
  const generation = useRef(0);
  /** 지금 화면에 있는 목록의 필터 키와 건수. 저장·삭제 뒤 다시 받을 때 "더 보기"로 펼친 만큼 유지하려고 쓴다. */
  const shown = useRef({ key: "", count: 0 });
  const { year, month, category } = filters;
  const key = `${scope}|${year ?? ""}|${month ?? ""}|${category ?? ""}`;

  useEffect(() => {
    if (!scope) return;
    let alive = true;
    generation.current += 1;
    // 같은 필터에서 다시 받는 것이면(저장·삭제·새로고침) 지금까지 펼친 건수만큼 받아 목록이 첫 쪽으로 줄지 않게 한다.
    const want = shown.current.key === key ? shown.current.count : 0;
    (async () => {
      let page = await source.list({ year, month, category });
      const items = [...page.items];
      for (let n = 1; n < RELOAD_MAX_PAGES && items.length < want && page.nextCursor; n++) {
        page = await source.list({ year, month, category }, { cursor: page.nextCursor });
        items.push(...page.items);
      }
      return { items: mergeById([], items), nextCursor: page.nextCursor };
    })()
      .then((page) => {
        if (!alive) return;
        shown.current = { key, count: page.items.length };
        setData({ key, items: page.items, nextCursor: page.nextCursor, error: null });
      })
      .catch(
        (error) =>
          alive &&
          setData((prev) => {
            const same = prev?.key === key;
            return { key, items: same ? prev.items : [], nextCursor: same ? prev.nextCursor : null, error };
          }),
      );
    return () => {
      alive = false;
    };
  }, [source, scope, key, year, month, category, version, attempt]);

  const ready = data?.key === key;

  const loadMore = async () => {
    const cursor = ready ? data.nextCursor : null;
    if (!cursor || moreBusy.current) return;
    moreBusy.current = true;
    setLoadingMore(true);
    const startedIn = generation.current;
    try {
      const page = await source.list({ year, month, category }, { cursor });
      // 받는 사이 목록을 다시 받았다면(저장·삭제 등) 이 쪽은 옛 커서로 받은 것이라 붙이면 한 건이 빠질 수 있어 버린다.
      if (startedIn !== generation.current) return;
      shown.current = { key, count: shown.current.count + page.items.length };
      setData((prev) => (prev?.key === key ? { ...prev, items: mergeById(prev.items, page.items), nextCursor: page.nextCursor, error: null } : prev));
    } catch (error) {
      if (startedIn !== generation.current) return;
      setData((prev) => (prev?.key === key ? { ...prev, error } : prev));
    } finally {
      moreBusy.current = false;
      setLoadingMore(false);
    }
  };

  return {
    items: ready ? data.items : [],
    loading: !!scope && !ready,
    error: ready ? data.error : null,
    hasMore: ready && data.nextCursor !== null,
    loadingMore,
    loadMore: () => void loadMore(),
    reload: () => setAttempt((n) => n + 1),
  };
}

/* ───────────── 통계 ───────────── */

interface StatsState {
  key: string;
  stats: StatsData | null;
  error: unknown | null;
}

export interface UseStats {
  stats: StatsData | null;
  loading: boolean;
  error: unknown | null;
  reload: () => void;
}

export function useStats(query: StatsQuery): UseStats {
  const { source, scope } = useRecordsSource();
  const version = useRecordsVersion();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<StatsState | null>(null);
  const { period, year, month } = query;
  const key = `${scope}|${period}|${year ?? ""}|${month ?? ""}`;

  useEffect(() => {
    if (!scope) return;
    let alive = true;
    // 같은 통계를 여러 곳(MY의 프로필 카드·내 서재, 독서 분석의 리포트·서재)이 한꺼번에 묻는다. 기록 버전을 키에 넣어
    // 저장하기 전에 시작한 요청은 저장 뒤의 조회가 이어받지 않게 한다.
    shareInFlight(`stats|${key}|${version}`, () => source.stats({ period, year, month }))
      .then((stats) => alive && setState({ key, stats, error: null }))
      .catch((error) => alive && setState((prev) => ({ key, stats: prev?.key === key ? prev.stats : null, error })));
    return () => {
      alive = false;
    };
  }, [source, scope, key, period, year, month, version, attempt]);

  const ready = state?.key === key;
  return {
    stats: ready ? state.stats : null,
    loading: !!scope && !ready,
    error: ready ? state.error : null,
    reload: () => setAttempt((n) => n + 1),
  };
}

/* ───────────── 책 상세: 이 책에 대한 내 기록 ───────────── */

/**
 * 서버의 `isbn13` 필터(bookok-api #118, 숫자 13자리만 받고 하이픈은 400)로 이 책의 기록만 받는다.
 * 한 책의 기록이 한 번에 받는 최대 건수(50)를 넘으면 커서로 이어 받고, 넘치는 일이 없으니 쪽 수에 안전 상한만 둔다.
 */
const BOOK_RECORDS_PAGE_SIZE = 50;
const BOOK_RECORDS_MAX_PAGES = 4;
const ISBN13_PATTERN = /^\d{13}$/;

interface BookRecordsState {
  key: string;
  entries: RecordEntry[];
  error: unknown | null;
}

export function useBookRecords(isbn13: string): { entries: RecordEntry[]; loading: boolean } {
  const { source, scope } = useRecordsSource();
  const version = useRecordsVersion();
  const [state, setState] = useState<BookRecordsState | null>(null);
  const key = `${scope}|${isbn13}`;

  useEffect(() => {
    if (!scope || !ISBN13_PATTERN.test(isbn13)) return;
    let alive = true;
    (async () => {
      const found: RecordEntry[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < BOOK_RECORDS_MAX_PAGES; page++) {
        const res = await source.list({ isbn13 }, { cursor, limit: BOOK_RECORDS_PAGE_SIZE });
        // 서버가 필터를 적용하지만, 필터를 모르는 서버에 붙었을 때도 다른 책이 섞이지 않게 한 번 더 거른다.
        found.push(...res.items.filter((r) => r.isbn13 === isbn13));
        if (!res.nextCursor) break;
        cursor = res.nextCursor;
      }
      return found;
    })()
      .then((entries) => alive && setState({ key, entries, error: null }))
      // 책 정보 화면의 부가 정보라 실패하면 기록이 없는 것처럼 둔다(기록 탭에서는 오류를 보여 준다).
      .catch((error) => alive && setState({ key, entries: [], error }));
    return () => {
      alive = false;
    };
  }, [source, scope, key, isbn13, version]);

  const ready = state?.key === key;
  return { entries: ready ? state.entries : [], loading: !!scope && ISBN13_PATTERN.test(isbn13) && !ready };
}

/* ───────────── 저장·수정·삭제 ───────────── */

export interface RecordMutations {
  create: (input: NewRecordInput) => Promise<RecordEntry>;
  update: (id: string, patch: RecordPatch) => Promise<RecordEntry>;
  remove: (id: string) => Promise<void>;
}

/**
 * 성공하면 서재·통계·책 상세가 다시 불러오도록 알린다. 실패는 그대로 던지니 호출한 곳에서 문구를 보여 준다.
 * 로그인이 풀린 상태(시트를 연 채 토큰이 만료돼 로그아웃된 경우 등)에서는 저장하지 않고 401로 알린다. 이때 `source`가
 * 목 저장소라 그냥 부르면 앱 메모리에만 쌓이고 "저장했어요"가 나와 서버에는 아무것도 남지 않는다.
 */
export function useRecordMutations(): RecordMutations {
  const { source, scope } = useRecordsSource();
  const requireScope = () => {
    if (!scope) throw new ApiError(401, "unauthenticated", null, null);
  };
  return {
    create: async (input) => {
      requireScope();
      const entry = await source.create(input);
      notifyRecordsChanged();
      return entry;
    },
    update: async (id, patch) => {
      requireScope();
      try {
        const entry = await source.update(id, patch);
        notifyRecordsChanged();
        return entry;
      } catch (e) {
        throw refreshIfGone(e);
      }
    },
    remove: async (id) => {
      requireScope();
      try {
        await source.remove(id);
        notifyRecordsChanged();
      } catch (e) {
        throw refreshIfGone(e);
      }
    },
  };
}

/** 다른 기기에서 이미 지운 기록(404 not_found)이면 화면의 목록이 낡은 것이니 다시 불러오게 알리고, 오류는 그대로 올린다. */
function refreshIfGone(e: unknown): unknown {
  if (e instanceof ApiError && e.status === 404 && e.code === "not_found") notifyRecordsChanged();
  return e;
}
