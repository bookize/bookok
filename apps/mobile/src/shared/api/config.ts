/**
 * bookok-api 연결 설정. Expo 는 `EXPO_PUBLIC_*` 값을 빌드할 때 코드에 넣는다(정적 접근만 인식).
 *
 * - `EXPO_PUBLIC_BOOKOK_API_URL`: 운영 Cloud Run 주소 (또는 api.bookok.kr 연결 후 교체).
 *   값이 있으면 비로그인 공개 API(홈·검색·도서 상세·카테고리·추천·소장 도서관·피드백·클릭)를 실제 호출한다.
 * - `EXPO_PUBLIC_BOOKOK_API_V1=true`: `bookok-api` #75 운영 재배포 이후 `/api/v1/*` 정식 경로로 전환한다.
 *   현재(2026-12-15) 운영 run.app 서버는 `/api/*` 구버전 경로만 제공하고 있으므로 기본값은 false 다.
 * - `EXPO_PUBLIC_LIBRARIAN_API=live`: AI 사서(`POST /api/v1/librarian/messages`)까지 실제 호출한다.
 *   #75 재배포와 Firebase Auth 로그인 토큰 연결이 끝나면 켠다.
 */
const rawBaseUrl = process.env.EXPO_PUBLIC_BOOKOK_API_URL ?? "";

export const API_BASE_URL = rawBaseUrl.trim().replace(/\/+$/, "");

/** 구현·배포된 공개 bookok-api 엔드포인트를 실제로 호출하는지 */
export const LIVE_API = API_BASE_URL.length > 0;

/** `/api/v1/*` 정식 버전 경로를 사용할지 (#75 운영 배포 후 true) */
export const USE_V1_API = process.env.EXPO_PUBLIC_BOOKOK_API_V1 === "true";

/** AI 사서 채팅(`POST /api/v1/librarian/messages`)을 실제로 호출할지 (#75 + Firebase Auth 후 live) */
export const LIBRARIAN_API_LIVE = LIVE_API && process.env.EXPO_PUBLIC_LIBRARIAN_API === "live";
