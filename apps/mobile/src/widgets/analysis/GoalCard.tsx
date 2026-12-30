import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ChevronRight, Minus, Plus, Target } from "lucide-react-native";
import { BottomSheet, Skeleton, useToast } from "@/shared/ui";
import { describeError } from "@/shared/api";
import { GOAL_MAX, GOAL_MIN, useReadingGoal } from "@/shared/goals";
import { todayKst } from "@/shared/lib/date";
import { COLORS } from "@/shared/lib/site";

const CARD_SHADOW = { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 } as const;
const PRESETS = [12, 24, 36, 52];

/** 리포트에서 지난 해로 넘겨 본 목표에도 "올해"라고 쓰지 않도록, 보고 있는 해가 올해인지 가른다. */
const isThisYear = (year: number) => year === Number(todayKst().slice(0, 4));

/** 연간 독서 목표 카드(Figma A-2-1). 정하지 않았으면 정하도록 안내하고, 정했으면 진행률을 보여 준다. */
export default function GoalCard({ year }: { year: number }) {
  const { goal, loading, error, reload, save, remove } = useReadingGoal(year);
  const [open, setOpen] = useState(false);

  if (loading) return <Skeleton className="h-28 rounded-[28px]" />;
  if (error && !goal) {
    return (
      <View className="flex-row items-center justify-between rounded-[28px] border border-gray-100 bg-white p-5" style={CARD_SHADOW}>
        <Text className="flex-1 text-sm text-gray-500">독서 목표를 불러오지 못했어요.</Text>
        <Pressable onPress={reload} accessibilityRole="button" className="min-h-11 justify-center px-2 active:opacity-60">
          <Text className="text-sm font-bold text-cta">다시 시도</Text>
        </Pressable>
      </View>
    );
  }

  const pct = goal ? Math.min(100, Math.round((goal.readCount / goal.targetCount) * 100)) : 0;
  return (
    <>
      <View className="rounded-[28px] border border-gray-100 bg-white p-5" style={CARD_SHADOW}>
        {goal ? (
          <>
            <View className="flex-row items-center justify-between">
              <Text accessibilityRole="header" className="text-base font-black text-ink">
                {year} 독서 목표
              </Text>
              <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="독서 목표 수정" hitSlop={8} className="min-h-11 flex-row items-center justify-center active:opacity-60">
                <Text className="text-[13px] font-semibold text-gray-500">수정</Text>
                <ChevronRight size={16} color={COLORS.gray400} />
              </Pressable>
            </View>
            <View className="mt-1 flex-row items-end justify-between">
              <Text className="text-sm text-gray-500">
                {goal.readCount} / {goal.targetCount}권 {goal.readCount >= goal.targetCount ? "달성" : "읽었어요"}
              </Text>
              <Text className="text-lg font-black text-cta">{pct}%</Text>
            </View>
            <View className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100" accessible accessibilityLabel={`목표 ${goal.targetCount}권 중 ${goal.readCount}권, ${pct}퍼센트`}>
              <View className="h-full rounded-full bg-cta" style={{ width: `${pct}%` }} />
            </View>
          </>
        ) : (
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-50">
              <Target size={20} color={COLORS.brand} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-[15px] font-black text-ink">{year} 독서 목표</Text>
              <Text className="mt-0.5 text-xs text-gray-500">{isThisYear(year) ? "올해" : `${year}년에`} 몇 권을 읽을지 정해 보세요.</Text>
            </View>
            <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="독서 목표 정하기" className="h-10 justify-center rounded-full bg-cta px-4 active:opacity-80">
              <Text className="text-[13px] font-bold text-white">목표 정하기</Text>
            </Pressable>
          </View>
        )}
      </View>
      <BottomSheet open={open} onClose={() => setOpen(false)} label="독서 목표 설정">
        {open ? <GoalForm year={year} initial={goal?.targetCount ?? null} onSave={save} onRemove={goal ? remove : null} onClose={() => setOpen(false)} /> : null}
      </BottomSheet>
    </>
  );
}

interface GoalFormProps {
  year: number;
  initial: number | null;
  onSave: (targetCount: number) => Promise<void>;
  /** 목표가 없으면 null(삭제 버튼을 숨긴다) */
  onRemove: (() => Promise<void>) | null;
  onClose: () => void;
}

function GoalForm({ year, initial, onSave, onRemove, onClose }: GoalFormProps) {
  const toast = useToast();
  const [text, setText] = useState(String(initial ?? 12));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guard = useRef(false);

  const parsed = Number(text);
  const valid = Number.isInteger(parsed) && parsed >= GOAL_MIN && parsed <= GOAL_MAX;
  const setClamped = (n: number) => setText(String(Math.max(GOAL_MIN, Math.min(GOAL_MAX, n))));

  const run = async (action: () => Promise<void>, done: string) => {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      toast.success(done);
      onClose();
    } catch (e) {
      setError(describeError(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  return (
    <View className="gap-5">
      <View>
        <Text className="text-base font-black text-ink">{year}년 독서 목표</Text>
        <Text className="mt-1 text-sm text-gray-500">
          {isThisYear(year) ? "올해" : `${year}년에`} 읽을 책의 권수를 정해 주세요. ({GOAL_MIN}~{GOAL_MAX}권)
        </Text>
      </View>

      <View className="flex-row items-center justify-center gap-4">
        <Pressable
          onPress={() => setClamped((valid ? parsed : GOAL_MIN) - 1)}
          accessibilityRole="button"
          accessibilityLabel="한 권 줄이기"
          className="h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white active:opacity-60"
        >
          <Minus size={20} color={COLORS.ink} />
        </Pressable>
        <View className="flex-row items-end gap-1">
          <TextInput
            value={text}
            onChangeText={(t) => setText(t.replace(/[^0-9]/g, "").slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            accessibilityLabel="목표 권수"
            className="min-w-[72px] border-b-2 border-cta px-2 text-center text-[36px] font-black text-ink"
          />
          <Text className="pb-2 text-lg font-bold text-gray-500">권</Text>
        </View>
        <Pressable
          onPress={() => setClamped((valid ? parsed : GOAL_MIN) + 1)}
          accessibilityRole="button"
          accessibilityLabel="한 권 늘리기"
          className="h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white active:opacity-60"
        >
          <Plus size={20} color={COLORS.ink} />
        </Pressable>
      </View>

      <View className="flex-row justify-center gap-2">
        {PRESETS.map((n) => (
          <Pressable
            key={n}
            onPress={() => setText(String(n))}
            accessibilityRole="button"
            accessibilityLabel={`${n}권으로 정하기`}
            className={`min-h-11 justify-center rounded-full border px-4 ${parsed === n ? "border-cta bg-cta/10" : "border-gray-200 bg-white"}`}
          >
            <Text className={`text-sm font-semibold ${parsed === n ? "text-cta" : "text-gray-600"}`}>{n}권</Text>
          </Pressable>
        ))}
      </View>

      {!valid ? (
        <Text accessibilityRole="alert" className="text-center text-sm text-[#DC2626]">
          {GOAL_MIN}권 이상 {GOAL_MAX}권 이하로 입력해 주세요.
        </Text>
      ) : null}
      {error ? (
        <Text accessibilityRole="alert" className="rounded-xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#DC2626]">
          {error}
        </Text>
      ) : null}

      <Pressable
        onPress={() => run(() => onSave(parsed), "독서 목표를 저장했어요.")}
        disabled={!valid || busy}
        accessibilityRole="button"
        accessibilityState={{ disabled: !valid || busy, busy }}
        className={`h-12 w-full items-center justify-center rounded-2xl bg-cta active:opacity-80 ${!valid || busy ? "opacity-50" : ""}`}
      >
        <Text className="text-[15px] font-bold text-white">{busy ? "저장 중..." : "저장하기"}</Text>
      </Pressable>
      {onRemove ? (
        <Pressable
          onPress={() => run(onRemove, "독서 목표를 지웠어요.")}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="독서 목표 삭제"
          className="h-11 items-center justify-center active:opacity-60"
        >
          <Text className="text-sm font-semibold text-gray-400">목표 지우기</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
