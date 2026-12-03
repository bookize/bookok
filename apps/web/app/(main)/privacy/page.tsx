import { SITE } from "@shared/lib/site";

// TODO(P4): 개인정보처리방침 — 수집 항목(이메일·닉네임·독서 기록), 국외 이전(Firebase), 계정 삭제 절차 명시 후 게시. 스토어 심사 필수.
export default function PrivacyPage() {
    return (
        <main className="max-w-[640px] mx-auto px-5 py-12">
            <h1 className="text-2xl font-black mb-4">개인정보처리방침</h1>
            <p className="text-gray-500 text-sm leading-relaxed">
                {SITE.name} 개인정보처리방침은 서비스 출시 전에 이 페이지에 게시됩니다.
            </p>
        </main>
    );
}
