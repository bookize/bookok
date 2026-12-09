import type { CategoryCode } from "./categories";
import { daysInMonth } from "../lib/date";
import type { MockRecord, StatsParams, StatsResponse } from "./types";
import { getBook } from "./books";

const pad = (n: number) => String(n).padStart(2, "0");

/** 순수 함수. 실제 API(GET /v1/stats)와 같은 모양을 돌려준다. */
export function computeStatsFrom(records: MockRecord[], params: StatsParams): StatsResponse {
  const { period, year, month } = params;
  const availableYears = [...new Set(records.map((r) => Number(r.readDate.slice(0, 4))))].sort((a, b) => b - a);

  const inScope = records.filter((r) => {
    const y = Number(r.readDate.slice(0, 4));
    const m = Number(r.readDate.slice(5, 7));
    if (period === "year") return y === year;
    if (period === "month") return y === year && m === month;
    return true;
  });

  let buckets: { key: string; count: number }[];
  if (period === "year") {
    buckets = Array.from({ length: 12 }, (_, i) => ({ key: pad(i + 1), count: 0 }));
    inScope.forEach((r) => (buckets[Number(r.readDate.slice(5, 7)) - 1].count += 1));
  } else if (period === "month") {
    buckets = Array.from({ length: daysInMonth(year ?? 2026, month ?? 1) }, (_, i) => ({ key: pad(i + 1), count: 0 }));
    inScope.forEach((r) => (buckets[Number(r.readDate.slice(8, 10)) - 1].count += 1));
  } else {
    const map = new Map<string, number>();
    inScope.forEach((r) => map.set(r.readDate.slice(0, 4), (map.get(r.readDate.slice(0, 4)) ?? 0) + 1));
    buckets = [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) => ({ key, count }));
  }

  const total = inScope.length;
  const catMap = new Map<CategoryCode, number>();
  inScope.forEach((r) => catMap.set(r.categoryCode, (catMap.get(r.categoryCode) ?? 0) + 1));
  const byCategory = [...catMap.entries()]
    .map(([category, count]) => ({ category, count, ratio: total ? Math.round((count / total) * 1000) / 1000 : 0 }))
    .sort((a, b) => b.count - a.count);

  const ratingDistribution = Array.from({ length: 10 }, (_, i) => {
    const rating = (i + 1) / 2;
    return { rating, count: inScope.filter((r) => r.rating === rating).length };
  });

  const avg = total ? inScope.reduce((s, r) => s + r.rating, 0) / total : null;
  const totalPages = inScope.reduce((s, r) => s + (getBook(r.isbn13)?.pageCount ?? 0), 0);

  return {
    period: { period, ...(year !== undefined ? { year } : {}), ...(month !== undefined ? { month } : {}) },
    totalCount: total,
    avgRating: avg === null ? null : Math.round(avg * 10) / 10,
    totalPages,
    buckets,
    byCategory,
    ratingDistribution,
    availableYears,
  };
}
