import { mapYes24Category, type BookDetail, type BookSearchResult, type BookSummary } from "@bookok/shared";

const BASE_URL = "https://apis.yes24.com/v1";
export const SEARCH_PAGE_SIZE = 10;

type Fetch = typeof fetch;
// YES24 응답 원본은 필드가 느슨해서 필요한 것만 꺼내 쓴다.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

export function isbn10To13(isbn10: string): string {
  const core = "978" + isbn10.slice(0, 9);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(core[i]) * (i % 2 === 0 ? 1 : 3);
  return core + ((10 - (sum % 10)) % 10);
}

/** "홍길동 지음 / 김철수 옮김" → "홍길동" (키즈 서비스와 같은 규칙) */
export function cleanAuthor(author: string | undefined): string {
  if (!author) return "저자 미상";
  let first = author.split("/")[0].split(",")[0].replace(/\(.*?\)/g, "").trim();
  let prev = "";
  while (prev !== first) {
    prev = first;
    first = first.replace(/\s+(원저|글그림|글|그림|저|지음|지은이|옮김|역)$/, "").trim();
  }
  return first || author;
}

function formatPubDate(date: string | undefined): string {
  return date && /^\d{8}$/.test(date) ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}` : date || "";
}

/** YES24 starScore(0~10, 0이면 평점 없음) → 0.5 단위 5점 만점 */
function toRating(starScore: unknown): number | undefined {
  const n = Number(starScore);
  if (!(n > 0)) return undefined;
  return Math.min(5, Math.max(0.5, Math.round(n) / 2));
}

export function toSummary(raw: Raw): BookSummary | null {
  const isbn13 = String(raw.isbn13 ?? "");
  if (!/^\d{13}$/.test(isbn13)) return null; // ISBN13이 없는 상품은 기록 대상이 될 수 없다
  const source = String(raw.goodsSortNm || "");
  const pages = Number(raw.pages);
  return {
    isbn13,
    title: raw.title?.split(" - ")?.[0]?.trim() || raw.title || "제목 없음",
    author: cleanAuthor(raw.author),
    publisher: raw.publisher || "",
    coverUrl: raw.cover || "",
    pubDate: formatPubDate(raw.publishDate),
    categoryCode: mapYes24Category(source),
    sourceCategory: source,
    rating: toRating(raw.starScore),
    pageCount: pages > 0 ? Math.floor(pages) : undefined,
    // 애드온 링크(수익 연결)는 가공하지 않고 그대로 사용한다.
    buyUrl: raw.addOnLink || raw.link || "",
  };
}

export function toDetail(raw: Raw): BookDetail | null {
  const base = toSummary(raw);
  if (!base) return null;
  return {
    ...base,
    description: raw.contentDetail?.bookIntroduction || raw.contentDetail?.bookSummary || raw.description || "",
    toc: raw.contentDetail?.tableOfContents || raw.toc || "",
  };
}

export class Yes24Error extends Error {}

export function createYes24Client(opts: { apiKey: string; fetchImpl?: Fetch; timeoutMs?: number }) {
  const key = opts.apiKey.trim().replace(/^["']|["']$/g, "");
  const apiKey = key.startsWith("yk_") ? key : `yk_${key}`;
  const doFetch = opts.fetchImpl ?? fetch;

  async function get(path: string): Promise<Raw> {
    const res = await doFetch(`${BASE_URL}${path}`, {
      headers: { "X-Api-Key": apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
    });
    if (res.status === 404 || res.status === 400) return { data: null }; // 결과 없음/잘못된 ID
    if (!res.ok) throw new Yes24Error(`YES24 ${path.split("?")[0]} failed: ${res.status}`);
    return (await res.json()) as Raw;
  }

  const mapItems = (data: Raw): BookSummary[] =>
    ((data.data?.items ?? []) as Raw[]).map(toSummary).filter((b): b is BookSummary => b !== null);

  return {
    async search(q: string, page: number, pageSize = SEARCH_PAGE_SIZE): Promise<BookSearchResult> {
      const data = await get(
        `/goods/itemList?query=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}&category=BOOK&detail=Y`,
      );
      const items = mapItems(data);
      return { totalResults: Number(data.data?.totalCount) || items.length, page, pageSize, items };
    },

    async lookup(isbn: string): Promise<BookDetail | null> {
      const isbn13 = /^\d{9}[\dXx]$/.test(isbn) ? isbn10To13(isbn) : isbn;
      const data = await get(`/goods/itemDetail?searchType=ISBN13&query=${encodeURIComponent(isbn13)}&detail=Y`);
      const raw = data.data?.items?.[0];
      return raw ? toDetail(raw) : null;
    },

    /** 홈 화면용 카테고리 베스트셀러 / 신간 */
    async list(kind: "bestseller" | "new", categoryId: string, pageSize = 10): Promise<BookSummary[]> {
      const endpoint = kind === "new" ? "newproduct" : "bestseller";
      const data = await get(
        `/category/${endpoint}?categoryId=${encodeURIComponent(categoryId)}&page=1&pageSize=${pageSize}&detail=Y`,
      );
      return mapItems(data);
    },
  };
}

export type Yes24Client = ReturnType<typeof createYes24Client>;
