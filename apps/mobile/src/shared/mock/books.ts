import { BOOKS } from "./data";
import type { MockBook, MockShelf } from "./types";

export function getBook(isbn13: string): MockBook | undefined {
  return BOOKS.find((b) => b.isbn13 === isbn13);
}

/** 제목·저자·출판사 부분 일치 검색 (공백 무시, 대소문자 무시) */
export function searchBooks(q: string): MockBook[] {
  const needle = q.replace(/\s+/g, "").toLowerCase();
  if (!needle) return [];
  return BOOKS.filter((b) => `${b.title}${b.author}${b.publisher}`.replace(/\s+/g, "").toLowerCase().includes(needle));
}

/** 홈 책장: 지금 많이 읽는 책 / 새로 나온 책 / MD 추천 */
export function homeShelves(): MockShelf[] {
  const byRating = [...BOOKS].sort((a, b) => b.rating - a.rating);
  const byDate = [...BOOKS].sort((a, b) => b.pubDate.localeCompare(a.pubDate));
  return [
    { key: "bestseller", title: "지금 많이 읽는 책", books: byRating.slice(0, 10) },
    { key: "new", title: "새로 나온 책", books: byDate.slice(0, 10) },
    { key: "md", title: "MD 추천", books: BOOKS.filter((_, i) => i % 3 === 1).slice(0, 8) },
  ];
}
