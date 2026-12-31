import Constants from "expo-constants";

/**
 * 마이페이지 화면 설정. 연락처 같은 값은 환경변수로 받는다. 값이 없으면 화면에 표시하지 않는다.
 */
export const CONTACT_EMAIL: string = process.env.EXPO_PUBLIC_CONTACT_EMAIL ?? "";

/** 앱 버전. expo-constants 에서 읽고, 없으면 기본값 */
export const APP_VERSION: string = Constants.expoConfig?.version ?? "0.1.0";
