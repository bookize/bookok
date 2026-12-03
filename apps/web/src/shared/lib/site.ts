/**
 * 서비스 공통 정보. 사업자·연락처처럼 개인정보에 해당하는 값은 코드에 직접 쓰지 않고
 * 빌드 시 환경변수(NEXT_PUBLIC_*)로 주입한다. 값이 없으면 화면에 표시하지 않는다.
 */
export const SITE = {
    name: "북콕",
    nameEn: "Book,ok",
    tagline: "읽은 책을 기록하고, 나의 독서를 돌아보세요",
    businessName: "북콕",
    representative: process.env.NEXT_PUBLIC_BUSINESS_REPRESENTATIVE ?? "",
    contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
} as const;
