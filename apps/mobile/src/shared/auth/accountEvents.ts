/**
 * 계정 정보가 바뀌었다는 알림(탈퇴 유예 계정 복구, 닉네임 변경 등). 서버에서 다시 받아야 하는 화면은 `useAccountVersion()`의 값에
 * 반응해 다시 불러온다. 예를 들어 복구하기 전에는 서버가 모든 API를 403(`account_deleted`)으로 막아 닉네임·동의 이력을
 * 받지 못했으니, 복구한 뒤 다시 받아야 한다.
 */
import { useSyncExternalStore } from "react";

let version = 0;
const listeners = new Set<() => void>();

export function notifyAccountChanged(): void {
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAccountVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}
