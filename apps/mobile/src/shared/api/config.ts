/**
 * bookok-api 연결 설정. Expo 는 `EXPO_PUBLIC_*` 값을 빌드할 때 코드에 넣는다(정적 접근만 인식).
 *
 * - `EXPO_PUBLIC_BOOKOK_API_URL`: 서버 주소. 운영은 `https://api.bookok.kr`이다
 *   (2026-12-22 run.app 주소는 외부 접근이 막혔다. 스토어 빌드에는 반드시 api.bookok.kr이 들어가야 한다).
 *   값이 있으면 비로그인 공개 API(홈·검색·도서 상세·카테고리·추천·소장 도서관·피드백·클릭)를 실제 호출한다.
 * - `EXPO_PUBLIC_BOOKOK_API_V1`: 기본은 `/api/v1/*` 정식 경로다. 구 `/api/*` 별칭은 전환기용이라(응답에
 *   `Deprecation: true`) 곧 없어진다. 옛 서버에 붙일 때만 `false`로 둔다.
 * - `EXPO_PUBLIC_LIBRARIAN_API=live`: AI 사서(`POST /api/v1/librarian/messages`)까지 실제 호출한다.
 *   #75 재배포와 Firebase Auth 로그인 토큰 연결이 끝나면 켠다.
 */
const rawBaseUrl = process.env.EXPO_PUBLIC_BOOKOK_API_URL ?? "";

export const API_BASE_URL = rawBaseUrl.trim().replace(/\/+$/, "");

/** 구현·배포된 공개 bookok-api 엔드포인트를 실제로 호출하는지 */
export const LIVE_API = API_BASE_URL.length > 0;

/** `/api/v1/*` 정식 버전 경로를 사용할지. 기본 true, `EXPO_PUBLIC_BOOKOK_API_V1=false`일 때만 구 경로 */
export const USE_V1_API = process.env.EXPO_PUBLIC_BOOKOK_API_V1 !== "false";

/** AI 사서 채팅(`POST /api/v1/librarian/messages`)을 실제로 호출할지 (#75 + Firebase Auth 후 live) */
export const LIBRARIAN_API_LIVE = LIVE_API && process.env.EXPO_PUBLIC_LIBRARIAN_API === "live";
