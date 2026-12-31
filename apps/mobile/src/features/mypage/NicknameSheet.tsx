import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ApiError, describeError } from "@/shared/api";
import { updateMe } from "@/shared/api/bookok";
import { notifyAccountChanged, publishMyNickname, useAuth } from "@/shared/auth";
import { BottomSheet, useToast } from "@/shared/ui";
import { NICKNAME_MAX, checkNickname, nicknameLength } from "./nickname";

export interface NicknameSheetProps {
  open: boolean;
  onClose: () => void;
  /** 지금 보이는 이름(닉네임이 없으면 로그인 계정의 표시 이름). 입력칸에 미리 채운다 */
  initial: string;
  /** 서버에 저장된 닉네임. 설정한 적이 없으면 null. 바뀐 게 있는지는 이 값과 비교한다(표시 이름과 비교하면 안 된다) */
  saved: string | null;
}

/** 닉네임 변경 시트(MY 프로필). 서버 규칙(앞뒤 공백을 뺀 1~20자)대로 검사하고 `PATCH /api/v1/me`로 저장한다. */
export default function NicknameSheet({ open, onClose, initial, saved }: NicknameSheetProps) {
  // 저장 중인지는 시트가 쥔다. 폼이 쥐면 배경 터치·Android 뒤로 가기로 시트가 닫혀 폼이 사라진 뒤, 끝난 저장이 다시 연 새 폼을 닫아 버린다.
  const [busy, setBusy] = useState(false);
  // 닫히면 폼을 언마운트해 열 때마다 현재 이름으로 다시 채운다.
  return (
    <BottomSheet open={open} onClose={() => !busy && onClose()} label="닉네임 변경">
      {open ? <NicknameForm initial={initial} saved={saved} busy={busy} onBusyChange={setBusy} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

interface NicknameFormProps extends Omit<NicknameSheetProps, "open"> {
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
}

function NicknameForm({ initial, saved, busy, onBusyChange: setBusy, onClose }: NicknameFormProps) {
  const toast = useToast();
  const { user } = useAuth();
  const [text, setText] = useState(() => Array.from(initial).slice(0, NICKNAME_MAX).join(""));
  const [error, setError] = useState<string | null>(null);
  const guard = useRef(false);

  const check = checkNickname(text);
  const length = nicknameLength(text.trim());

  const save = async () => {
    if (guard.current) return;
    if (!check.ok) {
      setError(check.message);
      return;
    }
    // 서버에 저장된 닉네임과 같으면 보내지 않는다. 닉네임이 없는 회원이 표시 이름(로그인 계정 이름) 그대로 저장하는 것은
    // "닉네임을 그 이름으로 정한다"는 뜻이라 보내야 한다(홈 인사가 성만이 아니라 전체 이름을 쓰게 된다).
    if (saved !== null && check.value === saved) {
      onClose();
      return;
    }
    guard.current = true;
    setBusy(true);
    setError(null);
    try {
      const me = await updateMe({ nickname: check.value });
      // 서버가 확인해 준 값을 화면에 바로 반영하고(이어지는 조회가 실패해도 옛 닉네임에 머물지 않게), 서버에서 다시 받게도 한다
      if (user) publishMyNickname(user.uid, me.nickname ?? check.value);
      notifyAccountChanged();
      toast.success("닉네임을 바꿨어요.");
      onClose();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 400 ? `닉네임은 앞뒤 공백을 뺀 1~${NICKNAME_MAX}자로 입력해 주세요.` : describeError(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  return (
    <View className="gap-4 pb-1">
      <View>
        <Text className="text-base font-black text-ink">닉네임 변경</Text>
        <Text className="mt-1 text-sm text-gray-500">북콕에서 나를 부르는 이름이에요. 앞뒤 공백을 뺀 1~{NICKNAME_MAX}자로 정해 주세요.</Text>
      </View>

      <View>
        <TextInput
          value={text}
          onChangeText={(v) => {
            setText(v);
            setError(null);
          }}
          onSubmitEditing={save}
          placeholder="닉네임"
          placeholderTextColor="#9CA3AF"
          // 글자 수 검사는 서버와 같은 유니코드 글자 기준이라 직접 한다. 이 값은 이모지(2칸)를 넉넉히 받으려는 안전 상한이다.
          maxLength={NICKNAME_MAX * 2}
          autoFocus
          selectTextOnFocus
          autoCorrect={false}
          returnKeyType="done"
          accessibilityLabel="닉네임"
          className="h-12 rounded-xl border border-gray-200 px-4 text-[16px] font-medium text-ink"
        />
        <Text className={`mt-1.5 text-right text-xs ${length > NICKNAME_MAX ? "text-[#DC2626]" : "text-gray-400"}`}>
          {length}/{NICKNAME_MAX}
        </Text>
      </View>

      {error ? (
        <Text accessibilityRole="alert" className="text-sm font-medium leading-relaxed text-[#DC2626]">
          {error}
        </Text>
      ) : null}

      <View className="flex-row gap-3">
        <Pressable onPress={onClose} disabled={busy} accessibilityRole="button" className="h-12 flex-1 items-center justify-center rounded-2xl bg-gray-50 active:opacity-70">
          <Text className="text-[15px] font-bold text-gray-700">취소</Text>
        </Pressable>
        <Pressable
          onPress={save}
          disabled={busy || !check.ok}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy || !check.ok }}
          className={`h-12 flex-1 items-center justify-center rounded-2xl ${check.ok ? "bg-cta active:opacity-80" : "bg-gray-200"} ${busy ? "opacity-60" : ""}`}
        >
          <Text className={`text-[15px] font-bold ${check.ok ? "text-white" : "text-gray-400"}`}>{busy ? "저장 중..." : "저장하기"}</Text>
        </Pressable>
      </View>
    </View>
  );
}
