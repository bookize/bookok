import Constants from "expo-constants";

/**
 * 마이페이지·약관 화면 설정. 목업 단계이므로 값은 환경변수 또는 임시 기본값.
 * 사업자·연락처 같은 개인정보성 값은 코드에 직접 쓰지 않는다. 값이 없으면 화면에 표시하지 않는다.
 */
export const CONTACT_EMAIL: string = process.env.EXPO_PUBLIC_CONTACT_EMAIL ?? "";

/** 앱 버전. expo-constants 에서 읽고, 없으면 기본값 */
export const APP_VERSION: string = Constants.expoConfig?.version ?? "0.1.0";

/** 자매 서비스 북콕 키즈 (별도 앱·별도 로그인·별도 데이터). 이동 링크만 제공한다. */
export const KIDS_APP = {
  name: "북콕 키즈",
  // TODO: 스토어 주소(Android/iOS) 확정 후 플랫폼별 링크로 교체 (후속 작업)
  url: "https://www.bookok.kr",
} as const;
