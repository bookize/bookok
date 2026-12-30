import { useEffect, useRef, useState } from "react";
import { Text } from "react-native";
import { ApiError, LIVE_API, describeError } from "@/shared/api";
import { getMe, restoreMe } from "@/shared/api/bookok";
import { notifyAccountRestored, useAuth } from "@/shared/auth";
import { notifyGoalsChanged } from "@/shared/goals";
import { notifyRecordsChanged } from "@/shared/records";
import { ConfirmDialog, useToast } from "@/shared/ui";

const isAccountDeleted = (e: unknown) => e instanceof ApiError && e.status === 403 && e.code === "account_deleted";

/**
 * 탈퇴 유예(7일) 중인 계정으로 로그인하면 복구를 안내한다. 이때 서버는 복구 외의 모든 API를 403 `account_deleted`로 막으므로
 * 로그인한 회원이 바뀔 때마다 `GET /api/v1/me`로 상태를 확인한다. 복구하면 `POST /api/v1/me/restore`를 부르고 화면의 데이터를
 * 다시 불러오게 하고, 복구하지 않으면 로그아웃한다(막힌 채로 둘 수 없다).
 * 앱을 켤 때 저장된 로그인이 복원되는 경우(다른 기기에서 탈퇴한 계정)도 같은 경로로 안내된다.
 */
export default function RestoreAccountGate() {
  const { user, signOut } = useAuth();
  const toast = useToast();
  // 목업 로그인이나 서버 주소가 없는 환경에서는 서버 상태가 없다
  const uid = user && user.method !== "mock" && LIVE_API ? user.uid : null;
  const [pendingUid, setPendingUid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guard = useRef(false);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getMe()
      // 정상 응답이면 탈퇴 유예 중이 아니다(다른 기기에서 이미 복구했을 수 있으니 이전 표시를 지운다)
      .then(() => alive && setPendingUid((prev) => (prev === uid ? null : prev)))
      // 그 밖의 실패(네트워크 등)는 이 안내와 상관없다. 다른 화면이 각자 오류를 보여 준다.
      .catch((e) => alive && isAccountDeleted(e) && setPendingUid(uid));
    return () => {
      alive = false;
    };
  }, [uid]);

  const restore = async () => {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setError(null);
    try {
      await restoreMe();
      setPendingUid(null);
      setError(null);
      // 복구 전에는 모든 조회가 막혀 있었으니 닉네임·기록·통계·목표를 다시 불러온다
      notifyAccountRestored();
      notifyRecordsChanged();
      notifyGoalsChanged();
      toast.success("계정을 복구했어요. 다시 만나서 반가워요!");
    } catch (e) {
      setError(describeError(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  const decline = () => {
    if (guard.current) return;
    setPendingUid(null);
    setError(null);
    void signOut().catch(() => undefined);
  };

  return (
    <ConfirmDialog
      open={!!uid && pendingUid === uid}
      title="탈퇴 처리 중인 계정이에요"
      description={"이 계정은 탈퇴가 접수돼 7일이 지나면 모든 기록이 삭제돼요. 지금 복구하면 기록과 목표가 그대로 돌아와요.\n\n복구하지 않으면 로그아웃돼요."}
      confirmLabel="계정 복구하기"
      cancelLabel="로그아웃"
      busy={busy}
      onConfirm={restore}
      onCancel={decline}
    >
      {error ? (
        <Text accessibilityRole="alert" className="mt-4 text-sm font-medium leading-relaxed text-[#DC2626]">
          {error}
        </Text>
      ) : null}
    </ConfirmDialog>
  );
}
