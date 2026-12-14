import ChatScreen from "@features/chat/ChatScreen";

// TODO(P4): 실제 AI 사서 — API `POST /v1/chat`. 현재는 src/shared/api/chat.ts의 MOCK 응답기로 동작한다.
export default function ChatPage() {
    return <ChatScreen />;
}
