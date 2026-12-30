import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, FileText, Lock, Mail, ShieldCheck, type LucideIcon } from "lucide-react-native";
import { BottomSheet } from "@/shared/ui";
import { COLORS } from "@/shared/lib/site";
import { APP_VERSION, CONTACT_EMAIL } from "./config";

interface Row {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}

function SettingsRow({ label, icon: Icon, onPress, divider }: Omit<Row, "key"> & { divider: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-[52px] flex-row items-center gap-3 px-5 py-3.5 active:bg-gray-50"
      style={divider ? { borderTopWidth: 1, borderTopColor: "#F3F4F6" } : undefined}
    >
      <Icon size={18} color={COLORS.gray400} />
      <Text className="flex-1 text-[15px] font-semibold text-ink">{label}</Text>
      <ChevronRight size={18} color={COLORS.gray300} />
    </Pressable>
  );
}

/** 약관·개인정보 처리방침·AI 사서 개인정보 안내·문의하기·앱 버전 목록. 로그아웃 상태에서도 보인다. */
export default function SettingsList() {
  const router = useRouter();
  const [aiInfoOpen, setAiInfoOpen] = useState(false);

  const rows: Row[] = [
    { key: "terms", label: "이용약관", icon: FileText, onPress: () => router.push("/terms") },
    { key: "privacy", label: "개인정보 처리방침", icon: ShieldCheck, onPress: () => router.push("/privacy") },
    { key: "ai-privacy", label: "AI 사서 개인정보 안내", icon: Lock, onPress: () => setAiInfoOpen(true) },
    ...(CONTACT_EMAIL
      ? [{ key: "contact", label: "문의하기", icon: Mail, onPress: () => void Linking.openURL(`mailto:${CONTACT_EMAIL}`) }]
      : []),
  ];

  return (
    <>
      <View accessibilityRole="none" className="mt-6 overflow-hidden rounded-[28px] border border-gray-100 bg-white" style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 } }}>
        {rows.map((row, index) => (
          <SettingsRow key={row.key} label={row.label} icon={row.icon} onPress={row.onPress} divider={index > 0} />
        ))}
        <View
          accessible
          accessibilityLabel={`앱 버전 ${APP_VERSION}`}
          className="min-h-[52px] flex-row items-center gap-3 px-5 py-3.5"
          style={rows.length > 0 ? { borderTopWidth: 1, borderTopColor: "#F3F4F6" } : undefined}
        >
          <Text className="flex-1 text-[15px] font-semibold text-ink">앱 버전</Text>
          <Text className="text-sm text-gray-400">{APP_VERSION}</Text>
        </View>
      </View>

      <BottomSheet open={aiInfoOpen} onClose={() => setAiInfoOpen(false)} label="AI 사서 개인정보 안내">
        <Text className="text-base font-black text-ink">AI 사서 개인정보 안내</Text>
        <Text className="mt-3 text-sm leading-relaxed text-gray-700">
          AI 사서와 나눈 대화는 북콕 서버에 저장되지 않아요. 채팅 화면을 나가거나 새 채팅을 시작하면 대화 내용은 사라져요.
        </Text>
        <Text className="mt-2 text-sm leading-relaxed text-gray-700">
          답변을 만들기 위해 내가 쓴 질문과 최근 대화, 그리고 독서 기록의 요약(기록 권수, 평균 평점, 많이 읽은 분야)이 외부 AI 서비스로 전달돼요.
          책 제목과 서평은 보내지 않아요. 개인정보나 민감한 내용은 적지 말아 주세요.
        </Text>
        <Pressable onPress={() => setAiInfoOpen(false)} accessibilityRole="button" className="mt-5 h-12 items-center justify-center rounded-2xl bg-cta active:opacity-80">
          <Text className="text-[15px] font-bold text-white">확인</Text>
        </Pressable>
      </BottomSheet>
    </>
  );
}
