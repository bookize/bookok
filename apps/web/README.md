# apps/web — 북콕 앱 (Next.js 16 + Capacitor 8)

북콕 키즈(`s-zuni/book-ok`)의 UI/UX를 이어받은 성인용 앱. 키즈 코드는 이 레포에 포크하지 않고 필요한 파일만 복사해 고쳤다.

## 화면 (P1)
| 경로 | 상태 |
| :--- | :--- |
| `/` 홈 | 완료 — 베스트셀러·신간 선반, 기록 CTA |
| `/search` | 완료 — 검색·페이지네이션 |
| `/book?isbn=` | 완료 — 상세·구매 링크 (기록 버튼은 P2에서 연결) |
| `/records` | **P2** — 안내 화면 |
| `/recommend` | 안내 화면 (bookok-api 연결 예정) |
| `/chat` | **P4** — 안내 화면 (AI 사서) |
| `/mypage` | 프로필·로그아웃 (계정 삭제는 P4) |
| `/terms`, `/privacy` | **P4** — 출시 전 법률 검토 후 게시 |

## 구조
`app → widgets → features → shared` 단방향(FSD). 인증은 `features/auth`(Firebase), API 호출은 `shared/api`(ID 토큰 자동 첨부).
앱(static export)은 동적 라우트를 쓸 수 없어 상세 화면을 쿼리(`/book?isbn=`)로 연다.

## 로컬 실행
```bash
cp apps/web/.env.example apps/web/.env.local   # Firebase 값이 없어도 로그인 외 화면은 동작
# 서버: bookok-api 저장소에서 uv run uvicorn app.main:app --port 8080 (YES24 키가 있어야 검색이 동작, 없으면 503)
npm run dev -w @bookok/web
```

## 네이티브(Capacitor)
`capacitor.config.ts` 의 `appId: com.bookok.reader`, `appName: 북콕`.
`android/`·`ios/` 폴더는 **Firebase 설정 파일**(`google-services.json`, `GoogleService-Info.plist`)을 받은 뒤
`npm run build:app -w @bookok/web && npx cap add android|ios` 로 생성한다. (iOS는 macOS 필요)

## 키즈에서 가져오지 않은 것
자녀 프로필, 문해력 진단, 솔루션, 커뮤니티, 부모 확인 모달, 관리자 화면, Supabase 클라이언트, 도서관 소장/대출 조회(별도 API 필요 — 후속 작업).
