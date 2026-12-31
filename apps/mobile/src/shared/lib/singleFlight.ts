/**
 * 같은 키의 요청이 이미 진행 중이면 새로 보내지 않고 그 결과를 함께 받는다.
 *
 * 캐시가 아니다. 요청이 끝나면(성공이든 실패든) 기록을 지우므로 그다음 호출은 항상 새로 나간다. 그래서 탭을 다시 열 때의 재조회와
 * 오류 뒤 "다시 시도"는 그대로 서버에 간다. 같은 순간에 같은 데이터를 묻는 화면 조각이 여럿일 때(MY의 프로필 카드와 내 서재 묶음 등)
 * 한 번만 묻게 하는 용도다.
 *
 * 키에는 "어느 시점의 데이터인지"를 가르는 값(기록 버전 등)을 넣어야 한다. 그렇지 않으면 저장하기 전에 시작한 요청을
 * 저장한 뒤의 호출이 이어받아 옛 값을 받을 수 있다.
 */
const inflight = new Map<string, Promise<unknown>>();

export function shareInFlight<T>(key: string, start: () => Promise<T>): Promise<T> {
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  // start가 동기로 던져도 호출한 쪽에는 거부된 약속으로 전달한다.
  const promise: Promise<T> = (async () => start())().finally(() => {
    if (inflight.get(key) === promise) inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
}
