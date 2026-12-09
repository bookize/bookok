import { Text, View } from "react-native";
import { BottomSheet } from "@/shared/ui";
import type { MockRecord } from "@/shared/mock";

/**
 * 기록 입력/수정 시트. (스텁 — 기록 담당 에이전트가 실제 구현으로 교체한다. props 계약은 고정.)
 * - 새 기록: isbn13만 전달 / 수정: record 전달
 * - 저장 성공 시 onSaved(record) 호출 후 닫는다
 */
export interface RecordSheetProps {
  open: boolean;
  onClose: () => void;
  isbn13: string;
  record?: MockRecord;
  onSaved?: (record: MockRecord) => void;
}

export default function RecordSheet({ open, onClose }: RecordSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} label="독서 기록">
      <View className="p-6">
        <Text className="text-base font-bold text-ink">기록 시트 (준비 중)</Text>
      </View>
    </BottomSheet>
  );
}
