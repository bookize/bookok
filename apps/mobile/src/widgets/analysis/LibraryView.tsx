import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { BookMarked, LayoutGrid, List, Pencil, Star, Trash2, WifiOff, X } from "lucide-react-native";
import { BookCover, ConfirmDialog, EmptyState, Skeleton, Stars, useToast } from "@/shared/ui";
import { CATEGORIES, categoryName, type CategoryCode } from "@/shared/mock";
import { describeLoadError, describeRecordError, useRecordList, useRecordMutations, useStats, type RecordEntry } from "@/shared/records";
import { COLORS } from "@/shared/lib/site";
import RecordSheet from "@/features/records/RecordSheet";
import OptionPicker from "./OptionPicker";
import RecordActionSheet from "./RecordActionSheet";

export interface LibraryPreset {
  /** 0이면 전체 연도 */
  year: number;
  /** 0이거나 없으면 그 연도 전체. 리포트의 "이번 달"에서 범례를 눌렀을 때만 있다(연도가 있을 때만 의미가 있다) */
  month?: number;
  category: CategoryCode;
}

/** 화면 좌우 여백(px-4 ×2)과 표지 사이 간격. 표지 3열의 너비를 이 값으로 계산한다. */
const SIDE_PADDING = 32;
const GRID_GAP = 12;

/** 내 서재(Figma A-2-2): 연도·분야 필터, 표지 그리드/리스트 전환. 독서 캘린더 보기는 후속이다. */
export default function LibraryView({ preset }: { preset?: LibraryPreset | null }) {
  const router = useRouter();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const { remove } = useRecordMutations();

  const [year, setYear] = useState(preset?.year ?? 0);
  const [month, setMonth] = useState(preset?.year ? (preset.month ?? 0) : 0);
  const [category, setCategory] = useState<CategoryCode | "">(preset?.category ?? "");
  const [mode, setMode] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<RecordEntry | null>(null);
  const [editing, setEditing] = useState<RecordEntry | null>(null);
  const [deleting, setDeleting] = useState<RecordEntry | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const deleteGuard = useRef(false);

  const { items, loading, error, hasMore, loadingMore, loadMore, reload } = useRecordList({
    year: year || undefined,
    month: month || undefined,
    category: category || undefined,
  });
  // 연도 목록은 기록이 있는 연도다. 지금 고른 연도가 마지막 기록을 지워 목록에서 빠져도 선택 값은 남겨 둔다.
  const { stats: allStats } = useStats({ period: "all" });
  const years = useMemo(() => [...new Set([...(allStats?.availableYears ?? []), ...(year ? [year] : [])])].sort((a, b) => b - a), [allStats, year]);
  // "총 N권"은 연도 기준 전체 권수다(분야를 골랐을 때는 의미가 달라져 보이지 않는다).
  const { stats: totalStats } = useStats(year ? { period: "year", year } : { period: "all" });

  const groups = useMemo(() => {
    const map = new Map<string, RecordEntry[]>();
    for (const r of items) {
      const key = r.readDate.slice(0, 7);
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return [...map.entries()];
  }, [items]);
  const filtered = year !== 0 || month !== 0 || category !== "";
  const cardW = Math.floor((width - SIDE_PADDING - GRID_GAP * 2) / 3);

  const openBook = (isbn13: string) => {
    setSelected(null);
    router.push({ pathname: "/book", params: { isbn: isbn13 } });
  };
  // 시트가 닫히는 동안 다른 모달을 바로 열면 iOS에서 겹쳐 열리지 않아 한 박자 늦춘다.
  const later = (fn: () => void) => setTimeout(fn, 250);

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

  const editingBook = editing
    ? { isbn13: editing.isbn13, title: editing.title, author: editing.author, coverUrl: editing.coverUrl, coverColor: editing.coverColor, categoryCode: editing.category }
    : null;

  return (
    <View>
      <View className="flex-row items-center gap-2">
        <View style={{ width: 128 }}>
          <OptionPicker
            label="연도"
            value={year}
            options={[{ value: 0, label: "전체 연도" }, ...years.map((y) => ({ value: y, label: `${y}년` }))]}
            onChange={(y) => {
              setYear(y);
              setMonth(0); // 월은 연도 안에서만 뜻이 있어, 연도를 바꾸면 월 필터는 푼다
            }}
          />
        </View>
        {month !== 0 ? (
          <Pressable
            onPress={() => setMonth(0)}
            accessibilityRole="button"
            accessibilityLabel={`${month}월 필터 해제`}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            className="h-8 flex-row items-center gap-1 rounded-full bg-emerald-50 px-3 active:opacity-70"
          >
            <Text className="text-xs font-bold text-brand">{month}월</Text>
            <X size={12} color={COLORS.brand} />
          </Pressable>
        ) : null}
        {totalStats && category === "" && month === 0 ? (
          <View className="rounded-full bg-gray-100 px-2.5 py-1">
            <Text className="text-xs font-semibold text-gray-500">총 {totalStats.totalCount}권</Text>
          </View>
        ) : null}
        <View className="flex-1" />
        <View accessibilityRole="tablist" accessibilityLabel="보기 방식" className="flex-row rounded-full bg-gray-50 p-1">
          {(
            [
              ["grid", "표지로 보기", LayoutGrid],
              ["list", "목록으로 보기", List],
            ] as const
          ).map(([id, label, Icon]) => (
            <Pressable
              key={id}
              onPress={() => setMode(id)}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: mode === id }}
              className={`h-9 w-10 items-center justify-center rounded-full ${mode === id ? "bg-white" : ""}`}
            >
              <Icon size={18} color={mode === id ? COLORS.brand : COLORS.gray400} />
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3 grow-0" contentContainerStyle={{ gap: 8, paddingRight: 8 }} accessibilityLabel="분야 필터">
        {[{ code: "" as const, name: "전체" }, ...CATEGORIES].map((c) => {
          const on = category === c.code;
          return (
            <Pressable
              key={c.code || "all"}
              onPress={() => setCategory(c.code as CategoryCode | "")}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              className={`h-9 justify-center rounded-full border px-4 ${on ? "border-brand bg-brand" : "border-gray-200 bg-white"}`}
            >
              <Text className={`text-[13px] font-bold ${on ? "text-white" : "text-gray-600"}`}>{c.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="mt-5" accessibilityState={{ busy: loading }}>
        {loading ? (
          mode === "grid" ? (
            <View className="flex-row flex-wrap" style={{ gap: GRID_GAP }}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <View key={i} style={{ width: cardW }}>
                  <Skeleton className="rounded-xl" style={{ width: cardW, height: cardW * 1.4 }} />
                  <Skeleton className="mt-2 h-3 w-3/4 rounded" />
                </View>
              ))}
            </View>
          ) : (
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
          )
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
            {mode === "grid" ? (
              <View className="flex-row flex-wrap" style={{ gap: GRID_GAP, rowGap: 20 }}>
                {items.map((r) => (
                  <Pressable
                    key={r.id}
                    onPress={() => setSelected(r)}
                    accessibilityRole="button"
                    accessibilityLabel={`${r.title}, 별점 ${r.rating}, ${r.readDate.replaceAll("-", ".")} 읽음. 눌러서 기록 메뉴 열기`}
                    style={{ width: cardW }}
                    className="active:opacity-80"
                  >
                    <BookCover book={r} size="sm" radius={10} />
                    <Text numberOfLines={2} className="mt-2 text-[13px] font-bold leading-snug text-ink">
                      {r.title}
                    </Text>
                    <View className="mt-1 flex-row items-center justify-between">
                      <View className="flex-row items-center gap-0.5">
                        <Star size={12} color={COLORS.highlight} fill={COLORS.highlight} strokeWidth={0} />
                        <Text className="text-xs font-bold text-gray-600">{r.rating.toFixed(1)}</Text>
                      </View>
                      <Text className="text-[11px] text-gray-400">{r.readDate.slice(5).replace("-", ".")}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              groups.map(([key, rows], index) => (
                <View key={key} className="mb-6">
                  <Text accessibilityRole="header" className="mb-2 text-sm font-black text-brand">
                    {Number(key.slice(0, 4))}년 {Number(key.slice(5))}월
                    {/* 더 불러오지 않은 기록이 있으면 마지막 달의 권수는 아직 다 세지 않은 값이라 보이지 않는다. */}
                    {hasMore && index === groups.length - 1 ? null : <Text className="font-medium text-gray-400"> · {rows.length}권</Text>}
                  </Text>
                  <View className="gap-3">
                    {rows.map((r) => (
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
              ))
            )}

            {hasMore ? (
              <Pressable
                onPress={loadMore}
                disabled={loadingMore}
                accessibilityRole="button"
                accessibilityState={{ disabled: loadingMore, busy: loadingMore }}
                accessibilityLabel={error ? "기록 더 불러오기 다시 시도" : "기록 더 보기"}
                className={`mb-2 mt-5 h-12 items-center justify-center rounded-2xl border border-gray-200 bg-white active:opacity-70 ${loadingMore ? "opacity-60" : ""}`}
              >
                <Text className="text-sm font-bold text-gray-600">{loadingMore ? "불러오는 중..." : error ? "더 불러오지 못했어요. 다시 시도" : "더 보기"}</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <RecordActionSheet
        record={selected}
        onClose={() => setSelected(null)}
        onOpenBook={openBook}
        onEdit={(r) => {
          setSelected(null);
          later(() => setEditing(r));
        }}
        onDelete={(r) => {
          setSelected(null);
          later(() => setDeleting(r));
        }}
      />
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
