import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, SITE } from "../lib/site";

const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const LOGO_SIZE = 88;
const LOGO_RADIUS = 20;

/**
 * 북콕 일반앱 스플래시 (2-A · Light Minimal 확정안, Figma 573:1945)
 * Quiet Library 톤의 #FDFDFD 배경 + 공식 앱 로고(bookok_b_logo) 중심 미니멀 구성.
 * app.json의 expo-splash-screen(#FDFDFD, imageWidth: 88)과 규격을 맞춰 전환 시 깜빡임을 없앤다.
 */
export default function SplashView() {
  const insets = useSafeAreaInsets();
  const [logoIn] = useState(() => new Animated.Value(0));
  const [textIn] = useState(() => new Animated.Value(0));
  const [footerIn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!active) return;
        if (reduce) {
          logoIn.setValue(1);
          textIn.setValue(1);
          footerIn.setValue(1);
          return;
        }
        Animated.parallel([
          Animated.timing(logoIn, {
            toValue: 1,
            duration: 320,
            easing: EASE_OUT,
            useNativeDriver: true,
          }),
          Animated.timing(textIn, {
            toValue: 1,
            duration: 360,
            delay: 120,
            easing: EASE_OUT,
            useNativeDriver: true,
          }),
          Animated.timing(footerIn, {
            toValue: 1,
            duration: 360,
            delay: 220,
            easing: EASE_OUT,
            useNativeDriver: true,
          }),
        ]).start();
      });

    return () => {
      active = false;
    };
  }, [logoIn, textIn, footerIn]);

  return (
    <View
      className="flex-1 bg-surface"
      accessibilityRole="progressbar"
      accessibilityLabel="북콕을 불러오는 중"
    >
      <View className="flex-1 items-center justify-center" style={{ paddingBottom: "8%" }}>
        {/* 공식 앱 로고 + 은은한 민트 글로우 */}
        <Animated.View
          className="items-center justify-center"
          style={{
            width: 148,
            height: 148,
            opacity: logoIn,
            transform: [
              {
                scale: logoIn.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          }}
        >
          {/* Ambient soft green aura (iOS/Android/Web 공통 크로스플랫폼 레이어) */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: 148,
              height: 148,
              borderRadius: 74,
              backgroundColor: "rgba(1, 197, 79, 0.04)",
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: 116,
              height: 116,
              borderRadius: 58,
              backgroundColor: "rgba(1, 197, 79, 0.065)",
            }}
          />

          {/* Official bookok_b_logo (88x88) */}
          <View
            style={{
              width: LOGO_SIZE,
              height: LOGO_SIZE,
              borderRadius: LOGO_RADIUS,
              backgroundColor: COLORS.aiGreen,
              ...Platform.select({
                ios: {
                  shadowColor: COLORS.aiGreen,
                  shadowOffset: { width: 0, height: 12 },
                  shadowOpacity: 0.22,
                  shadowRadius: 24,
                },
                android: {
                  elevation: 8,
                },
                default: {
                  shadowColor: COLORS.aiGreen,
                  shadowOffset: { width: 0, height: 12 },
                  shadowOpacity: 0.22,
                  shadowRadius: 24,
                },
              }),
            }}
          >
            <Image
              source={require("../../../assets/images/splash-icon.png")}
              style={{
                width: LOGO_SIZE,
                height: LOGO_SIZE,
                borderRadius: LOGO_RADIUS,
              }}
              resizeMode="contain"
              accessibilityLabel={`${SITE.nameEn} 로고`}
            />
          </View>
        </Animated.View>

        {/* Wordmark & Minimal Tagline */}
        <Animated.View
          className="items-center"
          style={{
            marginTop: -6,
            opacity: textIn,
            transform: [
              {
                translateY: textIn.interpolate({
                  inputRange: [0, 1],
                  outputRange: [8, 0],
                }),
              },
            ],
          }}
        >
          <Text
            style={{
              fontSize: 28,
              lineHeight: 34,
              fontWeight: "800",
              color: "#111827",
              letterSpacing: -0.7,
            }}
          >
            {SITE.nameEn}
          </Text>
          <Text
            style={{
              marginTop: 8,
              fontSize: 13.5,
              lineHeight: 20,
              fontWeight: "500",
              color: COLORS.gray500,
              letterSpacing: -0.2,
            }}
          >
            당신의 AI 독서 에이전트
          </Text>
        </Animated.View>
      </View>

      {/* Quiet bottom brand anchor */}
      <Animated.View
        className="absolute inset-x-0 items-center"
        style={{
          bottom: Math.max(insets.bottom + 24, 36),
          opacity: footerIn,
        }}
      >
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: "500",
            color: COLORS.gray400,
            letterSpacing: 0.7,
          }}
        >
          bookok.kr
        </Text>
      </Animated.View>
    </View>
  );
}
