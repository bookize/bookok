# 모바일 앱 릴리스 절차 (EAS)

`apps/mobile`(북콕 성인 앱, `com.bookok.reader`)을 EAS로 빌드하고 TestFlight·Play에 올리는 절차다. 빌드 설정은 `apps/mobile/eas.json`, 앱 식별 정보는 `apps/mobile/app.json`, Firebase 설정 주입은 `apps/mobile/app.config.js`에 있다. 명령은 모두 `apps/mobile`에서 실행한다(`npx eas-cli …`).

## 빌드 프로필

| 프로필 | 용도 | 배포 | 비고 |
|---|---|---|---|
| `development` | 디버그 빌드(Metro에 붙어 개발·디버깅) | 내부 | Android는 디버그 APK, iOS는 시뮬레이터용. **`expo-dev-client`는 쓰지 않는다**(패키지가 없고, 지금 팀이 쓰는 `expo run:*` 디버그 빌드와 같다). 실기기에서 Metro에 붙는 개발 클라이언트가 필요해지면 `npx expo install expo-dev-client`와 `developmentClient: true`를 함께 도입한다 |
| `preview` | 출시 전 내부 확인(릴리스 모드) | 내부 | Android는 APK(링크로 바로 설치). iOS는 등록된 기기에만 설치된다 |
| `production` | 스토어 제출용 | 스토어 | 빌드 번호 자동 증가 |

- 세 프로필 모두 서버 주소(`https://api.bookok.kr`)와 AI 사서 실호출(`EXPO_PUBLIC_LIBRARIAN_API=live`)이 `eas.json`의 `env`에 있다. 비밀값이 아니라 저장소에 둔다.
- 각 프로필은 같은 이름의 **EAS 환경**(`development`·`preview`·`production`)을 쓴다. Firebase 설정 파일 같은 비밀은 이 환경의 변수로만 둔다(저장소에 올리지 않는다 — `.gitignore`).
- 앱 버전(`version`)은 `app.json`에서 사람이 올리고, 빌드 번호(iOS `buildNumber`, Android `versionCode`)는 EAS가 관리한다(`appVersionSource: remote`).

## 한 번만 해 두는 일 (계정 권한이 있는 사람)

1. **EAS 프로젝트 연결** — `npx eas-cli login` 후 `npx eas-cli init`(이미 프로젝트가 있으면 `--id <프로젝트 ID>`). `app.json`에 `owner`와 `extra.eas.projectId`가 들어가는데 **커밋해야 다음 사람이 같은 프로젝트에 빌드한다.** 지금 저장소에는 이 두 값이 없다.
2. **Firebase 설정 파일을 EAS 환경에 등록**(환경 3개 모두; 파일 환경변수의 이름은 `app.config.js`가 읽는 것과 같아야 한다)

   ```bash
   npx eas-cli env:set --environment production --environment preview --environment development \
     --name GOOGLE_SERVICES_JSON --type file --visibility secret --value ./google-services.json
   npx eas-cli env:set --environment production --environment preview --environment development \
     --name GOOGLE_SERVICE_INFO_PLIST --type file --visibility secret --value ./GoogleService-Info.plist
   npx eas-cli env:list production   # 등록 확인(이름만 본다)
   ```
3. **Apple**: Apple Developer에서 App ID `com.bookok.reader`에 *Sign in with Apple*을 켠다. App Store Connect에 앱 레코드가 있어야 하며 그 앱 ID가 `eas.json`의 `submit.production.ios.ascAppId`다. 서명 인증서·프로비저닝은 첫 빌드 때 `eas build`가 Apple 계정으로 로그인해 만든다(`npx eas-cli credentials`로 확인).
4. **Google**: Play 앱 서명 키와 업로드 키의 SHA-1을 Firebase 콘솔의 Android 앱(`com.bookok.reader`)에 등록해야 스토어에서 받은 앱에서 Google 로그인이 된다. Android 제출(`eas submit -p android`)은 Play 서비스 계정 키가 필요해 아직 설정하지 않았다 — 첫 업로드는 Play Console에서 직접 올린다.
5. **카카오**: 북콕 키즈·웹과 **같은 카카오 앱**을 쓴다. Firebase `oidc.kakao`가 네이티브 앱 키 하나만 받고, 앱이 다르면 같은 사람의 카카오 회원번호가 달라진다(bookok-api `docs/design.md` "인증"). 이 앱의 `com.bookok.reader`를 그 카카오 앱에 추가로 등록한다.
   - 카카오 개발자 콘솔의 **플랫폼**에 Android 패키지 `com.bookok.reader`와 키 해시(개발용 디버그 키, EAS 업로드 키, Play 앱 서명 키), iOS 번들 ID `com.bookok.reader`를 등록한다. 등록하지 않으면 카카오 로그인 창에서 오류가 난다.
   - **OpenID Connect**를 켠다(북콕 키즈가 이미 쓰고 있다). 꺼져 있으면 로그인은 되어도 ID 토큰이 없어 앱이 "카카오 ID 토큰을 받지 못했어요"라고 한다.
   - 네이티브 앱 키를 EAS 환경변수로 등록한다. 앱에 들어가는 값이라 비밀은 아니지만 저장소에는 두지 않는다.

     ```bash
     npx eas-cli env:set --environment production --environment preview --environment development \
       --name EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY --value <네이티브 앱 키> --visibility plaintext
     ```
   - 로컬 개발 빌드는 같은 이름의 환경변수를 셸에 두고 `npx expo run:*`을 실행한다. 없으면 카카오 방식이 꺼진 채 빌드되고 로그인 화면에 카카오 버튼이 나오지 않는다.

## 빌드와 제출

```bash
# iOS: 스토어용 빌드 → TestFlight
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --profile production --latest        # 비대화형은 --non-interactive 추가

# Android: 내부 확인용 APK, 스토어용 AAB
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform android --profile production
```

`preview`·`production` 빌드는 **설정이 빠지면 빌드가 멈춘다**(`app.config.js`). Firebase 설정 파일을 읽지 못하거나 `EXPO_PUBLIC_BOOKOK_API_URL`·`EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY`가 없으면 "로그인이 안 되는 앱·샘플 데이터만 보이는 앱·카카오 로그인이 빠진 앱"이 배포되는 일을 막으려는 것이다. 이 오류가 나면 위 2번(Firebase)·5번(카카오)의 환경변수가 그 프로필의 환경에 등록됐는지 본다.

## 릴리스 전 확인 (QA 체크리스트)

- [ ] 릴리스 빌드에서 로그인 모달에 **개발용 이메일 입력칸이 없고** 화면 아래 **경고 배너(LogBox)가 없다**(`__DEV__` 전용)
- [ ] Android 실기기에서 Google 로그인 (Play 앱 서명 키 반영 뒤)
- [ ] iOS 실기기·TestFlight에서 Apple 로그인과 Google 로그인
- [ ] Android·iOS 실기기에서 카카오 로그인(카카오톡이 설치된 기기와 없는 기기 둘 다), 로그아웃 뒤 다시 로그인했을 때 계정 선택이 되는지
- [ ] 카카오 회원의 계정 삭제: 카카오로 다시 확인한 뒤 탈퇴되고, 이후 같은 계정으로 로그인하면 복구 안내가 뜨는지
- [ ] 계정 삭제(MY → 계정 삭제): Apple 회원은 Apple 재인증 후 탈퇴되는지, 이후 같은 계정으로 로그인하면 복구 안내가 뜨는지(#32)
- [ ] 첫 로그인에서 약관 동의 화면이 뜨고, 동의 후 다시 뜨지 않는지(#33)
- [ ] 서재 30건 이상에서 "더 보기" 페이징, 연·월·분야 필터, 3권 이상 통계 차트, 서평 저장, 429(호출 제한) 안내
- [ ] 앱 버전(`app.json`의 `version`)을 올렸는지, 스토어 스크린샷·설명이 준비됐는지
