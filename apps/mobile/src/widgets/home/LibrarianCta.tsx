import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, Sparkles } from "lucide-react-native";
import { useAuth } from "@/shared/auth";

/**
 * AI 사서 진입 카드. 맞춤 책 추천은 AI 사서가 대화로 하고 답변 아래에 책 카드로 보여 주므로(bookok-api #129)
 * 별도 추천 화면은 없다. AI 사서는 로그인이 필요해서, 하단 바 가운데 버튼과 같이 로그인하지 않았으면 로그인 화면으로 보낸다.
 */
export default function LibrarianCta() {
  const router = useRouter();
  const { user } = useAuth();
  return (
    <View className="px-5 pt-4">
      <Pressable
        onPress={() => router.push(user ? "/chat" : "/login")}
        accessibilityRole="button"
        accessibilityLabel="AI 사서에게 책 추천받기"
        className="flex-row items-center gap-3 rounded-[28px] border border-gray-100 bg-white p-4 active:opacity-80"
        style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 }}
      >
        <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-50">
          <Sparkles size={20} color="#2E5A44" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-[15px] font-black text-ink">AI 사서에게 책 추천받기</Text>
          <Text numberOfLines={1} className="mt-0.5 text-xs text-gray-500">
            요즘 고민이나 읽고 싶은 분위기를 말해 보세요
          </Text>
        </View>
        <ChevronRight size={20} color="#9CA3AF" />
      </Pressable>
    </View>
  );
}
