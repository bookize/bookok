/**
 * 로그인 설정. `app.config.js`가 Firebase 설정 파일(google-services.json, GoogleService-Info.plist)을
 * 찾았을 때만 `extra.firebaseReady`를 true로 만든다. 파일이 없는 환경(다른 개발자, CI)에서는 false라
 * 네이티브 Firebase 모듈을 불러오지 않고 목업 로그인으로 동작한다.
 */
import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as {
  firebaseReady?: boolean;
  googleWebClientId?: string;
  kakaoReady?: boolean;
  kakaoNativeAppKey?: string;
};

export const FIREBASE_READY = extra.firebaseReady === true;

/** 카카오 로그인을 쓸 수 있는 빌드인지. `app.config.js`가 네이티브 앱 키를 받았을 때만 true다. */
export const KAKAO_READY = extra.kakaoReady === true && Boolean(extra.kakaoNativeAppKey);

/** 카카오 SDK 초기화에 쓰는 네이티브 앱 키. `KAKAO_READY`가 아니면 빈 문자열이다. */
export const KAKAO_NATIVE_APP_KEY = extra.kakaoNativeAppKey ?? "";

/** Google 로그인에서 ID 토큰을 받기 위한 웹 클라이언트 ID(google-services.json의 client_type 3) */
export const GOOGLE_WEB_CLIENT_ID = extra.googleWebClientId ?? "";
