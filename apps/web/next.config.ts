import type { NextConfig } from "next";

/**
 * 웹/앱 빌드 분기.
 * - `npm run build:web` → SSR 모드 (Cloud Run)
 * - `npm run build:app` → BUILD_TARGET=capacitor → 정적 export (Capacitor 번들)
 *
 * 앱은 정적 파일만 담으므로 동적 라우트([id])를 쓰지 않고, 상세 화면은 쿼리(`/book?isbn=`)로 연다.
 */
const isCapacitorBuild = process.env.BUILD_TARGET === "capacitor";

const nextConfig: NextConfig = {
  trailingSlash: true,
  transpilePackages: ["@bookok/shared"],
  images: {
    unoptimized: isCapacitorBuild,
    remotePatterns: [
      { protocol: "https", hostname: "image.yes24.com" },
      { protocol: "https", hostname: "*.yes24.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  ...(isCapacitorBuild ? { output: "export" } : {}),
};

export default nextConfig;
