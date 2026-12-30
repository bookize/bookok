import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, Trash2, UserRound } from "lucide-react-native";
import { useAuth } from "@/shared/auth";
import { AppHeader, ConfirmDialog, EmptyState, Screen, useToast } from "@/shared/ui";
import KidsShortcutCard from "@/features/mypage/KidsShortcutCard";
import MyLibrarySection from "@/features/mypage/MyLibrarySection";
import ProfileCard from "@/features/mypage/ProfileCard";
import SettingsList from "@/features/mypage/SettingsList";
import { describeDeleteError } from "@/features/mypage/describeDeleteError";

/** MY 탭. 웹 마이페이지 이식. 계정 삭제는 본인 확인(재인증) 뒤 서버에 탈퇴를 요청한다(7일 유예, 그 안에 복구 가능). */
export default function MyPageScreen() {
  const router = useRouter();
  const toast = useToast();
  const { user, signOut, deleteAccount } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // 개발 빌드의 이메일 테스트 계정만 재인증에 비밀번호가 필요하다(Google·Apple은 로그인 창이 다시 뜬다).
  const [password, setPassword] = useState("");
  const deleteGuard = useRef(false);
  const needsPassword = user?.method === "email";

  const closeDelete = () => {
    setDeleteOpen(false);
    setDeleteError(null);
    setPassword("");
  };

  const onSignOut = async () => {
    try {
      await signOut();
      toast.info("로그아웃했어요");
      router.replace("/");
    } catch {
      toast.error("로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  };

  const onDeleteAccount = async () => {
    if (deleteGuard.current) return;
    deleteGuard.current = true;
    setDeleting(true);
    setDeleteError(null);
    try {
      // 본인 확인(로그인 창이 다시 뜬다) → 탈퇴 요청 → 로그아웃. 실패하거나 취소하면 탈퇴하지 않는다.
      await deleteAccount(needsPassword ? { password } : undefined);
      closeDelete();
      toast.success("탈퇴를 접수했어요. 7일 안에 다시 로그인하면 복구할 수 있어요.");
      router.replace("/");
    } catch (e) {
      // 본인 확인을 취소한 경우는 null이라 오류 없이 대화상자만 남긴다
      setDeleteError(describeDeleteError(e));
    } finally {
      deleteGuard.current = false;
      setDeleting(false);
    }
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
              description={
                "본인 확인을 위해 한 번 더 로그인해요. 삭제하면 로그아웃되고, 계정과 모든 독서 기록·서평이 삭제 대상이 돼요.\n\n" +
                "삭제를 요청한 뒤 7일 안에 같은 계정으로 다시 로그인하면 복구할 수 있어요. 7일이 지나면 영구적으로 삭제되어 되돌릴 수 없어요."
              }
              confirmLabel="삭제하기"
              destructive
              busy={deleting}
              onConfirm={onDeleteAccount}
              onCancel={closeDelete}
            >
              {needsPassword ? (
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="비밀번호(개발 빌드 테스트 계정)"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="본인 확인 비밀번호"
                  className="mt-4 h-11 rounded-xl border border-gray-200 px-3 text-[14px] text-[#1e2939]"
                />
              ) : null}
              {deleteError ? (
                <Text accessibilityRole="alert" className="mt-4 text-sm font-medium leading-relaxed text-[#DC2626]">
                  {deleteError}
                </Text>
              ) : null}
            </ConfirmDialog>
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
