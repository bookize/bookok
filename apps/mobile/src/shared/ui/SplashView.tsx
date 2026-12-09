import { useEffect, useState } from "react";
import { Animated, Image, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

/** 네 갈래 반짝이 */
function Sparkle({ color, size, style }: { color: string; size: number; style: object }) {
  return (
    <View style={[{ position: "absolute" }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <Path d="M12 0C12.8 7 17 11.2 24 12C17 12.8 12.8 17 12 24C11.2 17 7 12.8 0 12C7 11.2 11.2 7 12 0Z" />
      </Svg>
    </View>
  );
}

function Dot({ delay }: { delay: number }) {
  const [v] = useState(() => new Animated.Value(0.3));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.3, duration: 350, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  return <Animated.View className="w-2 h-2 rounded-full bg-cta" style={{ opacity: v }} />;
}

/** 키즈 SplashScreen 이식: 흰 배경 + 캐릭터 + 로고 락업 + 슬로건 + 로딩 점 */
export default function SplashView() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = Math.min(width, 480);
  const charSize = Math.min(w * 0.88, 420);
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 800, useNativeDriver: true }).start();
  }, [enter]);

  return (
    <View className="flex-1 bg-white" accessibilityRole="progressbar" accessibilityLabel="북콕을 불러오는 중">
      <View className="flex-1 items-center justify-center" style={{ paddingBottom: "6%" }}>
        <Animated.View style={{ width: charSize, height: charSize, opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }}>
          <Image source={require("../../../assets/images/splash_character.webp")} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
          <Sparkle color="#FACC15" size={charSize * 0.07} style={{ left: "8%", top: "22%" }} />
          <Sparkle color="#FACC15" size={charSize * 0.1} style={{ right: "10%", top: "12%" }} />
          <Sparkle color="#16A34A" size={charSize * 0.05} style={{ right: "6%", top: "46%" }} />
        </Animated.View>
        <View className="flex-row items-center" style={{ marginTop: -w * 0.09, gap: w * 0.015 }}>
          <Image source={require("../../../assets/images/splash_logo.png")} style={{ width: Math.min(w * 0.25, 120), height: Math.min(w * 0.25, 120) }} resizeMode="contain" />
          <Text className="font-extrabold text-[#01C54F]" style={{ fontSize: Math.min(w * 0.086, 42), lineHeight: Math.min(w * 0.086, 42) }}>
            북콕
          </Text>
        </View>
        <Text className="mt-4 font-bold text-[#6B7280]" style={{ fontSize: Math.max(13, Math.min(w * 0.039, 17)) }}>
          읽은 책을 기록하는 가장 쉬운 방법
        </Text>
      </View>
      <View className="absolute inset-x-0 flex-row justify-center gap-2" style={{ bottom: insets.bottom + 40 }}>
        {[0, 1, 2].map((i) => (
          <Dot key={i} delay={i * 160} />
        ))}
      </View>
    </View>
  );
}
