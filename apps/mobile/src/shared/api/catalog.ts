/**
 * 도서 카탈로그(홈 책장·검색·상세). `LIVE_API` 이면 실제 bookok-api(비로그인 공개), 아니면 목 데이터.
 */
import { api as mockApi } from "../mock/api";
import { registerBooks } from "../mock/books";
import type { MockBook, MockShelf } from "../mock/types";
import { getBook, getHomeBooks, searchBooks, type ApiBookDetail, type ApiBookSummary } from "./bookok";
import { LIVE_API } from "./config";
import { ApiError } from "./http";

const COVER_COLORS = ["#2E5A44", "#3B6E8F", "#8A5A44", "#5B4B8A", "#A0522D", "#2F4F4F", "#6B8E23", "#7A4069"];
/** 표지 이미지가 없을 때 쓰는 대체 타일 색. 같은 키(ISBN 등)는 항상 같은 색이다. */
export function coverColorFor(isbn: string): string {
  let h = 0;
  for (const ch of isbn) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVER_COLORS[h % COVER_COLORS.length];
}

/** 예스24 원문(description, toc)에 섞인 HTML 태그·엔티티를 깔끔한 일반 텍스트로 정리한다 */
function cleanHtmlText(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toBook(b: ApiBookSummary | ApiBookDetail): MockBook {
  const detail = "description" in b ? b : null;
  const tocText = detail?.toc ? cleanHtmlText(detail.toc) : "";
  return {
    isbn13: b.isbn13,
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    pubDate: b.pubDate,
    pageCount: b.pageCount ?? 0,
    categoryCode: b.categoryCode,
    coverColor: coverColorFor(b.isbn13),
    coverUrl: b.coverUrl || undefined,
    rating: b.rating ?? 0,
    description: detail?.description ? cleanHtmlText(detail.description) : "",
    toc: tocText
      ? tocText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      : undefined,
    buyUrl: b.buyUrl,
  };
}

function remember<T extends MockBook | MockBook[]>(books: T): T {
  registerBooks(Array.isArray(books) ? books : [books]);
  return books;
}

/** 검색 한 쪽의 결과. `total`은 서버가 센 전체 권수다(목 모드는 전부 한 번에 주므로 책 수와 같다). */
export interface SearchPage {
  books: MockBook[];
  total: number;
  page: number;
}

export const catalog = {
  searchBooks: async (q: string, page = 1): Promise<SearchPage> => {
    if (!LIVE_API) {
      const books = await mockApi.searchBooks(q);
      return { books, total: books.length, page: 1 };
    }
    const res = await searchBooks(q, page);
    return { books: remember(res.items.map(toBook)), total: res.totalResults, page: res.page };
  },

  getBook: async (isbn13: string): Promise<MockBook | null> => {
    if (!LIVE_API) return mockApi.getBook(isbn13);
    try {
      return remember(toBook(await getBook(isbn13)));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  homeShelves: async (): Promise<MockShelf[]> => {
    if (!LIVE_API) return mockApi.homeShelves();
    const [bestRes, newRes] = await Promise.allSettled([getHomeBooks("bestseller"), getHomeBooks("new")]);
    const shelves: MockShelf[] = [];
    if (bestRes.status === "fulfilled" && bestRes.value.items.length > 0) {
      shelves.push({
        key: "bestseller",
        title: "지금 많이 읽는 책",
        books: remember(bestRes.value.items.map(toBook)),
      });
    }
    if (newRes.status === "fulfilled" && newRes.value.items.length > 0) {
      shelves.push({
        key: "new",
        title: "새로 나온 책",
        books: remember(newRes.value.items.map(toBook)),
      });
    }
    if (shelves.length === 0) throw new Error("home shelves unavailable");
    return shelves;
  },
};
