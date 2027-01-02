import "../global.css";
import { useEffect, useRef } from "react";
import { Stack, useRootNavigationState, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/shared/auth";
import { MockStoreProvider } from "@/shared/mock";
import { ToastProvider } from "@/shared/ui";
import RestoreAccountGate from "@/features/account/RestoreAccountGate";
import ConsentGate from "@/features/consent/ConsentGate";

/**
 * 앱은 항상 스플래시에서 시작한다(웹에서 "/" 로 열려도 한 번 스플래시를 거친다).
 *
 * 이 레이아웃에 unstable_settings(anchor/initialRouteName)로 "splash"를 지정하면 안 된다.
 * 콜드 스타트 때 앵커가 스택 맨 아래에 깔려 [splash, (tabs)]가 되고, 홈에서 Android 뒤로 가기를 누르면
 * 타이머가 이미 끝난 스플래시로 돌아가 갇힌다. 앵커 없이 replace만 써서 스택을 한 장([(tabs)])으로 유지한다.
 */
function SplashGate() {
  const router = useRouter();
  const pathname = usePathname();
  const navReady = !!useRootNavigationState()?.key;
  const done = useRef(false);
  useEffect(() => {
    if (!navReady || done.current) return;
    done.current = true;
    if (pathname !== "/splash") router.replace("/splash");
  }, [navReady, pathname, router]);
  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MockStoreProvider>
        <AuthProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <SplashGate />
            <RestoreAccountGate />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#FDFDFD" } }}>
              <Stack.Screen name="splash" options={{ animation: "fade", gestureEnabled: false }} />
              <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
              <Stack.Screen name="login" options={{ presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } }} />
            </Stack>
            {/* 동의 이력을 확인하는 동안 앱을 덮는 투명 막이 화면 위에 오도록 Stack 뒤에 둔다 */}
            <ConsentGate />
          </ToastProvider>
        </AuthProvider>
      </MockStoreProvider>
    </SafeAreaProvider>
  );
}
