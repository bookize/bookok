import type { ListRecordsQuery, ListRecordsResponse, RecordItem, StatsResponse, CreateRecordInput, UpdateRecordInput } from "@bookok/shared";
import { apiFetch } from "./client";

export type CreateRecordBody = Omit<CreateRecordInput, "bookId"> & { isbn13: string };

export function createRecord(body: CreateRecordBody): Promise<RecordItem> {
    return apiFetch("/api/reading-records", { method: "POST", body });
}

export function listRecords(query: Partial<ListRecordsQuery> = {}, signal?: AbortSignal): Promise<ListRecordsResponse> {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== "") params.set(k, String(v));
    }
    const qs = params.toString();
    return apiFetch(`/api/reading-records${qs ? `?${qs}` : ""}`, { signal });
}

export function updateRecord(id: string, body: UpdateRecordInput): Promise<RecordItem> {
    return apiFetch(`/api/reading-records/${encodeURIComponent(id)}`, { method: "PATCH", body });
}

export function deleteRecord(id: string): Promise<void> {
    return apiFetch(`/api/reading-records/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export type StatsParams = { period: "all" } | { period: "year"; year: number } | { period: "month"; year: number; month: number };

export function getStats(p: StatsParams, signal?: AbortSignal): Promise<StatsResponse> {
    const params = new URLSearchParams({ period: p.period });
    if ("year" in p) params.set("year", String(p.year));
    if ("month" in p) params.set("month", String(p.month));
    return apiFetch(`/api/stats?${params}`, { signal });
}

export interface DeleteAccountResult {
    /** 탈퇴를 요청한 시각 */
    deletedAt: string;
    /** 이 시각 뒤에 계정과 모든 기록이 삭제된다(7일 유예) */
    purgeAfter: string;
}

/**
 * 탈퇴를 요청한다. 바로 지워지지 않고 7일 뒤 삭제된다. 최근 5분 안에 다시 로그인한 토큰만 받는다
 * (아니면 401 `reauth_required`). Apple로 로그인한 계정은 본문에 Apple 인증 코드가 더 필요하다(미지원).
 */
export function deleteAccount(): Promise<DeleteAccountResult> {
    return apiFetch("/api/me", { method: "DELETE" });
}
