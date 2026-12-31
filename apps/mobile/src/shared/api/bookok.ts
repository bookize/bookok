/**
 * bookok-api 전체 엔드포인트 클라이언트.
 *
 * - 기준: `bookize/bookok-api`의 `openapi.json`(운영 `https://api.bookok.kr/openapi.json`과 같다). 타입은 서버 스키마를
 *   그대로 옮긴 것이라, 서버 계약이 바뀌면 이 파일을 먼저 고친다. 필드 이름·필수 여부·길이 제한을 서버와 맞춰 둔다.
 * - 경로는 모두 `/api/v1/*` 정식 경로다(구 `/api/*` 별칭은 쓰지 않는다).
 */
import type { CategoryCode } from "../mock/categories";
import { request } from "./http";

const P = "/api/v1";

/* ───────────── 추천·피드백·클릭·도서관 (공개) ───────────── */

export type ApiVote = "like" | "already_read" | "dislike";

/**
 * `POST /recommendations` 본문(`RecommendRequest`). 추천 조건은 **고민 하나**다. 앞뒤 공백을 지운 뒤 1~500자가 아니면 400.
 * 예전의 `ageGroup`·`kdc`·`pageRange`는 서버가 받아도 무시하므로(전환기 호환) 보내지 않는다. 연령·선호 조건은 서버에
 * 선호 조건 API(`/me/preferences`, bookok-api 이슈 #126)가 생기면 그쪽으로 연결한다.
 */
export interface ApiRecommendationRequest {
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

/** `RecommendResponse`. 서버는 책 3권과 `concernApplied`(재순위 LLM 장애로 고민을 반영하지 못했으면 false)를 준다. */
export interface ApiRecommendationResponse {
  requestId: string;
  concernApplied: boolean;
  items: ApiRecommendItem[];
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

/** `POST /recommendations/{requestId}/feedback` (204). isbn은 13자리 숫자 */
export function postFeedback(body: { requestId: string; isbn: string; vote: ApiVote }): Promise<void> {
  return request(`${P}/recommendations/${encodeURIComponent(body.requestId)}/feedback`, {
    method: "POST",
    body: { isbn: body.isbn, vote: body.vote },
  });
}

/** `POST /recommendations/{requestId}/clicks` (204). isbn은 13자리 숫자 */
export function postClick(body: { requestId: string; isbn: string; target: "buy" }): Promise<void> {
  return request(`${P}/recommendations/${encodeURIComponent(body.requestId)}/clicks`, {
    method: "POST",
    body: { isbn: body.isbn, target: body.target },
  });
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

/** `BookSummary`. `rating`·`pageCount`는 예스24가 주지 않으면 null이거나 아예 빠진다(서버 스키마상 선택). */
export interface ApiBookSummary {
  isbn13: string;
  title: string;
  author: string;
  publisher: string;
  coverUrl: string;
  pubDate: string;
  categoryCode: CategoryCode;
  /** 예스24 원래 분류명 */
  sourceCategory: string;
  rating?: number | null;
  pageCount?: number | null;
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
  return request(`${P}/books/rankings`, { query: { kind } });
}

/** 검색어 1~100자, 쪽 번호 1~100(서버 한도) */
export function searchBooks(q: string, page = 1): Promise<ApiBookSearchResult> {
  return request(`${P}/books`, { query: { q, page } });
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

/** `DELETE /api/v1/me` 응답. `purgeAfter` 전까지는 `POST /me/restore`로 되돌릴 수 있다(7일). */
export interface ApiDeletionResponse {
  deletedAt: string;
  purgeAfter: string;
}

/**
 * 탈퇴 요청 본문(`DeleteMeRequest`). Apple로 로그인한 적 있는 회원만 두 값을 모두 보낸다:
 * 탈퇴 직전에 Apple 로그인을 다시 받아 얻은 authorization code(5분 안에 1번만 쓸 수 있다)와, 그 code를 받은 앱.
 * 없거나 잘못되면 서버가 400(`appleAuthorizationCode`·`app`)을 준다. 다른 로그인 회원은 본문 없이 보낸다.
 */
export interface ApiDeleteMeBody {
  app: "adult";
  appleAuthorizationCode: string;
}

/** 약관 동의 종류(서버 `ConsentType`). 성인 앱은 terms·privacy·age14를 쓴다. 나머지는 키즈·마케팅·고민 AI 처리용이다. */
export type ApiConsentType = "terms" | "privacy" | "age14" | "marketing" | "concern_ai" | "kids_terms" | "kids_community";

/** 동의를 받은 앱(서버 `app`) */
export type ApiConsentApp = "kids" | "adult" | "web";

/** `GET /me/consents`의 한 건(`ConsentResponse`). 철회하면 `withdrawnAt`이 채워진다. */
export interface ApiConsent {
  consentType: ApiConsentType;
  version: string;
  app: ApiConsentApp;
  agreedAt: string;
  withdrawnAt: string | null;
}

/** `POST /me/consents` 본문(`ConsentRequest`). 동의 한 종류당 한 번 부른다. */
export interface ApiConsentBody {
  consentType: ApiConsentType;
  /** 동의한 약관의 버전(1~50자) */
  version: string;
  app: ApiConsentApp;
}

export function getMe(): Promise<ApiMe> {
  return request(`${P}/me`, { auth: true });
}

/** 닉네임 수정(`UpdateMeRequest`). 서버가 앞뒤 공백을 지운 뒤 1~20자(글자 수)만 받는다. 아니면 400 */
export function updateMe(body: { nickname: string }): Promise<ApiMe> {
  return request(`${P}/me`, { method: "PATCH", auth: true, body });
}

/** 로그인한 지 5분이 지났으면 401 `reauth_required`다. 호출하기 전에 다시 로그인(재인증)한다. */
export function deleteMe(body?: ApiDeleteMeBody): Promise<ApiDeletionResponse> {
  return request(`${P}/me`, { method: "DELETE", auth: true, body });
}

/** 탈퇴 유예(7일) 중 복구. 유예 중에도 부를 수 있는 유일한 API다. */
export function restoreMe(): Promise<ApiMe> {
  return request(`${P}/me/restore`, { method: "POST", auth: true });
}

/** 약관 동의 이력 전체(오래된 것부터). 같은 약관에 다시 동의했으면 여러 건이다. 배열로 온다 */
export function getConsents(): Promise<ApiConsent[]> {
  return request(`${P}/me/consents`, { auth: true });
}

/** 동의할 때마다 이력을 한 건 쌓는다(이미 동의한 약관이어도 새로 쌓인다). */
export function postConsent(body: ApiConsentBody): Promise<ApiConsent> {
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

/**
 * 직접 입력 도서 등록(`POST /manual-books`). 서버 한도: 제목 1~300자(필수), 저자는 선택이고 한 명당 1~100자, 분야는 선택이다.
 * 저자·분야를 보내지 않으면 서버가 기본값(저자 없음, 기타)으로 채운다.
 */
export function createManualBook(body: { title: string; authors?: string[] | null; category?: CategoryCode }): Promise<ApiManualBook> {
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
  return request(`${P}/reading-records/stats`, { auth: true, query });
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

/** AI 사서가 답과 함께 추천한 책. 예스24에서 찾은 성인 도서 중 AI가 고른 책만 온다(bookok-api #129). */
export interface ApiLibrarianBook {
  isbn13: string;
  title: string;
  author: string | null;
  publisher: string | null;
  coverUrl: string | null;
  /** 5점 만점 0.5 단위. 평점이 없으면 null */
  displayRating: number | null;
  ratingSource: "yes24" | null;
  buyUrl: string | null;
}

export interface ApiLibrarianReply {
  content: string;
  /** 최대 3권. 책이 필요 없는 말이거나 못 찾으면 빈 목록. 이 필드가 생기기 전의 서버는 보내지 않는다 */
  books?: ApiLibrarianBook[];
}

/** POST /api/v1/librarian/messages — 하루 30회(KST 자정 초기화). 응답은 `{ content, books }`. */
export function sendLibrarianMessage(body: {
  message: string;
  history: ApiLibrarianMessage[];
}): Promise<ApiLibrarianReply> {
  return request("/api/v1/librarian/messages", { method: "POST", auth: true, body, timeoutMs: 45_000 });
}
