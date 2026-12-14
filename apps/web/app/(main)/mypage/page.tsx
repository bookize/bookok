"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronRight, FileText, LogOut, Mail, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { isAuthCancelled, useAuth } from "@features/auth/AuthContext";
import { useLoginModal } from "@features/auth/LoginModalContext";
import KidsShortcutCard from "@features/kids-link/KidsShortcutCard";
import Header from "@widgets/layout/Header";
import { ApiError } from "@shared/api/client";
import { deleteAccount } from "@shared/api/records";
import { SITE } from "@shared/lib/site";
import ConfirmDialog from "@shared/ui/ConfirmDialog";
import EmptyState from "@shared/ui/EmptyState";
import SkeletonLoader from "@shared/ui/SkeletonLoader";

const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "0.1.0";

const rowClass =
    "flex min-h-[44px] w-full items-center gap-3 px-5 py-3.5 text-left text-sm font-semibold text-[#1A1A1A] transition-colors hover:bg-gray-50 active:scale-[0.99]";

/** 약관·문의·앱 버전 목록. 로그아웃 상태에서도 보인다. */
function SettingsSection() {
    const rows = [
        { key: "terms", label: "이용약관", icon: FileText, href: "/terms" },
        { key: "privacy", label: "개인정보 처리방침", icon: ShieldCheck, href: "/privacy" },
        ...(SITE.contactEmail ? [{ key: "contact", label: "문의하기", icon: Mail, href: `mailto:${SITE.contactEmail}` }] : []),
    ];

    return (
        <section aria-label="설정" className="mt-6 overflow-hidden rounded-[28px] border border-gray-100 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <ul className="divide-y divide-gray-100">
                {rows.map(({ key, label, icon: Icon, href }) => {
                    const content = (
                        <>
                            <Icon size={18} className="shrink-0 text-gray-400" aria-hidden="true" />
                            <span className="flex-1">{label}</span>
                            <ChevronRight size={18} className="shrink-0 text-gray-300" aria-hidden="true" />
                        </>
                    );
                    return (
                        <li key={key}>
                            {href.startsWith("mailto:") ? (
                                <a href={href} aria-label={label} className={rowClass}>
                                    {content}
                                </a>
                            ) : (
                                <Link href={href} aria-label={label} className={rowClass}>
                                    {content}
                                </Link>
                            )}
                        </li>
                    );
                })}
                <li className="flex min-h-[44px] items-center gap-3 px-5 py-3.5 text-sm">
                    <span className="flex-1 font-semibold text-[#1A1A1A]">앱 버전</span>
                    <span className="text-gray-400" aria-label={`앱 버전 ${APP_VERSION}`}>
                        {APP_VERSION}
                    </span>
                </li>
            </ul>
        </section>
    );
}

/**
 * 탈퇴 요청이 실패했을 때 보여줄 문장. Apple로 로그인한 계정은 서버가 Apple 인증 코드를 더 요구하는데
 * 아직 앱이 받아오지 않으므로(후속 작업) 탈퇴할 수 없다고 알린다.
 */
function deleteErrorMessage(err: unknown): string {
    if (err instanceof ApiError) {
        if (err.code === "invalid_input" && err.field === "appleAuthorizationCode") {
            return "Apple로 로그인한 계정의 탈퇴는 아직 앱에서 지원하지 않아요. 곧 지원할 예정이에요.";
        }
        return err.message;
    }
    return "계정을 삭제하지 못했어요. 다시 시도해주세요.";
}

// TODO(P2/P4): 닉네임 수정, 연간 목표, 데이터 내보내기 — docs/plan.md §3.1
export default function MyPage() {
    const router = useRouter();
    const { user, isInitialized, signOut, reauthenticate } = useAuth();
    const { openLoginModal } = useLoginModal();
    const [busy, setBusy] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const onDeleteAccount = async () => {
        if (deleting) return;
        setDeleting(true);
        try {
            try {
                await deleteAccount();
            } catch (err) {
                // 탈퇴는 최근 5분 안에 로그인한 토큰만 받는다. 다시 로그인한 뒤 한 번만 다시 요청한다.
                if (!(err instanceof ApiError && err.code === "reauth_required")) throw err;
                toast.info("보안을 위해 다시 로그인해주세요.");
                await reauthenticate();
                await deleteAccount();
            }
        } catch (err) {
            // 다시 로그인 창을 닫았다면 탈퇴를 그만둔 것이다. 오류로 보지 않는다.
            if (!isAuthCancelled(err)) toast.error(deleteErrorMessage(err));
            setDeleting(false);
            return;
        }
        // 서버가 탈퇴를 접수했다(7일 뒤 삭제). 로그아웃이 실패해도 홈으로 보낸다.
        try {
            await signOut();
        } catch {
            /* 탈퇴 접수와 무관하다 */
        }
        toast.success("계정 삭제를 요청했어요. 7일 뒤 계정과 모든 기록이 삭제돼요.");
        router.replace("/");
    };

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
                    <>
                        <EmptyState
                            icon={UserRound}
                            title="로그인이 필요해요"
                            description={"로그인하면 읽은 책을 기록하고\n독서 통계를 볼 수 있어요."}
                            actionLabel="로그인하기"
                            onAction={openLoginModal}
                        />
                        <KidsShortcutCard className="mt-6" />
                        <SettingsSection />
                    </>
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

                        <KidsShortcutCard className="mt-6" />

                        <SettingsSection />

                        <button
                            onClick={onSignOut}
                            disabled={busy}
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3.5 text-sm font-bold text-gray-500 hover:text-red-500 transition-colors disabled:opacity-50"
                        >
                            <LogOut size={18} />
                            {busy ? "로그아웃 중..." : "로그아웃"}
                        </button>

                        <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            className="mt-3 flex h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-gray-400 hover:text-[#DC2626] transition-colors"
                        >
                            <Trash2 size={16} />
                            계정 삭제
                        </button>
                        <ConfirmDialog
                            open={deleteOpen}
                            title="계정을 삭제할까요?"
                            description={"요청하면 7일 뒤 계정과 모든 독서 기록·서평이 영구적으로 삭제되며 되돌릴 수 없어요."}
                            confirmLabel="삭제하기"
                            destructive
                            busy={deleting}
                            onConfirm={onDeleteAccount}
                            onCancel={() => setDeleteOpen(false)}
                        />
                    </>
                )}
            </main>
        </>
    );
}
