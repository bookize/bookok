import { Linking, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, FileText, Mail, ShieldCheck, type LucideIcon } from "lucide-react-native";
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

/** 약관·개인정보 처리방침·문의하기·앱 버전 목록. 로그아웃 상태에서도 보인다. */
export default function SettingsList() {
  const router = useRouter();

  const rows: Row[] = [
    { key: "terms", label: "이용약관", icon: FileText, onPress: () => router.push("/terms") },
    { key: "privacy", label: "개인정보 처리방침", icon: ShieldCheck, onPress: () => router.push("/privacy") },
    ...(CONTACT_EMAIL
      ? [{ key: "contact", label: "문의하기", icon: Mail, onPress: () => void Linking.openURL(`mailto:${CONTACT_EMAIL}`) }]
      : []),
  ];

  return (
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
  );
}
