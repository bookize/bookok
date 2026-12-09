import { Text, View } from "react-native";
import { AppHeader, Screen } from "@/shared/ui";

/** 스텁 — 다른 에이전트가 실제 화면으로 교체한다. */
export default function PrivacyScreen() {
  return (
    <Screen header={<AppHeader />}>
      <View className="px-5 pt-6">
        <Text className="text-[24px] font-black tracking-tight text-brand">개인정보처리방침</Text>
      </View>
    </Screen>
  );
}
