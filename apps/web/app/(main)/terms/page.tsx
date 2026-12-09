"use client";

import { ChevronLeft, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { SITE } from "@shared/lib/site";

// TODO(P4): 성인 서비스용 이용약관 — 법률 검토 후 본문 작성. 키즈 약관(아동·커뮤니티 조항 포함)은 사용하지 않는다.
const SECTIONS = [
    { title: "제1조 (목적)", todo: "이 약관의 목적 작성" },
    { title: "제2조 (정의)", todo: "서비스, 회원, 독서 기록 등 용어 정의 작성" },
    { title: "제3조 (서비스 제공)", todo: "제공 기능, 변경·중단 조건 작성" },
    { title: "제4조 (회원 탈퇴)", todo: "탈퇴 절차와 데이터 삭제 기준 작성" },
    { title: "제5조 (면책)", todo: "면책 범위 작성" },
    { title: "제6조 (분쟁 해결)", todo: "준거법, 관할 법원 작성" },
];

export default function TermsPage() {
    const router = useRouter();
    const businessRows = [
        { label: "상호", value: SITE.businessName },
        { label: "대표자", value: SITE.representative },
        { label: "문의", value: SITE.contactEmail },
    ].filter((row) => row.value);

    return (
        <>
            <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-gray-100 bg-white/90 px-2 pt-[env(safe-area-inset-top,0px)] backdrop-blur">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-gray-800 active:scale-95 transition-transform"
                    aria-label="뒤로가기"
                >
                    <ChevronLeft size={24} aria-hidden="true" />
                </button>
                <span className="text-base font-bold text-[#1A1A1A]">이용약관</span>
            </header>

            <main className="mx-auto max-w-[640px] px-5 py-8">
                <h1 className="mb-6 text-2xl font-black tracking-tight text-[#2E5A44]">이용약관</h1>

                <div
                    role="note"
                    className="mb-8 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold leading-relaxed text-amber-900"
                >
                    <Info size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <p>본 문서는 시행 전 초안이며 법무 검토 후 확정됩니다.</p>
                </div>

                {SECTIONS.map((section) => (
                    <section key={section.title} className="mb-8">
                        <h2 className="mb-2 text-lg font-bold text-[#1A1A1A]">{section.title}</h2>
                        <p className="rounded-xl bg-[#F9FAFB] px-4 py-3 text-sm text-gray-400">[TODO] {section.todo}</p>
                    </section>
                ))}

                {businessRows.length > 0 && (
                    <section className="mt-10 border-t border-gray-100 pt-6">
                        <h2 className="mb-3 text-sm font-bold text-gray-500">사업자 정보</h2>
                        <dl className="space-y-2 text-sm text-gray-500">
                            {businessRows.map((row) => (
                                <div key={row.label} className="flex gap-3">
                                    <dt className="w-16 shrink-0 font-semibold text-gray-400">{row.label}</dt>
                                    <dd className="min-w-0 break-all">{row.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                )}
            </main>
        </>
    );
}
