import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, Sparkles } from "lucide-react-native";

/**
 * 맞춤 책 추천 진입 카드. v2 하단 바에는 추천 탭이 없어(Figma 417:657) 기존 "고민 입력 → 책 3권 추천" 화면(/recommend)을
 * 홈에서 연다. 서버의 AI 사서 책 카드(bookok-api #129)가 나오면 AI 사서로 옮기고 이 카드는 걷어낸다.
 */
export default function RecommendCta() {
  const router = useRouter();
  return (
    <View className="px-5 pt-4">
      <Pressable
        onPress={() => router.push("/recommend")}
        accessibilityRole="button"
        accessibilityLabel="AI로 맞춤 책 추천받기"
        className="flex-row items-center gap-3 rounded-[28px] border border-gray-100 bg-white p-4 active:opacity-80"
        style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 }}
      >
        <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-50">
          <Sparkles size={20} color="#2E5A44" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-[15px] font-black text-ink">AI 맞춤 책 추천</Text>
          <Text numberOfLines={1} className="mt-0.5 text-xs text-gray-500">
            요즘 고민을 적으면 딱 맞는 책 3권을 골라드려요
          </Text>
        </View>
        <ChevronRight size={20} color="#9CA3AF" />
      </Pressable>
    </View>
  );
}
