import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { AppHeader, Screen } from "@/shared/ui";
import RecommendForm from "@/features/recommend/RecommendForm";
import { saveRequest } from "@/features/recommend/request-store";
import type { RecommendRequest } from "@/features/recommend/types";

export default function RecommendScreen() {
  const router = useRouter();

  const onSubmit = (req: RecommendRequest) => {
    saveRequest(req);
    router.push("/recommend-result");
  };

  return (
    <Screen header={<AppHeader back hideSearch />} contentClassName="px-4 pt-6 pb-10">
      <View className="mb-5">
        <View className="flex-row items-center gap-2">
          <Sparkles size={20} color="#2E5A44" />
          <Text accessibilityRole="header" className="text-xl font-black tracking-tight text-brand">
            맞춤 책 추천
          </Text>
        </View>
        <Text className="mt-1.5 text-sm text-[#6B7280]">요즘 고민과 취향을 알려 주시면 딱 맞는 책 3권을 골라드려요.</Text>
      </View>
      <RecommendForm onSubmit={onSubmit} />
    </Screen>
  );
}
