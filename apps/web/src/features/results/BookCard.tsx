"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { sendBuyClick, sendFeedback, type RecommendItem, type Vote } from "@shared/api/recommend";
import OptimizedImage from "@shared/ui/OptimizedImage";
import Yes24PurchaseButton from "@features/books/Yes24PurchaseButton";

const VOTES: { value: Vote; label: string }[] = [
    { value: "like", label: "딱 내 얘기예요" },
    { value: "already_read", label: "이미 읽었어요" },
    { value: "dislike", label: "조금 안 맞아요" },
];

interface Props {
    rank: number;
    item: RecommendItem;
    requestId: string;
}

export default function BookCard({ rank, item, requestId }: Props) {
    const [vote, setVote] = useState<Vote | null>(null);

    const onVote = (v: Vote) => {
        if (vote) return;
        setVote(v);
        void sendFeedback(requestId, item.isbn, v);
    };

    return (
        <li className="bg-white rounded-[28px] border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-5">
            <div className="flex gap-4">
                <div className="relative w-24 shrink-0 aspect-[3/4] rounded-xl overflow-hidden bg-gray-50 border border-gray-100">
                    <OptimizedImage src={item.coverUrl} alt={`${item.title} 표지`} fill sizes="96px" className="object-cover" />
                    <span className="absolute left-1.5 top-1.5 w-6 h-6 rounded-full bg-[#FACC15] text-[#1A1A1A] text-xs font-black flex items-center justify-center">
                        {rank}
                    </span>
                </div>
                <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-[#1A1A1A] line-clamp-2 break-keep">{item.title}</h3>
                    <p className="mt-1 text-xs text-[#6B7280] truncate">
                        {item.author}
                        {item.pages ? ` · ${item.pages}쪽` : ""}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#1A1A1A] break-keep">{item.reason}</p>
                    <p className="mt-1.5 text-[11px] text-[#9CA3AF]">
                        {item.reasonType === "llm" ? "AI가 고민을 반영해 쓴 이유예요" : "기본 안내 문장이에요"}
                    </p>
                </div>
            </div>

            <div onClickCapture={() => void sendBuyClick(requestId, item.isbn)} className="mt-4">
                <Yes24PurchaseButton url={item.buyUrl} variant="full" />
            </div>

            <div className="mt-4 border-t border-gray-100 pt-3" role="group" aria-label={`${item.title} 추천이 어땠나요`}>
                <div className="flex flex-wrap gap-2">
                    {VOTES.map((o) => {
                        const selected = vote === o.value;
                        return (
                            <button
                                key={o.value}
                                type="button"
                                disabled={vote !== null}
                                aria-pressed={selected}
                                onClick={() => onVote(o.value)}
                                className={`min-h-[44px] px-3.5 rounded-full border text-[13px] font-medium inline-flex items-center gap-1 active:scale-95 transition-all ${
                                    selected
                                        ? "bg-[#16A34A]/10 border-[#16A34A] text-[#15803D] font-bold"
                                        : "bg-white border-[#E5E7EB] text-[#4B5563] disabled:opacity-50"
                                }`}
                            >
                                {selected && <Check size={14} />}
                                {o.label}
                            </button>
                        );
                    })}
                </div>
                {vote && <p className="mt-2 text-xs text-[#6B7280]">의견 고마워요.</p>}
            </div>
        </li>
    );
}
