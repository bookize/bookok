import type { ListRecordsQuery, ListRecordsResponse, RecordItem, StatsResponse, CreateRecordInput, UpdateRecordInput } from "@bookok/shared";
import { apiFetch } from "./client";

export type CreateRecordBody = Omit<CreateRecordInput, "bookId"> & { isbn13: string };

export function createRecord(body: CreateRecordBody): Promise<RecordItem> {
    return apiFetch("/v1/records", { method: "POST", body });
}

export function listRecords(query: Partial<ListRecordsQuery> = {}, signal?: AbortSignal): Promise<ListRecordsResponse> {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== "") params.set(k, String(v));
    }
    const qs = params.toString();
    return apiFetch(`/v1/records${qs ? `?${qs}` : ""}`, { signal });
}

export function updateRecord(id: string, body: UpdateRecordInput): Promise<RecordItem> {
    return apiFetch(`/v1/records/${encodeURIComponent(id)}`, { method: "PATCH", body });
}

export function deleteRecord(id: string): Promise<void> {
    return apiFetch(`/v1/records/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export type StatsParams = { period: "all" } | { period: "year"; year: number } | { period: "month"; year: number; month: number };

export function getStats(p: StatsParams, signal?: AbortSignal): Promise<StatsResponse> {
    const params = new URLSearchParams({ period: p.period });
    if ("year" in p) params.set("year", String(p.year));
    if ("month" in p) params.set("month", String(p.month));
    return apiFetch(`/v1/stats?${params}`, { signal });
}

export function deleteAccount(): Promise<void> {
    return apiFetch("/v1/me", { method: "DELETE" });
}
