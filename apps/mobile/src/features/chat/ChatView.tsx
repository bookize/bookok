import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, Send, Sparkles } from "lucide-react-native";
import { bookokApi, describeError, LIBRARIAN_API_LIVE } from "@/shared/api";
import { MAX_LENGTH, SUGGESTIONS, replyTo, type ChatMessage } from "./mock";

function Dot({ delay }: { delay: number }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 300, useNativeDriver: true }),
        Animated.delay(450 - delay),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  return <Animated.View className="w-2 h-2 rounded-full bg-gray-300" style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }} />;
}

export default function ChatView() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const nextId = useRef(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const submit = (raw: string) => {
    const text = raw.trim().slice(0, MAX_LENGTH);
    if (!text || sending) return;
    const history = messages.slice(-20).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    setMessages((prev) => [...prev, { id: nextId.current++, role: "user", content: text }]);
    setInput("");
    setSending(true);
    if (LIBRARIAN_API_LIVE) {
      bookokApi
        .sendLibrarianMessage({ message: text, history })
        .then((res) => {
          setMessages((prev) => [...prev, { id: nextId.current++, role: "assistant", content: res.content }]);
        })
        .catch((err) => {
          setMessages((prev) => [...prev, { id: nextId.current++, role: "assistant", content: describeError(err) }]);
        })
        .finally(() => setSending(false));
      return;
    }
    timer.current = setTimeout(() => {
      setMessages((prev) => [...prev, { id: nextId.current++, role: "assistant", content: replyTo(text) }]);
      setSending(false);
    }, 700);
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const canSend = input.trim().length > 0 && !sending;

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View className="bg-white" style={{ paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.06)" }}>
        <View className="w-full max-w-[640px] self-center px-2 h-14 flex-row items-center">
          <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="뒤로가기" className="h-11 w-11 items-center justify-center">
            <ChevronLeft size={26} color="#1F2937" />
          </Pressable>
          <Text accessibilityRole="header" className="text-[16px] font-black tracking-tight text-ink">
            북콕 AI 사서
          </Text>
          {LIBRARIAN_API_LIVE ? null : (
            <View className="ml-2 rounded-full bg-highlight/30 px-2 py-0.5">
              <Text className="text-[11px] font-bold text-brand">데모 · 준비 중</Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="w-full max-w-[640px] self-center px-4 py-4 gap-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        accessibilityLabel="대화 내용"
      >
        <View className="rounded-xl bg-brand/5 px-3 py-2">
          <Text className="text-[12px] leading-relaxed text-brand">
            {LIBRARIAN_API_LIVE
              ? "대화 내용은 서버에 저장되지 않아요. 하루 30회까지 이용할 수 있어요."
              : "지금은 미리보기 단계예요. 답변은 정해진 데모 문구이며 실제 AI 답변이 아니에요. 대화 내용은 저장되지 않아요."}
          </Text>
        </View>

        {messages.length === 0 ? (
          <View className="items-center pt-8 gap-2">
            <Sparkles size={36} color="#FACC15" />
            <Text className="text-sm text-gray-400">읽은 책 이야기, 다음에 읽을 책을 물어보세요.</Text>
          </View>
        ) : null}

        {messages.map((m) => (
          <View key={m.id} className={`flex-row ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <View
              className={`max-w-[80%] px-3.5 py-3 rounded-2xl ${
                m.role === "user" ? "bg-cta rounded-br-sm" : "bg-white rounded-bl-sm border border-gray-100"
              }`}
            >
              <Text selectable className={`text-sm leading-relaxed ${m.role === "user" ? "text-white" : "text-gray-800"}`}>
                {m.content}
              </Text>
            </View>
          </View>
        ))}

        {sending ? (
          <View className="flex-row justify-start" accessibilityRole="progressbar" accessibilityLabel="답변을 작성하는 중" accessibilityLiveRegion="polite">
            <View className="bg-white px-4 py-3.5 rounded-2xl rounded-bl-sm border border-gray-100 flex-row gap-1">
              <Dot delay={0} />
              <Dot delay={150} />
              <Dot delay={300} />
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View className="border-t border-gray-100 bg-white" style={{ paddingBottom: insets.bottom + 8 }}>
        <View className="w-full max-w-[640px] self-center px-4 pt-2">
          {messages.length === 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerClassName="gap-2 pb-2">
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => submit(s)}
                  disabled={sending}
                  accessibilityRole="button"
                  accessibilityLabel={s}
                  className="min-h-11 rounded-full border border-brand/30 px-4 items-center justify-center active:opacity-70"
                >
                  <Text className="text-sm font-medium text-brand">{s}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <View className="flex-row items-end gap-2">
            <TextInput
              value={input}
              onChangeText={(t) => setInput(t.slice(0, MAX_LENGTH))}
              onSubmitEditing={() => submit(input)}
              multiline
              maxLength={MAX_LENGTH}
              placeholder="궁금한 책 이야기를 해보세요"
              placeholderTextColor="#9CA3AF"
              accessibilityLabel="메시지 입력"
              className="flex-1 min-h-11 max-h-32 rounded-xl bg-gray-100 px-4 py-2.5 text-base text-gray-900"
            />
            <Pressable
              onPress={() => submit(input)}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="보내기"
              accessibilityState={{ disabled: !canSend }}
              className={`w-11 h-11 items-center justify-center rounded-xl bg-cta ${canSend ? "" : "opacity-50"}`}
            >
              <Send size={20} color="#FFFFFF" />
            </Pressable>
          </View>
          <Text className="pt-1 text-right text-[11px] text-gray-400">
            {input.length}/{MAX_LENGTH}
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
