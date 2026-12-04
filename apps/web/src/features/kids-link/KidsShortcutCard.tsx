"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { KIDS_APP } from "@shared/lib/site";

/** 플랫폼에 맞는 북콕 키즈 이동 주소. iOS 스토어 주소가 아직 없으면 웹 주소로 보낸다. */
function resolveKidsUrl(): string {
    const platform = Capacitor.getPlatform();
    if (platform === "android") return KIDS_APP.androidUrl;
    if (platform === "ios") return KIDS_APP.iosUrl || KIDS_APP.webUrl;
    return KIDS_APP.webUrl;
}

/**
 * 마이페이지의 북콕 키즈 바로가기. 이동 링크만 제공하며, 자녀 정보·키즈 데이터는 북콕에서 다루지 않는다.
 * 키즈는 별도 앱·별도 로그인이므로 이동 후 키즈 앱에서 로그인한다.
 */
export default function KidsShortcutCard({ className = "" }: { className?: string }) {
    const open = async () => {
        const url = resolveKidsUrl();
        if (Capacitor.isNativePlatform()) {
            await Browser.open({ url });
        } else {
            window.open(url, "_blank", "noopener,noreferrer");
        }
    };

    return (
        <button
            type="button"
            onClick={() => void open()}
            className={`flex min-h-[44px] w-full items-center gap-4 rounded-[28px] border border-amber-100 bg-amber-50/60 p-5 text-left shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-colors hover:bg-amber-50 active:scale-[0.99] ${className}`}
        >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FACC15] text-[#2E5A44]">
                <Sparkles size={22} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-base font-black text-[#1A1A1A]">{KIDS_APP.name}</span>
                <span className="mt-0.5 block text-sm text-gray-500">
                    자녀 관리와 아이 독서 기록은 북콕 키즈 앱에서 이용해요.
                </span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-gray-400" aria-hidden="true" />
        </button>
    );
}
