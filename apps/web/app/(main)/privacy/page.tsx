"use client";

import { ChevronLeft, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { SITE } from "@shared/lib/site";

// TODO(P4): 개인정보처리방침 — 수집 항목(이메일·닉네임·독서 기록), 국외 이전(Firebase), 계정 삭제 절차 명시 후 본문 작성. 스토어 심사 필수.
const SECTIONS = [
    { title: "1. 수집하는 개인정보 항목", todo: "수집 항목(이메일, 닉네임, 독서 기록 등)과 수집 방법 작성" },
    { title: "2. 개인정보의 이용 목적", todo: "항목별 이용 목적 작성" },
    { title: "3. 개인정보의 보관 및 파기", todo: "보관 기간, 계정 삭제 시 파기 절차 작성" },
    {
        title: "4. 개인정보의 제3자 제공 및 처리위탁",
        todo: "제공·위탁 여부, 목적, 항목, 보관 기간 확인 후 작성",
        items: ["YES24 (도서 정보 제공)", "OpenAI (AI 사서 기능)", "Google Cloud / Firebase (인증 및 서버 운영, 국외 이전 포함)"],
    },
    { title: "5. 이용자의 권리와 행사 방법", todo: "열람, 정정, 삭제, 처리정지 요청 방법 작성" },
    { title: "6. 문의처", todo: "개인정보 보호 담당 연락처 작성" },
];

export default function PrivacyPage() {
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
                <span className="text-base font-bold text-[#1A1A1A]">개인정보처리방침</span>
            </header>

            <main className="mx-auto max-w-[640px] px-5 py-8">
                <h1 className="mb-6 text-2xl font-black tracking-tight text-[#2E5A44]">개인정보처리방침</h1>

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
                        {section.items && (
                            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-gray-500">
                                {section.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        )}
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
