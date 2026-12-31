import { Tabs } from "expo-router";
import BottomTabBar from "@/widgets/layout/BottomTabBar";
import { InsideTabsContext } from "@/shared/lib/tabs-context";

/** 탭: 홈 · 독서 분석 · MY (AI 사서는 가운데 버튼과 홈 카드로 여는 스택 화면. 책 추천은 AI 사서가 한다). */
export default function TabsLayout() {
  return (
    <InsideTabsContext.Provider value={true}>
      <Tabs tabBar={(props) => <BottomTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "#FDFDFD" } }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="analysis" />
        <Tabs.Screen name="mypage" />
      </Tabs>
    </InsideTabsContext.Provider>
  );
}
