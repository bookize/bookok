import { getApps, initializeApp } from "firebase/app";

/**
 * Firebase 웹 앱 설정. 이 값들은 공개되어도 되는 식별자다(보안은 서버의 ID 토큰 검증이 담당).
 * 설정이 없으면(GCP 프로젝트 준비 전) 로그인만 비활성화되고 나머지 화면은 그대로 동작한다.
 */
const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId);

/**
 * @capacitor-firebase/authentication 의 웹 구현은 기본 Firebase 앱을 사용하므로,
 * 플러그인을 호출하기 전에 한 번 초기화해 둔다. (여러 번 호출해도 안전)
 */
export function initFirebase(): boolean {
    if (!isFirebaseConfigured) return false;
    if (getApps().length === 0) initializeApp(config);
    return true;
}
