"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";

const EFFECTIVE_DATE = "2026년 12월 13일";

export default function TermsPage() {
    const router = useRouter();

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
                <span className="text-base font-bold text-[#1A1A1A]">서비스 이용약관</span>
            </header>

            <main className="mx-auto max-w-[680px] px-5 py-8 text-[#1A1A1A]">
                <h1 className="mb-2 text-2xl font-black tracking-tight text-[#2E5A44]">서비스 이용약관</h1>
                <p className="mb-8 text-sm text-gray-500">시행일자: {EFFECTIVE_DATE}</p>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제1조 (목적)</h2>
                    <p className="text-sm leading-relaxed text-gray-700">
                        본 약관은 &apos;북콕&apos;(이하 &apos;회사&apos;)이 제공하는 독서 기록, 통계 및 AI 도서 추천 서비스(이하 &apos;서비스&apos;)의 이용과 관련하여 회사와 회원 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.
                    </p>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제2조 (용어의 정의)</h2>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                        <li>&apos;회원&apos;이라 함은 소셜 계정 연동을 통해 서비스에 가입하여 본 약관에 동의한 이용자를 말합니다.</li>
                        <li>&apos;독서 기록&apos;이라 함은 회원이 서비스에 저장한 도서 정보, 읽은 날짜, 평점, 서평 등의 데이터를 말합니다.</li>
                        <li>&apos;AI 추천 결과&apos;라 함은 인공지능 기술을 활용하여 사용자의 요청이나 독서 데이터를 바탕으로 생성된 추천 및 분석 결과를 말합니다.</li>
                    </ul>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제3조 (이용계약 체결)</h2>
                    <p className="text-sm leading-relaxed text-gray-700">
                        이용계약은 회원이 본 약관 및 개인정보 처리방침에 동의하고, 구글 또는 애플 등 소셜 로그인 계정을 통한 가입 신청에 대하여 회사가 승낙함으로써 체결됩니다.
                    </p>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제4조 (서비스의 내용 및 외부 API 활용)</h2>
                    <p className="mb-3 text-sm leading-relaxed text-gray-700">
                        회사는 회원에게 다음과 같은 서비스를 제공합니다.
                    </p>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                        <li>도서 검색 및 상세 정보 조회 (YES24 API 활용, 도서 정보 제공: 예스24)</li>
                        <li>독서 기록 저장, 서재 관리 및 연·월·카테고리별 독서 통계 제공</li>
                        <li>맞춤형 도서 추천 및 AI 사서 기능 제공 (OpenAI, Gemini API 활용)</li>
                    </ul>
                    <p className="mt-3 text-xs leading-relaxed text-gray-500">
                        ※ AI 추천 및 분석 결과는 알고리즘에 따라 생성되며, 정보 참고용으로만 제공됩니다.
                    </p>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제4조의2 (외부 쇼핑몰 연결 및 제휴 링크 안내)</h2>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                        <li>서비스는 도서 상세 화면 등에서 예스24(예스이십사(주))의 해당 도서 상품 상세페이지로 연결되는 링크를 제공합니다.</li>
                        <li>해당 링크는 예스24 애드온 제휴 링크로, 회원이 링크를 통해 예스24에서 주문하는 경우 회사가 예스24로부터 일정 수수료를 지급받을 수 있습니다.</li>
                        <li>구매 및 결제는 예스24의 서비스 이용약관과 정책에 따라 예스24에서 이루어지며, 상품 정보·가격·재고·배송·교환·환불 등에 관한 책임은 예스24에 있습니다. 회사는 회원의 주문·결제 정보를 수집하거나 보관하지 않습니다.</li>
                    </ul>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제5조 (회원의 의무)</h2>
                    <p className="mb-3 text-sm leading-relaxed text-gray-700">
                        회원은 서비스 이용 시 다음 행위를 하여서는 안 됩니다.
                    </p>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                        <li>타인의 소셜 계정 정보를 도용하는 행위</li>
                        <li>회사가 제공하는 정보를 무단으로 복제, 배포 또는 상업적으로 이용하는 행위</li>
                        <li>자동화된 수단 등을 이용해 서비스 운영을 방해하거나 회사의 명예를 손상시키는 행위</li>
                    </ul>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제6조 (회원 탈퇴 및 데이터 삭제)</h2>
                    <p className="text-sm leading-relaxed text-gray-700">
                        회원은 언제든지 앱 내 계정 삭제 기능 또는 이메일 요청을 통해 이용계약을 해지(회원 탈퇴)할 수 있습니다. 탈퇴 요청 후 7일간의 유예 기간 동안은 계정을 복구할 수 있으며, 유예 기간이 경과하면 관련 법령에 따라 보존해야 하는 정보를 제외하고 회원의 개인정보 및 독서 기록은 영구 삭제됩니다.
                    </p>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제7조 (면책조항)</h2>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                        <li>회사는 천재지변, 기간통신사업자의 서비스 중단 등 불가항력으로 인하여 서비스를 제공할 수 없는 경우에는 책임을 지지 않습니다.</li>
                        <li>회사는 외부 API(YES24, OpenAI, Gemini)의 오류나 일시적 중단으로 인한 결과에 대해 책임을 지지 않습니다.</li>
                        <li>회원은 AI가 생성한 추천·분석 결과를 참고 자료로 활용하며, 이에 기반한 판단의 책임은 회원 본인에게 있습니다.</li>
                    </ul>
                </section>

                <section className="mb-8">
                    <h2 className="mb-2 text-lg font-bold">제8조 (준거법 및 재판관할)</h2>
                    <p className="text-sm leading-relaxed text-gray-700">
                        본 약관의 해석 및 회사와 회원 간의 분쟁에 대해서는 대한민국 법령을 준거법으로 하며, 관할 법원은 민사소송법에 따릅니다.
                    </p>
                </section>

                <section className="mb-4">
                    <h2 className="mb-2 text-lg font-bold">제9조 (문의처)</h2>
                    <div className="rounded-xl bg-[#F9FAFB] p-4 text-sm leading-relaxed text-gray-700">
                        <ul className="space-y-1">
                            <li>상호명: 북콕</li>
                            <li>대표자: 이승준</li>
                            <li>
                                이메일:{" "}
                                <a href="mailto:axw0208@gmail.com" className="font-semibold text-[#2E5A44] underline underline-offset-2">
                                    axw0208@gmail.com
                                </a>
                            </li>
                        </ul>
                    </div>
                </section>
            </main>
        </>
    );
}
