/** 인스턴스 안에서 반복 호출을 줄이는 단순 TTL 캐시. (DB 캐시는 P2에서 books 테이블로 대체) */
export function createCache<T>(ttlMs: number, maxEntries = 500) {
  const store = new Map<string, { at: number; value: T }>();
  return {
    get(key: string): T | undefined {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (Date.now() - hit.at >= ttlMs) {
        store.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key: string, value: T) {
      if (store.size >= maxEntries) store.delete(store.keys().next().value as string);
      store.set(key, { at: Date.now(), value });
    },
  };
}
