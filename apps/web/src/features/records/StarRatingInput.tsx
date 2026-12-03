"use client";

import { Minus, Plus, Star } from "lucide-react";

interface Props {
    value: number; // 0 = 미선택, 0.5~5
    onChange: (v: number) => void;
}

/** 별 한 개를 좌/우 반쪽으로 나눠 0.5 단위로 고르고, 정밀 조정용 -/+ 버튼도 제공한다. */
export default function StarRatingInput({ value, onChange }: Props) {
    const step = (d: number) => onChange(Math.min(5, Math.max(0.5, (value || 0) + d)));

    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={() => step(-0.5)}
                disabled={value <= 0.5}
                aria-label="별점 0.5점 내리기"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-50 text-gray-500 disabled:opacity-30 active:scale-95 transition-transform"
            >
                <Minus size={18} />
            </button>
            <div role="radiogroup" aria-label="별점" className="flex">
                {[0, 1, 2, 3, 4].map((i) => {
                    const fill = Math.max(0, Math.min(1, value - i));
                    return (
                        <span key={i} className="relative inline-block h-11 w-9">
                            <Star size={34} className="absolute left-0.5 top-1/2 -translate-y-1/2 text-gray-200" fill="currentColor" strokeWidth={0} aria-hidden />
                            <span className="absolute left-0.5 top-0 h-full overflow-hidden" style={{ width: `${fill * 34}px` }} aria-hidden>
                                <Star size={34} className="absolute left-0 top-1/2 -translate-y-1/2 text-[#FACC15]" fill="currentColor" strokeWidth={0} />
                            </span>
                            {[0.5, 1].map((half) => {
                                const v = i + half;
                                return (
                                    <button
                                        key={half}
                                        type="button"
                                        role="radio"
                                        aria-checked={value === v}
                                        aria-label={`${v}점`}
                                        onClick={() => onChange(v)}
                                        className={`absolute top-0 h-full w-1/2 ${half === 0.5 ? "left-0" : "right-0"}`}
                                    />
                                );
                            })}
                        </span>
                    );
                })}
            </div>
            <button
                type="button"
                onClick={() => step(0.5)}
                disabled={value >= 5}
                aria-label="별점 0.5점 올리기"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-50 text-gray-500 disabled:opacity-30 active:scale-95 transition-transform"
            >
                <Plus size={18} />
            </button>
            <span className="min-w-8 text-sm font-bold text-[#1A1A1A] tabular-nums" aria-live="polite">
                {value ? value.toFixed(1) : "-"}
            </span>
        </div>
    );
}
