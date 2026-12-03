import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Toaster } from "sonner";
import "./globals.css";
import { AuthProvider } from "@features/auth/AuthContext";
import { LoginModalProvider } from "@features/auth/LoginModalContext";
import SplashScreen from "@shared/ui/SplashScreen";
import MobileUXProvider from "@shared/lib/MobileUXProvider";

// Pretendard: self-hosted for build reliability
const pretendard = localFont({
  src: [
    { path: "../public/fonts/Pretendard-Regular.subset.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/Pretendard-Medium.subset.woff2", weight: "500", style: "normal" },
    { path: "../public/fonts/Pretendard-SemiBold.subset.woff2", weight: "600", style: "normal" },
    { path: "../public/fonts/Pretendard-Bold.subset.woff2", weight: "700", style: "normal" },
    { path: "../public/fonts/Pretendard-ExtraBold.subset.woff2", weight: "800", style: "normal" },
    { path: "../public/fonts/Pretendard-Black.subset.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-pretendard",
  display: "swap",
  fallback: ["-apple-system", "BlinkMacSystemFont", "system-ui", "sans-serif"],
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "북콕 | 나의 독서 기록",
  description: "읽은 책을 검색해 날짜·평점·서평으로 기록하고, 연·월·카테고리별 통계로 나의 독서를 돌아보세요.",
  openGraph: {
    title: "북콕 - 나의 독서 기록",
    description: "읽은 책을 기록하고 독서 통계를 확인하세요",
    type: "website",
    locale: "ko_KR",
    siteName: "북콕",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard CDN fallback */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {/* Google Analytics 4 (NEXT_PUBLIC_GA_ID 설정 시에만 로드) */}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`} strategy="afterInteractive" />
            <Script
              id="ga4-init"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${process.env.NEXT_PUBLIC_GA_ID}');`,
              }}
            />
          </>
        )}
      </head>
      <body
        className={`${pretendard.variable} antialiased pb-16`}
        style={{
          fontFamily:
            "var(--font-pretendard), 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
        }}
      >
        <AuthProvider>
          <MobileUXProvider>
            <LoginModalProvider>
              <Toaster position="bottom-center" offset="76px" richColors closeButton />
              <SplashScreen />
              {children}
            </LoginModalProvider>
          </MobileUXProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
