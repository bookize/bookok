/** KST 달력 날짜 유틸. 독서 기록의 readDate 는 YYYY-MM-DD(KST) 문자열이다. */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function todayKst(now: Date = new Date()): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function formatDateKo(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
