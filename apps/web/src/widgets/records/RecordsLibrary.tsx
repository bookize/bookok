"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, type CategoryCode, type RecordItem } from "@bookok/shared";
import { BookMarked, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@shared/api/client";
import { deleteRecord, getStats, listRecords } from "@shared/api/records";
import ConfirmDialog from "@shared/ui/ConfirmDialog";
import EmptyState from "@shared/ui/EmptyState";
import SkeletonLoader from "@shared/ui/SkeletonLoader";
import { StarsDisplay } from "@shared/ui/Stars";
import RecordSheet from "@features/records/RecordSheet";
import { categoryName } from "@features/records/categories";
import { bookTitle } from "@features/records/book-title";

const PAGE_SIZE = 30;
const selectClass =
    "h-11 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-3 text-sm font-semibold text-[#1A1A1A] focus:border-[#16A34A] focus:outline-none disabled:opacity-40";

const sortRecords = (items: RecordItem[]) =>
    [...items].sort((a, b) => (a.readDate === b.readDate ? b.createdAt.localeCompare(a.createdAt) : b.readDate.localeCompare(a.readDate)));

export default function RecordsLibrary() {
    const router = useRouter();
    const [year, setYear] = useState<number | "">("");
    const [month, setMonth] = useState<number | "">("");
    const [category, setCategory] = useState<CategoryCode | "">("");
    const [years, setYears] = useState<number[]>([]);

    const [items, setItems] = useState<RecordItem[]>([]);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const [editing, setEditing] = useState<RecordItem | null>(null);
    const [deleting, setDeleting] = useState<RecordItem | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const filter = useMemo(
        () => ({
            ...(year !== "" ? { year } : {}),
            ...(year !== "" && month !== "" ? { month } : {}),
            ...(category !== "" ? { category } : {}),
        }),
        [year, month, category],
    );

    // 연도 선택지는 기록이 있는 연도만 (통계 API의 availableYears 재사용)
    useEffect(() => {
        const controller = new AbortController();
        getStats({ period: "all" }, controller.signal)
            .then((s) => setYears(s.availableYears))
            .catch(() => {
                /* 선택지를 못 얻어도 목록은 동작한다 */
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        // eslint-disable-next-line react-hooks/set-state-in-effect -- 필터가 바뀌면 처음부터 다시 불러온다
        setLoading(true);
        setError(null);
        listRecords({ ...filter, limit: PAGE_SIZE }, controller.signal)
            .then((res) => {
                setItems(res.items);
                setNextCursor(res.nextCursor);
            })
            .catch((err) => {
                if (err instanceof DOMException && err.name === "AbortError") return;
                setItems([]);
                setNextCursor(null);
                setError(err instanceof ApiError ? err.message : "기록을 불러오지 못했어요.");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [filter, reloadKey]);

    const loadMore = useCallback(async () => {
        if (!nextCursor || loadingMore) return;
        setLoadingMore(true);
        try {
            const res = await listRecords({ ...filter, limit: PAGE_SIZE, cursor: nextCursor });
            setItems((prev) => {
                const seen = new Set(prev.map((r) => r.id));
                return [...prev, ...res.items.filter((r) => !seen.has(r.id))];
            });
            setNextCursor(res.nextCursor);
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "더 불러오지 못했어요.");
        } finally {
            setLoadingMore(false);
        }
    }, [filter, nextCursor, loadingMore]);

    const confirmDelete = async () => {
        if (!deleting || deleteBusy) return;
        setDeleteBusy(true);
        try {
            await deleteRecord(deleting.id);
            setItems((prev) => prev.filter((r) => r.id !== deleting.id));
            toast.success("기록을 삭제했어요.");
            setDeleting(null);
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "삭제하지 못했어요. 다시 시도해주세요.");
        } finally {
            setDeleteBusy(false);
        }
    };

    const groups = useMemo(() => {
        const map = new Map<string, RecordItem[]>();
        for (const r of items) {
            const key = r.readDate.slice(0, 7);
            map.set(key, [...(map.get(key) ?? []), r]);
        }
        return [...map.entries()];
    }, [items]);

    const filtered = year !== "" || category !== "";

    return (
        <div>
            <div className="flex gap-2" role="group" aria-label="기록 필터">
                <select
                    aria-label="연도"
                    value={year}
                    onChange={(e) => {
                        const v = e.target.value;
                        setYear(v ? Number(v) : "");
                        setMonth("");
                    }}
                    className={selectClass}
                >
                    <option value="">전체 연도</option>
                    {years.map((y) => (
                        <option key={y} value={y}>{y}년</option>
                    ))}
                </select>
                <select
                    aria-label="월"
                    value={month}
                    disabled={year === ""}
                    onChange={(e) => setMonth(e.target.value ? Number(e.target.value) : "")}
                    className={selectClass}
                >
                    <option value="">전체 월</option>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>{m}월</option>
                    ))}
                </select>
                <select
                    aria-label="카테고리"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryCode | "")}
                    className={selectClass}
                >
                    <option value="">전체 분야</option>
                    {CATEGORIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                </select>
            </div>

            <div className="mt-5" aria-busy={loading}>
                {loading ? (
                    <SkeletonLoader count={3} />
                ) : error ? (
                    <EmptyState
                        icon={BookMarked}
                        title="기록을 불러오지 못했어요"
                        description={error}
                        actionLabel="다시 시도"
                        onAction={() => setReloadKey((k) => k + 1)}
                    />
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={BookMarked}
                        title={filtered ? "조건에 맞는 기록이 없어요" : "첫 책을 기록해보세요"}
                        description={filtered ? "필터를 바꿔 다시 찾아보세요." : "읽은 책의 날짜·평점·서평을 남기면\n여기에 차곡차곡 쌓여요."}
                        actionLabel={filtered ? undefined : "책 찾아보기"}
                        onAction={filtered ? undefined : () => router.push("/search")}
                    />
                ) : (
                    <>
                        {groups.map(([key, list]) => (
                            <section key={key} className="mb-6" aria-label={`${Number(key.slice(0, 4))}년 ${Number(key.slice(5))}월`}>
                                <h2 className="mb-2 text-sm font-black text-[#2E5A44]">
                                    {Number(key.slice(0, 4))}년 {Number(key.slice(5))}월 <span className="font-medium text-gray-400">· {list.length}권</span>
                                </h2>
                                <ul className="flex flex-col gap-3">
                                    {list.map((r) => (
                                        <RecordRow key={r.id} record={r} onEdit={() => setEditing(r)} onDelete={() => setDeleting(r)} />
                                    ))}
                                </ul>
                            </section>
                        ))}
                        {nextCursor && (
                            <button
                                type="button"
                                onClick={loadMore}
                                disabled={loadingMore}
                                className="mx-auto flex h-12 w-full items-center justify-center rounded-2xl border border-gray-200 bg-white text-sm font-bold text-gray-600 active:scale-[0.99] transition-transform disabled:opacity-50"
                            >
                                {loadingMore ? "불러오는 중..." : "더 보기"}
                            </button>
                        )}
                    </>
                )}
            </div>

            <RecordSheet
                open={!!editing}
                record={editing ?? undefined}
                onClose={() => setEditing(null)}
                onSaved={(saved) => setItems((prev) => sortRecords(prev.map((r) => (r.id === saved.id ? saved : r))))}
            />
            <ConfirmDialog
                open={!!deleting}
                title="이 기록을 삭제할까요?"
                description={deleting ? `「${bookTitle(deleting.book)}」 기록이 삭제돼요. 되돌릴 수 없어요.` : undefined}
                confirmLabel="삭제"
                destructive
                busy={deleteBusy}
                onConfirm={confirmDelete}
                onCancel={() => setDeleting(null)}
            />
        </div>
    );
}

function RecordRow({ record: r, onEdit, onDelete }: { record: RecordItem; onEdit: () => void; onDelete: () => void }) {
    const cover = r.book.coverUrl;
    return (
        <li className="flex gap-3 rounded-[28px] border border-gray-100 bg-white p-3 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="h-[84px] w-[60px] shrink-0 rounded-xl border border-[#E7E7E7] object-cover bg-white" />
            ) : (
                <div className="h-[84px] w-[60px] shrink-0 rounded-xl bg-gray-50" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-bold leading-snug text-[#1A1A1A] line-clamp-2">{bookTitle(r.book)}</h3>
                <p className="truncate text-xs text-gray-500">{r.book.authors.join(", ")}</p>
                <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                    <StarsDisplay rating={r.rating} size={13} />
                    <span className="tabular-nums">{r.rating.toFixed(1)}</span>
                    <span aria-hidden>·</span>
                    <span>{r.readDate.replaceAll("-", ".")}</span>
                </div>
                <div className="mt-1">
                    <span className="rounded-full bg-[#16A34A]/10 px-2 py-0.5 text-[11px] font-bold text-[#16A34A]">{categoryName(r.category)}</span>
                </div>
                {r.review && <p className="mt-1.5 text-xs leading-relaxed text-gray-600 line-clamp-2 whitespace-pre-line">{r.review}</p>}
            </div>
            <div className="flex shrink-0 flex-col">
                <button type="button" onClick={onEdit} aria-label={`${bookTitle(r.book)} 기록 수정`} className="flex h-11 w-11 items-center justify-center text-gray-400 active:scale-95 hover:text-[#2E5A44]">
                    <Pencil size={18} />
                </button>
                <button type="button" onClick={onDelete} aria-label={`${bookTitle(r.book)} 기록 삭제`} className="flex h-11 w-11 items-center justify-center text-gray-400 active:scale-95 hover:text-[#DC2626]">
                    <Trash2 size={18} />
                </button>
            </div>
        </li>
    );
}
