"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { BookSummary } from "@bookok/shared";
import { getHomeBooks } from "@shared/api/books";
import { toBook } from "@shared/lib/book-mapper";
import type { Book } from "@shared/types";
import OptimizedImage from "@shared/ui/OptimizedImage";
import BookRating from "@shared/ui/BookRating";

interface BookShelfProps {
    title: string;
    kind: "bestseller" | "new";
}

/** 가로로 넘겨보는 도서 선반. 불러오지 못하면 섹션 자체를 숨겨 홈 화면을 깨뜨리지 않는다. */
export default function BookShelf({ title, kind }: BookShelfProps) {
    const router = useRouter();
    const [books, setBooks] = useState<Book[] | null>(null); // null = 로딩 중
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        getHomeBooks(kind, controller.signal)
            .then((items: BookSummary[]) => setBooks(items.map(toBook)))
            .catch((err) => {
                if (err instanceof DOMException && err.name === "AbortError") return;
                setFailed(true);
            });
        return () => controller.abort();
    }, [kind]);

    if (failed || (books && books.length === 0)) return null;

    return (
        <section className="mt-8">
            <h2 className="px-5 mb-3 text-[18px] font-black tracking-tight text-[#1A1A1A]">{title}</h2>
            <div className="flex gap-3 overflow-x-auto px-5 pb-2 snap-x scrollbar-hide">
                {books === null
                    ? Array.from({ length: 4 }).map((_, i) => (
                          <div key={i} className="w-28 shrink-0 animate-pulse" aria-hidden>
                              <div className="aspect-[3/4.2] rounded-xl bg-gray-100" />
                              <div className="mt-2 h-3 w-20 rounded bg-gray-100" />
                          </div>
                      ))
                    : books.map((book) => (
                          <button
                              key={book.id}
                              type="button"
                              onClick={() => router.push(`/book?isbn=${book.isbn13}`)}
                              className="w-28 shrink-0 snap-start text-left active:scale-[0.98] transition-transform"
                          >
                              <div className="relative aspect-[3/4.2] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                                  <OptimizedImage src={book.imgsrc} alt={book.title} fill className="object-cover" sizes="112px" sizePreset="thumbnail" />
                              </div>
                              <h3 className="mt-2 line-clamp-2 text-[12px] font-bold leading-snug text-[#1A1A1A] break-keep">{book.title}</h3>
                              <p className="truncate text-[10px] font-semibold text-gray-400">{book.author}</p>
                              <BookRating rating={book.rating} iconSize={9} />
                          </button>
                      ))}
            </div>
        </section>
    );
}
