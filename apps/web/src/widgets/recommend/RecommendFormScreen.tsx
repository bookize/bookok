"use client";

import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import type { RecommendRequest } from "@shared/api/recommend";
import RecommendForm from "@features/recommend-form/RecommendForm";
import { saveRequest } from "@features/recommend-form/storage";
import Header from "@widgets/layout/Header";

export default function RecommendFormScreen() {
    const router = useRouter();

    const onSubmit = (req: RecommendRequest) => {
        saveRequest(req);
        router.push("/recommend/result");
    };

    return (
        <>
            <Header />
            <main className="max-w-[640px] mx-auto px-4 pt-6 pb-28">
                <div className="mb-5">
                    <div className="flex items-center gap-2 text-[#2E5A44]">
                        <Sparkles size={20} aria-hidden />
                        <h1 className="text-xl font-black tracking-tight">맞춤 책 추천</h1>
                    </div>
                    <p className="mt-1.5 text-sm text-[#6B7280] break-keep">
                        요즘 고민과 취향을 알려 주시면 딱 맞는 책 3권을 골라드려요.
                    </p>
                </div>
                <RecommendForm onSubmit={onSubmit} />
            </main>
        </>
    );
}
