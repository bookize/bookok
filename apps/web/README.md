# apps/web — 북콕 앱 (Next.js 16 + Capacitor 8)

P1에서 북콕 키즈(`s-zuni/book-ok`)의 UI를 이식한다. 이식 범위와 제외 범위는 [`docs/plan.md` §3.2](../../docs/plan.md) 참고.

- `appId`: `com.bookok.reader` / `appName`: `북콕`
- 하단 탭: 홈 | 추천 | AI 사서 | 기록 | 마이
- 인증: Firebase Auth (`@capacitor-firebase/authentication`) — Supabase 클라이언트는 가져오지 않는다.
- API: `apps/api`(Cloud Run)만 호출한다. 요청마다 Firebase ID 토큰을 `Authorization: Bearer`로 붙인다.
