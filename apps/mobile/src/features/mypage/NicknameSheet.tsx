import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ApiError, describeError } from "@/shared/api";
import { updateMe } from "@/shared/api/bookok";
import { notifyAccountChanged } from "@/shared/auth";
import { BottomSheet, useToast } from "@/shared/ui";
import { NICKNAME_MAX, checkNickname, nicknameLength } from "./nickname";

export interface NicknameSheetProps {
  open: boolean;
  onClose: () => void;
  /** 지금 보이는 이름. 입력칸에 미리 채운다 */
  initial: string;
}

/** 닉네임 변경 시트(MY 프로필). 서버 규칙(앞뒤 공백을 뺀 1~20자)대로 검사하고 `PATCH /api/v1/me`로 저장한다. */
export default function NicknameSheet({ open, onClose, initial }: NicknameSheetProps) {
  // 저장 중인지는 시트가 쥔다. 폼이 쥐면 배경 터치·Android 뒤로 가기로 시트가 닫혀 폼이 사라진 뒤, 끝난 저장이 다시 연 새 폼을 닫아 버린다.
  const [busy, setBusy] = useState(false);
  // 닫히면 폼을 언마운트해 열 때마다 현재 이름으로 다시 채운다.
  return (
    <BottomSheet open={open} onClose={() => !busy && onClose()} label="닉네임 변경">
      {open ? <NicknameForm initial={initial} busy={busy} onBusyChange={setBusy} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

interface NicknameFormProps extends Omit<NicknameSheetProps, "open"> {
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
}

function NicknameForm({ initial, busy, onBusyChange: setBusy, onClose }: NicknameFormProps) {
  const toast = useToast();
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
    if (check.value === initial) {
      onClose(); // 바뀐 게 없으면 서버에 보내지 않는다
      return;
    }
    guard.current = true;
    setBusy(true);
    setError(null);
    try {
      await updateMe({ nickname: check.value });
      notifyAccountChanged(); // 프로필 카드·홈 인사가 새 닉네임을 다시 받는다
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
