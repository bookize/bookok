/** Cloud Run 환경변수. 비밀값은 Secret Manager에서 환경변수로 주입된다 (코드·Git에 키를 두지 않는다). */
export const env = {
  port: Number(process.env.PORT ?? 8080),
  /** Firebase 프로젝트 ID (bookok-dev / bookok-prod) */
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? "",
  /** 예: postgres://user:pass@/bookok?host=/cloudsql/PROJECT:asia-northeast3:bookok-db */
  databaseUrl: process.env.DATABASE_URL ?? "",
  corsOrigins: (process.env.CORS_ORIGINS ?? "capacitor://localhost,https://localhost,http://localhost:3000,https://app.bookok.kr")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
