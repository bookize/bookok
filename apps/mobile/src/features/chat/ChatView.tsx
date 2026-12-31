import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Animated, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, Plus, Send, Sparkles } from "lucide-react-native";
import { bookokApi, describeError, LIBRARIAN_API_LIVE } from "@/shared/api";
import { BookCard } from "@/shared/ui";
import { toChatBook } from "./books";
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
  // "새 채팅"을 누를 때마다 올린다. 답변을 기다리는 중에 새 채팅을 시작해도 이전 대화의 답변이 새 대화에 섞이지 않게 한다.
  const epoch = useRef(0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const startNewChat = () => {
    epoch.current += 1;
    if (timer.current) clearTimeout(timer.current);
    nextId.current = 1;
    setMessages([]);
    setInput("");
    setSending(false);
  };

  const submit = (raw: string) => {
    const text = raw.trim().slice(0, MAX_LENGTH);
    if (!text || sending) return;
    const mine = epoch.current;
    const history = messages.slice(-20).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    setMessages((prev) => [...prev, { id: nextId.current++, role: "user", content: text }]);
    setInput("");
    setSending(true);
    if (LIBRARIAN_API_LIVE) {
      bookokApi
        .sendLibrarianMessage({ message: text, history })
        .then((res) => {
          if (mine !== epoch.current) return;
          // 옛 서버는 books를 보내지 않는다(글만 보인다). 있으면 답 아래에 책 카드로 보인다.
          const books = (res.books ?? []).map(toChatBook);
          setMessages((prev) => [
            ...prev,
            { id: nextId.current++, role: "assistant", content: res.content, books: books.length > 0 ? books : undefined },
          ]);
        })
        .catch((err) => {
          if (mine !== epoch.current) return;
          setMessages((prev) => [...prev, { id: nextId.current++, role: "assistant", content: describeError(err) }]);
        })
        .finally(() => {
          if (mine === epoch.current) setSending(false);
        });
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
    // Android도 padding이다. 화면이 시스템 영역까지 그려지는(edge-to-edge) Android 15+에서는 창이 키보드만큼 줄지 않아
    // behavior를 비우면 키보드가 입력창을 덮는다.
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior="padding">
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
          <View className="flex-1" />
          {/* 대화를 서버에 저장하지 않으므로 새로 시작하면 이전 대화는 사라진다. 대화가 있을 때만 보인다. */}
          {messages.length > 0 ? (
            <Pressable
              onPress={startNewChat}
              accessibilityRole="button"
              accessibilityLabel="새 채팅 시작"
              className="mr-1 h-9 flex-row items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 active:opacity-70"
            >
              <Plus size={15} color="#16A34A" />
              <Text className="text-[13px] font-bold text-cta">새 채팅</Text>
            </Pressable>
          ) : null}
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
          <View key={m.id} className={m.role === "user" ? "items-end" : "items-start"}>
            <View
              className={`max-w-[80%] px-3.5 py-3 rounded-2xl ${
                m.role === "user" ? "bg-cta rounded-br-sm" : "bg-white rounded-bl-sm border border-gray-100"
              }`}
            >
              <Text selectable className={`text-sm leading-relaxed ${m.role === "user" ? "text-white" : "text-gray-800"}`}>
                {m.content}
              </Text>
            </View>
            {/* 사서가 추천한 책. 누르면 책 상세로 간다(홈 선반과 같은 카드) */}
            {m.books && m.books.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                className="mt-2 self-stretch"
                contentContainerClassName="gap-3 pr-2"
                accessibilityLabel="사서가 추천한 책"
              >
                {m.books.map((b) => (
                  <BookCard key={b.isbn13} book={b} variant="shelf" />
                ))}
              </ScrollView>
            ) : null}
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
