/**
 * 탈퇴 유예 중이던 계정을 복구했다는 알림. 복구하기 전에는 서버가 모든 API를 403(`account_deleted`)으로 막아
 * 닉네임 같은 정보를 받지 못했다. 복구하면 이 알림으로 다시 불러오게 한다.
 */
import { useSyncExternalStore } from "react";

let version = 0;
const listeners = new Set<() => void>();

export function notifyAccountRestored(): void {
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAccountRestoredVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}
