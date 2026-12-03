import { KeyboardResize, KeyboardStyle } from "@capacitor/keyboard";

// 네이티브 플랫폼 폴더(android/, ios/)는 Firebase 설정 파일을 받은 뒤 `npx cap add android|ios`로 생성한다.
// (google-services.json / GoogleService-Info.plist 가 있어야 Firebase 로그인이 동작하므로 그 전에는 만들지 않는다.)
const config = {
  appId: "com.bookok.reader",
  appName: "북콕",
  webDir: "out",
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: false,
      backgroundColor: "#FFFFFF",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
    },
    Keyboard: {
      resize: KeyboardResize.Body,
      style: KeyboardStyle.Light,
      resizeOnFullScreen: true,
    },
    FirebaseAuthentication: {
      // 네이티브 로그인 후 웹 SDK 세션도 함께 만들어 ID 토큰을 한 곳(Firebase JS SDK)에서 얻는다.
      skipNativeAuth: false,
      providers: ["google.com", "apple.com"],
    },
  },
  ios: {
    backForwardNavigationGestures: true,
  },
};

export default config;
