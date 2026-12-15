"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Send, Sparkles, RotateCcw } from "lucide-react";
import type { ChatFailure } from "@bookok/shared";
import { sendChatMessage, ChatApiError, isChatMock, type ChatMessage } from "@shared/api/chat";
import { useLoginModal } from "@features/auth/LoginModalContext";

const MAX_LENGTH = 500;
// 실제 AI 사서는 책 이름을 추천하지 않고 '추천' 탭으로 안내하므로, 실서버에서는 그 질문을 칩으로 두지 않는다.
const SUGGESTIONS = isChatMock
    ? ["안녕하세요", "다음에 읽을 책 추천해줘", "내 독서 통계 알려줘"]
    : ["안녕하세요", "내 독서 통계 알려줘", "요즘 책이 잘 안 읽혀요"];
const GENERIC_FAILURE: ChatFailure = { kind: "retry", message: "답변을 받지 못했어요." };

export default function ChatScreen() {
    const router = useRouter();
    const { openLoginModal } = useLoginModal();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [failure, setFailure] = useState<{ text: string; info: ChatFailure } | null>(null);
    // 하루 한도를 다 쓰면 오늘은 더 보내도 소용없다. 입력을 막고 안내만 남긴다.
    const [limitReached, setLimitReached] = useState(false);
    const endRef = useRef<HTMLDivElement>(null);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages, sending, failure]);

    useEffect(() => () => abortRef.current?.abort(), []);

    const send = useCallback(
        async (raw: string, history: ChatMessage[]) => {
            const text = raw.trim().slice(0, MAX_LENGTH);
            if (!text || sending || limitReached) return;
            setFailure(null);
            setSending(true);
            const controller = new AbortController();
            abortRef.current = controller;
            try {
                const reply = await sendChatMessage(history, text, controller.signal);
                setMessages((prev) => [...prev, { role: "assistant", content: reply.content }]);
            } catch (e) {
                if ((e as { name?: string })?.name === "AbortError") return;
                const info = e instanceof ChatApiError ? e.failure : GENERIC_FAILURE;
                if (info.kind === "limit") setLimitReached(true);
                setFailure({ text, info });
            } finally {
                setSending(false);
            }
        },
        [sending, limitReached],
    );

    const submit = (raw: string) => {
        const text = raw.trim();
        if (!text || sending || limitReached) return;
        const history = messages;
        setMessages((prev) => [...prev, { role: "user", content: text.slice(0, MAX_LENGTH) }]);
        setInput("");
        void send(text, history);
    };

    const retry = () => {
        if (!failure) return;
        // 실패한 사용자 메시지는 이미 목록에 있으므로 그 직전까지를 맥락으로 쓴다.
        void send(failure.text, messages.slice(0, -1));
    };

    return (
        <div className="h-dvh flex flex-col bg-[#FDFDFD] pt-[env(safe-area-inset-top,0px)]">
            <header className="shrink-0 border-b border-gray-100 bg-white">
                <div className="max-w-[640px] mx-auto px-2 h-14 flex items-center">
                    <button
                        onClick={() => router.back()}
                        className="min-w-11 min-h-11 flex items-center justify-center text-gray-800"
                        aria-label="뒤로가기"
                    >
                        <ChevronLeft size={26} />
                    </button>
                    <span className="font-black text-[16px] tracking-tight">북콕 AI 사서</span>
                    {isChatMock && (
                        <span className="ml-2 rounded-full bg-[#FACC15]/30 px-2 py-0.5 text-[11px] font-bold text-[#2E5A44]">
                            데모 · 준비 중
                        </span>
                    )}
                </div>
            </header>

            <div className="flex-1 overflow-y-auto" role="log" aria-live="polite" aria-label="대화 내용">
                <div className="max-w-[640px] mx-auto px-4 py-4 space-y-3">
                    <p className="rounded-xl bg-[#2E5A44]/5 px-3 py-2 text-[12px] leading-relaxed text-[#2E5A44]">
                        {isChatMock
                            ? "지금은 미리보기 단계예요. 답변은 정해진 데모 문구이며 실제 AI 답변이 아니에요. 대화 내용은 저장되지 않아요."
                            : "AI 사서는 내 독서 기록 요약(권수·평점·분야)을 참고해 답해요. 책 추천은 '추천' 탭을 이용해 주세요. 대화 내용은 저장되지 않아요."}
                    </p>

                    {messages.length === 0 && (
                        <div className="text-center text-gray-400 pt-8 space-y-2">
                            <Sparkles size={36} className="mx-auto text-[#FACC15]" />
                            <p className="text-sm">읽은 책 이야기, 다음에 읽을 책을 물어보세요.</p>
                        </div>
                    )}

                    {messages.map((m, i) => (
                        <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                            <div
                                className={`max-w-[80%] whitespace-pre-wrap break-words px-3.5 py-3 text-sm leading-relaxed rounded-2xl ${
                                    m.role === "user"
                                        ? "bg-[#16A34A] text-white rounded-br-sm"
                                        : "bg-white text-gray-800 rounded-bl-sm border border-gray-100 shadow-sm"
                                }`}
                            >
                                {m.content}
                            </div>
                        </div>
                    ))}

                    {sending && (
                        <div className="flex justify-start" role="status" aria-label="답변을 작성하는 중">
                            <div className="bg-white px-4 py-3.5 rounded-2xl rounded-bl-sm border border-gray-100 shadow-sm flex gap-1">
                                {[0, 150, 300].map((d) => (
                                    <span
                                        key={d}
                                        className="w-2 h-2 bg-gray-300 rounded-full animate-bounce"
                                        style={{ animationDelay: `${d}ms` }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {failure && (
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                            <span>{failure.info.message}</span>
                            <div className="flex shrink-0 items-center">
                                {failure.info.kind === "login" && (
                                    <button onClick={openLoginModal} className="min-h-11 px-3 font-bold" aria-label="로그인">
                                        로그인
                                    </button>
                                )}
                                {(failure.info.kind === "retry" || failure.info.kind === "login") && (
                                    <button
                                        onClick={retry}
                                        className="min-h-11 inline-flex items-center gap-1 px-3 font-bold"
                                        aria-label="다시 시도"
                                    >
                                        <RotateCcw size={16} /> 다시 시도
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                    <div ref={endRef} />
                </div>
            </div>

            <div className="shrink-0 border-t border-gray-100 bg-white pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
                <div className="max-w-[640px] mx-auto px-4 pt-2">
                    {messages.length === 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-2">
                            {SUGGESTIONS.map((s) => (
                                <button
                                    key={s}
                                    onClick={() => submit(s)}
                                    disabled={sending}
                                    className="shrink-0 min-h-11 rounded-full border border-[#2E5A44]/30 px-4 text-sm font-medium text-[#2E5A44] disabled:opacity-50"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="flex items-end gap-2">
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value.slice(0, MAX_LENGTH))}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                                    e.preventDefault();
                                    submit(input);
                                }
                            }}
                            rows={1}
                            maxLength={MAX_LENGTH}
                            disabled={limitReached}
                            placeholder={limitReached ? "오늘은 더 이야기할 수 없어요" : "궁금한 책 이야기를 해보세요"}
                            aria-label="메시지 입력"
                            enterKeyHint="send"
                            className="flex-1 min-h-11 max-h-32 resize-none rounded-xl bg-gray-100 px-4 py-2.5 text-base text-gray-900 outline-none focus:ring-2 focus:ring-[#16A34A]"
                        />
                        <button
                            onClick={() => submit(input)}
                            disabled={!input.trim() || sending || limitReached}
                            className="min-w-11 min-h-11 flex items-center justify-center rounded-xl bg-[#16A34A] text-white disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="보내기"
                        >
                            <Send size={20} />
                        </button>
                    </div>
                    <p className="pt-1 text-right text-[11px] text-gray-400">
                        {input.length}/{MAX_LENGTH}
                    </p>
                </div>
            </div>
        </div>
    );
}
