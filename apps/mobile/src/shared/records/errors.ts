import { ApiError, describeError } from "../api";

/**
 * 기록 저장·수정·삭제가 실패했을 때 사용자에게 보여 줄 문장.
 * 같은 날짜 중복(409)은 새로 기록할 때와 날짜를 고칠 때 해야 할 일이 달라 `action`으로 가른다.
 */
export function describeRecordError(err: unknown, action: "create" | "update" = "create"): string {
  if (err instanceof ApiError) {
    if (err.status === 409 && err.code === "duplicate_record") {
      return action === "update"
        ? "그 날짜에 이미 같은 책의 기록이 있어요. 다른 날짜를 골라 주세요."
        : "이미 같은 날짜에 기록한 책이에요. 독서 분석의 내 서재에서 수정할 수 있어요.";
    }
    if (err.status === 404 && err.code === "book_not_found") return "이 책의 정보를 찾지 못해 기록할 수 없어요.";
    if (err.status === 404) return "기록을 찾을 수 없어요. 새로고침한 뒤 다시 확인해 주세요.";
    if (err.status === 429) return "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
  }
  return describeError(err);
}

/** 기록·통계를 불러오지 못했을 때의 문장 */
export function describeLoadError(err: unknown): string {
  return `불러오지 못했어요. ${describeError(err)}`;
}
