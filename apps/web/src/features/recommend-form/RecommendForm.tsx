"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { AgeCode, KdcCode, PageRange, RecommendRequest } from "@shared/api/recommend";
import { AGE_OPTIONS, CONCERN_MAX, KDC_OPTIONS, MAX_KDC, PAGE_OPTIONS } from "./constants";

interface Props {
    onSubmit: (req: RecommendRequest) => void;
}

const chip = (selected: boolean) =>
    `min-h-[44px] px-4 rounded-full border text-sm transition-all active:scale-95 cursor-pointer ${
        selected
            ? "bg-[#16A34A]/10 border-[#16A34A] text-[#15803D] font-bold"
            : "bg-white border-[#E5E7EB] text-[#1A1A1A] font-medium"
    }`;

export default function RecommendForm({ onSubmit }: Props) {
    const [age, setAge] = useState<AgeCode>("30");
    const [kdc, setKdc] = useState<KdcCode[]>([]);
    const [pageRange, setPageRange] = useState<PageRange>("any");
    const [concern, setConcern] = useState("");
    const [error, setError] = useState<{ kdc?: string; concern?: string }>({});

    const toggleKdc = (v: KdcCode) => {
        setError((e) => ({ ...e, kdc: undefined }));
        setKdc((prev) => {
            if (prev.includes(v)) return prev.filter((x) => x !== v);
            if (prev.length >= MAX_KDC) {
                toast.info(`분야는 최대 ${MAX_KDC}개까지 고를 수 있어요.`);
                return prev;
            }
            return [...prev, v];
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const text = concern.trim();
        const next: { kdc?: string; concern?: string } = {};
        if (kdc.length === 0) next.kdc = "읽고 싶은 분야를 1개 이상 골라 주세요.";
        if (text.length === 0) next.concern = "요즘 고민이나 읽고 싶은 주제를 적어 주세요.";
        setError(next);
        if (next.kdc || next.concern) return;
        onSubmit({ ageGroup: age, kdc, pageRange, concern: text });
    };

    return (
        <form onSubmit={submit} noValidate className="space-y-4">
            <div className="bg-white rounded-[28px] border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-5 space-y-6">
                <section className="space-y-2.5">
                    <h2 className="text-[15px] font-bold text-[#1A1A1A]">연령대</h2>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="연령대">
                        {AGE_OPTIONS.map((o) => (
                            <button
                                key={o.value}
                                type="button"
                                role="radio"
                                aria-checked={age === o.value}
                                onClick={() => setAge(o.value)}
                                className={chip(age === o.value)}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="space-y-2.5">
                    <div className="flex items-baseline justify-between">
                        <h2 className="text-[15px] font-bold text-[#1A1A1A]">
                            읽고 싶은 분야 <span className="text-xs font-medium text-[#6B7280]">최대 {MAX_KDC}개</span>
                        </h2>
                        <span className="text-xs font-bold text-[#16A34A]">
                            {kdc.length} / {MAX_KDC}
                        </span>
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="읽고 싶은 분야">
                        {KDC_OPTIONS.map((o) => (
                            <button
                                key={o.value}
                                type="button"
                                aria-pressed={kdc.includes(o.value)}
                                onClick={() => toggleKdc(o.value)}
                                className={chip(kdc.includes(o.value))}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>
                    {error.kdc && (
                        <p role="alert" className="text-xs font-semibold text-[#DC2626]">
                            {error.kdc}
                        </p>
                    )}
                </section>

                <section className="space-y-2.5">
                    <h2 className="text-[15px] font-bold text-[#1A1A1A]">원하는 분량</h2>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="원하는 분량">
                        {PAGE_OPTIONS.map((o) => (
                            <button
                                key={o.value}
                                type="button"
                                role="radio"
                                aria-checked={pageRange === o.value}
                                onClick={() => setPageRange(o.value)}
                                className={chip(pageRange === o.value)}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="space-y-2.5">
                    <label htmlFor="recommend-concern" className="block text-[15px] font-bold text-[#1A1A1A]">
                        요즘 고민이나 읽고 싶은 주제
                    </label>
                    <textarea
                        id="recommend-concern"
                        value={concern}
                        maxLength={CONCERN_MAX}
                        rows={4}
                        onChange={(e) => {
                            setConcern(e.target.value);
                            setError((er) => ({ ...er, concern: undefined }));
                        }}
                        aria-describedby="recommend-concern-notice"
                        placeholder="예) 이직을 고민 중인데 용기가 나지 않아요"
                        className={`w-full rounded-2xl border bg-white p-3.5 text-base leading-relaxed text-[#1A1A1A] placeholder:text-[#9CA3AF] outline-none resize-none focus:ring-2 ${
                            error.concern
                                ? "border-[#DC2626] focus:ring-[#DC2626]/15"
                                : "border-[#E5E7EB] focus:border-[#16A34A] focus:ring-[#16A34A]/15"
                        }`}
                    />
                    <div className="flex items-start justify-between gap-2 text-xs">
                        <span role="alert" className="font-semibold text-[#DC2626]">
                            {error.concern}
                        </span>
                        <span className="shrink-0 text-[#6B7280] tabular-nums">
                            {concern.length} / {CONCERN_MAX}
                        </span>
                    </div>
                    <p id="recommend-concern-notice" className="text-xs leading-relaxed text-[#6B7280] break-keep">
                        입력한 내용은 추천을 만들기 위해 외부 AI 서비스(임베딩·문장 생성)로 처리되며, 제공사는 입력을 학습에 쓰지
                        않고 오남용 모니터링을 위해 최대 30일 보관할 수 있어요. 북콕에는 90일간 보관한 뒤 삭제돼요. 개인정보나
                        민감한 내용은 적지 말아 주세요.
                    </p>
                </section>
            </div>

            <button
                type="submit"
                className="w-full min-h-[52px] rounded-2xl bg-[#16A34A] text-white font-bold text-base shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
            >
                추천받기
            </button>
        </form>
    );
}
