"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-[#FDFDFD] px-6 text-center">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#FEE2E2]/60 text-[#DC2626]">
                <TriangleAlert size={36} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <h1 className="mb-3 text-2xl font-black tracking-tight text-[#2E5A44]">문제가 생겼어요</h1>
            <p className="mb-8 max-w-xs whitespace-pre-line text-sm leading-relaxed text-gray-500">
                {"잠시 후 다시 시도해주세요.\n계속 같은 문제가 생기면 잠시 뒤에 다시 와주세요."}
            </p>
            <div className="flex w-full max-w-xs flex-col gap-3">
                <button
                    type="button"
                    onClick={() => reset()}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#16A34A] text-sm font-bold text-white shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all active:scale-95"
                >
                    <RotateCcw size={16} aria-hidden="true" />
                    다시 시도
                </button>
                <Link
                    href="/"
                    className="flex h-12 items-center justify-center rounded-2xl border border-gray-200 bg-white text-sm font-bold text-gray-600 transition-colors active:scale-95"
                >
                    홈으로 가기
                </Link>
            </div>
        </main>
    );
}
