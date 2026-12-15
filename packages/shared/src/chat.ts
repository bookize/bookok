/**
 * AI 사서 채팅(`POST /api/v1/librarian/messages`)의 순수 로직: 서버에 보낼 이전 대화 다듬기와 오류 분류.
 *
 * 상한은 bookok-api의 `app/modules/bookok/librarian/schemas.py`와 같다. 화면·네트워크와 무관해서 Node 테스트로
 * 확인한다(웹 앱에는 단위 테스트 설정이 없다).
 */

/** 이번에 보내는 말의 서버 상한(글자). 화면 입력창은 이보다 짧게 제한한다. */
export const CHAT_MESSAGE_MAX_LENGTH = 1000;
/** 서버가 받는 이전 대화 개수 상한. 넘기면 서버가 400으로 거절한다. */
export const CHAT_HISTORY_MAX_COUNT = 20;
/** 이전 대화 한 줄의 서버 상한(글자). */
export const CHAT_HISTORY_ITEM_MAX_LENGTH = 2000;

export type ChatRole = "user" | "assistant";

export interface ChatTurn {
  role: ChatRole;
  content: string;
}

/**
 * 화면의 대화 목록을 서버가 받는 이전 대화로 다듬는다: 앞뒤 공백을 자르고, 빈 줄은 버리고, 한 줄은 2000자,
 * 전체는 최근 20개까지만 남긴다(오래된 것부터 버린다, 순서는 그대로). 서버는 어차피 최근 4000자만 AI에 보낸다.
 */
export function toChatHistory(messages: readonly ChatTurn[]): ChatTurn[] {
  return messages
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, CHAT_HISTORY_ITEM_MAX_LENGTH) }))
    .filter((m) => m.content.length > 0)
    .slice(-CHAT_HISTORY_MAX_COUNT);
}

/**
 * 실패를 화면이 다르게 다룰 종류로 나눈다.
 * - login: 비로그인(401). 로그인 유도 + 로그인 뒤 다시 시도
 * - limit: 하루 한도 소진(429). 내일 다시, 오늘은 더 보내지 못한다
 * - blocked: 탈퇴 유예 중 등 이용할 수 없는 계정(403). 재시도해도 소용없다
 * - input: 서버가 입력을 거절(400). 내용을 고쳐야 한다
 * - retry: 일시 장애·네트워크·서버 오류. 잠시 뒤 같은 요청을 다시 보내면 된다
 */
export type ChatFailureKind = "login" | "limit" | "blocked" | "input" | "retry";

export interface ChatFailure {
  kind: ChatFailureKind;
  /** 사용자에게 그대로 보여줄 문장 */
  message: string;
}

/** HTTP 상태와 서버 오류 코드(`account_deleted` 등)로 실패 종류를 정한다. 상태 0은 네트워크 오류다. */
export function classifyChatError(status: number, code?: string): ChatFailure {
  if (status === 401) return { kind: "login", message: "AI 사서와 이야기하려면 로그인이 필요해요." };
  if (status === 403) {
    return code === "account_deleted"
      ? { kind: "blocked", message: "탈퇴를 요청한 계정이에요. 계정을 복구한 뒤 이용할 수 있어요." }
      : { kind: "blocked", message: "지금은 이용할 수 없는 요청이에요." };
  }
  if (status === 429) {
    return { kind: "limit", message: "오늘 나눌 수 있는 대화를 모두 사용했어요. 내일 다시 이야기해요." };
  }
  if (status === 400) return { kind: "input", message: "보낼 수 없는 메시지예요. 내용을 확인해 주세요." };
  if (status === 0) return { kind: "retry", message: "네트워크 연결을 확인하고 다시 시도해 주세요." };
  return { kind: "retry", message: "AI 사서가 잠시 쉬고 있어요. 잠시 후 다시 시도해 주세요." };
}
