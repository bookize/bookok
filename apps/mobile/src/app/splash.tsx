import { useEffect } from "react";
import { useRouter } from "expo-router";
import { SplashView } from "@/shared/ui";

export default function SplashRoute() {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => router.replace("/(tabs)"), 1400);
    return () => clearTimeout(t);
  }, [router]);
  return <SplashView />;
}
