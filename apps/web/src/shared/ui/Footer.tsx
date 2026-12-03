import Link from "next/link";
import { SITE } from "@shared/lib/site";

const Footer = () => {
  return (
    <footer className="bg-gray-50 border-t border-gray-100 pt-16 pb-32 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
          <div>
            <Link href="/" className="inline-block">
              <h3 className="text-xl font-black text-[#2E5A44] mb-6 hover:opacity-80 transition-opacity">{SITE.nameEn}</h3>
            </Link>
            <p className="text-gray-400 text-sm leading-relaxed max-w-sm mb-6">
              읽은 책을 검색해 기록하고,<br />
              기간별·카테고리별 통계로 나의 독서를 돌아보세요.
            </p>
            <div className="flex gap-4">
              <Link href="/terms" className="text-gray-400 hover:text-[#2E5A44] text-xs font-bold transition-colors">이용약관</Link>
              <span className="text-gray-200 text-xs">|</span>
              <Link href="/privacy" className="text-[#2E5A44] hover:underline text-xs font-black transition-colors">개인정보처리방침</Link>
            </div>
          </div>

          <div className="text-left md:text-right">
            <h4 className="text-xs font-black text-gray-300 uppercase tracking-widest mb-6">서비스 안내</h4>
            <ul className="space-y-3">
              <li className="text-gray-400 text-xs leading-relaxed">
                <span className="font-bold text-gray-500">상호명:</span> {SITE.businessName}
                {SITE.representative && (
                  <>
                    <span className="mx-2">|</span>
                    <span className="font-bold text-gray-500">대표자:</span> {SITE.representative}
                  </>
                )}
              </li>
              <li className="text-gray-400 text-xs leading-relaxed">
                도서 정보 제공: 예스24 <span className="mx-1">|</span> 예스24 제휴(애드온) 링크로 구매 시 {SITE.name}이 수수료를 받을 수 있습니다.
              </li>
              {SITE.contactEmail && (
                <li className="text-gray-400 text-xs leading-relaxed">
                  <span className="font-bold text-gray-500">문의:</span> {SITE.contactEmail}
                </li>
              )}
              <li className="text-gray-400 text-xs leading-relaxed">
                © {new Date().getFullYear()} {SITE.name}. All rights reserved.
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-100">
          <p className="text-[10px] text-gray-300 leading-tight">
            AI 사서의 답변은 AI 모델이 생성하며 참고용입니다. 본 서비스는 대한민국 개인정보보호법을 준수합니다.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
