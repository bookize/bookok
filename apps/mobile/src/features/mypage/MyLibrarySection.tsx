import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BookOpen, ChevronRight, Target, type LucideIcon } from "lucide-react-native";
import { useReadingGoal } from "@/shared/goals";
import { useStats } from "@/shared/records";
import { todayKst } from "@/shared/lib/date";
import { COLORS } from "@/shared/lib/site";

interface Row {
  key: string;
  label: string;
  sub: string;
  Icon: LucideIcon;
  onPress: () => void;
}

/** MY의 "내 서재" 묶음(Figma A-7): 읽은 책 기록과 연간 독서 목표. 누르면 독서 분석 탭의 해당 화면으로 간다. 스크랩한 책은 서버(#125) 대기. */
export default function MyLibrarySection() {
  const router = useRouter();
  const year = Number(todayKst().slice(0, 4));
  const { stats, error: statsError } = useStats({ period: "all" });
  const { goal, loading: goalLoading, error: goalError } = useReadingGoal(year);

  // `at`을 매번 다르게 보내 이미 열려 있는 독서 분석 탭도 요청한 화면(서재/리포트)으로 새로 열리게 한다.
  const open = (tab: "library" | "report") => router.push({ pathname: "/analysis", params: { tab, at: String(Date.now()) } });
  const rows: Row[] = [
    {
      key: "records",
      label: "읽은 책 기록",
      // 실패했는데 "불러오는 중"으로 남으면 사용자는 기다려야 하는지 알 수 없다. 눌러서 독서 분석으로 가면 다시 시도할 수 있다.
      sub: stats ? `${stats.totalCount}권${stats.avgRating != null ? ` · 평균 ★ ${stats.avgRating.toFixed(1)}` : ""}` : statsError ? "불러오지 못했어요" : "불러오는 중",
      Icon: BookOpen,
      onPress: () => open("library"),
    },
    {
      key: "goal",
      label: "연간 독서 목표",
      // 목표를 불러오지 못한 것을 "목표를 정해 보세요"로 보이면, 정해 둔 사용자가 목표가 사라진 줄 안다.
      sub: goal ? `${year} ${goal.readCount} / ${goal.targetCount}권 달성 중` : goalLoading ? "불러오는 중" : goalError ? "불러오지 못했어요" : "목표를 정해 보세요",
      Icon: Target,
      onPress: () => open("report"),
    },
  ];

  return (
    <View className="mt-6">
      <Text accessibilityRole="header" className="mb-2 px-1 text-[13px] font-bold text-gray-400">
        내 서재
      </Text>
      <View className="overflow-hidden rounded-[28px] border border-gray-100 bg-white" style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 } }}>
        {rows.map((row, index) => (
          <Pressable
            key={row.key}
            onPress={row.onPress}
            accessibilityRole="button"
            accessibilityLabel={`${row.label}, ${row.sub}`}
            className="min-h-[64px] flex-row items-center gap-3 px-5 py-3 active:bg-gray-50"
            style={index > 0 ? { borderTopWidth: 1, borderTopColor: "#F3F4F6" } : undefined}
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
              <row.Icon size={18} color={COLORS.brand} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-[15px] font-semibold text-ink">{row.label}</Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-gray-400">
                {row.sub}
              </Text>
            </View>
            <ChevronRight size={18} color={COLORS.gray300} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
