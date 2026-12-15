import { Pressable, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { ChevronRight, Sparkles } from "lucide-react-native";
import { COLORS } from "@/shared/lib/site";
import { KIDS_APP } from "./config";

/** 북콕 키즈 바로가기. 이동 링크만 제공하며 자녀 정보·키즈 데이터는 북콕에서 다루지 않는다. */
export default function KidsShortcutCard() {
  const open = async () => {
    try {
      await WebBrowser.openBrowserAsync(KIDS_APP.url);
    } catch {
      /* 브라우저를 열 수 없는 환경: 조용히 무시 */
    }
  };

  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`${KIDS_APP.name} 열기. 자녀 관리와 아이 독서 기록은 북콕 키즈 앱에서 이용해요.`}
      className="mt-6 min-h-[44px] flex-row items-center gap-4 rounded-[28px] border border-amber-100 bg-amber-50/60 p-5 active:bg-amber-50"
    >
      <View className="h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-highlight">
        <Sparkles size={22} color={COLORS.brand} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-base font-black text-ink">{KIDS_APP.name}</Text>
        <Text className="mt-0.5 text-sm text-gray-500">자녀 관리와 아이 독서 기록은 북콕 키즈 앱에서 이용해요.</Text>
      </View>
      <ChevronRight size={20} color={COLORS.gray400} />
    </Pressable>
  );
}
