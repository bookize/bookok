"use client";

import { ExternalLink } from "lucide-react";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";

interface Yes24PurchaseButtonProps {
    /** 예스24 애드온 링크(`addOnLink`, 미신청 시 일반 상품 링크). 그대로 사용하며 가공하지 않습니다. */
    url?: string;
    className?: string;
    variant?: "compact" | "full";
}

/** 예스24 상품 상세페이지로 이동하는 구매 버튼. (성인 서비스이므로 보호자 확인 단계는 없습니다.) */
export default function Yes24PurchaseButton({ url, className = "", variant = "compact" }: Yes24PurchaseButtonProps) {
    if (!url) return null;

    const openStore = async () => {
        if (Capacitor.isNativePlatform()) {
            await Browser.open({ url });
        } else {
            window.open(url, "_blank", "noopener,noreferrer");
        }
    };

    if (variant === "compact") {
        return (
            <div className={`shrink-0 ${className}`}>
                <button
                    type="button"
                    onClick={() => void openStore()}
                    className="inline-flex h-[27px] items-center gap-1 rounded-full border border-gray-200 bg-white/95 px-2.5 text-[11px] font-semibold text-[#454545] hover:border-[#16A34A] hover:text-[#16A34A] hover:bg-white active:scale-95 transition-all shadow-2xs whitespace-nowrap select-none cursor-pointer"
                    title="예스24에서 구매하기 (새 창)"
                >
                    <span>구매하기</span>
                    <ExternalLink size={11} className="text-gray-400 shrink-0" />
                </button>
            </div>
        );
    }

    return (
        <div className={className}>
            <button
                type="button"
                onClick={() => void openStore()}
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#00AD31] bg-white text-[14px] font-bold text-[#00AD31] transition-transform active:scale-[0.99] cursor-pointer"
            >
                <span>구매하기</span>
                <ExternalLink size={14} />
            </button>
            <p className="mt-2 text-center text-[11px] leading-relaxed text-gray-400 break-keep">
                예스24 제휴(애드온) 링크예요. 이 링크로 구매하시면 북콕이 소정의 수수료를 받을 수 있어요.
            </p>
        </div>
    );
}
