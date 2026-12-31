import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BookMarked } from "lucide-react-native";
import { useAuth, useMyNickname } from "@/shared/auth";
import { SITE } from "@/shared/lib/site";

/** 홈 상단 인사 + 책 기록하기 카드. 인사의 이름은 서버에 저장한 닉네임이 있으면 그것을, 없으면 로그인 계정의 이름을 쓴다. */
export default function HomeHero() {
  const router = useRouter();
  const { user } = useAuth();
  const nickname = useMyNickname();
  const name = nickname || user?.displayName?.split(" ")[0];
  return (
    <View className="px-5 pt-6">
      <View className="rounded-[32px] border border-emerald-100 p-6" style={{ backgroundColor: "rgba(236,253,245,0.6)" }}>
        <Text className="text-[13px] font-bold text-brand">{name ? `${name}님, 안녕하세요` : "안녕하세요"}</Text>
        <Text className="mt-1 text-[24px] font-black leading-tight tracking-tight text-brand">{SITE.tagline}</Text>
        <Pressable
          // 기록은 책을 골라야 시작하므로 책 검색으로 보낸다(독서 분석 헤더의 "+ 기록"과 같은 흐름).
          onPress={() => router.push("/search")}
          accessibilityRole="button"
          accessibilityLabel="책 기록하기"
          className="mt-5 self-start h-12 flex-row items-center gap-2 rounded-2xl bg-cta px-6 active:opacity-80"
          style={{ shadowColor: "#16A34A", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}
        >
          <BookMarked size={18} color="#fff" />
          <Text className="text-[15px] font-bold text-white">책 기록하기</Text>
        </Pressable>
      </View>
    </View>
  );
}
