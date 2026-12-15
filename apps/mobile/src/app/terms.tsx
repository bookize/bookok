import LegalDocument from "@/features/mypage/LegalDocument";
import { TERMS_SECTIONS } from "@/features/mypage/legal-content";

export default function TermsScreen() {
  return <LegalDocument title="이용약관" sections={TERMS_SECTIONS} />;
}
