"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@features/auth/AuthContext";
import { useLoginModal } from "@features/auth/LoginModalContext";
import Header from "@widgets/layout/Header";
import EmptyState from "@shared/ui/EmptyState";
import SkeletonLoader from "@shared/ui/SkeletonLoader";

// TODO(P2/P4): 닉네임 수정, 연간 목표, 데이터 내보내기, 계정 삭제(스토어 필수) — docs/plan.md §3.1
export default function MyPage() {
    const router = useRouter();
    const { user, isInitialized, signOut } = useAuth();
    const { openLoginModal } = useLoginModal();
    const [busy, setBusy] = useState(false);

    const onSignOut = async () => {
        if (busy) return;
        setBusy(true);
        try {
            await signOut();
            router.replace("/");
        } catch {
            toast.error("로그아웃에 실패했어요. 다시 시도해주세요.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Header />
            <main className="max-w-[640px] mx-auto px-4 py-8">
                {!isInitialized ? (
                    <SkeletonLoader count={1} />
                ) : !user ? (
                    <EmptyState
                        icon={UserRound}
                        title="로그인이 필요해요"
                        description={"로그인하면 읽은 책을 기록하고\n독서 통계를 볼 수 있어요."}
                        actionLabel="로그인하기"
                        onAction={openLoginModal}
                    />
                ) : (
                    <>
                        <section className="flex items-center gap-4 rounded-[28px] border border-gray-100 bg-white p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xl font-black text-white">
                                {(user.displayName?.charAt(0) || user.email?.charAt(0) || "U").toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-lg font-black text-[#1A1A1A]">{user.displayName || "독서인"}</p>
                                {user.email && <p className="truncate text-sm text-gray-400">{user.email}</p>}
                            </div>
                        </section>

                        <button
                            onClick={onSignOut}
                            disabled={busy}
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3.5 text-sm font-bold text-gray-500 hover:text-red-500 transition-colors disabled:opacity-50"
                        >
                            <LogOut size={18} />
                            {busy ? "로그아웃 중..." : "로그아웃"}
                        </button>
                    </>
                )}
            </main>
        </>
    );
}
