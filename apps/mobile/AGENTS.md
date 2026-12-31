This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npm run check:api           # bookok.ts의 호출 경로·메서드가 서버 openapi.json에 있는지 확인(운영 서버 기준, 네트워크 필요)
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## 북콕 앱 규칙

- **범위**: 현재는 화면·흐름만 있는 클릭 가능한 **목업**이다. 서버·Firebase·네트워크 호출 금지(목 데이터는 `src/shared/mock`). 목을 실제 API로 교체하기 전까지 유지한다. 키즈 앱(`bookok_kids`)은 참고만 하고 수정하지 않는다.
- **디렉터리**: `src/app`(라우트만) → `src/widgets` → `src/features` → `src/shared/{ui,lib,mock}`. 의존 방향은 단방향, 경로 별칭 `@/` = `src/`.
- **스타일**: NativeWind(Tailwind 3) className. 토큰은 `tailwind.config.js`. 키즈/웹 화면과 동일한 룩(간격·색·라운드·카피 톤)을 유지한다.
- **금지**: `android/`, `ios/` 직접 생성·수정 금지. 의존성은 반드시 `npx expo install <pkg>`로 추가(Expo Go 번들 모듈 우선).
- **병렬 작업**: 각 에이전트는 자기가 맡은 폴더/파일만 수정한다. `shared/ui`·`shared/mock`의 공용 계약(이름·props)은 임의 변경 금지, 필요하면 추가만.
- **검증 명령**: `npx tsc --noEmit` · `npx expo lint` · `npx expo export -p web --output-dir <저장소 밖 임시 폴더>`
