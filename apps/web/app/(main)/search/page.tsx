"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import { searchBooks } from "@shared/api/books";
import { ApiError } from "@shared/api/client";
import { toBook } from "@shared/lib/book-mapper";
import type { Book } from "@shared/types";
import BookList from "@features/books/BookList";
import Yes24Attribution from "@features/books/Yes24Attribution";
import Header from "@widgets/layout/Header";
import SkeletonLoader from "@shared/ui/SkeletonLoader";
import EmptyState from "@shared/ui/EmptyState";

const PAGE_SIZE = 10;

export default function SearchPage() {
    return (
        <Suspense fallback={<div className="max-w-[640px] mx-auto px-4 py-10"><SkeletonLoader count={4} /></div>}>
            <SearchContent />
        </Suspense>
    );
}

function SearchContent() {
    const router = useRouter();
    const params = useSearchParams();
    const q = params.get("q")?.trim() ?? "";
    const page = Math.max(parseInt(params.get("page") ?? "1", 10) || 1, 1);

    const [books, setBooks] = useState<Book[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(!!q);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!q) return;
        const controller = new AbortController();
        // eslint-disable-next-line react-hooks/set-state-in-effect -- 검색어/페이지가 바뀔 때마다 로딩 상태로 되돌린다
        setLoading(true);
        setError(null);
        searchBooks(q, page, controller.signal)
            .then((res) => {
                setBooks(res.items.map(toBook));
                setTotal(res.totalResults);
                window.scrollTo({ top: 0, behavior: "smooth" });
            })
            .catch((err) => {
                if (err instanceof DOMException && err.name === "AbortError") return;
                setBooks([]);
                setTotal(0);
                setError(err instanceof ApiError ? err.message : "검색 중 오류가 발생했어요.");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [q, page]);

    const goPage = (next: number) => router.push(`/search?q=${encodeURIComponent(q)}&page=${next}`);
    const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

    return (
        <>
            <Header defaultQuery={q} />
            <main className="max-w-[640px] mx-auto px-4 py-8 min-h-[600px]">
                {!q ? (
                    <EmptyState icon={SearchX} title="검색어를 입력해주세요" description={"제목, 저자, ISBN으로\n읽은 책을 찾아보세요."} />
                ) : (
                    <>
                        <div className="mb-6">
                            <h2 className="text-xl font-black text-gray-900 mb-1 break-keep">&apos;{q}&apos; 검색 결과</h2>
                            {!loading && !error && total > 0 && (
                                <p className="text-gray-500 text-sm">
                                    전체 {total.toLocaleString()}권 중 {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)}권 표시
                                </p>
                            )}
                        </div>

                        {loading ? (
                            <SkeletonLoader count={4} />
                        ) : error ? (
                            <EmptyState icon={SearchX} title="검색하지 못했어요" description={error} actionLabel="다시 시도" onAction={() => goPage(page)} />
                        ) : (
                            <>
                                <BookList books={books} onSelectBook={(book) => router.push(`/book?isbn=${book.isbn13}`)} />
                                {total > PAGE_SIZE && (
                                    <div className="mt-10 flex items-center justify-center gap-4">
                                        <button
                                            onClick={() => goPage(page - 1)}
                                            disabled={page === 1}
                                            aria-label="이전 페이지"
                                            className="p-3 rounded-full border border-gray-200 text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-all shadow-sm"
                                        >
                                            <ChevronLeft size={24} />
                                        </button>
                                        <span className="font-bold text-gray-900 px-4">
                                            {page} / {totalPages}
                                        </span>
                                        <button
                                            onClick={() => goPage(page + 1)}
                                            disabled={page >= totalPages}
                                            aria-label="다음 페이지"
                                            className="p-3 rounded-full border border-gray-200 text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 transition-all shadow-sm"
                                        >
                                            <ChevronRight size={24} />
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                        <Yes24Attribution className="mt-10" />
                    </>
                )}
            </main>
        </>
    );
}
