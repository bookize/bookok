/**
 * AI 사서 채팅 클라이언트. 서버 `POST /api/v1/librarian/messages`(bookok-api, 로그인 필수)를 부른다.
 *
 * 서버 주소(`NEXT_PUBLIC_API_BASE_URL`)가 없는 환경(로컬 개발)에서는 데모 응답기로 동작한다. 서버가 있는
 * 환경에서 실패하면 데모 답변으로 숨기지 않고 `ChatApiError`로 알린다(화면이 종류별로 안내한다).
 *
 * 서버는 대화를 저장하지 않는다. 앱이 최근 대화를 `history`로 보내고(최근 20개, `toChatHistory`),
 * 대화 내용은 앱에서도 저장·로깅하지 않는다.
 */
import { classifyChatError, toChatHistory, type ChatFailure, type ChatTurn } from "@bookok/shared";
import { ApiError, apiFetch } from "./client";

export type { ChatRole } from "@bookok/shared";
export type ChatMessage = ChatTurn;

export interface ChatReply {
    content: string;
    /** true면 실제 AI가 아닌 데모 답변 */
    mock: boolean;
}

/** 서버 주소가 설정되지 않은 환경에서는 데모로 동작한다. 빌드 때 정해지는 값이다. */
export const isChatMock = !process.env.NEXT_PUBLIC_API_BASE_URL;

/** 서버가 응답하지 못했을 때. `failure.kind`로 화면이 다르게 다룬다. */
export class ChatApiError extends Error {
    constructor(public readonly failure: ChatFailure) {
        super(failure.message);
        this.name = "ChatApiError";
    }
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

async function mockReply(message: string, signal?: AbortSignal): Promise<ChatReply> {
    await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 700);
        signal?.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
        });
    });
    return { content: `${MOCK_LABEL} ${pickReply(message)}`, mock: true };
}

export async function sendChatMessage(history: ChatMessage[], message: string, signal?: AbortSignal): Promise<ChatReply> {
    if (isChatMock) return mockReply(message, signal);

    try {
        const res = await apiFetch<{ content?: unknown }>("/api/v1/librarian/messages", {
            method: "POST",
            body: { message, history: toChatHistory(history) },
            signal,
        });
        if (typeof res?.content !== "string" || !res.content.trim()) throw new ChatApiError(classifyChatError(502));
        return { content: res.content, mock: false };
    } catch (e) {
        if (e instanceof ChatApiError) throw e;
        if (e instanceof ApiError) throw new ChatApiError(classifyChatError(e.status, e.code));
        throw e; // 중단(AbortError) 등은 그대로 던진다
    }
}
