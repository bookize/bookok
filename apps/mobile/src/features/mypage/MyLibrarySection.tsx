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
  const { stats } = useStats({ period: "all" });
  const { goal } = useReadingGoal(year);

  // `at`을 매번 다르게 보내 이미 열려 있는 독서 분석 탭도 요청한 화면(서재/리포트)으로 새로 열리게 한다.
  const open = (tab: "library" | "report") => router.push({ pathname: "/analysis", params: { tab, at: String(Date.now()) } });
  const rows: Row[] = [
    {
      key: "records",
      label: "읽은 책 기록",
      sub: stats ? `${stats.totalCount}권${stats.avgRating != null ? ` · 평균 ★ ${stats.avgRating.toFixed(1)}` : ""}` : "불러오는 중",
      Icon: BookOpen,
      onPress: () => open("library"),
    },
    {
      key: "goal",
      label: "연간 독서 목표",
      sub: goal ? `${year} ${goal.readCount} / ${goal.targetCount}권 달성 중` : "목표를 정해 보세요",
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
