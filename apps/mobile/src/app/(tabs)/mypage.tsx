import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, Trash2, UserRound } from "lucide-react-native";
import { FIREBASE_READY, useAuth } from "@/shared/auth";
import { AppHeader, ConfirmDialog, EmptyState, Screen, useToast } from "@/shared/ui";
import KidsShortcutCard from "@/features/mypage/KidsShortcutCard";
import MyLibrarySection from "@/features/mypage/MyLibrarySection";
import ProfileCard from "@/features/mypage/ProfileCard";
import SettingsList from "@/features/mypage/SettingsList";

/** MY 탭. 웹 마이페이지 이식. 목업이므로 로그아웃·계정 삭제는 로컬 상태만 바꾼다. */
export default function MyPageScreen() {
  const router = useRouter();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const onSignOut = async () => {
    try {
      await signOut();
      toast.info("로그아웃했어요");
      router.replace("/");
    } catch {
      toast.error("로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };

  const onDeleteAccount = () => {
    if (deleting) return;
    if (FIREBASE_READY || !__DEV__) {
      // 실제 로그인에서는 서버에 탈퇴를 요청해야 한다(앱 #32: 5분 이내 재로그인, Apple은 authorizationCode).
      // 연결하기 전에는 삭제한 것처럼 보이지 않게 막는다. 릴리스 빌드는 설정이 빠졌더라도 가짜 삭제를 보여 주지 않는다.
      setDeleteOpen(false);
      toast.info("계정 삭제는 아직 연결되지 않았어요.");
      return;
    }
    setDeleting(true);
    // 목업: 실제 삭제 요청 없이 로컬 데이터와 로그인 상태만 초기화한다.
    setTimeout(() => {
      void signOut();
      setDeleting(false);
      setDeleteOpen(false);
      toast.success("계정과 모든 기록을 삭제했어요.");
      router.replace("/");
    }, 500);
  };

  return (
    <Screen header={<AppHeader />}>
      <View className="px-5 pt-6 pb-8">
        <Text accessibilityRole="header" className="mb-6 text-[24px] font-black tracking-tight text-brand">
          MY
        </Text>

        {user ? (
          <>
            <ProfileCard user={user} />
            <MyLibrarySection />
            <KidsShortcutCard />
            <SettingsList />

            <Pressable
              onPress={onSignOut}
              accessibilityRole="button"
              accessibilityLabel="로그아웃"
              className="mt-4 min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3.5 active:opacity-70"
            >
              <LogOut size={18} color="#6B7280" />
              <Text className="text-sm font-bold text-gray-500">로그아웃</Text>
            </Pressable>

            <Pressable
              onPress={() => setDeleteOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="계정 삭제"
              className="mt-3 h-11 flex-row items-center justify-center gap-2 active:opacity-70"
            >
              <Trash2 size={16} color="#9CA3AF" />
              <Text className="text-sm font-semibold text-gray-400">계정 삭제</Text>
            </Pressable>

            <ConfirmDialog
              open={deleteOpen}
              title="계정을 삭제할까요?"
              description="계정과 모든 독서 기록·서평이 영구적으로 삭제되며 되돌릴 수 없어요."
              confirmLabel="삭제하기"
              destructive
              busy={deleting}
              onConfirm={onDeleteAccount}
              onCancel={() => setDeleteOpen(false)}
            />
          </>
        ) : (
          <>
            <EmptyState
              icon={UserRound}
              title="로그인이 필요해요"
              description={"로그인하면 읽은 책을 기록하고\n독서 통계를 볼 수 있어요."}
              actionLabel="로그인하기"
              onAction={() => router.push("/login")}
            />
            <KidsShortcutCard />
            <SettingsList />
          </>
        )}
      </View>
    </Screen>
  );
}
