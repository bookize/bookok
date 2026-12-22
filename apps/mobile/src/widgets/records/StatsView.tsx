import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BarChart3, WifiOff } from "lucide-react-native";
import { EmptyState, Skeleton } from "@/shared/ui";
import { categoryName } from "@/shared/mock";
import { describeLoadError, useStats, type StatsData, type StatsQuery } from "@/shared/records";
import { todayKst } from "@/shared/lib/date";
import OptionPicker from "./OptionPicker";

type StatsPeriod = StatsQuery["period"];

const PERIODS: { id: StatsPeriod; label: string }[] = [
  { id: "year", label: "연" },
  { id: "month", label: "월" },
  { id: "all", label: "전체" },
];

const CARD_SHADOW = { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 } as const;

function bucketLabel(key: string): string {
  if (/^\d{2}$/.test(key)) return String(Number(key));
  return key.length === 4 ? key.slice(2) : key;
}

export default function StatsView() {
  const router = useRouter();
  const today = todayKst();
  const [period, setPeriod] = useState<StatsPeriod>("year");
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState(Number(today.slice(5, 7)));

  const query: StatsQuery = period === "all" ? { period } : period === "year" ? { period, year } : { period, year, month };
  const { stats, loading, error, reload } = useStats(query);
  // 연도 선택지는 기록이 있는 연도(전체 통계의 availableYears)다. 지금 고른 연도는 기록이 없어도 남겨 둔다.
  const { stats: allStats } = useStats({ period: "all" });
  const yearOptions = [...new Set([...(allStats?.availableYears ?? []), year])].sort((a, b) => b - a);

  return (
    <View>
      <View accessibilityRole="tablist" accessibilityLabel="통계 기간" className="flex-row rounded-full bg-gray-50 p-1">
        {PERIODS.map((p) => {
          const on = period === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPeriod(p.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              className={`h-10 flex-1 items-center justify-center rounded-full ${on ? "bg-white" : ""}`}
              style={on ? { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 } : undefined}
            >
              <Text className={`text-sm font-bold ${on ? "text-brand" : "text-gray-500"}`}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {period !== "all" ? (
        <View className="mt-3 flex-row gap-2">
          <OptionPicker label="연도" value={year} options={yearOptions.map((y) => ({ value: y, label: `${y}년` }))} onChange={setYear} />
          {period === "month" ? (
            <OptionPicker label="월" value={month} options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}월` }))} onChange={setMonth} />
          ) : null}
        </View>
      ) : null}

      <View className="mt-5" accessibilityState={{ busy: loading }}>
        {loading ? (
          <View className="gap-4">
            <View className="flex-row gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20 flex-1 rounded-[28px]" />
              ))}
            </View>
            <Skeleton className="h-52 rounded-[28px]" />
          </View>
        ) : !stats ? (
          <EmptyState icon={WifiOff} title="통계를 불러오지 못했어요" description={describeLoadError(error)} actionLabel="다시 시도" onAction={reload} />
        ) : stats.totalCount === 0 ? (
          <EmptyState icon={BarChart3} title="이 기간에 기록이 없어요" description={"책을 기록하면 여기에서\n독서 통계를 볼 수 있어요."} actionLabel="책 찾아보기" onAction={() => router.push("/search")} />
        ) : (
          <StatsBody stats={stats} />
        )}
      </View>
    </View>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="rounded-[28px] border border-gray-100 bg-white p-5" style={CARD_SHADOW}>
      <Text accessibilityRole="header" className="mb-4 text-base font-black text-ink">
        {title}
      </Text>
      {children}
    </View>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-[28px] border border-gray-100 bg-white px-3 py-4" style={CARD_SHADOW} accessible accessibilityLabel={`${label} ${value}`}>
      <Text className="text-xs font-semibold text-gray-400">{label}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit className="mt-1 text-lg font-black text-brand">
        {value}
      </Text>
    </View>
  );
}

function StatsBody({ stats }: { stats: StatsData }) {
  const maxBucket = Math.max(1, ...stats.buckets.map((b) => b.count));
  const maxRating = Math.max(1, ...stats.ratingDistribution.map((r) => r.count));
  const dense = stats.buckets.length > 14;
  const p = stats.period.period;
  const unit = p === "year" ? "월" : p === "month" ? "일" : "년";

  return (
    <View className="gap-4">
      <View className="flex-row gap-3">
        <SummaryCard label="읽은 책" value={`${stats.totalCount}권`} />
        <SummaryCard label="평균 평점" value={stats.avgRating != null ? stats.avgRating.toFixed(1) : "-"} />
        {/* 서버 통계에는 읽은 쪽수가 없다. byCategory는 많이 읽은 순으로 온다. */}
        <SummaryCard label="많이 읽은 분야" value={stats.byCategory[0] ? categoryName(stats.byCategory[0].category) : "-"} />
      </View>

      {stats.totalCount < 3 ? (
        <View className="rounded-[28px] border border-emerald-100 bg-emerald-50/60 p-5">
          <Text className="text-sm text-brand">3권 이상 기록하면 차트로 독서 흐름을 볼 수 있어요.</Text>
        </View>
      ) : (
        <>
          <Card title={p === "year" ? "월별 독서량" : p === "month" ? "일별 독서량" : "연도별 독서량"}>
            <View
              className="h-36 flex-row items-end gap-1"
              accessible
              accessibilityLabel={stats.buckets
                .filter((b) => b.count > 0)
                .map((b) => `${bucketLabel(b.key)}${unit} ${b.count}권`)
                .join(", ")}
            >
              {stats.buckets.map((b, i) => (
                <View key={b.key} className="h-full min-w-0 flex-1 items-center justify-end gap-1">
                  <Text className="h-3 text-[10px] font-semibold text-gray-400">{b.count > 0 && !dense ? b.count : ""}</Text>
                  <View className="w-full rounded-t-md bg-cta" style={{ height: `${(b.count / maxBucket) * 78}%`, minHeight: b.count > 0 ? 4 : 0 }} />
                  <View className="h-3 w-full items-center">
                    <Text numberOfLines={1} className="w-8 text-center text-[10px] text-gray-400">
                      {!dense || i % 5 === 0 ? bucketLabel(b.key) : ""}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>

          <Card title="카테고리별">
            <View className="gap-3">
              {stats.byCategory.map((c) => {
                const pct = Math.round((c.count / stats.totalCount) * 100);
                return (
                  <View key={c.category} accessible accessibilityLabel={`${categoryName(c.category)} ${c.count}권, ${pct}퍼센트`}>
                    <View className="mb-1 flex-row justify-between">
                      <Text className="text-sm font-semibold text-ink">{categoryName(c.category)}</Text>
                      <Text className="text-sm text-gray-500">
                        {c.count}권 · {pct}%
                      </Text>
                    </View>
                    <View className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <View className="h-full rounded-full bg-cta" style={{ width: `${pct}%` }} />
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>

          <Card title="평점 분포">
            <View className="h-28 flex-row items-end gap-1.5">
              {stats.ratingDistribution.map((r) => (
                <View key={r.rating} className="h-full min-w-0 flex-1 items-center justify-end gap-1" accessible accessibilityLabel={`${r.rating}점 ${r.count}권`}>
                  <Text className="h-3 text-[10px] font-semibold text-gray-400">{r.count > 0 ? r.count : ""}</Text>
                  <View className="w-full rounded-t-md bg-highlight" style={{ height: `${(r.count / maxRating) * 70}%`, minHeight: r.count > 0 ? 4 : 0 }} />
                  <Text className="h-3 text-[10px] text-gray-400">{r.rating}</Text>
                </View>
              ))}
            </View>
          </Card>
        </>
      )}
    </View>
  );
}
