"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { todayKst, type StatsResponse } from "@bookok/shared";
import { BarChart3 } from "lucide-react";
import { ApiError } from "@shared/api/client";
import { getStats, type StatsParams } from "@shared/api/records";
import EmptyState from "@shared/ui/EmptyState";
import SkeletonLoader from "@shared/ui/SkeletonLoader";
import { categoryName } from "@features/records/categories";

type Period = "year" | "month" | "all";
const PERIODS: { id: Period; label: string }[] = [
    { id: "year", label: "연" },
    { id: "month", label: "월" },
    { id: "all", label: "전체" },
];
const selectClass =
    "h-11 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-3 text-sm font-semibold text-[#1A1A1A] focus:border-[#16A34A] focus:outline-none";

/** 버킷 key(YYYY / YYYY-MM / YYYY-MM-DD)를 짧은 라벨로 */
function bucketLabel(key: string): string {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) return String(Number(key.slice(8)));
    if (/^\d{4}-\d{2}$/.test(key)) return `${Number(key.slice(5))}월`;
    if (/^\d{4}$/.test(key)) return `${key.slice(2)}`;
    return key;
}

export default function StatsView() {
    const router = useRouter();
    const today = todayKst();
    const [period, setPeriod] = useState<Period>("year");
    const [year, setYear] = useState(Number(today.slice(0, 4)));
    const [month, setMonth] = useState(Number(today.slice(5, 7)));
    const [years, setYears] = useState<number[]>([]);
    const [stats, setStats] = useState<StatsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const params: StatsParams = period === "all" ? { period } : period === "year" ? { period, year } : { period, year, month };
        // eslint-disable-next-line react-hooks/set-state-in-effect -- 기간이 바뀌면 다시 불러온다
        setLoading(true);
        setError(null);
        getStats(params, controller.signal)
            .then((s) => {
                setStats(s);
                setYears(s.availableYears);
            })
            .catch((err) => {
                if (err instanceof DOMException && err.name === "AbortError") return;
                setStats(null);
                setError(err instanceof ApiError ? err.message : "통계를 불러오지 못했어요.");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [period, year, month, reloadKey]);

    // 현재 선택 연도가 목록에 없어도(예: 올해 기록 없음) 선택지로 보여준다
    const yearOptions = [...new Set([...years, year])].sort((a, b) => b - a);

    return (
        <div>
            <div role="tablist" aria-label="통계 기간" className="flex rounded-full bg-gray-50 p-1">
                {PERIODS.map((p) => (
                    <button
                        key={p.id}
                        role="tab"
                        type="button"
                        aria-selected={period === p.id}
                        onClick={() => setPeriod(p.id)}
                        className={`h-10 flex-1 rounded-full text-sm font-bold transition-colors ${period === p.id ? "bg-white text-[#2E5A44] shadow-sm" : "text-gray-500"}`}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            {period !== "all" && (
                <div className="mt-3 flex gap-2">
                    <select aria-label="연도" value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectClass}>
                        {yearOptions.map((y) => (
                            <option key={y} value={y}>{y}년</option>
                        ))}
                    </select>
                    {period === "month" && (
                        <select aria-label="월" value={month} onChange={(e) => setMonth(Number(e.target.value))} className={selectClass}>
                            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                                <option key={m} value={m}>{m}월</option>
                            ))}
                        </select>
                    )}
                </div>
            )}

            <div className="mt-5" aria-busy={loading}>
                {loading ? (
                    <SkeletonLoader count={2} type="card" />
                ) : error || !stats ? (
                    <EmptyState
                        icon={BarChart3}
                        title="통계를 불러오지 못했어요"
                        description={error ?? "잠시 후 다시 시도해주세요."}
                        actionLabel="다시 시도"
                        onAction={() => setReloadKey((k) => k + 1)}
                    />
                ) : stats.totalCount === 0 ? (
                    <EmptyState
                        icon={BarChart3}
                        title="이 기간에 기록이 없어요"
                        description={"책을 기록하면 여기에서\n독서 통계를 볼 수 있어요."}
                        actionLabel="책 찾아보기"
                        onAction={() => router.push("/search")}
                    />
                ) : (
                    <StatsBody stats={stats} />
                )}
            </div>
        </div>
    );
}

const cardClass = "rounded-[28px] border border-gray-100 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]";

function StatsBody({ stats }: { stats: StatsResponse }) {
    const maxBucket = Math.max(1, ...stats.buckets.map((b) => b.count));
    const maxRating = Math.max(1, ...stats.ratingDistribution.map((r) => r.count));
    const dense = stats.buckets.length > 14;
    const showCharts = stats.totalCount >= 3;

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3">
                <SummaryCard label="읽은 책" value={`${stats.totalCount}권`} />
                <SummaryCard label="평균 평점" value={stats.avgRating != null ? stats.avgRating.toFixed(1) : "-"} />
                <SummaryCard label="읽은 쪽수" value={stats.totalPages > 0 ? `${stats.totalPages.toLocaleString("ko-KR")}쪽` : "-"} />
            </div>

            {!showCharts ? (
                <p className="rounded-[28px] bg-emerald-50/60 border border-emerald-100 p-5 text-sm text-[#2E5A44]">
                    3권 이상 기록하면 차트로 독서 흐름을 볼 수 있어요.
                </p>
            ) : (
                <>
                    <section className={cardClass} aria-labelledby="stats-bucket">
                        <h2 id="stats-bucket" className="mb-4 text-base font-black text-[#1A1A1A]">
                            {stats.period.period === "year" ? "월별 독서량" : stats.period.period === "month" ? "일별 독서량" : "연도별 독서량"}
                        </h2>
                        <div className="flex h-36 items-end gap-1" aria-hidden>
                            {stats.buckets.map((b, i) => (
                                <div key={b.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${bucketLabel(b.key)} ${b.count}권`}>
                                    <span className="text-[10px] font-semibold text-gray-400 tabular-nums">{b.count > 0 && !dense ? b.count : ""}</span>
                                    <div
                                        className="w-full rounded-t-md bg-linear-to-t from-[#2E5A44] to-[#16A34A]"
                                        style={{ height: `${(b.count / maxBucket) * 100}%`, minHeight: b.count > 0 ? 4 : 0 }}
                                    />
                                    <span className="h-3 text-[10px] text-gray-400">{!dense || i % 5 === 0 ? bucketLabel(b.key) : ""}</span>
                                </div>
                            ))}
                        </div>
                        <ul className="sr-only">
                            {stats.buckets.map((b) => (
                                <li key={b.key}>{bucketLabel(b.key)} {b.count}권</li>
                            ))}
                        </ul>
                    </section>

                    <section className={cardClass} aria-labelledby="stats-category">
                        <h2 id="stats-category" className="mb-4 text-base font-black text-[#1A1A1A]">카테고리별</h2>
                        <ul className="flex flex-col gap-3">
                            {stats.byCategory.map((c) => {
                                const pct = Math.round((c.count / stats.totalCount) * 100);
                                return (
                                    <li key={c.category}>
                                        <div className="mb-1 flex justify-between text-sm">
                                            <span className="font-semibold text-[#1A1A1A]">{categoryName(c.category)}</span>
                                            <span className="text-gray-500 tabular-nums">{c.count}권 · {pct}%</span>
                                        </div>
                                        <div className="h-2.5 overflow-hidden rounded-full bg-gray-100" role="meter" aria-label={`${categoryName(c.category)} 비율`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                                            <div className="h-full rounded-full bg-linear-to-r from-[#2E5A44] to-[#16A34A]" style={{ width: `${pct}%` }} />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    <section className={cardClass} aria-labelledby="stats-rating">
                        <h2 id="stats-rating" className="mb-4 text-base font-black text-[#1A1A1A]">평점 분포</h2>
                        <ul className="flex h-28 items-end gap-1.5">
                            {stats.ratingDistribution.map((r) => (
                                <li key={r.rating} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" aria-label={`${r.rating}점 ${r.count}권`}>
                                    <span className="text-[10px] font-semibold text-gray-400 tabular-nums" aria-hidden>{r.count > 0 ? r.count : ""}</span>
                                    <div
                                        className="w-full rounded-t-md bg-[#FACC15]"
                                        style={{ height: `${(r.count / maxRating) * 100}%`, minHeight: r.count > 0 ? 4 : 0 }}
                                        aria-hidden
                                    />
                                    <span className="text-[10px] text-gray-400 tabular-nums" aria-hidden>{r.rating}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </>
            )}
        </div>
    );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-[28px] border border-gray-100 bg-white px-3 py-4 text-center shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <p className="text-xs font-semibold text-gray-400">{label}</p>
            <p className="mt-1 text-lg font-black text-[#2E5A44] tabular-nums break-keep">{value}</p>
        </div>
    );
}
