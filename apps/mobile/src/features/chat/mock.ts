import type { MockBook } from "@/shared/mock";

/** AI 사서 데모 응답기. 고정 문구만 돌려주며 입력은 저장·로깅하지 않는다. */
export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** 사서가 답과 함께 추천한 책(최대 3권). 답 아래에 카드로 보인다 */
  books?: MockBook[];
}

export const MAX_LENGTH = 500;
// 사서는 책 추천에 주제가 필요하다(주제가 없으면 취향을 되묻는다). 바로 책이 나오는 구체적인 말을 보여 준다.
export const SUGGESTIONS = ["지친 마음에 위로가 되는 책 추천해줘", "재테크 입문 책 추천해줘", "내 독서 통계 알려줘"];

const MOCK_LABEL = "[데모 답변]";

function pickReply(message: string): string {
  const text = message.replace(/\s+/g, "");
  if (/안녕|하이|반가|hello|hi/i.test(text)) {
    return "안녕하세요, 북콕 AI 사서예요. 아직 준비 중이라 지금은 미리보기 답변만 드릴 수 있어요. 정식 오픈하면 읽은 책을 바탕으로 이야기를 나눌 수 있어요.";
  }
  if (/추천|다음에읽|읽을책/.test(text)) {
    return "정식 오픈 후에는 내가 기록한 책의 분야와 평점을 바탕으로 다음에 읽을 책을 골라 드릴 예정이에요. 지금은 데모라서 실제 책을 추천하지는 않아요.";
  }
  if (/통계|얼마나|몇권|독서량|기록/.test(text)) {
    return "정식 오픈 후에는 이번 달 독서량, 자주 읽는 분야 같은 내 독서 통계를 요약해 드릴 예정이에요. 지금은 데모라서 실제 기록을 불러오지 않아요. 마이페이지와 기록 탭에서 직접 확인할 수 있어요.";
  }
  return "질문 고마워요. 지금은 데모 화면이라 질문에 맞는 답변을 만들지는 못해요. 정식 오픈하면 책 추천, 독서 통계, 책 이야기를 함께 나눌 수 있어요.";
}

export function replyTo(message: string): string {
  return `${MOCK_LABEL} ${pickReply(message)}`;
}
