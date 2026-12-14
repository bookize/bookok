/**
 * AI 사서 채팅 클라이언트 — 현재는 MOCK(데모) 응답기.
 *
 * TODO(P4): 실제 API `POST /v1/chat` (apps/api, OpenAI + 내 기록 맥락)이 준비되면
 * 이 함수 본문을 `apiFetch<ChatReply>("/v1/chat", { method: "POST", body: { history, message } })`로 교체한다.
 * 시그니처(`sendChatMessage`)와 타입은 유지해 화면 코드는 바꾸지 않는다.
 *
 * 주의: 대화 내용은 저장·로깅하지 않는다. 아래 답변은 고정된 일반 문구이며 실제 책 정보를 만들어내지 않는다.
 */

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
    role: ChatRole;
    content: string;
}

export interface ChatReply {
    content: string;
    /** true면 실제 AI가 아닌 데모 답변 */
    mock: boolean;
}

const MOCK_LABEL = "[데모 답변]";

function pickReply(message: string): string {
    const text = message.replace(/\s+/g, "");
    if (/안녕|하이|반가|hello|hi/i.test(text)) {
        return "안녕하세요, 북콕 AI 사서예요. 아직 준비 중이라 지금은 미리보기 답변만 드릴 수 있어요. 정식 오픈하면 읽은 책을 바탕으로 이야기를 나눌 수 있어요.";
    }
    if (/추천|다음에읽|읽을책/.test(text)) {
        return "정식 오픈 후에는 내가 기록한 책의 분야와 평점을 바탕으로 다음에 읽을 책을 골라 드릴 예정이에요. 지금은 데모라서 실제 책을 추천하지는 않아요. 대신 '추천' 탭에서 베스트셀러와 신간을 둘러볼 수 있어요.";
    }
    if (/통계|얼마나|몇권|독서량|기록/.test(text)) {
        return "정식 오픈 후에는 이번 달 독서량, 자주 읽는 분야 같은 내 독서 통계를 요약해 드릴 예정이에요. 지금은 데모라서 실제 기록을 불러오지 않아요. 마이페이지와 기록 탭에서 직접 확인할 수 있어요.";
    }
    return "질문 고마워요. 지금은 데모 화면이라 질문에 맞는 답변을 만들지는 못해요. 정식 오픈하면 책 추천, 독서 통계, 책 이야기를 함께 나눌 수 있어요.";
}

export async function sendChatMessage(history: ChatMessage[], message: string, signal?: AbortSignal): Promise<ChatReply> {
    void history; // 실제 API에서는 대화 맥락으로 전송된다.
    await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 700);
        signal?.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
        });
    });
    return { content: `${MOCK_LABEL} ${pickReply(message)}`, mock: true };
}
