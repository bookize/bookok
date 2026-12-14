import type { BookDetail, BookSearchResult, BookSummary } from "@bookok/shared";
import { apiFetch } from "./client";

export function searchBooks(q: string, page = 1, signal?: AbortSignal): Promise<BookSearchResult> {
    return apiFetch(`/api/books/search?q=${encodeURIComponent(q)}&page=${page}`, { signal });
}

export function getBook(isbn: string, signal?: AbortSignal): Promise<BookDetail> {
    return apiFetch(`/api/books/${encodeURIComponent(isbn)}`, { signal });
}

export async function getHomeBooks(kind: "bestseller" | "new", signal?: AbortSignal): Promise<BookSummary[]> {
    const data = await apiFetch<{ items: BookSummary[] }>(`/api/books/home?kind=${kind}`, { signal });
    return data.items;
}
