import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BookMarked, Plus } from "lucide-react-native";
import { AppHeader, EmptyState, Screen } from "@/shared/ui";
import { useAuth } from "@/shared/auth";
import type { CategoryCode } from "@/shared/mock";
import { COLORS } from "@/shared/lib/site";
import LibraryView, { type LibraryPreset } from "@/widgets/analysis/LibraryView";
import ReportView from "@/widgets/analysis/ReportView";

type Tab = "report" | "library";
const TABS: { id: Tab; label: string }[] = [
  { id: "report", label: "독서 리포트" },
  { id: "library", label: "내 서재" },
];

/**
 * 독서 분석 탭(Figma A-2): 독서 리포트 / 내 서재. 예전 "기록" 탭의 서재·통계를 합쳐 시안 구조로 옮겼다.
 * MY에서 `?tab=library`(또는 report)로 들어오면 그 화면으로 연다. 탭 화면은 계속 마운트돼 있어서, 요청마다 달라지는 `at` 값을
 * key로 써서 이미 열려 있어도 요청한 화면으로 새로 열리게 한다.
 */
export default function AnalysisScreen() {
  const { tab, at } = useLocalSearchParams<{ tab?: string; at?: string }>();
  return <AnalysisContent key={at ?? "init"} initialTab={tab === "library" ? "library" : "report"} />;
}

function AnalysisContent({ initialTab }: { initialTab: Tab }) {
  const router = useRouter();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>(initialTab);
  // 리포트의 분야 범례를 눌러 서재로 넘어올 때의 필터. nonce가 바뀌면 서재 화면이 새로 만들어져 필터가 적용된다.
  const [preset, setPreset] = useState<(LibraryPreset & { nonce: number }) | null>(null);

  const openLibrary = (category: CategoryCode, year: number, month: number) => {
    setPreset({ category, year, month, nonce: Date.now() });
    setTab("library");
  };

  return (
    <Screen header={<AppHeader />} contentClassName="px-4 pt-6 pb-10">
      {!user ? (
        <EmptyState
          icon={BookMarked}
          title="로그인이 필요해요"
          description={"로그인하면 읽은 책을 기록하고\n독서 통계를 볼 수 있어요."}
          actionLabel="로그인하기"
          onAction={() => router.push("/login")}
        />
      ) : (
        <>
          <View className="mb-3 flex-row items-center justify-between">
            <Text accessibilityRole="header" className="text-[24px] font-black tracking-tight text-brand">
              독서 분석
            </Text>
            {/* 기록은 책을 골라야 시작하므로 책 검색으로 보낸다. */}
            <Pressable
              onPress={() => router.push("/search")}
              accessibilityRole="button"
              accessibilityLabel="책 찾아서 기록하기"
              className="h-10 flex-row items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 active:opacity-70"
            >
              <Plus size={16} color={COLORS.cta} />
              <Text className="text-[13px] font-bold text-cta">기록</Text>
            </Pressable>
          </View>

          <View accessibilityRole="tablist" accessibilityLabel="독서 분석 보기" className="mb-5 flex-row border-b border-gray-100">
            {TABS.map((t) => {
              const on = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    if (t.id === tab) return;
                    setTab(t.id);
                    // 리포트 범례로 걸린 필터는 그때 한 번만 쓴다. 남겨 두면 사용자가 서재에서 필터를 바꾼 뒤 탭을 오가도 다시 적용된다.
                    setPreset(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  className="h-11 flex-1 items-center justify-center"
                  style={{ borderBottomWidth: 2, borderBottomColor: on ? COLORS.cta : "transparent", marginBottom: -1 }}
                >
                  <Text className={`text-[15px] font-bold ${on ? "text-brand" : "text-gray-400"}`}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {tab === "report" ? <ReportView onOpenCategory={openLibrary} /> : <LibraryView key={preset?.nonce ?? 0} preset={preset} />}
        </>
      )}
    </Screen>
  );
}
