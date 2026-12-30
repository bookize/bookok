import { Text, View } from "react-native";
import { useMyNickname, type AuthUser } from "@/shared/auth";

/** 로그인 사용자 프로필 카드. 서버에 저장된 닉네임이 있으면 그것을, 없으면 로그인 계정의 표시 이름을 보여 준다. */
export default function ProfileCard({ user }: { user: Pick<AuthUser, "displayName" | "email"> }) {
  const nickname = useMyNickname();
  const name = nickname || user.displayName || "독서인";
  const initial = (name.charAt(0) || user.email.charAt(0) || "U").toUpperCase();

  return (
    <View accessible accessibilityLabel={`${name}${user.email ? `, ${user.email}` : ""}`} className="flex-row items-center gap-4 rounded-[28px] border border-gray-100 bg-white p-5" style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 } }}>
      <View className="h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-500">
        <Text className="text-xl font-black text-white">{initial}</Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="text-lg font-black text-ink">
          {name}
        </Text>
        {user.email ? (
          <Text numberOfLines={1} className="text-sm text-gray-400">
            {user.email}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
