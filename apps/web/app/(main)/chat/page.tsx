import ChatScreen from "@features/chat/ChatScreen";

// AI 사서: 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 있으면 bookok-api(`POST /api/v1/librarian/messages`)를,
// 없으면 src/shared/api/chat.ts의 데모 응답기를 쓴다.
export default function ChatPage() {
    return <ChatScreen />;
}
