import { useEffect, useState } from "react";

/** 목업용: 마운트 직후 잠깐 로딩 상태를 보여준다 (실제 API 연결 시 쿼리 로딩으로 교체). */
export function useInitialLoading(ms = 350): boolean {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}
