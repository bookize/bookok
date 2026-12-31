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
 * 닉네임을 서버에서 확인했는지.
 * - `idle`: 서버에 저장하는 회원이 아니다(목업 로그인, 서버 주소 없음, 로그아웃)
 * - `loading`: 아직 못 받았다
 * - `ready`: 확인했다. `nickname`이 null이면 "설정한 적 없음"이 확정된 것이다
 * - `error`: 조회에 실패했다. `nickname`이 null이어도 없다는 뜻이 아니라 모르는 것이다
 */
export type MyNicknameStatus = "idle" | "loading" | "ready" | "error";

interface MyNicknameState {
  nickname: string | null;
  status: MyNicknameStatus;
}

/**
 * 서버에 저장된 내 닉네임(`GET /api/v1/me`)과 그 확인 상태. 닉네임을 편집하는 화면은 `status === "ready"`일 때만 열어야 한다
 * (확인하지 못했는데 "없음"으로 보고 표시 이름을 저장하면 서버에 있는 닉네임을 덮어쓴다).
 * 목업 로그인이나 서버 주소가 없는 환경에서는 호출하지 않는다.
 */
export function useMyNicknameState(): MyNicknameState {
  const { user } = useAuth();
  const uid = user && user.method !== "mock" && LIVE_API ? user.uid : null;
  // 계정 정보가 바뀌면(복구 전에는 못 받았던 닉네임, 닉네임 변경) 다시 받는다
  const accountVersion = useAccountVersion();
  const latest = useSyncExternalStore(subscribe, () => published, () => published);
  /** `basedOn`: 이 조회를 시작할 때까지 발행된 닉네임의 순서. `ok`: 서버 응답을 받았는지(false면 실패) */
  const [state, setState] = useState<{ uid: string; nickname: string | null; basedOn: number; ok: boolean } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const basedOn = published?.version ?? 0;
    getMe()
      .then((me) => alive && setState({ uid, nickname: me.nickname, basedOn, ok: true }))
      .catch(
        () =>
          // 프로필 이름은 부가 정보라 실패해도 조용히 표시 이름으로 대신한다. 이미 받은 값이 있으면 그대로 두고, 없으면 오류로 표시한다.
          alive && setState((prev) => (prev?.uid === uid ? prev : { uid, nickname: null, basedOn, ok: false })),
      );
    return () => {
      alive = false;
    };
  }, [uid, accountVersion]);

  if (!uid) return { nickname: null, status: "idle" };
  const fetched = state?.uid === uid ? state : null;
  // 조회를 시작한 뒤에 확정된 닉네임이 있으면 그것이 더 새로운 값이다(조회가 실패했거나 더 늦게 시작한 저장보다 먼저 끝난 경우 포함)
  if (latest && latest.uid === uid && latest.version > (fetched?.basedOn ?? 0)) return { nickname: latest.nickname, status: "ready" };
  if (!fetched) return { nickname: null, status: "loading" };
  return { nickname: fetched.nickname, status: fetched.ok ? "ready" : "error" };
}

/** 닉네임 값만 필요한 화면(홈 인사 등). 없거나 모르면 null이라 로그인 계정의 표시 이름을 쓴다. */
export function useMyNickname(): string | null {
  return useMyNicknameState().nickname;
}
