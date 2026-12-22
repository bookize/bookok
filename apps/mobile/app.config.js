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

  if ((androidText || plistText) && !firebaseReady) {
    console.warn("[app.config] Firebase 설정 파일이 일부만 있거나 내용을 읽지 못했습니다. 로그인은 목업으로 동작합니다.");
  }
  if (!firebaseReady) return config;

  return {
    ...config,
    ios: { ...config.ios, googleServicesFile: IOS_FILE },
    android: { ...config.android, googleServicesFile: ANDROID_FILE },
    plugins: [
      ...(config.plugins ?? []),
      "@react-native-firebase/app",
      "@react-native-firebase/auth",
      ["@react-native-google-signin/google-signin", { iosUrlScheme: urlScheme }],
      "expo-apple-authentication",
    ],
    extra: { ...config.extra, firebaseReady: true, googleWebClientId: webClientId },
  };
};
