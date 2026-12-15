import LegalDocument from "@/features/mypage/LegalDocument";
import { PRIVACY_SECTIONS } from "@/features/mypage/legal-content";

export default function PrivacyScreen() {
  return <LegalDocument title="개인정보처리방침" sections={PRIVACY_SECTIONS} />;
}
