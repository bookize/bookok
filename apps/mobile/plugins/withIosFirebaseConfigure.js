/**
 * iOS AppDelegate.swift의 시작 부분에 `FirebaseApp.configure()`를 넣는다.
 *
 * @react-native-firebase/app의 Expo 플러그인은 `factory.startReactNative(` 줄 위에 이 호출을 넣는다. 그런데 iOS 27 SDK용 Expo
 * 템플릿은 React Native 시작을 SceneDelegate로 옮겨 AppDelegate에는 그 줄이 없다. 그러면 플러그인이 아래 경고를 내고 호출을
 * 넣지 않아, 앱이 뜨자마자 "No Firebase App '[DEFAULT]' has been created" 오류가 난다.
 *   "Unable to determine correct Firebase insertion point in AppDelegate.swift. Skipping Firebase addition."
 * 그래서 `didFinishLaunchingWithOptions`의 첫 줄에 직접 넣는다. (import FirebaseCore는 RNFB 플러그인이 이미 넣는다.)
 */
const { withAppDelegate, WarningAggregator } = require("expo/config-plugins");

const CALL = "FirebaseApp.configure()";
// `didFinishLaunchingWithOptions ... ) -> Bool {` 바로 다음 줄. 서명이 여러 줄이어도 맞는다.
const DID_FINISH = /(didFinishLaunchingWithOptions[^{]*?\)\s*->\s*Bool\s*\{[ \t]*\r?\n)/;

module.exports = function withIosFirebaseConfigure(config) {
  return withAppDelegate(config, (cfg) => {
    const file = cfg.modResults;
    if (file.language !== "swift") {
      WarningAggregator.addWarningIOS("withIosFirebaseConfigure", "AppDelegate가 Swift가 아니라서 FirebaseApp.configure()를 넣지 못했다.");
      return cfg;
    }
    let contents = file.contents;
    if (!/^[ \t]*import\s+FirebaseCore[ \t]*$/m.test(contents)) {
      contents = contents.replace(/^([ \t]*(?:internal\s+)?import\s+Expo[ \t]*)$/m, "$1\nimport FirebaseCore");
    }
    if (!contents.includes(CALL)) {
      if (!DID_FINISH.test(contents)) {
        WarningAggregator.addWarningIOS("withIosFirebaseConfigure", "didFinishLaunchingWithOptions를 찾지 못해 FirebaseApp.configure()를 넣지 못했다.");
        return cfg;
      }
      contents = contents.replace(DID_FINISH, `$1    ${CALL}\n`);
    }
    file.contents = contents;
    return cfg;
  });
};
