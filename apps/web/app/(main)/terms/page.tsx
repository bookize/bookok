import { SITE } from "@shared/lib/site";

// TODO(P4): 성인 서비스용 이용약관 — 법률 검토 후 작성. 키즈 약관(아동·커뮤니티 조항 포함)은 사용하지 않는다.
export default function TermsPage() {
    return (
        <main className="max-w-[640px] mx-auto px-5 py-12">
            <h1 className="text-2xl font-black mb-4">이용약관</h1>
            <p className="text-gray-500 text-sm leading-relaxed">
                {SITE.name} 이용약관은 서비스 출시 전에 이 페이지에 게시됩니다.
            </p>
        </main>
    );
}
