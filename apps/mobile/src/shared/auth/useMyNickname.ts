import { useEffect, useState, useSyncExternalStore } from "react";
import { LIVE_API } from "../api/config";
import { getMe } from "../api/bookok";
import { useAuth } from "./AuthProvider";
import { useAccountVersion } from "./accountEvents";

/**
 * 닉네임을 바꾸고 서버가 확인해 준 값. 저장 직후 이어지는 `GET /me` 조회가 실패해도 화면(프로필 카드, 홈 인사)이 옛 닉네임에 머물지
 * 않게, 떠 있는 모든 `useMyNickname`에 바로 전달한다. `version`은 발행 순서이고, 이보다 먼저 시작한 조회 응답이 이 값을 덮어쓰지
 * 못하게 하는 데 쓴다.
 */
interface Published {
  uid: string;
  nickname: string | null;
  version: number;
}
let published: Published | null = null;
const listeners = new Set<() => void>();

export function publishMyNickname(uid: string, nickname: string | null): void {
  published = { uid, nickname, version: (published?.version ?? 0) + 1 };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * 서버에 저장된 내 닉네임(`GET /api/v1/me`). 설정하지 않았거나 불러오지 못하면 null이라 화면에서는 로그인 계정의 표시 이름을 쓴다.
 * 목업 로그인이나 서버 주소가 없는 환경에서는 호출하지 않는다.
 */
export function useMyNickname(): string | null {
  const { user } = useAuth();
  const uid = user && user.method !== "mock" && LIVE_API ? user.uid : null;
  // 계정 정보가 바뀌면(복구 전에는 못 받았던 닉네임, 닉네임 변경) 다시 받는다
  const accountVersion = useAccountVersion();
  const latest = useSyncExternalStore(subscribe, () => published, () => published);
  /** `basedOn`: 이 조회를 시작할 때까지 발행된 닉네임의 순서. */
  const [state, setState] = useState<{ uid: string; nickname: string | null; basedOn: number } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const basedOn = published?.version ?? 0;
    getMe()
      .then((me) => alive && setState({ uid, nickname: me.nickname, basedOn }))
      .catch(() => {
        // 프로필 이름은 부가 정보라 실패해도 조용히 표시 이름으로 대신한다.
      });
    return () => {
      alive = false;
    };
  }, [uid, accountVersion]);

  if (!uid) return null;
  const fetched = state?.uid === uid ? state : null;
  // 조회를 시작한 뒤에 확정된 닉네임이 있으면 그것이 더 새로운 값이다(조회가 실패했거나 더 늦게 시작한 저장보다 먼저 끝난 경우 포함)
  if (latest && latest.uid === uid && latest.version > (fetched?.basedOn ?? 0)) return latest.nickname;
  return fetched ? fetched.nickname : null;
}
