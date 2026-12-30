import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BarChart3, ChevronLeft, ChevronRight, Star, WifiOff } from "lucide-react-native";
import { EmptyState, Skeleton } from "@/shared/ui";
import { categoryName, type CategoryCode } from "@/shared/mock";
import { describeLoadError, useStats, type StatsData, type StatsQuery } from "@/shared/records";
import { todayKst } from "@/shared/lib/date";
import { COLORS } from "@/shared/lib/site";
import Donut, { type DonutSegment } from "./Donut";
import GoalCard from "./GoalCard";

type Period = "month" | "year" | "all";

const PERIODS: { id: Period; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "year", label: "올해" },
  { id: "all", label: "전체" },
];

const CARD_SHADOW = { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 } as const;
/** 분야 도넛 색(Figma A-2-1: 짙은 초록, 초록, 회청, 노랑). 네 가지를 넘는 분야는 "기타" 회색으로 묶는다. */
const DONUT_COLORS = ["#2E5A44", "#16A34A", "#64748B", "#FACC15"];
const OTHER_COLOR = "#CBD5E1";

function bucketLabel(key: string): string {
  if (/^\d{2}$/.test(key)) return String(Number(key));
  return key.length === 4 ? key.slice(2) : key;
}

interface ReportViewProps {
  /** 분야 도넛의 범례를 누르면 그 분야·기간(연도, "이번 달"이면 월까지)으로 내 서재를 연다. 월이 0이면 그 연도 전체 */
  onOpenCategory: (category: CategoryCode, year: number, month: number) => void;
}

/** 독서 리포트(Figma A-2-1): 기간 선택, 요약, 연간 목표, 월별 독서량, 분야 분포. AI 인사이트·추천 책은 서버(#127, #126)가 준비되면 더한다. */
export default function ReportView({ onOpenCategory }: ReportViewProps) {
  const router = useRouter();
  const today = todayKst();
  const curYear = Number(today.slice(0, 4));
  const curMonth = Number(today.slice(5, 7));
  const [period, setPeriod] = useState<Period>("year");
  const [year, setYear] = useState(curYear);
  const [month, setMonth] = useState(curMonth);

  const query: StatsQuery = period === "all" ? { period } : period === "year" ? { period, year } : { period, year, month };
  const { stats, loading, error, reload } = useStats(query);
  // 거슬러 올라갈 수 있는 가장 이른 연도는 기록이 있는 연도다.
  const { stats: allStats } = useStats({ period: "all" });
  const minYear = Math.min(curYear, ...(allStats?.availableYears ?? []));

  const step = (dir: -1 | 1) => {
    if (period === "year") return setYear((y) => y + dir);
    let y = year;
    let m = month + dir;
    if (m < 1) {
      y -= 1;
      m = 12;
    } else if (m > 12) {
      y += 1;
      m = 1;
    }
    setYear(y);
    setMonth(m);
  };
  const atMax = period === "year" ? year >= curYear : year > curYear || (year === curYear && month >= curMonth);
  const atMin = period === "year" ? year <= minYear : year < minYear || (year === minYear && month <= 1);
  const periodText = period === "all" ? "전체" : period === "year" ? `${year}년` : `${year}년 ${month}월`;

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <View accessibilityRole="tablist" accessibilityLabel="통계 기간" className="flex-row rounded-full bg-gray-50 p-1">
          {PERIODS.map((p) => {
            const on = period === p.id;
            return (
              <Pressable
                key={p.id}
                onPress={() => setPeriod(p.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                className={`h-9 items-center justify-center rounded-full px-3.5 ${on ? "bg-white" : ""}`}
                style={on ? { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 } : undefined}
              >
                <Text className={`text-[13px] font-bold ${on ? "text-brand" : "text-gray-500"}`}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {period !== "all" ? (
          <View className="flex-row items-center">
            <Pressable onPress={() => step(-1)} disabled={atMin} accessibilityRole="button" accessibilityLabel="이전 기간" hitSlop={6} className={`h-11 w-8 items-center justify-center ${atMin ? "opacity-30" : "active:opacity-60"}`}>
              <ChevronLeft size={18} color={COLORS.ink} />
            </Pressable>
            <Text className="min-w-[72px] text-center text-sm font-bold text-ink">{periodText}</Text>
            <Pressable onPress={() => step(1)} disabled={atMax} accessibilityRole="button" accessibilityLabel="다음 기간" hitSlop={6} className={`h-11 w-8 items-center justify-center ${atMax ? "opacity-30" : "active:opacity-60"}`}>
              <ChevronRight size={18} color={COLORS.ink} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {loading ? (
        <View className="flex-row gap-3" accessibilityState={{ busy: true }}>
          <Skeleton className="h-28 flex-1 rounded-[28px]" />
          <Skeleton className="h-28 flex-1 rounded-[28px]" />
        </View>
      ) : !stats ? (
        <EmptyState icon={WifiOff} title="통계를 불러오지 못했어요" description={describeLoadError(error)} actionLabel="다시 시도" onAction={reload} />
      ) : (
        <View className="flex-row gap-3">
          <SummaryCard label={period === "all" ? "전체 읽은 책" : period === "year" ? `${year}년 읽은 책` : `${month}월 읽은 책`}>
            <Text className="mt-1 text-[28px] font-black text-ink">{stats.totalCount}권</Text>
          </SummaryCard>
          <SummaryCard label="평균 평점">
            <View className="mt-1 flex-row items-center gap-1.5">
              {stats.avgRating != null ? <Star size={20} color={COLORS.highlight} fill={COLORS.highlight} strokeWidth={0} /> : null}
              <Text className="text-[28px] font-black text-ink">{stats.avgRating != null ? stats.avgRating.toFixed(1) : "-"}</Text>
            </View>
            <Text className="mt-1 text-xs text-gray-400">총 {stats.totalCount}권 평가</Text>
          </SummaryCard>
        </View>
      )}

      {period === "year" ? <GoalCard year={year} /> : null}

      {stats && stats.totalCount === 0 ? (
        <EmptyState icon={BarChart3} title="이 기간에 기록이 없어요" description={"책을 기록하면 여기에서\n독서 통계를 볼 수 있어요."} actionLabel="책 찾아보기" onAction={() => router.push("/search")} />
      ) : null}
      {stats && stats.totalCount > 0 && stats.totalCount < 3 ? (
        <View className="rounded-[28px] border border-emerald-100 bg-emerald-50/60 p-5">
          <Text className="text-sm text-brand">3권 이상 기록하면 차트로 독서 흐름을 볼 수 있어요.</Text>
        </View>
      ) : null}
      {stats && stats.totalCount >= 3 ? <Charts stats={stats} period={period} periodText={periodText} onOpenCategory={(c) => onOpenCategory(c, period === "all" ? 0 : year, period === "month" ? month : 0)} /> : null}
    </View>
  );
}

function SummaryCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="flex-1 rounded-[28px] border border-gray-100 bg-white p-5" style={CARD_SHADOW}>
      <Text className="text-xs font-semibold text-gray-400">{label}</Text>
      {children}
    </View>
  );
}

function Card({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View className="rounded-[28px] border border-gray-100 bg-white p-5" style={CARD_SHADOW}>
      <View className="mb-4 flex-row items-center justify-between">
        <Text accessibilityRole="header" className="text-base font-black text-ink">
          {title}
        </Text>
        {right}
      </View>
      {children}
    </View>
  );
}

interface ChartsProps {
  stats: StatsData;
  period: Period;
  periodText: string;
  onOpenCategory: (category: CategoryCode) => void;
}

function Charts({ stats, period, periodText, onOpenCategory }: ChartsProps) {
  const [mode, setMode] = useState<"category" | "rating">("category");
  const maxBucket = Math.max(1, ...stats.buckets.map((b) => b.count));
  const maxRating = Math.max(1, ...stats.ratingDistribution.map((r) => r.count));
  const dense = stats.buckets.length > 14;
  const unit = period === "year" ? "월" : period === "month" ? "일" : "년";

  // 많이 읽은 네 분야는 색을 주고 나머지는 "기타"로 묶는다(서버는 많이 읽은 순으로 준다).
  const top = stats.byCategory.slice(0, 4);
  const restCount = stats.byCategory.slice(4).reduce((sum, c) => sum + c.count, 0);
  const segments: DonutSegment[] = [
    ...top.map((c, i) => ({ key: c.category, value: c.count, color: DONUT_COLORS[i] })),
    ...(restCount > 0 ? [{ key: "other", value: restCount, color: OTHER_COLOR }] : []),
  ];
  const pct = (n: number) => Math.round((n / stats.totalCount) * 100);

  return (
    <>
      <Card title={period === "year" ? "월별 독서량" : period === "month" ? "일별 독서량" : "연도별 독서량"} right={<Text className="text-xs text-gray-400">{periodText} 기준</Text>}>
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

      <Card
        title="독서 취향 분포"
        right={
          <View accessibilityRole="tablist" className="flex-row rounded-full bg-gray-50 p-0.5">
            {(
              [
                ["category", "분야별"],
                ["rating", "평점별"],
              ] as const
            ).map(([id, label]) => (
              <Pressable
                key={id}
                onPress={() => setMode(id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === id }}
                className={`h-8 justify-center rounded-full px-3 ${mode === id ? "bg-white" : ""}`}
              >
                <Text className={`text-xs font-bold ${mode === id ? "text-brand" : "text-gray-400"}`}>{label}</Text>
              </Pressable>
            ))}
          </View>
        }
      >
        {mode === "category" ? (
          <>
            <View className="flex-row items-center gap-4">
              <View className="min-w-0 flex-1 gap-2.5">
                {segments.map((s) => {
                  const isOther = s.key === "other";
                  const name = isOther ? "기타" : categoryName(s.key as CategoryCode);
                  return (
                    <Pressable
                      key={s.key}
                      disabled={isOther}
                      onPress={() => onOpenCategory(s.key as CategoryCode)}
                      accessibilityRole={isOther ? "text" : "button"}
                      accessibilityLabel={`${name} ${s.value}권, ${pct(s.value)}퍼센트${isOther ? "" : ", 눌러서 서재에서 보기"}`}
                      className="min-h-8 flex-row items-center gap-2 active:opacity-60"
                    >
                      <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-ink">
                        {name}
                      </Text>
                      <Text className="text-sm font-bold text-gray-500">{pct(s.value)}%</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Donut segments={segments} topText={periodText} bottomText={`${stats.totalCount}권`} accessibilityLabel={`분야별 독서 분포, 총 ${stats.totalCount}권`} />
            </View>
            <View className="mt-4 rounded-xl bg-gray-50 px-3 py-2.5">
              <Text className="text-xs text-gray-500">분야를 누르면 내 서재에서 그 분야 책을 볼 수 있어요.</Text>
            </View>
          </>
        ) : (
          <View className="h-28 flex-row items-end gap-1.5">
            {stats.ratingDistribution.map((r) => (
              <View key={r.rating} className="h-full min-w-0 flex-1 items-center justify-end gap-1" accessible accessibilityLabel={`${r.rating}점 ${r.count}권`}>
                <Text className="h-3 text-[10px] font-semibold text-gray-400">{r.count > 0 ? r.count : ""}</Text>
                <View className="w-full rounded-t-md bg-highlight" style={{ height: `${(r.count / maxRating) * 70}%`, minHeight: r.count > 0 ? 4 : 0 }} />
                <Text className="h-3 text-[10px] text-gray-400">{r.rating}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>
    </>
  );
}
