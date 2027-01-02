import { useEffect, useState, useSyncExternalStore } from "react";
import { ApiError, LIVE_API } from "../api";
import { deleteReadingGoal, getReadingGoals, setReadingGoal } from "../api/bookok";
import { useAuth } from "../auth";
import { shareInFlight } from "../lib/singleFlight";
import { storeBridge } from "../mock/store";
import { useRecordsVersion } from "../records/changes";

/** 연간 독서 목표 한 건. `readCount`는 그 해 읽은 기록 건수로 서버가 세어 준다. */
export interface GoalEntry {
  year: number;
  targetCount: number;
  readCount: number;
}

/** 서버가 받는 목표 권수의 범위(`PUT /reading-goals/{year}`) */
export const GOAL_MIN = 1;
export const GOAL_MAX = 1000;

/* 목표가 바뀌었다는 알림. 독서 분석과 MY가 같은 목표를 보여 주므로 한쪽에서 바꾸면 다른 쪽도 다시 불러온다. */
let goalsVersion = 0;
const listeners = new Set<() => void>();
export function notifyGoalsChanged(): void {
  goalsVersion += 1;
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const useGoalsVersion = () => useSyncExternalStore(subscribe, () => goalsVersion, () => goalsVersion);

/* ───────────── 서버 / 목 데이터 ───────────── */

interface GoalsSource {
  get(year: number): Promise<GoalEntry | null>;
  set(year: number, targetCount: number): Promise<void>;
  remove(year: number): Promise<void>;
}

const liveSource: GoalsSource = {
  async get(year) {
    const res = await getReadingGoals(year);
    return res.items.find((g) => g.year === year) ?? null;
  },
  async set(year, targetCount) {
    await setReadingGoal(year, targetCount);
  },
  async remove(year) {
    try {
      await deleteReadingGoal(year);
    } catch (e) {
      // 이미 지워진 목표(404)는 지운 것과 같다.
      if (!(e instanceof ApiError && e.status === 404)) throw e;
    }
  },
};

/** 목업 로그인용: 앱 메모리에만 둔다. 읽은 권수는 샘플 기록에서 센다. */
const mockTargets = new Map<number, number>();
const mockSource: GoalsSource = {
  get: async (year) => {
    const target = mockTargets.get(year);
    if (target === undefined) return null;
    const records = storeBridge.current?.records ?? [];
    return { year, targetCount: target, readCount: records.filter((r) => Number(r.readDate.slice(0, 4)) === year).length };
  },
  set: async (year, targetCount) => {
    mockTargets.set(year, targetCount);
  },
  remove: async (year) => {
    mockTargets.delete(year);
  },
};

/* ───────────── 훅 ───────────── */

interface GoalState {
  key: string;
  goal: GoalEntry | null;
  error: unknown | null;
}

export interface UseReadingGoal {
  /** 그 해 목표. 설정하지 않았으면 null */
  goal: GoalEntry | null;
  /** 처음 불러오는 중(다시 불러올 때는 기존 값을 그대로 둔다) */
  loading: boolean;
  error: unknown | null;
  reload: () => void;
  /** 목표를 정하거나 고친다(1~1000). 실패하면 던진다 */
  save: (targetCount: number) => Promise<void>;
  /** 목표를 지운다 */
  remove: () => Promise<void>;
}

export function useReadingGoal(year: number): UseReadingGoal {
  const { user } = useAuth();
  const recordsVersion = useRecordsVersion();
  const version = useGoalsVersion();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<GoalState | null>(null);

  const live = !!user && LIVE_API && user.method !== "mock";
  const source = live ? liveSource : mockSource;
  // 회원이 바뀌면(로그아웃 뒤 다른 계정) 앞 계정의 목표가 남지 않게 키에 uid를 넣는다. 로그인하지 않았으면 null.
  const scope = user ? `${live ? "live" : "mock"}:${user.uid}` : null;
  const key = `${scope}|${year}`;

  useEffect(() => {
    if (!scope) return;
    let alive = true;
    // 같은 해의 목표를 MY의 프로필 카드·내 서재 묶음과 독서 분석의 목표 카드가 한꺼번에 묻는다. 기록·목표 버전을 키에 넣어
    // 저장하기 전에 시작한 요청은 저장 뒤의 조회가 이어받지 않게 한다.
    shareInFlight(`goal|${key}|${recordsVersion}|${version}`, () => source.get(year))
      .then((goal) => alive && setState({ key, goal, error: null }))
      .catch((error) => alive && setState((prev) => ({ key, goal: prev?.key === key ? prev.goal : null, error })));
    return () => {
      alive = false;
    };
  }, [source, scope, key, year, recordsVersion, version, attempt]);

  const ready = state?.key === key;
  return {
    goal: ready ? state.goal : null,
    loading: !!scope && !ready,
    error: ready ? state.error : null,
    reload: () => setAttempt((n) => n + 1),
    // 로그인이 풀린 상태에서는 목 저장소에 쓰지 않고 401로 알린다(기록과 같은 이유: "저장했어요"만 나오고 서버엔 없다)
    save: async (targetCount) => {
      if (!scope) throw new ApiError(401, "unauthenticated", null, null);
      await source.set(year, targetCount);
      notifyGoalsChanged();
    },
    remove: async () => {
      if (!scope) throw new ApiError(401, "unauthenticated", null, null);
      await source.remove(year);
      notifyGoalsChanged();
    },
  };
}
