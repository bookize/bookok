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

/**
 * 자매 서비스 "북콕 키즈" (별도 앱·별도 로그인·별도 데이터). 북콕 앱에서는 이동 링크만 제공하고
 * 자녀 정보나 키즈 서비스의 데이터는 가져오지 않는다. (docs/service-guide.md 참고)
 * iOS 스토어 주소는 기본값이 있고, 바뀌면 NEXT_PUBLIC_KIDS_IOS_URL 로 덮어쓴다.
 */
export const KIDS_APP = {
    name: "북콕 키즈",
    androidUrl: "https://play.google.com/store/apps/details?id=com.bookok.kr",
    iosUrl: process.env.NEXT_PUBLIC_KIDS_IOS_URL || "https://apps.apple.com/kr/app/%EB%B6%81%EC%BD%95-book-ok/id6793458143",
    webUrl: "https://www.bookok.kr",
} as const;
