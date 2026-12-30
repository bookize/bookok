import { Pressable, Text, View } from "react-native";
import { BookOpen, Pencil, Trash2 } from "lucide-react-native";
import { BottomSheet } from "@/shared/ui";
import type { RecordEntry } from "@/shared/records";
import { COLORS } from "@/shared/lib/site";

interface RecordActionSheetProps {
  record: RecordEntry | null;
  onClose: () => void;
  onOpenBook: (isbn13: string) => void;
  onEdit: (record: RecordEntry) => void;
  onDelete: (record: RecordEntry) => void;
}

/** 표지 그리드에서 기록을 눌렀을 때 열리는 메뉴(그리드에는 수정·삭제 버튼 자리가 없다). */
export default function RecordActionSheet({ record, onClose, onOpenBook, onEdit, onDelete }: RecordActionSheetProps) {
  const rows = record
    ? [
        ...(record.isbn13
          ? [{ key: "book", label: "책 상세 보기", Icon: BookOpen, color: COLORS.ink, run: () => onOpenBook(record.isbn13 as string) }]
          : []),
        { key: "edit", label: "기록 수정", Icon: Pencil, color: COLORS.ink, run: () => onEdit(record) },
        { key: "delete", label: "기록 삭제", Icon: Trash2, color: "#DC2626", run: () => onDelete(record) },
      ]
    : [];

  return (
    <BottomSheet open={!!record} onClose={onClose} label="기록 메뉴">
      {record ? (
        <View>
          <Text numberOfLines={2} className="text-base font-black text-ink">
            {record.title}
          </Text>
          <Text className="mb-2 mt-0.5 text-xs text-gray-400">{record.readDate.replaceAll("-", ".")}에 읽음</Text>
          {rows.map((row) => (
            <Pressable key={row.key} onPress={row.run} accessibilityRole="button" accessibilityLabel={row.label} className="h-12 flex-row items-center gap-3 active:opacity-60">
              <row.Icon size={18} color={row.color} />
              <Text className="text-[15px] font-semibold" style={{ color: row.color }}>
                {row.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </BottomSheet>
  );
}
