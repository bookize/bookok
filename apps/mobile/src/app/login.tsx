import { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { X } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { describeAuthError, useAuth, type SignInMethod } from "@/shared/auth";
import { useToast } from "@/shared/ui";

/**
 * 로그인 모달. 설정 파일이 있는 빌드에서는 Firebase로 실제 로그인하고, 없으면 목업이 대신한다.
 * 쓸 수 있는 방식은 빌드마다 다르다: Google(공통), 카카오(네이티브 앱 키가 들어간 빌드), Apple(iOS), 이메일(개발 빌드 전용 테스트 계정).
 */
export default function LoginModal() {
  const router = useRouter();
  const { signIn, methods } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState<SignInMethod | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

  const run = async (method: SignInMethod, credentials?: { email: string; password: string }) => {
    if (busy) return;
    setBusy(method);
    try {
      await signIn(method, credentials);
      toast.success("로그인되었어요");
      close();
    } catch (err) {
      const message = describeAuthError(err); // 사용자가 취소한 경우는 null이라 알리지 않는다
      if (message) toast.error(message);
    } finally {
      setBusy(null);
      setPassword("");
    }
  };

  const openDoc = (href: "/terms" | "/privacy") => router.replace(href);

  return (
    <View className="flex-1 items-center justify-center px-4" accessibilityViewIsModal>
      <Pressable className="absolute inset-0 bg-black/40" onPress={close} accessibilityRole="button" accessibilityLabel="닫기" />
      <View
        className="w-full max-w-sm rounded-[32px] bg-white p-8"
        accessibilityLabel="로그인"
        style={{ shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 25, shadowOffset: { width: 0, height: 25 }, elevation: 24 }}
      >
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="닫기" className="absolute top-3 right-3 h-11 w-11 items-center justify-center z-10">
          <X size={24} color="#9CA3AF" />
        </Pressable>

        <View className="items-center mt-4 mb-7">
          <View className="w-14 h-14 bg-white border border-gray-100 rounded-2xl p-2.5 items-center justify-center shadow-md mb-4">
            <Image source={require("../../assets/images/logo_transparent.png")} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityLabel="Book,ok Logo" />
          </View>
          <Text className="text-2xl font-black text-[#1e2939] mb-2 tracking-tight">로그인/회원가입</Text>
          <Text className="text-[#1e2939]/70 text-sm font-medium leading-relaxed text-center">
            {"북콕(Book,ok)에서 읽은 책을 기록하고\n나의 독서를 돌아보세요."}
          </Text>
        </View>

        {methods.length === 0 ? (
          <Text accessibilityRole="alert" className="rounded-xl bg-[#FEE2E2] px-4 py-3 text-sm font-medium leading-relaxed text-[#DC2626]">
            {"지금은 로그인을 사용할 수 없어요.\n앱을 최신 버전으로 업데이트한 뒤 다시 시도해 주세요."}
          </Text>
        ) : null}

        <View className="gap-3">
          {methods.includes("google") ? (
            <Pressable
              onPress={() => run("google")}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel="구글 계정으로 계속하기"
              className={`flex-row items-center w-full bg-white border border-gray-300 rounded-xl p-3 min-h-12 shadow-sm active:bg-gray-50 ${busy ? "opacity-60" : ""}`}
            >
              <View className="absolute left-4">
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </Svg>
              </View>
              <Text className="flex-1 text-center text-[#1e2939] font-bold text-[15px]">{busy === "google" ? "로그인 중..." : "구글 계정으로 계속하기"}</Text>
            </Pressable>
          ) : null}

          {methods.includes("kakao") ? (
            <Pressable
              onPress={() => run("kakao")}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel="카카오 계정으로 계속하기"
              className={`flex-row items-center w-full bg-[#FEE500] rounded-xl p-3 min-h-12 shadow-sm active:opacity-90 ${busy ? "opacity-60" : ""}`}
            >
              <View className="absolute left-4">
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path d="M12 3c-4.97 0-9 3.185-9 7.115 0 2.557 1.707 4.8 4.27 6.054-.188.702-.682 2.545-.78 2.94-.122.49.178.483.376.352.155-.102 2.469-1.68 3.473-2.364.534.078 1.087.118 1.661.118 4.97 0 9-3.185 9-7.115S16.97 3 12 3z" fill="#000000" />
                </Svg>
              </View>
              <Text className="flex-1 text-center text-[#191919] font-bold text-[15px]">{busy === "kakao" ? "로그인 중..." : "카카오 계정으로 계속하기"}</Text>
            </Pressable>
          ) : null}

          {methods.includes("apple") ? (
            <Pressable
              onPress={() => run("apple")}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel="Apple로 계속하기"
              className={`flex-row items-center w-full bg-black rounded-xl p-3 min-h-12 shadow-sm active:opacity-90 ${busy ? "opacity-60" : ""}`}
            >
              <View className="absolute left-4">
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="#fff">
                  <Path d="M17.05 20.28c-.96.95-2.12 1.72-3.48 1.72-1.33 0-1.85-.83-3.47-.83-1.64 0-2.22.81-3.46.83-1.34.02-2.61-.85-3.6-2.16C1.02 17.26.11 13.91.95 10.7c.41-1.57 1.39-2.88 2.76-3.71 1.1-.67 2.37-1.07 3.59-1.07.82 0 1.9.3 2.6.59.5.21 1.05.44 1.54.44.43 0 .93-.2 1.4-.41.87-.39 2.06-.82 3.19-.82 1.48 0 2.87.5 3.86 1.44-.06.05-2.65 1.53-2.62 4.67.03 3.73 3.09 4.97 3.12 4.98-.02.05-.49 1.67-1.35 2.53zM13.2 2.76c.72-.88 1.2-2.11 1.07-3.32-1.04.04-2.3.69-3.04 1.56-.67.76-1.25 1.98-1.12 3.17 1.15.09 2.33-.53 3.09-1.41z" />
                </Svg>
              </View>
              <Text className="flex-1 text-center text-white font-bold text-[15px]">{busy === "apple" ? "로그인 중..." : "Apple로 계속하기"}</Text>
            </Pressable>
          ) : null}
        </View>

        {methods.includes("email") ? (
          <View className="mt-5 gap-2 border-t border-gray-100 pt-5">
            <Text className="text-[11px] font-bold text-gray-400">개발 빌드 전용 · 테스트 계정</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="이메일"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              accessibilityLabel="테스트 계정 이메일"
              className="h-11 rounded-xl border border-gray-200 px-3 text-[14px] text-[#1e2939]"
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="비밀번호"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="테스트 계정 비밀번호"
              className="h-11 rounded-xl border border-gray-200 px-3 text-[14px] text-[#1e2939]"
            />
            <Pressable
              onPress={() => run("email", { email, password })}
              disabled={busy !== null || !email || !password}
              accessibilityRole="button"
              accessibilityLabel="이메일로 로그인"
              className={`h-11 items-center justify-center rounded-xl bg-[#1e2939] active:opacity-90 ${busy !== null || !email || !password ? "opacity-50" : ""}`}
            >
              <Text className="text-[14px] font-bold text-white">{busy === "email" ? "로그인 중..." : "이메일로 로그인"}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text className="text-center text-[10px] text-gray-400 font-medium mt-6 leading-relaxed">
          {"진행하시면 북콕(Book,ok)의\n"}
          <Text className="underline" accessibilityRole="link" onPress={() => openDoc("/terms")}>
            이용약관
          </Text>
          {" 및 "}
          <Text className="underline" accessibilityRole="link" onPress={() => openDoc("/privacy")}>
            개인정보처리방침
          </Text>
          에 동의하게 됩니다.
        </Text>
      </View>
    </View>
  );
}
