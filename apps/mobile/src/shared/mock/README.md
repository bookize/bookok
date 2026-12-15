# shared/mock

이 폴더는 북콕 앱 목업용 가짜 데이터·메모리 저장소입니다. 네트워크·Firebase·서버 호출이 전혀 없고, 앱을 다시 켜면 초기 상태로 돌아갑니다.
화면은 `useMockStore()`(동기 상태: user/records)와 `api`(Promise, ~300ms 지연)만 사용하세요. 도서·기록 타입은 packages/shared 의 응답 모양에 맞춰 두었습니다.
실제 API로 교체할 때는 `api.ts` 의 각 함수 본문을 `fetch`(Firebase ID 토큰 헤더 포함)로 바꾸면 화면 코드는 그대로 둘 수 있습니다.
`signIn/signOut`은 Firebase Auth, `computeStats`는 GET /v1/stats 로 대체합니다(`StatsResponse` 동일).
교체가 끝나면 이 폴더(data.ts 등)를 지우고 `MockStoreProvider` 대신 실제 Auth/Query 프로바이더를 `_layout.tsx` 에 둡니다.
