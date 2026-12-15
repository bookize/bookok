import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { LIVE_API } from "@/shared/api";
import { describeRecommendError, fetchRecommendations } from "./api";
import { AGE_OPTIONS, KDC_OPTIONS, PAGE_LABEL } from "./constants";
import { loadRequest, saveRequest } from "./request-store";
import ResultBookCard from "./ResultBookCard";
import { ConcernNotAppliedBanner, DemoBadge, ResultEmpty, ResultError, ResultLoading, ResultNoRequest } from "./ResultStates";
import type { PageRange, RecommendRequest, RecommendResponse, RelaxSuggestion } from "./types";

type State = { status: "loading" } | { status: "no-request" } | { status: "error"; message: string } | { status: "done"; response: RecommendResponse };

export default function ResultView() {
  const router = useRouter();
  const [request, setRequest] = useState<RecommendRequest | null>(() => loadRequest());
  const [state, setState] = useState<State>(() => (loadRequest() ? { status: "loading" } : { status: "no-request" }));
  const runId = useRef(0);

  const start = useCallback((req: RecommendRequest) => {
    const id = ++runId.current;
    fetchRecommendations(req)
      .then((response) => {
        if (id === runId.current) setState({ status: "done", response });
      })
      .catch((err) => {
        if (id === runId.current) setState({ status: "error", message: describeRecommendError(err) });
      });
  }, []);

  const run = useCallback(
    (req: RecommendRequest) => {
      setState({ status: "loading" });
      start(req);
    },
    [start],
  );

  useEffect(() => {
    const ids = runId;
    const saved = loadRequest();
    if (saved) start(saved); // 초기 상태가 이미 loading 이다.
    return () => {
      ids.current++;
    };
  }, [start]);

  const goForm = () => (router.canGoBack() ? router.back() : router.replace("/recommend"));

  const applyRelax = (s: RelaxSuggestion) => {
    if (!request || s.field !== "pageRange") return;
    const next = { ...request, pageRange: s.value as PageRange };
    saveRequest(next);
    setRequest(next);
    run(next);
  };

  const summary = request
    ? [AGE_OPTIONS.find((a) => a.value === request.ageGroup)?.label, ...request.kdc.map((k) => KDC_OPTIONS.find((o) => o.value === k)?.label), PAGE_LABEL[request.pageRange]].filter(Boolean)
    : [];
  const items = state.status === "done" ? state.response.items : [];

  return (
    <View className="px-4 pt-4 pb-10">
      <View className="flex-row items-center justify-between gap-2">
        <Pressable onPress={goForm} accessibilityRole="button" accessibilityLabel="조건 바꾸기" className="min-h-[44px] -ml-2 px-2 flex-row items-center gap-1">
          <ChevronLeft size={18} color="#2E5A44" />
          <Text className="text-sm font-semibold text-brand">조건 바꾸기</Text>
        </Pressable>
        {LIVE_API ? null : <DemoBadge />}
      </View>

      {state.status === "loading" ? <ResultLoading /> : null}
      {state.status === "no-request" ? <ResultNoRequest onStart={goForm} /> : null}
      {state.status === "error" ? <ResultError message={state.message} onRetry={() => request && run(request)} /> : null}

      {state.status === "done" ? (
        <View className="gap-4">
          <View>
            <Text accessibilityRole="header" className="text-xl font-black tracking-tight text-brand">
              이런 책은 어때요?
            </Text>
            {summary.length > 0 ? (
              <View className="mt-2 flex-row flex-wrap gap-1.5" accessibilityLabel="적용한 조건">
                {summary.map((s, i) => (
                  <View key={i} className="rounded-full bg-[#F9FAFB] border border-[#E5E7EB] px-2.5 py-1">
                    <Text className="text-xs text-[#4B5563]">{s}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          {!state.response.concernApplied ? <ConcernNotAppliedBanner /> : null}

          {items.length === 0 ? (
            <ResultEmpty onEdit={goForm} />
          ) : (
            <View className="gap-4">
              {items.map((item, i) => (
                <ResultBookCard key={item.isbn} rank={i + 1} requestId={state.response.requestId} item={item} />
              ))}
            </View>
          )}

          {items.length > 0 && items.length < 3 ? (
            <View className="rounded-2xl bg-[#F9FAFB] border border-[#E5E7EB] p-4">
              <Text className="text-sm text-ink">조건에 맞는 책이 {items.length}권뿐이었어요.</Text>
              {state.response.relaxSuggestions
                .filter((s) => s.field === "pageRange")
                .map((s) => (
                  <Pressable
                    key={`${s.field}-${s.value}`}
                    onPress={() => applyRelax(s)}
                    accessibilityRole="button"
                    className="mt-2 min-h-[44px] w-full rounded-xl border border-cta bg-white px-4 items-center justify-center active:opacity-80"
                  >
                    <Text className="text-sm font-bold text-[#15803D] text-center">
                      분량을 &quot;{PAGE_LABEL[s.value as PageRange] ?? s.value}&quot;으로 넓히면 {s.extraCount}권 더 볼 수 있어요
                    </Text>
                  </Pressable>
                ))}
            </View>
          ) : null}

          {items.length > 0 ? (
            <Text className="text-center text-[11px] leading-relaxed text-gray-400">도서 정보 제공: 예스24 · 제휴(애드온) 링크를 통한 도서 구매 시 북콕이 소정의 수수료를 제공받을 수 있습니다.</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
