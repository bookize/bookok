import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BookMarked } from "lucide-react-native";
import { AppHeader, EmptyState, Screen } from "@/shared/ui";
import { useMockStore } from "@/shared/mock";
import RecordsLibrary from "@/widgets/records/RecordsLibrary";
import StatsView from "@/widgets/records/StatsView";

type Tab = "library" | "stats";
const TABS: { id: Tab; label: string }[] = [
  { id: "library", label: "서재" },
  { id: "stats", label: "통계" },
];

export default function RecordsScreen() {
  const router = useRouter();
  const { user } = useMockStore();
  const [tab, setTab] = useState<Tab>("library");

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
          <Text accessibilityRole="header" className="mb-4 text-[24px] font-black tracking-tight text-brand">
            기록
          </Text>
          <View accessibilityRole="tablist" accessibilityLabel="기록 보기" className="mb-5 flex-row rounded-full bg-gray-50 p-1">
            {TABS.map((t) => {
              const on = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setTab(t.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  className={`h-11 flex-1 items-center justify-center rounded-full ${on ? "bg-white" : ""}`}
                  style={on ? { shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 } : undefined}
                >
                  <Text className={`text-[15px] font-bold ${on ? "text-brand" : "text-gray-500"}`}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {tab === "library" ? <RecordsLibrary /> : <StatsView />}
        </>
      )}
    </Screen>
  );
}
