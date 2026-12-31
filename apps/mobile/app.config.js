/**
 * Expo 설정. 기본값은 app.json이고, 여기서는 Firebase 로그인 관련 설정만 "설정 파일이 있을 때"에 더한다.
 *
 * Firebase 설정 파일(google-services.json, GoogleService-Info.plist)은 저장소에 올리지 않는다(.gitignore).
 *  - 로컬: apps/mobile/ 아래에 둔다.
 *  - EAS 빌드: EAS 파일 환경변수 GOOGLE_SERVICES_JSON, GOOGLE_SERVICE_INFO_PLIST(값으로 파일 경로가 들어온다)로 넣는다.
 *    이름은 EAS 프로젝트(production·preview·development)에 이미 등록된 것과 같아야 한다(bookok#28).
 * 파일이 없으면 Firebase 플러그인을 넣지 않는다. 플러그인은 파일 경로가 없으면 prebuild를 실패시키기 때문이다.
 * 이때 앱은 목업 로그인으로 동작한다(src/shared/auth).
 */
const fs = require("fs");
const path = require("path");

const ANDROID_FILE = process.env.GOOGLE_SERVICES_JSON || "./google-services.json";
const IOS_FILE = process.env.GOOGLE_SERVICE_INFO_PLIST || "./GoogleService-Info.plist";
const PACKAGE = "com.bookok.reader";

/**
 * 카카오 네이티브 앱 키. 앱에 들어가는 값이라 비밀은 아니지만 저장소에는 두지 않고 EAS 환경변수로 받는다.
 * 북콕 키즈·웹과 **같은 카카오 앱**의 키여야 한다. Firebase `oidc.kakao`가 네이티브 앱 키 하나만 받고, 앱이 다르면
 * 같은 사람의 카카오 회원번호가 달라져 키즈 회원과 이어지지 않는다(bookok-api docs/design.md "인증").
 */
const KAKAO_NATIVE_APP_KEY = (process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY ?? "").trim();

function read(file) {
  try {
    return fs.readFileSync(path.resolve(__dirname, file), "utf8");
  } catch {
    return null;
  }
}

/** google-services.json에서 이 앱의 웹 클라이언트 ID(Google 로그인의 ID 토큰 발급용)를 꺼낸다. */
function googleWebClientId(androidText) {
  try {
    const client = JSON.parse(androidText).client.find((c) => c.client_info?.android_client_info?.package_name === PACKAGE);
    return client?.oauth_client?.find((o) => o.client_type === 3)?.client_id ?? null;
  } catch {
    return null;
  }
}

/** GoogleService-Info.plist의 REVERSED_CLIENT_ID(iOS Google 로그인 URL 스킴) */
function reversedClientId(plistText) {
  const match = plistText && plistText.match(/<key>REVERSED_CLIENT_ID<\/key>\s*<string>([^<]+)<\/string>/);
  return match ? match[1] : null;
}

module.exports = ({ config }) => {
  const androidText = read(ANDROID_FILE);
  const plistText = read(IOS_FILE);
  const webClientId = androidText ? googleWebClientId(androidText) : null;
  const urlScheme = reversedClientId(plistText);
  const firebaseReady = Boolean(androidText && plistText && webClientId && urlScheme);

  // EAS의 스토어용 빌드(production·preview)에서 설정이 빠진 채 만들어지면 로그인이 안 되는 앱이나 샘플 데이터만 보이는 앱이
  // 그대로 배포된다. 빌드를 멈춰 알린다. EAS_BUILD는 EAS 빌드 서버에서만 "true"라서 로컬 개발과 `eas build` 명령을 실행하는
  // 내 컴퓨터(설정 파일이 없을 수 있다)에서는 막지 않는다.
  const easStoreBuild = process.env.EAS_BUILD === "true" && ["production", "preview"].includes(process.env.EAS_BUILD_PROFILE ?? "");
  if (easStoreBuild && !firebaseReady) {
    throw new Error(
      "[app.config] Firebase 설정 파일을 읽지 못했습니다. 이 빌드 프로필에 EAS 파일 환경변수 GOOGLE_SERVICES_JSON과 GOOGLE_SERVICE_INFO_PLIST가 등록돼 있는지 확인하세요.",
    );
  }
  if (easStoreBuild && !process.env.EXPO_PUBLIC_BOOKOK_API_URL) {
    throw new Error("[app.config] EXPO_PUBLIC_BOOKOK_API_URL이 없습니다. 스토어 빌드는 운영 서버 주소(https://api.bookok.kr)가 들어가야 합니다.");
  }
  if (easStoreBuild && !KAKAO_NATIVE_APP_KEY) {
    throw new Error(
      "[app.config] EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY가 없습니다. 스토어 빌드에는 카카오 로그인용 네이티브 앱 키(북콕 키즈와 같은 카카오 앱)가 들어가야 합니다.",
    );
  }

  if ((androidText || plistText) && !firebaseReady) {
    console.warn("[app.config] Firebase 설정 파일이 일부만 있거나 내용을 읽지 못했습니다. 개발 빌드의 로그인은 목업으로 동작합니다.");
  }
  if (!firebaseReady) return config;

  // 카카오 로그인은 Firebase 로그인 위에서 동작하므로 Firebase 설정이 있고 키도 있을 때만 켠다. 키가 없는 개발 빌드에서는 버튼이 안 나온다.
  const kakaoReady = KAKAO_NATIVE_APP_KEY.length > 0;
  if (!kakaoReady) {
    console.warn("[app.config] EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY가 없어 카카오 로그인 없이 빌드합니다.");
  }

  return {
    ...config,
    ios: { ...config.ios, googleServicesFile: IOS_FILE },
    android: { ...config.android, googleServicesFile: ANDROID_FILE },
    plugins: [
      ...(config.plugins ?? []),
      // iOS: RNFB 26.x는 기본으로 Firebase를 SPM으로 받는데 정적 링크와 함께 쓸 수 없어 CocoaPods로 받게 한다(disableSPM).
      ["@react-native-firebase/app", { ios: { disableSPM: true } }],
      "@react-native-firebase/auth",
      // iOS: Swift 포드(FirebaseAuth 등)의 헤더가 잡히도록 CocoaPods를 정적 프레임워크로 빌드한다(plugins/withIosStaticFrameworks.js).
      "./plugins/withIosStaticFrameworks",
      // iOS: iOS 27용 Expo 템플릿은 AppDelegate에 RNFB 플러그인이 찾는 삽입 위치가 없어 FirebaseApp.configure()를 직접 넣는다.
      "./plugins/withIosFirebaseConfigure",
      ["@react-native-google-signin/google-signin", { iosUrlScheme: urlScheme }],
      "expo-apple-authentication",
      ...(kakaoReady
        ? [
            // 카카오 SDK 초기화에 쓰는 네이티브 앱 키와 로그인 결과를 받는 화면(Android)·URL 처리(iOS).
            ["@react-native-kakao/core", { nativeAppKey: KAKAO_NATIVE_APP_KEY, android: { authCodeHandlerActivity: true }, ios: { handleKakaoOpenUrl: true } }],
            // Android: 카카오 SDK는 자체 Maven 저장소에서 받는다. iOS 설정은 위 withIosStaticFrameworks가 맡는다.
            ["expo-build-properties", { android: { extraMavenRepos: ["https://devrepo.kakao.com/nexus/content/groups/public/"] } }],
          ]
        : []),
    ],
    extra: {
      ...config.extra,
      firebaseReady: true,
      googleWebClientId: webClientId,
      kakaoReady,
      kakaoNativeAppKey: kakaoReady ? KAKAO_NATIVE_APP_KEY : undefined,
    },
  };
};
