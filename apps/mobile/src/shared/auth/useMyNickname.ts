import { useEffect, useState } from "react";
import { LIVE_API } from "../api/config";
import { getMe } from "../api/bookok";
import { useAuth } from "./AuthProvider";
import { useAccountVersion } from "./accountEvents";

/**
 * 서버에 저장된 내 닉네임(`GET /api/v1/me`). 설정하지 않았거나 불러오지 못하면 null이라 화면에서는 로그인 계정의 표시 이름을 쓴다.
 * 목업 로그인이나 서버 주소가 없는 환경에서는 호출하지 않는다.
 */
export function useMyNickname(): string | null {
  const { user } = useAuth();
  const uid = user && user.method !== "mock" && LIVE_API ? user.uid : null;
  // 계정 정보가 바뀌면(복구 전에는 못 받았던 닉네임, 닉네임 변경) 다시 받는다
  const accountVersion = useAccountVersion();
  const [state, setState] = useState<{ uid: string; nickname: string | null } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getMe()
      .then((me) => alive && setState({ uid, nickname: me.nickname }))
      .catch(() => {
        // 프로필 이름은 부가 정보라 실패해도 조용히 표시 이름으로 대신한다.
      });
    return () => {
      alive = false;
    };
  }, [uid, accountVersion]);

  return uid && state?.uid === uid ? state.nickname : null;
}
