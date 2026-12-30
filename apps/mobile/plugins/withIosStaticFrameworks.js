/**
 * iOS의 CocoaPods를 정적 프레임워크(`use_frameworks! :linkage => :static`)로 빌드하게 한다.
 *
 * @react-native-firebase 26.x는 Swift로 만든 Firebase 포드(FirebaseAuth 등)에 의존한다. 기본값(정적 라이브러리)으로는 `RNFBAuth`가
 * `<FirebaseAuth/FirebaseAuth-Swift.h>`를 찾지 못해 컴파일이 실패한다("'FirebaseAuth/FirebaseAuth-Swift.h' file not found").
 * 정적 프레임워크로 빌드하면 Swift 헤더가 프레임워크 모듈 안에 들어 있어 해결된다. `expo-build-properties`의
 * `ios.useFrameworks: "static"`과 같은 값을 Expo Podfile 템플릿이 읽는 `Podfile.properties.json`에 직접 쓴다(의존성을 늘리지 않으려고).
 * Firebase를 SPM이 아닌 CocoaPods로 받게 하는 `disableSPM` 옵션은 app.config.js에서 @react-native-firebase/app 플러그인에 준다
 * (SPM + 정적 링크는 RNFB가 지원하지 않는다).
 */
const { withPodfileProperties } = require("expo/config-plugins");

module.exports = function withIosStaticFrameworks(config) {
  return withPodfileProperties(config, (cfg) => {
    cfg.modResults["ios.useFrameworks"] = "static";
    return cfg;
  });
};
