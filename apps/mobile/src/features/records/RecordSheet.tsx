import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { BottomSheet, BookCover, StarRatingInput, useToast } from "@/shared/ui";
import { CATEGORIES, categoryName, type CategoryCode } from "@/shared/mock";
import { describeRecordError, useRecordMutations, type RecordEntry, type RecordPatch } from "@/shared/records";
import { todayKst } from "@/shared/lib/date";
import { COLORS } from "@/shared/lib/site";
import DateField from "./DateField";

/** 시트에 보여 줄 책 정보. 새 기록은 도서 상세의 책, 수정은 기록에 담긴 책이다. */
export interface RecordSheetBook {
  /** 직접 입력한 도서는 null이라 새 기록의 대상이 될 수 없다(수정만 가능) */
  isbn13: string | null;
  title: string;
  author: string;
  coverUrl?: string;
  coverColor: string;
  /** 책의 기본 카테고리 */
  categoryCode: CategoryCode;
}

/**
 * 기록 입력/수정 시트.
 * - 새 기록: book만 전달 / 수정: record와 book 전달
 * - 저장 성공 시 onSaved(record) 호출 후 닫는다
 */
export interface RecordSheetProps {
  open: boolean;
  onClose: () => void;
  book: RecordSheetBook | null;
  record?: RecordEntry;
  onSaved?: (record: RecordEntry) => void;
}

const REVIEW_MAX_LENGTH = 2000;

export default function RecordSheet({ open, onClose, book, record, onSaved }: RecordSheetProps) {
  // 닫히면 폼을 언마운트해 열 때마다 초기값이 새로 잡히게 한다.
  return (
    <BottomSheet open={open} onClose={onClose} label={record ? "독서 기록 수정" : "독서 기록하기"}>
      {open ? <RecordForm book={book} record={record} onClose={onClose} onSaved={onSaved} /> : null}
    </BottomSheet>
  );
}

function RecordForm({ book, record, onClose, onSaved }: Omit<RecordSheetProps, "open">) {
  const { create, update } = useRecordMutations();
  const toast = useToast();
  const today = todayKst();
  const defaultCategory: CategoryCode = record?.category ?? book?.categoryCode ?? "ETC";

  const [readDate, setReadDate] = useState(record?.readDate ?? today);
  const [rating, setRating] = useState(record?.rating ?? 0);
  const [review, setReview] = useState(record?.review ?? "");
  const [category, setCategory] = useState<CategoryCode>(defaultCategory);
  const [catOpen, setCatOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const submit = async () => {
    if (busy.current) return;
    if (!rating) return setError("별점을 선택해주세요.");
    if (!readDate || readDate > todayKst()) return setError("읽은 날짜를 오늘 이전으로 선택해주세요.");

    const trimmed = review.trim();
    const isbn13 = book?.isbn13 ?? null;
    if (!record && !isbn13) return setError("이 책은 기록할 수 없어요. 책 정보를 다시 불러와 주세요.");

    busy.current = true;
    setSubmitting(true);
    setError(null);
    try {
      let saved: RecordEntry;
      if (record) {
        // 서버는 보낸 필드만 바꾸고, 바꿀 내용이 없으면 400이라 달라진 것만 보낸다.
        const patch: RecordPatch = {};
        if (readDate !== record.readDate) patch.readDate = readDate;
        if (rating !== record.rating) patch.rating = rating;
        if ((trimmed || null) !== record.review) patch.review = trimmed || null;
        if (category !== record.category) patch.categoryOverride = category;
        if (Object.keys(patch).length === 0) {
          onClose();
          return;
        }
        saved = await update(record.id, patch);
        toast.success("기록을 수정했어요.");
      } else {
        saved = await create({
          isbn13: isbn13 as string,
          readDate,
          rating,
          review: trimmed || null,
          // 책의 기본 카테고리와 다르게 골랐을 때만 직접 지정으로 보낸다.
          categoryOverride: category !== defaultCategory ? category : null,
        });
        toast.success("독서 기록을 저장했어요.");
      }
      onSaved?.(saved);
      onClose();
    } catch (e) {
      setError(describeRecordError(e, record ? "update" : "create"));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View className="gap-5">
      <View className="flex-row items-center gap-3">
        <View style={{ width: 50 }}>
          {book ? <BookCover book={book} size="sm" radius={8} /> : <View className="rounded-lg bg-gray-50" style={{ width: 50, height: 70 }} />}
        </View>
        <View className="min-w-0 flex-1">
          <Text numberOfLines={2} className="text-base font-black text-ink">
            {book?.title ?? "알 수 없는 책"}
          </Text>
          {book?.author ? (
            <Text numberOfLines={1} className="text-sm text-gray-500">
              {book.author}
            </Text>
          ) : null}
        </View>
      </View>

      <View>
        <Text className="mb-1.5 text-sm font-bold text-ink">읽은 날짜</Text>
        <DateField value={readDate} max={today} onChange={setReadDate} />
      </View>

      <View>
        <Text className="mb-1.5 text-sm font-bold text-ink">평점</Text>
        <StarRatingInput value={rating} onChange={setRating} />
      </View>

      <View>
        <Text className="mb-1.5 text-sm font-bold text-ink">카테고리</Text>
        <Pressable
          onPress={() => setCatOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={`카테고리 ${categoryName(category)}, 눌러서 변경`}
          accessibilityState={{ expanded: catOpen }}
          className={`h-12 w-full justify-center rounded-2xl border bg-white px-4 ${catOpen ? "border-cta" : "border-gray-200"}`}
        >
          <Text className="text-base text-ink">{categoryName(category)}</Text>
        </Pressable>
        {catOpen ? (
          <View className="mt-2 flex-row flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const on = c.code === category;
              return (
                <Pressable
                  key={c.code}
                  onPress={() => {
                    setCategory(c.code);
                    setCatOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={`min-h-11 justify-center rounded-full border px-4 ${on ? "border-cta bg-cta/10" : "border-gray-200 bg-white"}`}
                >
                  <Text className={`text-sm font-semibold ${on ? "text-cta" : "text-gray-600"}`}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      <View>
        <View className="mb-1.5 flex-row items-baseline justify-between">
          <Text className="text-sm font-bold text-ink">
            서평 <Text className="font-medium text-gray-400">(선택)</Text>
          </Text>
          <Text className="text-xs text-gray-400" style={{ fontVariant: ["tabular-nums"] }}>
            {review.length}/{REVIEW_MAX_LENGTH}
          </Text>
        </View>
        <TextInput
          value={review}
          onChangeText={setReview}
          maxLength={REVIEW_MAX_LENGTH}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          accessibilityLabel="서평"
          placeholder="이 책은 어땠나요? 나만 볼 수 있어요."
          placeholderTextColor={COLORS.gray400}
          className="min-h-[112px] w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-base leading-relaxed text-ink"
        />
      </View>

      {error ? (
        <Text accessibilityRole="alert" className="rounded-xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#DC2626]">
          {error}
        </Text>
      ) : null}

      <Pressable
        onPress={submit}
        disabled={submitting}
        accessibilityRole="button"
        accessibilityState={{ disabled: submitting, busy: submitting }}
        className={`h-12 w-full items-center justify-center rounded-2xl bg-cta active:opacity-80 ${submitting ? "opacity-60" : ""}`}
        style={{ shadowColor: "#16A34A", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}
      >
        <Text className="text-[15px] font-bold text-white">{submitting ? "저장 중..." : record ? "수정하기" : "저장하기"}</Text>
      </Pressable>
    </View>
  );
}
