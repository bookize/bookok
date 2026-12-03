"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookMarked, ChevronLeft, ChevronDown, SearchX } from "lucide-react";
import { getBook } from "@shared/api/books";
import { ApiError } from "@shared/api/client";
import { toBook } from "@shared/lib/book-mapper";
import { getOptimizedImageUrl } from "@shared/lib/image-utils";
import type { Book } from "@shared/types";
import BookRating from "@shared/ui/BookRating";
import EmptyState from "@shared/ui/EmptyState";
import SkeletonLoader from "@shared/ui/SkeletonLoader";
import { useAuth } from "@features/auth/AuthContext";
import { useLoginModal } from "@features/auth/LoginModalContext";
import RecordSheet from "@features/records/RecordSheet";
import Yes24PurchaseButton from "@features/books/Yes24PurchaseButton";
import Yes24Attribution from "@features/books/Yes24Attribution";

// 앱(static export)은 동적 라우트를 쓸 수 없어서 /book?isbn=... 형태로 연다.
export default function BookPage() {
    return (
        <Suspense fallback={<div className="max-w-[640px] mx-auto px-4 py-10"><SkeletonLoader count={2} /></div>}>
            <BookDetail />
        </Suspense>
    );
}

function BookDetail() {
    const router = useRouter();
    const isbn = useSearchParams().get("isbn") ?? "";
    const [book, setBook] = useState<Book | null>(null);
    const [loading, setLoading] = useState(!!isbn);
    const [error, setError] = useState<string | null>(null);
    const [tocOpen, setTocOpen] = useState(false);
    const [recordOpen, setRecordOpen] = useState(false);
    const { user, isInitialized } = useAuth();
    const { openLoginModal } = useLoginModal();

    useEffect(() => {
        if (!isbn) return;
        const controller = new AbortController();
        // eslint-disable-next-line react-hooks/set-state-in-effect -- isbn 이 바뀌면 로딩 상태로 되돌린다
        setLoading(true);
        setError(null);
        getBook(isbn, controller.signal)
            .then((b) => setBook(toBook(b)))
            .catch((err) => {
                if (err instanceof DOMException && err.name === "AbortError") return;
                setBook(null);
                setError(err instanceof ApiError ? err.message : "도서 정보를 불러오지 못했어요.");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [isbn]);

    const back = (
        <div className="sticky top-0 z-50 bg-white/90 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
            <div className="max-w-[640px] mx-auto px-2 h-14 flex items-center">
                <button onClick={() => router.back()} className="p-2 text-gray-800" aria-label="뒤로가기">
                    <ChevronLeft size={26} />
                </button>
            </div>
        </div>
    );

    if (!isbn || error || (!loading && !book)) {
        return (
            <>
                {back}
                <div className="max-w-[640px] mx-auto px-4 py-10">
                    <EmptyState
                        icon={SearchX}
                        title="책을 찾을 수 없어요"
                        description={error ?? "잘못된 주소예요."}
                        actionLabel="검색으로 돌아가기"
                        onAction={() => router.push("/search")}
                    />
                </div>
            </>
        );
    }

    if (loading || !book) {
        return (
            <>
                {back}
                <div className="max-w-[640px] mx-auto px-4 py-6"><SkeletonLoader count={2} /></div>
            </>
        );
    }

    const cover = getOptimizedImageUrl(book.imgsrc, "detail");

    return (
        <>
            {back}
            <main className="max-w-[640px] mx-auto pb-10">
                <section className="relative overflow-hidden px-5 pb-6 pt-4">
                    {/* 표지를 흐리게 깔고 아래로 갈수록 흰색으로 */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-2xl" />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/0 via-white/40 to-white" aria-hidden />

                    <div className="relative flex gap-5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={cover} alt={book.title} className="h-[193px] w-[148px] shrink-0 rounded-xl border border-[#E7E7E7] object-cover bg-white" />
                        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
                            <span className="self-start rounded-full bg-[#16A34A]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#16A34A]">{book.category}</span>
                            <h1 className="text-[20px] font-black leading-snug tracking-tight text-[#1A1A1A] break-keep">{book.title}</h1>
                            <p className="text-sm font-semibold text-gray-600 truncate">{book.author}</p>
                            <p className="text-xs text-gray-400 truncate">
                                {[book.publisher, book.pubDate].filter(Boolean).join(" · ")}
                                {book.pageCount ? ` · ${book.pageCount}쪽` : ""}
                            </p>
                            <BookRating rating={book.rating} iconSize={13} className="text-xs" />
                        </div>
                    </div>

                    <div className="relative mt-6 flex flex-col gap-3">
                        <button
                            type="button"
                            onClick={() => (user ? setRecordOpen(true) : isInitialized ? openLoginModal() : undefined)}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] text-[15px] font-bold text-white shadow-lg shadow-green-100 active:scale-[0.99] transition-transform"
                        >
                            <BookMarked size={18} />
                            읽은 책으로 기록하기
                        </button>
                        <Yes24PurchaseButton url={book.purchaseUrl} variant="full" />
                    </div>
                </section>

                {book.description && (
                    <section className="px-5 py-5 border-t border-gray-100">
                        <h2 className="text-base font-black mb-2">책 소개</h2>
                        <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-line break-keep">{book.description}</p>
                    </section>
                )}

                {book.toc && (
                    <section className="px-5 py-5 border-t border-gray-100">
                        <button type="button" onClick={() => setTocOpen((v) => !v)} className="flex w-full items-center justify-between" aria-expanded={tocOpen}>
                            <h2 className="text-base font-black">목차</h2>
                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${tocOpen ? "rotate-180" : ""}`} />
                        </button>
                        {tocOpen && <p className="mt-3 text-sm leading-relaxed text-gray-600 whitespace-pre-line">{book.toc}</p>}
                    </section>
                )}

                <div className="px-5"><Yes24Attribution className="mt-4" /></div>
                <RecordSheet
                    open={recordOpen}
                    onClose={() => setRecordOpen(false)}
                    book={{ isbn13: book.isbn13, title: book.title, author: book.author, coverUrl: book.coverUrl, categoryCode: book.categoryCode }}
                />
            </main>
        </>
    );
}
