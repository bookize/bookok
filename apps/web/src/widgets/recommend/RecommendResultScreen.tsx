"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import {
    fetchRecommendations,
    isRecommendMock,
    RecommendApiError,
    type PageRange,
    type RecommendRequest,
    type RecommendResponse,
    type RelaxSuggestion,
} from "@shared/api/recommend";
import { AGE_OPTIONS, KDC_OPTIONS, PAGE_LABEL } from "@features/recommend-form/constants";
import { loadRequest, saveRequest } from "@features/recommend-form/storage";
import BookCard from "@features/results/BookCard";
import {
    ConcernNotAppliedBanner,
    DemoBadge,
    ResultEmpty,
    ResultError,
    ResultLoading,
    ResultNoRequest,
} from "@features/results/ResultStates";
import Yes24Attribution from "@features/books/Yes24Attribution";
import Header from "@widgets/layout/Header";

type State =
    | { status: "loading" }
    | { status: "no-request" }
    | { status: "error"; message: string }
    | { status: "done"; response: RecommendResponse };

export default function RecommendResultScreen() {
    const router = useRouter();
    const [request, setRequest] = useState<RecommendRequest | null>(null);
    const [state, setState] = useState<State>({ status: "loading" });
    const runId = useRef(0);

    const run = useCallback((req: RecommendRequest) => {
        const id = ++runId.current;
        setState({ status: "loading" });
        fetchRecommendations(req)
            .then((response) => {
                if (id === runId.current) setState({ status: "done", response });
            })
            .catch((err: unknown) => {
                if (id !== runId.current) return;
                const message =
                    err instanceof RecommendApiError ? err.message : "알 수 없는 문제가 생겼어요. 다시 시도해 주세요.";
                setState({ status: "error", message });
            });
    }, []);

    useEffect(() => {
        const ids = runId;
        // sessionStorage는 브라우저에서만 읽을 수 있어, 마운트 후 비동기로 상태를 채운다.
        void Promise.resolve().then(() => {
            const saved = loadRequest();
            if (!saved) {
                setState({ status: "no-request" });
                return;
            }
            setRequest(saved);
            run(saved);
        });
        return () => {
            ids.current++;
        };
    }, [run]);

    const goForm = () => router.push("/recommend");

    const applyRelax = (s: RelaxSuggestion) => {
        if (!request || s.field !== "pageRange") return;
        const next = { ...request, pageRange: s.value as PageRange };
        saveRequest(next);
        setRequest(next);
        run(next);
    };

    const summary = request
        ? [
              AGE_OPTIONS.find((a) => a.value === request.ageGroup)?.label,
              ...request.kdc.map((k) => KDC_OPTIONS.find((o) => o.value === k)?.label),
              PAGE_LABEL[request.pageRange],
          ].filter(Boolean)
        : [];

    const items = state.status === "done" ? state.response.items : [];

    return (
        <>
            <Header />
            <main className="max-w-[640px] mx-auto px-4 pt-4 pb-28">
                <div className="flex items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={goForm}
                        className="min-h-[44px] -ml-2 px-2 inline-flex items-center gap-1 text-sm font-semibold text-[#2E5A44] cursor-pointer"
                    >
                        <ChevronLeft size={18} aria-hidden />
                        조건 바꾸기
                    </button>
                    {isRecommendMock && <DemoBadge />}
                </div>

                {state.status === "loading" && <ResultLoading />}
                {state.status === "no-request" && <ResultNoRequest onStart={goForm} />}
                {state.status === "error" && (
                    <ResultError message={state.message} onRetry={() => request && run(request)} />
                )}

                {state.status === "done" && (
                    <div className="space-y-4">
                        <div>
                            <h1 className="text-xl font-black tracking-tight text-[#2E5A44]">이런 책은 어때요?</h1>
                            {summary.length > 0 && (
                                <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="적용한 조건">
                                    {summary.map((s, i) => (
                                        <li
                                            key={i}
                                            className="rounded-full bg-[#F9FAFB] border border-[#E5E7EB] px-2.5 py-1 text-xs text-[#4B5563]"
                                        >
                                            {s}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {!state.response.concernApplied && <ConcernNotAppliedBanner />}

                        {items.length === 0 ? (
                            <ResultEmpty onEdit={goForm} />
                        ) : (
                            <ul className="space-y-4">
                                {items.map((item, i) => (
                                    <BookCard
                                        key={item.isbn}
                                        rank={i + 1}
                                        item={item}
                                        requestId={state.response.requestId}
                                    />
                                ))}
                            </ul>
                        )}

                        {items.length > 0 && items.length < 3 && (
                            <div className="rounded-2xl bg-[#F9FAFB] border border-[#E5E7EB] p-4 text-sm">
                                <p className="text-[#1A1A1A] break-keep">조건에 맞는 책이 {items.length}권뿐이었어요.</p>
                                {state.response.relaxSuggestions
                                    .filter((s) => s.field === "pageRange")
                                    .map((s) => (
                                        <button
                                            key={`${s.field}-${s.value}`}
                                            type="button"
                                            onClick={() => applyRelax(s)}
                                            className="mt-2 min-h-[44px] w-full rounded-xl border border-[#16A34A] bg-white px-4 text-sm font-bold text-[#15803D] active:scale-[0.99] cursor-pointer"
                                        >
                                            분량을 &quot;{PAGE_LABEL[s.value as PageRange] ?? s.value}&quot;으로 넓히면{" "}
                                            {s.extraCount}권 더 볼 수 있어요
                                        </button>
                                    ))}
                            </div>
                        )}

                        {items.length > 0 && <Yes24Attribution />}
                    </div>
                )}
            </main>
        </>
    );
}
