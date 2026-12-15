import { ActivityIndicator, Text, View } from "react-native";
import { AlertTriangle, BookX } from "lucide-react-native";
import { EmptyState } from "@/shared/ui";

export function ResultLoading() {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="추천을 만드는 중" accessibilityLiveRegion="polite" className="py-20 items-center gap-4">
      <ActivityIndicator size="large" color="#16A34A" />
      <Text className="text-sm font-medium text-ink">고민에 맞는 책을 찾고 있어요</Text>
      <Text className="text-xs text-[#6B7280]">처음에는 최대 30초쯤 걸릴 수 있어요.</Text>
    </View>
  );
}

export function ResultError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <EmptyState icon={AlertTriangle} title="추천을 가져오지 못했어요" description={message} actionLabel="다시 시도" onAction={onRetry} />;
}

export function ResultEmpty({ onEdit }: { onEdit: () => void }) {
  return (
    <EmptyState icon={BookX} title="조건에 맞는 책을 찾지 못했어요" description={"분야를 바꾸거나 분량을\n넓혀서 다시 찾아볼까요?"} actionLabel="조건 바꾸기" onAction={onEdit} />
  );
}

export function ResultNoRequest({ onStart }: { onStart: () => void }) {
  return <EmptyState icon={BookX} title="추천 조건이 없어요" description={"조건을 입력하면\n맞춤 책을 골라드릴게요."} actionLabel="조건 입력하기" onAction={onStart} />;
}

export function ConcernNotAppliedBanner() {
  return (
    <View accessibilityRole="summary" className="rounded-2xl bg-highlight/15 border border-highlight/40 px-4 py-3">
      <Text className="text-xs leading-relaxed text-ink">지금은 고민 내용을 반영하지 못해 많이 읽힌 책 순으로 골랐어요.</Text>
    </View>
  );
}

export function DemoBadge() {
  return (
    <View className="rounded-full bg-highlight px-2.5 py-1">
      <Text className="text-[11px] font-bold text-ink">데모 데이터</Text>
    </View>
  );
}
