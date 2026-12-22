/**
 * 기록이 바뀌었다는 알림. 서재·통계·책 상세는 서로 다른 화면(탭 화면은 계속 마운트돼 있다)이라,
 * 한 곳에서 기록을 저장·수정·삭제하면 나머지가 다시 불러오도록 버전 번호를 올린다.
 */
import { useSyncExternalStore } from "react";

let version = 0;
const listeners = new Set<() => void>();

export function notifyRecordsChanged(): void {
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRecordsVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}
