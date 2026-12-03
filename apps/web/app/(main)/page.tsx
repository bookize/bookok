"use client";

import { useRouter } from "next/navigation";
import { BookMarked } from "lucide-react";
import { useAuth } from "@features/auth/AuthContext";
import Header from "@widgets/layout/Header";
import BookShelf from "@widgets/home/BookShelf";
import { SITE } from "@shared/lib/site";

export default function HomePage() {
    const router = useRouter();
    const { user } = useAuth();
    const name = user?.displayName?.split(" ")[0];

    return (
        <>
            <Header />
            <main className="max-w-[640px] mx-auto pb-10">
                <section className="px-5 pt-6">
                    <div className="rounded-[32px] border border-emerald-100 bg-emerald-50/60 p-6">
                        <p className="text-[13px] font-bold text-[#2E5A44]">{name ? `${name}님, 안녕하세요` : "안녕하세요"}</p>
                        <h1 className="mt-1 text-[24px] font-black leading-tight tracking-tight text-[#2E5A44] break-keep">
                            {SITE.tagline}
                        </h1>
                        <button
                            type="button"
                            onClick={() => router.push("/records")}
                            className="mt-5 inline-flex h-12 items-center gap-2 rounded-2xl bg-[#16A34A] px-6 text-[15px] font-bold text-white shadow-lg shadow-green-100 active:scale-95 transition-transform"
                        >
                            <BookMarked size={18} />
                            책 기록하기
                        </button>
                    </div>
                </section>

                <BookShelf title="지금 많이 읽는 책" kind="bestseller" />
                <BookShelf title="새로 나온 책" kind="new" />
            </main>
        </>
    );
}
