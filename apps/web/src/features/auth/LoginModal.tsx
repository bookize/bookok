"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { toast } from "sonner";
import { isAuthCancelled, useAuth } from "./AuthContext";

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
    const { signInWithGoogle, signInWithApple, isConfigured } = useAuth();
    const [busy, setBusy] = useState<"google" | "apple" | null>(null);

    if (!isOpen) return null;

    const run = async (provider: "google" | "apple") => {
        if (busy) return;
        if (!isConfigured) {
            toast.info("로그인 기능을 준비 중이에요. 조금만 기다려주세요.");
            return;
        }
        setBusy(provider);
        try {
            await (provider === "google" ? signInWithGoogle() : signInWithApple());
            onClose();
        } catch (err) {
            if (!isAuthCancelled(err)) {
                console.error(`[${provider} login]`, err);
                toast.error("로그인에 실패했어요. 잠시 후 다시 시도해주세요.");
            }
        } finally {
            setBusy(null);
        }
    };

    return (
        <div
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-label="로그인"
        >
            <div className="bg-white rounded-4xl w-full max-w-sm mx-4 p-8 shadow-2xl relative animate-in zoom-in-95 duration-300">
                <button onClick={onClose} aria-label="닫기" className="absolute top-5 right-5 text-gray-400 hover:text-gray-900 transition-colors">
                    <X size={24} />
                </button>

                <div className="flex flex-col items-center text-center mt-4 mb-7">
                    <div className="relative w-14 h-14 bg-white border border-gray-100 rounded-2xl p-2.5 flex items-center justify-center shadow-md mb-4">
                        <div className="relative w-full h-full">
                            <Image src="/images/logo_transparent_v2.png" alt="Book,ok Logo" fill className="object-contain" sizes="56px" priority />
                        </div>
                    </div>
                    <h2 className="text-2xl font-black text-[#1e2939] mb-2 tracking-tight">로그인/회원가입</h2>
                    <p className="text-[#1e2939]/70 text-sm font-medium leading-relaxed break-keep">
                        북콕(Book,ok)에서 읽은 책을 기록하고<br />나의 독서를 돌아보세요.
                    </p>
                </div>

                <div className="flex flex-col gap-3">
                    <button
                        onClick={() => run("google")}
                        disabled={busy !== null}
                        className="flex items-center w-full bg-white border border-gray-300 rounded-xl p-3 hover:bg-gray-50 active:scale-[0.99] transition-all shadow-sm relative disabled:opacity-60"
                    >
                        <div className="absolute left-4">
                            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden>
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                        </div>
                        <span className="flex-1 text-[#1e2939] font-bold text-[15px]">{busy === "google" ? "로그인 중..." : "구글 계정으로 계속하기"}</span>
                    </button>

                    <button
                        onClick={() => run("apple")}
                        disabled={busy !== null}
                        className="flex items-center w-full bg-black rounded-xl p-3 hover:bg-black/90 active:scale-[0.99] transition-all shadow-sm relative disabled:opacity-60"
                    >
                        <div className="absolute left-4">
                            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                                <path d="M17.05 20.28c-.96.95-2.12 1.72-3.48 1.72-1.33 0-1.85-.83-3.47-.83-1.64 0-2.22.81-3.46.83-1.34.02-2.61-.85-3.6-2.16C1.02 17.26.11 13.91.95 10.7c.41-1.57 1.39-2.88 2.76-3.71 1.1-.67 2.37-1.07 3.59-1.07.82 0 1.9.3 2.6.59.5.21 1.05.44 1.54.44.43 0 .93-.2 1.4-.41.87-.39 2.06-.82 3.19-.82 1.48 0 2.87.5 3.86 1.44-.06.05-2.65 1.53-2.62 4.67.03 3.73 3.09 4.97 3.12 4.98-.02.05-.49 1.67-1.35 2.53zM13.2 2.76c.72-.88 1.2-2.11 1.07-3.32-1.04.04-2.3.69-3.04 1.56-.67.76-1.25 1.98-1.12 3.17 1.15.09 2.33-.53 3.09-1.41z" />
                            </svg>
                        </div>
                        <span className="flex-1 text-white font-bold text-[15px]">{busy === "apple" ? "로그인 중..." : "Apple로 계속하기"}</span>
                    </button>
                </div>

                <p className="text-center text-[10px] text-gray-400 font-medium mt-6 leading-relaxed">
                    진행하시면 북콕(Book,ok)의<br />
                    <Link href="/terms" onClick={onClose} className="underline underline-offset-2 hover:text-gray-600 transition-colors">이용약관</Link> 및{" "}
                    <Link href="/privacy" onClick={onClose} className="underline underline-offset-2 hover:text-gray-600 transition-colors">개인정보처리방침</Link>에 동의하게 됩니다.
                </p>
            </div>
        </div>
    );
}
