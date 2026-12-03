"use client";

import { useState } from "react";
import { BookMarked } from "lucide-react";
import { useAuth } from "@features/auth/AuthContext";
import { useLoginModal } from "@features/auth/LoginModalContext";
import Header from "@widgets/layout/Header";
import RecordsLibrary from "@widgets/records/RecordsLibrary";
import StatsView from "@widgets/records/StatsView";
import EmptyState from "@shared/ui/EmptyState";
import SkeletonLoader from "@shared/ui/SkeletonLoader";

type Tab = "library" | "stats";
const TABS: { id: Tab; label: string }[] = [
    { id: "library", label: "서재" },
    { id: "stats", label: "통계" },
];

export default function RecordsPage() {
    const { user, isInitialized } = useAuth();
    const { openLoginModal } = useLoginModal();
    const [tab, setTab] = useState<Tab>("library");

    return (
        <>
            <Header />
            <main className="max-w-[640px] mx-auto px-4 py-6 pb-mobile-nav">
                {!isInitialized ? (
                    <SkeletonLoader count={2} />
                ) : !user ? (
                    <EmptyState
                        icon={BookMarked}
                        title="로그인이 필요해요"
                        description={"로그인하면 읽은 책을 기록하고\n독서 통계를 볼 수 있어요."}
                        actionLabel="로그인하기"
                        onAction={openLoginModal}
                    />
                ) : (
                    <>
                        <h1 className="mb-4 text-2xl font-black tracking-tight text-[#2E5A44]">기록</h1>
                        <div role="tablist" aria-label="기록 보기" className="mb-5 flex border-b border-gray-100">
                            {TABS.map((t) => (
                                <button
                                    key={t.id}
                                    role="tab"
                                    id={`tab-${t.id}`}
                                    aria-selected={tab === t.id}
                                    aria-controls={`panel-${t.id}`}
                                    type="button"
                                    onClick={() => setTab(t.id)}
                                    className={`h-12 flex-1 border-b-2 text-[15px] font-bold transition-colors ${tab === t.id ? "border-[#16A34A] text-[#2E5A44]" : "border-transparent text-gray-400"}`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                            {tab === "library" ? <RecordsLibrary /> : <StatsView />}
                        </div>
                    </>
                )}
            </main>
        </>
    );
}
