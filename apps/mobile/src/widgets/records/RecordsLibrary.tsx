import { useMemo, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BookMarked, Pencil, Trash2, WifiOff } from "lucide-react-native";
import { BookCover, ConfirmDialog, EmptyState, Skeleton, Stars, useToast } from "@/shared/ui";
import { CATEGORIES, categoryName, type CategoryCode } from "@/shared/mock";
import { describeLoadError, describeRecordError, useRecordList, useRecordMutations, useStats, type RecordEntry } from "@/shared/records";
import { COLORS } from "@/shared/lib/site";
import RecordSheet from "@/features/records/RecordSheet";
import OptionPicker from "./OptionPicker";

export default function RecordsLibrary() {
  const router = useRouter();
  const toast = useToast();
  const { remove } = useRecordMutations();

  const [year, setYear] = useState(0);
  const [month, setMonth] = useState(0);
  const [category, setCategory] = useState<CategoryCode | "">("");
  const [editing, setEditing] = useState<RecordEntry | null>(null);
  const [deleting, setDeleting] = useState<RecordEntry | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteGuard = useRef(false);

  const { items, loading, error, hasMore, loadingMore, loadMore, reload } = useRecordList({
    year: year || undefined,
    month: year && month ? month : undefined,
    category: category || undefined,
  });
  // 연도 목록은 기록이 있는 연도다. 지금 고른 연도가 마지막 기록을 지워 목록에서 빠져도 선택 값은 남겨 둔다.
  const { stats: allStats } = useStats({ period: "all" });
  const years = useMemo(() => [...new Set([...(allStats?.availableYears ?? []), ...(year ? [year] : [])])].sort((a, b) => b - a), [allStats, year]);

  const groups = useMemo(() => {
    const map = new Map<string, RecordEntry[]>();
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
      await remove(deleting.id);
      toast.success("기록을 삭제했어요.");
      setDeleting(null);
    } catch (e) {
      toast.error(describeRecordError(e));
    } finally {
      deleteGuard.current = false;
      setDeleteBusy(false);
    }
  };

  const categoryOptions: { value: CategoryCode | ""; label: string }[] = [{ value: "", label: "전체 분야" }, ...CATEGORIES.map((c) => ({ value: c.code, label: c.name }))];
  const editingBook = editing
    ? { isbn13: editing.isbn13, title: editing.title, author: editing.author, coverUrl: editing.coverUrl, coverColor: editing.coverColor, categoryCode: editing.category }
    : null;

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
        ) : error && items.length === 0 ? (
          <EmptyState icon={WifiOff} title="기록을 불러오지 못했어요" description={describeLoadError(error)} actionLabel="다시 시도" onAction={reload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title={filtered ? "조건에 맞는 기록이 없어요" : "첫 책을 기록해보세요"}
            description={filtered ? "필터를 바꿔 다시 찾아보세요." : "읽은 책의 날짜·평점·서평을 남기면\n여기에 차곡차곡 쌓여요."}
            actionLabel={filtered ? undefined : "책 찾아보기"}
            onAction={filtered ? undefined : () => router.push("/search")}
          />
        ) : (
          <>
            {groups.map(([key, list], index) => (
              <View key={key} className="mb-6">
                <Text accessibilityRole="header" className="mb-2 text-sm font-black text-brand">
                  {Number(key.slice(0, 4))}년 {Number(key.slice(5))}월
                  {/* 더 불러오지 않은 기록이 있으면 마지막 달의 권수는 아직 다 세지 않은 값이라 보이지 않는다. */}
                  {hasMore && index === groups.length - 1 ? null : <Text className="font-medium text-gray-400"> · {list.length}권</Text>}
                </Text>
                <View className="gap-3">
                  {list.map((r) => (
                    <View
                      key={r.id}
                      className="flex-row gap-3 rounded-[28px] border border-gray-100 bg-white p-3"
                      style={{ shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 }}
                    >
                      <View style={{ width: 60 }}>
                        <BookCover book={r} size="sm" />
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text numberOfLines={2} className="text-[15px] font-bold leading-snug text-ink">
                          {r.title}
                        </Text>
                        {r.author ? (
                          <Text numberOfLines={1} className="text-xs text-gray-500">
                            {r.author}
                          </Text>
                        ) : null}
                        <View className="mt-1 flex-row items-center gap-2">
                          <Stars rating={r.rating} size={13} />
                          <Text className="text-xs text-gray-400">
                            {r.rating.toFixed(1)} · {r.readDate.replaceAll("-", ".")}
                          </Text>
                        </View>
                        <View className="mt-1 flex-row">
                          <Text className="overflow-hidden rounded-full bg-cta/10 px-2 py-0.5 text-[11px] font-bold text-cta">{categoryName(r.category)}</Text>
                        </View>
                        {r.review ? (
                          <Text numberOfLines={2} className="mt-1.5 text-xs leading-relaxed text-gray-600">
                            {r.review}
                          </Text>
                        ) : null}
                      </View>
                      <View>
                        <Pressable onPress={() => setEditing(r)} accessibilityRole="button" accessibilityLabel={`${r.title} 기록 수정`} className="h-11 w-11 items-center justify-center active:opacity-60">
                          <Pencil size={18} color={COLORS.gray400} />
                        </Pressable>
                        <Pressable onPress={() => setDeleting(r)} accessibilityRole="button" accessibilityLabel={`${r.title} 기록 삭제`} className="h-11 w-11 items-center justify-center active:opacity-60">
                          <Trash2 size={18} color={COLORS.gray400} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ))}

            {hasMore ? (
              <Pressable
                onPress={loadMore}
                disabled={loadingMore}
                accessibilityRole="button"
                accessibilityState={{ disabled: loadingMore, busy: loadingMore }}
                accessibilityLabel={error ? "기록 더 불러오기 다시 시도" : "기록 더 보기"}
                className={`mb-2 h-12 items-center justify-center rounded-2xl border border-gray-200 bg-white active:opacity-70 ${loadingMore ? "opacity-60" : ""}`}
              >
                <Text className="text-sm font-bold text-gray-600">{loadingMore ? "불러오는 중..." : error ? "더 불러오지 못했어요. 다시 시도" : "더 보기"}</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <RecordSheet open={!!editing} record={editing ?? undefined} book={editingBook} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="이 기록을 삭제할까요?"
        description={deleting ? `「${deleting.title}」 기록이 삭제돼요. 되돌릴 수 없어요.` : undefined}
        confirmLabel="삭제"
        destructive
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}
