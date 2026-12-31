import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Pencil } from "lucide-react-native";
import { LIVE_API } from "@/shared/api";
import { notifyAccountChanged, useMyNicknameState, type AuthUser } from "@/shared/auth";
import { useReadingGoal } from "@/shared/goals";
import { useStats } from "@/shared/records";
import { useToast } from "@/shared/ui";
import { todayKst } from "@/shared/lib/date";
import { COLORS } from "@/shared/lib/site";
import NicknameSheet from "./NicknameSheet";

/**
 * 로그인 사용자 프로필 카드(Figma A-7). 서버에 저장된 닉네임이 있으면 그것을, 없으면 로그인 계정의 표시 이름을 보여 준다.
 * 닉네임은 "변경"으로 바꾼다(서버에 저장하는 회원만, 목업 로그인은 서버가 없어 숨김).
 * 아래 요약은 읽은 책 권수와 올해 목표 달성률이다. 스크랩 수는 서버(bookok-api #125)가 준비되면 더한다.
 */
export default function ProfileCard({ user }: { user: Pick<AuthUser, "displayName" | "email" | "method"> }) {
  const { nickname, status: nickStatus } = useMyNicknameState();
  const toast = useToast();
  const [nickOpen, setNickOpen] = useState(false);
  const canEditNickname = LIVE_API && user.method !== "mock";
  // 서버의 닉네임을 확인하기 전에 편집을 열면 "닉네임 없음"으로 오인해 표시 이름으로 덮어쓸 수 있다. 확인한 뒤에만 연다.
  const nickReady = nickStatus === "ready";
  const openNicknameEditor = () => {
    if (nickReady) {
      setNickOpen(true);
      return;
    }
    // 실패했으면 다시 받아 보고, 받는 중이면 기다리게 안내한다
    if (nickStatus === "error") notifyAccountChanged();
    toast.info(nickStatus === "error" ? "닉네임을 불러오지 못해 다시 불러오고 있어요. 잠시 뒤에 눌러 주세요." : "닉네임을 불러오는 중이에요. 잠시 뒤에 눌러 주세요.");
  };
  const { stats, error: statsError } = useStats({ period: "all" });
  const { goal, loading: goalLoading, error: goalError } = useReadingGoal(Number(todayKst().slice(0, 4)));
  const name = nickname || user.displayName || "독서인";
  const initial = (name.charAt(0) || user.email.charAt(0) || "U").toUpperCase();
  const goalPct = goal ? Math.min(100, Math.round((goal.readCount / goal.targetCount) * 100)) : null;
  // 목표가 없는 것("미설정")과 아직 못 받았거나 받지 못한 것을 구분한다. 후자를 "미설정"으로 보이면 정해 둔 목표가 없어진 것처럼 보인다.
  const goalUnknown = goalPct == null && (goalLoading || !!goalError);

  return (
    <View className="rounded-[28px] border border-gray-100 bg-white p-5" style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 } }}>
      <View className="flex-row items-center gap-3">
        <View accessible accessibilityLabel={`${name}${user.email ? `, ${user.email}` : ""}`} className="min-w-0 flex-1 flex-row items-center gap-4">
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
        {canEditNickname ? (
          <Pressable
            onPress={openNicknameEditor}
            accessibilityRole="button"
            accessibilityLabel="닉네임 변경"
            accessibilityState={{ disabled: !nickReady }}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            className={`h-9 shrink-0 flex-row items-center gap-1 rounded-full border border-gray-200 px-3 active:opacity-60 ${nickReady ? "" : "opacity-50"}`}
          >
            <Pencil size={13} color={COLORS.gray400} />
            <Text className="text-xs font-bold text-gray-500">변경</Text>
          </Pressable>
        ) : null}
      </View>
      {canEditNickname ? <NicknameSheet open={nickOpen} onClose={() => setNickOpen(false)} initial={name} saved={nickname} /> : null}

      <View className="mt-4 flex-row rounded-2xl bg-gray-50 py-3">
        <View className="flex-1 items-center" accessible accessibilityLabel={`읽은 책 ${stats ? `${stats.totalCount}권` : statsError ? "불러오지 못했어요" : "불러오는 중"}`}>
          <Text className="text-xs text-gray-400">읽은 책</Text>
          <Text className="mt-0.5 text-lg font-black text-ink">{stats ? `${stats.totalCount}권` : "-"}</Text>
        </View>
        <View className="w-px bg-gray-200" />
        <View
          className="flex-1 items-center"
          accessible
          accessibilityLabel={`올해 목표 ${goalPct != null ? `${goalPct}퍼센트` : goalUnknown ? (goalError ? "불러오지 못했어요" : "불러오는 중") : "정하지 않음"}`}
        >
          <Text className="text-xs text-gray-400">올해 목표</Text>
          <Text className={`mt-0.5 text-lg font-black ${goalPct != null ? "text-cta" : "text-gray-300"}`}>{goalPct != null ? `${goalPct}%` : goalUnknown ? "-" : "미설정"}</Text>
        </View>
      </View>
    </View>
  );
}
