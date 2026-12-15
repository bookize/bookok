import { useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BookMarked, Pencil, Trash2 } from "lucide-react-native";
import { BookCover, ConfirmDialog, EmptyState, Skeleton, Stars, useToast } from "@/shared/ui";
import { api, CATEGORIES, categoryName, useMockStore, type CategoryCode, type MockRecord } from "@/shared/mock";
import { COLORS } from "@/shared/lib/site";
import RecordSheet from "@/features/records/RecordSheet";
import OptionPicker from "./OptionPicker";
import { useInitialLoading } from "./useFakeLoading";

export default function RecordsLibrary() {
  const router = useRouter();
  const toast = useToast();
  const { records, getBook, computeStats } = useMockStore();
  const loading = useInitialLoading();

  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [category, setCategory] = useState<CategoryCode | "">("");
  const [editing, setEditing] = useState<MockRecord | null>(null);
  const [deleting, setDeleting] = useState<MockRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteGuard = useRef(false);

  const years = computeStats({ period: "all" }).availableYears;
  const items = useMemo(
    () =>
      records.filter((r) => {
        if (year && Number(r.readDate.slice(0, 4)) !== year) return false;
        if (year && month && Number(r.readDate.slice(5, 7)) !== month) return false;
        if (category && r.categoryCode !== category) return false;
        return true;
      }),
    [records, year, month, category],
  );
  const groups = useMemo(() => {
    const map = new Map<string, MockRecord[]>();
    for (const r of items) {
      const key = r.readDate.slice(0, 7);
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return [...map.entries()];
  }, [items]);
  const filtered = year !== 0 || category !== "";

  const confirmDelete = async () => {
    if (!deleting || deleteGuard.current) return;
    deleteGuard.current = true;
    setDeleteBusy(true);
    try {
      await api.deleteRecord(deleting.id);
      toast.success("기록을 삭제했어요.");
      setDeleting(null);
    } catch {
      toast.error("삭제하지 못했어요. 다시 시도해주세요.");
    } finally {
      deleteGuard.current = false;
      setDeleteBusy(false);
    }
  };

  const categoryOptions: { value: CategoryCode | ""; label: string }[] = [{ value: "", label: "전체 분야" }, ...CATEGORIES.map((c) => ({ value: c.code, label: c.name }))];

  return (
    <View>
      <View className="flex-row gap-2" accessibilityLabel="기록 필터">
        <OptionPicker
          label="연도"
          value={year}
          options={[{ value: 0, label: "전체 연도" }, ...years.map((y) => ({ value: y, label: `${y}년` }))]}
          onChange={(v) => {
            setYear(v);
            setMonth(0);
          }}
        />
        <OptionPicker
          label="월"
          value={month}
          disabled={year === 0}
          options={[{ value: 0, label: "전체 월" }, ...Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}월` }))]}
          onChange={setMonth}
        />
        <OptionPicker label="카테고리" value={category} options={categoryOptions} onChange={setCategory} />
      </View>

      <View className="mt-5" accessibilityState={{ busy: loading }}>
        {loading ? (
          <View className="gap-3">
            {[0, 1, 2].map((i) => (
              <View key={i} className="flex-row gap-3 rounded-[28px] border border-gray-100 bg-white p-3">
                <Skeleton className="rounded-xl" style={{ width: 60, height: 84 }} />
                <View className="flex-1 gap-2 pt-1">
                  <Skeleton className="h-4 w-3/4 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                  <Skeleton className="h-3 w-2/3 rounded" />
                </View>
              </View>
            ))}
          </View>
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title={filtered ? "조건에 맞는 기록이 없어요" : "첫 책을 기록해보세요"}
            description={filtered ? "필터를 바꿔 다시 찾아보세요." : "읽은 책의 날짜·평점·서평을 남기면\n여기에 차곡차곡 쌓여요."}
            actionLabel={filtered ? undefined : "책 찾아보기"}
            onAction={filtered ? undefined : () => router.push("/search")}
          />
        ) : (
          groups.map(([key, list]) => (
            <View key={key} className="mb-6">
              <Text accessibilityRole="header" className="mb-2 text-sm font-black text-brand">
                {Number(key.slice(0, 4))}년 {Number(key.slice(5))}월 <Text className="font-medium text-gray-400">· {list.length}권</Text>
              </Text>
              <View className="gap-3">
                {list.map((r) => {
                  const book = getBook(r.isbn13);
                  const title = book?.title ?? "알 수 없는 책";
                  return (
                    <View
                      key={r.id}
                      className="flex-row gap-3 rounded-[28px] border border-gray-100 bg-white p-3"
                      style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 }}
                    >
                      <View style={{ width: 60 }}>{book ? <BookCover book={book} size="sm" /> : <View className="rounded-xl bg-gray-50" style={{ width: 60, height: 84 }} />}</View>
                      <View className="min-w-0 flex-1">
                        <Text numberOfLines={2} className="text-[15px] font-bold leading-snug text-ink">
                          {title}
                        </Text>
                        {book ? (
                          <Text numberOfLines={1} className="text-xs text-gray-500">
                            {book.author}
                          </Text>
                        ) : null}
                        <View className="mt-1 flex-row items-center gap-2">
                          <Stars rating={r.rating} size={13} />
                          <Text className="text-xs text-gray-400">
                            {r.rating.toFixed(1)} · {r.readDate.replaceAll("-", ".")}
                          </Text>
                        </View>
                        <View className="mt-1 flex-row">
                          <Text className="overflow-hidden rounded-full bg-cta/10 px-2 py-0.5 text-[11px] font-bold text-cta">{categoryName(r.categoryCode)}</Text>
                        </View>
                        {r.review ? (
                          <Text numberOfLines={2} className="mt-1.5 text-xs leading-relaxed text-gray-600">
                            {r.review}
                          </Text>
                        ) : null}
                      </View>
                      <View>
                        <Pressable onPress={() => setEditing(r)} accessibilityRole="button" accessibilityLabel={`${title} 기록 수정`} className="h-11 w-11 items-center justify-center active:opacity-60">
                          <Pencil size={18} color={COLORS.gray400} />
                        </Pressable>
                        <Pressable onPress={() => setDeleting(r)} accessibilityRole="button" accessibilityLabel={`${title} 기록 삭제`} className="h-11 w-11 items-center justify-center active:opacity-60">
                          <Trash2 size={18} color={COLORS.gray400} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </View>

      <RecordSheet open={!!editing} record={editing ?? undefined} isbn13={editing?.isbn13 ?? ""} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="이 기록을 삭제할까요?"
        description={deleting ? `「${getBook(deleting.isbn13)?.title ?? "이 책"}」 기록이 삭제돼요. 되돌릴 수 없어요.` : undefined}
        confirmLabel="삭제"
        destructive
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}
