/**
 * bookok-api 전체 엔드포인트 클라이언트.
 *
 * - 기준: `bookize/bookok-api` 최신 `openapi.json` (`b8642d2`) + 운영 Cloud Run(`/api/*`) 호환.
 * - `USE_V1_API` 가 `false`(기본)이면 현재 운영 중인 `/api/*` 구버전 경로로,
 *   `true`(`EXPO_PUBLIC_BOOKOK_API_V1=true`)이면 `/api/v1/*` 정식 경로로 호출한다.
 * - AI 사서(`POST /api/v1/librarian/messages`)는 `/api/v1/*` 전용이다.
 */
import type { CategoryCode } from "../mock/categories";
import { USE_V1_API } from "./config";
import { request } from "./http";

const P = USE_V1_API ? "/api/v1" : "/api";

/* ───────────── 추천·피드백·클릭·도서관 (공개) ───────────── */

export type ApiAgeGroup = "8" | "14" | "20" | "30" | "40" | "50" | "60";
export type ApiPageRange = "0-200" | "201-350" | "351+" | "any";
export type ApiVote = "like" | "already_read" | "dislike";

export interface ApiRecommendationRequest {
  ageGroup: ApiAgeGroup;
  kdc: string[];
  pageRange: ApiPageRange;
  concern: string;
}

export interface ApiRecommendItem {
  isbn: string;
  title: string;
  author: string;
  coverUrl: string;
  pages: number | null;
  reason: string;
  reasonType: "llm" | "template";
  buyUrl: string;
}

export interface ApiRecommendationResponse {
  requestId: string;
  concernApplied: boolean;
  items: ApiRecommendItem[];
  relaxSuggestions: { field: string; value: string; extraCount: number }[];
}

export interface ApiLibrary {
  name: string;
  address: string;
  homepage: string | null;
  latitude: number | null;
  longitude: number | null;
  loanAvailable: boolean | null;
}

export interface ApiLibrariesResponse {
  status: "ok" | "none" | "unavailable";
  baseDate: string;
  libraries: ApiLibrary[];
}

const RECOMMEND_TIMEOUT_MS = 60_000;

export function postRecommendations(body: ApiRecommendationRequest): Promise<ApiRecommendationResponse> {
  return request(`${P}/recommendations`, { method: "POST", body, timeoutMs: RECOMMEND_TIMEOUT_MS });
}

export function postFeedback(body: { requestId: string; isbn: string; vote: ApiVote }): Promise<void> {
  if (USE_V1_API) {
    return request(`/api/v1/recommendations/${encodeURIComponent(body.requestId)}/feedback`, {
      method: "POST",
      body: { isbn: body.isbn, vote: body.vote },
    });
  }
  return request("/api/feedback", { method: "POST", body });
}

export function postClick(body: { requestId: string; isbn: string; target: "buy" }): Promise<void> {
  if (USE_V1_API) {
    return request(`/api/v1/recommendations/${encodeURIComponent(body.requestId)}/clicks`, {
      method: "POST",
      body: { isbn: body.isbn, target: body.target },
    });
  }
  return request("/api/clicks", { method: "POST", body });
}

export function getBookLibraries(isbn: string, region: string): Promise<ApiLibrariesResponse> {
  return request(`${P}/books/${encodeURIComponent(isbn)}/libraries`, { query: { region }, timeoutMs: 20_000 });
}

/* ───────────── 도서 카탈로그·카테고리 (공개, 예스24 프록시) ───────────── */

export type HomeBookKind = "bestseller" | "new";

export interface ApiCategoryItem {
  code: CategoryCode;
  name: string;
}

export interface ApiBookSummary {
  isbn13: string;
  title: string;
  author: string;
  publisher: string;
  coverUrl: string;
  pubDate: string;
  categoryCode: CategoryCode;
  sourceCategory?: string;
  rating: number | null;
  pageCount: number | null;
  buyUrl: string;
}

export interface ApiBookDetail extends ApiBookSummary {
  description: string;
  toc: string;
}

export interface ApiBookSearchResult {
  totalResults: number;
  page: number;
  pageSize: number;
  items: ApiBookSummary[];
}

export function getCategories(): Promise<{ items: ApiCategoryItem[] }> {
  return request(`${P}/categories`);
}

export function getHomeBooks(kind: HomeBookKind = "bestseller"): Promise<{ items: ApiBookSummary[] }> {
  return request(USE_V1_API ? "/api/v1/books/rankings" : "/api/books/home", { query: { kind } });
}

export function searchBooks(q: string, page = 1): Promise<ApiBookSearchResult> {
  return request(USE_V1_API ? "/api/v1/books" : "/api/books/search", { query: { q, page } });
}

export function getBook(isbn13: string): Promise<ApiBookDetail> {
  return request(`${P}/books/${encodeURIComponent(isbn13)}`);
}

/* ───────────── 계정 (Firebase ID 토큰 필요) ───────────── */

export interface ApiMe {
  id: string;
  nickname: string | null;
  authProvider: string;
  createdAt: string;
}

export interface ApiDeletionResponse {
  status: string;
  scheduledPurgeAt?: string;
}

export interface ApiConsentItem {
  type: string;
  version: string;
  agreedAt?: string;
}

export function getMe(): Promise<ApiMe> {
  return request(`${P}/me`, { auth: true });
}

export function updateMe(body: { nickname?: string | null }): Promise<ApiMe> {
  return request(`${P}/me`, { method: "PATCH", auth: true, body });
}

export function deleteMe(body?: { appleAuthorizationCode?: string }): Promise<ApiDeletionResponse> {
  return request(`${P}/me`, { method: "DELETE", auth: true, body });
}

export function restoreMe(): Promise<ApiMe> {
  return request(`${P}/me/restore`, { method: "POST", auth: true });
}

export function getConsents(): Promise<{ items: ApiConsentItem[] }> {
  return request(`${P}/me/consents`, { auth: true });
}

export function postConsent(body: { type: string; version: string }): Promise<ApiConsentItem> {
  return request(`${P}/me/consents`, { method: "POST", auth: true, body });
}

/* ───────────── 독서 기록·직접 입력 도서·통계·목표 (Firebase ID 토큰 필요) ───────────── */

export interface ApiRecordBook {
  id: string;
  isbn13: string | null;
  /** 예스24를 쓸 수 없어 책 정보를 채우지 못하면 null이다. */
  title: string | null;
  authors: string[];
  publisher: string | null;
  coverUrl: string | null;
  pageCount: number | null;
  buyUrl?: string | null;
}

export interface ApiRecordItem {
  id: string;
  readDate: string;
  rating: number;
  review: string | null;
  category: CategoryCode;
  categoryOverride: CategoryCode | null;
  createdAt: string;
  book: ApiRecordBook;
}

export function listRecords(
  query: { year?: number; month?: number; category?: CategoryCode; isbn13?: string; limit?: number; cursor?: string } = {},
): Promise<{ items: ApiRecordItem[]; nextCursor: string | null }> {
  return request(`${P}/reading-records`, { auth: true, query });
}

export function getRecord(id: string): Promise<ApiRecordItem> {
  return request(`${P}/reading-records/${encodeURIComponent(id)}`, { auth: true });
}

export function createRecord(body: {
  isbn13?: string | null;
  bookId?: string | null;
  readDate: string;
  rating: number;
  review?: string | null;
  categoryOverride?: CategoryCode | null;
}): Promise<ApiRecordItem> {
  return request(`${P}/reading-records`, { method: "POST", auth: true, body });
}

export function updateRecord(
  id: string,
  body: Partial<{ readDate: string | null; rating: number | null; review: string | null; categoryOverride: CategoryCode | null }>,
): Promise<ApiRecordItem> {
  return request(`${P}/reading-records/${encodeURIComponent(id)}`, { method: "PATCH", auth: true, body });
}

export function deleteRecord(id: string): Promise<void> {
  return request(`${P}/reading-records/${encodeURIComponent(id)}`, { method: "DELETE", auth: true });
}

export interface ApiManualBook {
  id: string;
  title: string;
  authors: string[];
  category: CategoryCode;
}

export function listManualBooks(): Promise<{ items: ApiManualBook[] }> {
  return request(`${P}/manual-books`, { auth: true });
}

export function createManualBook(body: { title: string; authors: string[]; category: CategoryCode }): Promise<ApiManualBook> {
  return request(`${P}/manual-books`, { method: "POST", auth: true, body });
}

export function updateManualBook(
  id: string,
  body: Partial<{ title: string; authors: string[]; category: CategoryCode }>,
): Promise<ApiManualBook> {
  return request(`${P}/manual-books/${encodeURIComponent(id)}`, { method: "PATCH", auth: true, body });
}

export function deleteManualBook(id: string): Promise<void> {
  return request(`${P}/manual-books/${encodeURIComponent(id)}`, { method: "DELETE", auth: true });
}

export interface ApiStatsResponse {
  period: { period: "all" | "year" | "month"; year?: number | null; month?: number | null };
  totalCount: number;
  avgRating: number | null;
  /** year → "01"~"12", month → "01"~말일, all → 연도("2025"). 기록이 없는 구간도 count 0으로 온다. */
  buckets: { key: string; count: number }[];
  byCategory: { category: CategoryCode; count: number; ratio: number }[];
  ratingDistribution: { rating: number; count: number }[];
  availableYears: number[];
}

/** 서버는 읽은 쪽수 합계를 주지 않는다(`totalPages` 없음). */
export function getStats(query: { period: "all" | "year" | "month"; year?: number; month?: number }): Promise<ApiStatsResponse> {
  return request(USE_V1_API ? "/api/v1/reading-records/stats" : "/api/stats", { auth: true, query });
}

export interface ApiGoalItem {
  year: number;
  targetCount: number;
  readCount: number;
}

export function getReadingGoals(year?: number): Promise<{ items: ApiGoalItem[] }> {
  return request(`${P}/reading-goals`, { auth: true, query: { year } });
}

export function setReadingGoal(year: number, targetCount: number): Promise<ApiGoalItem> {
  return request(`${P}/reading-goals/${year}`, { method: "PUT", auth: true, body: { targetCount } });
}

export function deleteReadingGoal(year: number): Promise<void> {
  return request(`${P}/reading-goals/${year}`, { method: "DELETE", auth: true });
}

/* ───────────── AI 사서 채팅 (bookok-api #80, /api/v1 전용, Firebase ID 토큰 필요) ───────────── */

export interface ApiLibrarianMessage {
  role: "user" | "assistant";
  content: string;
}

/** POST /api/v1/librarian/messages — 하루 30회(KST 자정 초기화). 응답은 `{ content }`. */
export function sendLibrarianMessage(body: {
  message: string;
  history: ApiLibrarianMessage[];
}): Promise<{ content: string }> {
  return request("/api/v1/librarian/messages", { method: "POST", auth: true, body, timeoutMs: 45_000 });
}
