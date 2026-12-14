"use client";

import { useState, type FormEvent } from "react";
import { CATEGORIES, REVIEW_MAX_LENGTH, todayKst, type CategoryCode, type RecordItem } from "@bookok/shared";
import { toast } from "sonner";
import { ApiError } from "@shared/api/client";
import { createRecord, updateRecord } from "@shared/api/records";
import BottomSheet from "@shared/ui/BottomSheet";
import StarRatingInput from "./StarRatingInput";
import { bookTitle } from "./book-title";

export interface RecordSheetBook {
    isbn13: string;
    title: string;
    author?: string;
    coverUrl?: string;
    categoryCode: CategoryCode;
}

interface Props {
    open: boolean;
    onClose: () => void;
    /** 새 기록: 책 지정 */
    book?: RecordSheetBook;
    /** 수정: 기존 기록 지정 */
    record?: RecordItem;
    onSaved?: (record: RecordItem) => void;
}

export default function RecordSheet({ open, onClose, book, record, onSaved }: Props) {
    // BottomSheet는 닫히면 children을 언마운트하므로, 열 때마다 폼 초기값이 새로 잡힌다.
    return (
        <BottomSheet open={open} onClose={onClose} label={record ? "독서 기록 수정" : "독서 기록하기"}>
            <RecordForm book={book} record={record} onClose={onClose} onSaved={onSaved} />
        </BottomSheet>
    );
}

function RecordForm({ book, record, onClose, onSaved }: Omit<Props, "open">) {
    const today = todayKst();
    const defaultCategory: CategoryCode = record ? record.category : (book?.categoryCode ?? "ETC");
    const [readDate, setReadDate] = useState(record?.readDate ?? today);
    const [rating, setRating] = useState(record?.rating ?? 0);
    const [review, setReview] = useState(record?.review ?? "");
    const [category, setCategory] = useState<CategoryCode>(defaultCategory);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const title = record ? bookTitle(record.book) : (book?.title ?? "");
    const author = record ? record.book.authors.join(", ") : (book?.author ?? "");
    const cover = record?.book.coverUrl ?? book?.coverUrl;

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (submitting) return;
        if (!rating) return setError("별점을 선택해주세요.");
        if (!readDate || readDate > todayKst()) return setError("읽은 날짜를 오늘 이전으로 선택해주세요.");

        setSubmitting(true);
        setError(null);
        try {
            const trimmed = review.trim();
            const categoryChanged = category !== defaultCategory;
            let saved: RecordItem;
            if (record) {
                saved = await updateRecord(record.id, {
                    readDate,
                    rating,
                    review: trimmed,
                    ...(categoryChanged ? { categoryOverride: category } : {}),
                });
                toast.success("기록을 수정했어요.");
            } else {
                saved = await createRecord({
                    isbn13: book!.isbn13,
                    readDate,
                    rating,
                    ...(trimmed ? { review: trimmed } : {}),
                    ...(categoryChanged ? { categoryOverride: category } : {}),
                });
                toast.success("독서 기록을 저장했어요.");
            }
            onSaved?.(saved);
            onClose();
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) {
                setError("이미 같은 날짜에 기록한 책이에요. 기록 탭에서 수정할 수 있어요.");
            } else {
                setError(err instanceof ApiError ? err.message : "저장하지 못했어요. 잠시 후 다시 시도해주세요.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
                {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="h-[70px] w-[50px] shrink-0 rounded-lg border border-[#E7E7E7] object-cover bg-white" />
                )}
                <div className="min-w-0">
                    <h2 className="text-base font-black text-[#1A1A1A] line-clamp-2">{title}</h2>
                    {author && <p className="truncate text-sm text-gray-500">{author}</p>}
                </div>
            </div>

            <div>
                <label htmlFor="record-date" className="mb-1.5 block text-sm font-bold text-[#1A1A1A]">읽은 날짜</label>
                <input
                    id="record-date"
                    type="date"
                    value={readDate}
                    max={today}
                    required
                    onChange={(e) => setReadDate(e.target.value)}
                    className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-base text-[#1A1A1A] focus:border-[#16A34A] focus:outline-none"
                />
            </div>

            <div>
                <span className="mb-1.5 block text-sm font-bold text-[#1A1A1A]">평점</span>
                <StarRatingInput value={rating} onChange={setRating} />
            </div>

            <div>
                <label htmlFor="record-category" className="mb-1.5 block text-sm font-bold text-[#1A1A1A]">카테고리</label>
                <select
                    id="record-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryCode)}
                    className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-base text-[#1A1A1A] focus:border-[#16A34A] focus:outline-none"
                >
                    {CATEGORIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                </select>
            </div>

            <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                    <label htmlFor="record-review" className="text-sm font-bold text-[#1A1A1A]">서평 <span className="font-medium text-gray-400">(선택)</span></label>
                    <span className="text-xs text-gray-400 tabular-nums">{review.length}/{REVIEW_MAX_LENGTH}</span>
                </div>
                <textarea
                    id="record-review"
                    value={review}
                    maxLength={REVIEW_MAX_LENGTH}
                    onChange={(e) => setReview(e.target.value)}
                    rows={4}
                    placeholder="이 책은 어땠나요? 나만 볼 수 있어요."
                    className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-base leading-relaxed text-[#1A1A1A] focus:border-[#16A34A] focus:outline-none"
                />
            </div>

            {error && <p role="alert" className="rounded-xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium text-[#DC2626]">{error}</p>}

            <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-center rounded-2xl bg-[#16A34A] text-[15px] font-bold text-white shadow-lg shadow-green-100 transition-transform active:scale-[0.99] disabled:opacity-60"
            >
                {submitting ? "저장 중..." : record ? "수정하기" : "저장하기"}
            </button>
        </form>
    );
}
