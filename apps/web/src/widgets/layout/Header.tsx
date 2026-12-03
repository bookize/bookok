"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useAuth } from "@features/auth/AuthContext";
import { useLoginModal } from "@features/auth/LoginModalContext";
import { SITE } from "@shared/lib/site";

interface HeaderProps {
    /** 검색 화면에서 URL의 검색어를 입력창에 미리 채울 때 사용 */
    defaultQuery?: string;
}

export default function Header({ defaultQuery = "" }: HeaderProps) {
    const router = useRouter();
    const { user, isInitialized } = useAuth();
    const { openLoginModal } = useLoginModal();
    const [query, setQuery] = useState(defaultQuery);
    const [isSearchOpen, setIsSearchOpen] = useState(false);

    const onSearchSubmit = () => {
        const q = query.trim();
        if (!q) return;
        router.push(`/search?q=${encodeURIComponent(q)}`);
        setIsSearchOpen(false);
    };

    const searchInput = (autoFocus: boolean, className: string) => (
        <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
                type="search"
                enterKeyHint="search"
                placeholder="읽은 책을 검색해보세요"
                aria-label="도서 검색"
                className={className}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSearchSubmit()}
                autoFocus={autoFocus}
            />
        </div>
    );

    return (
        <header className="bg-white/95 backdrop-blur-md shadow-[0_1px_0_rgba(0,0,0,0.06)] sticky top-0 z-60 pt-[env(safe-area-inset-top,0px)]">
            <div className="max-w-[640px] mx-auto px-4 h-16 flex items-center justify-between gap-4">
                {/* Logo */}
                <button className="flex items-center gap-2 cursor-pointer" onClick={() => router.push("/")} aria-label="홈으로">
                    <div className="relative w-8 h-8 bg-white border border-gray-100 rounded-xl p-1.5 flex items-center justify-center shadow-sm">
                        <div className="relative w-full h-full">
                            <Image src="/images/logo_transparent_v2.png" alt="Book,ok Logo" fill className="object-contain" sizes="32px" />
                        </div>
                    </div>
                    <span className="text-[19px] font-extrabold text-[#101828] tracking-tight">{SITE.nameEn}</span>
                </button>

                {/* Right Actions */}
                <div className="flex items-center gap-2">
                    <button
                        className="p-2 text-gray-800"
                        onClick={() => setIsSearchOpen((v) => !v)}
                        aria-label={isSearchOpen ? "검색 닫기" : "검색 열기"}
                    >
                        {isSearchOpen ? <X size={24} /> : <Search size={24} />}
                    </button>

                    {!isInitialized ? (
                        <div className="h-[26px] w-[52px] rounded-full bg-gray-100 animate-pulse" aria-hidden />
                    ) : user ? (
                        <button
                            onClick={() => router.push("/mypage")}
                            className="bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/20 rounded-full px-3 py-1 text-[11px] font-black tracking-tight hover:bg-[#16A34A]/20 transition-colors"
                        >
                            프로필
                        </button>
                    ) : (
                        <button
                            onClick={openLoginModal}
                            className="bg-black text-white rounded-full px-3 py-1 text-[11px] font-black tracking-tight hover:bg-gray-800 transition-colors"
                        >
                            로그인
                        </button>
                    )}
                </div>
            </div>

            {isSearchOpen && (
                <div className="border-t border-gray-100 bg-white">
                    <div className="max-w-[640px] mx-auto p-4 animate-in slide-in-from-top-2">
                        {searchInput(
                            true,
                            "w-full bg-gray-50 rounded-xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-green-500 font-medium text-base",
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
