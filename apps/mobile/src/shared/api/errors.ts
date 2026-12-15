import { ApiError, NetworkError } from "./http";

/** API/네트워크 오류를 사용자용 짧은 한국어 문장으로 바꾼다. */
export function describeError(err: unknown): string {
  if (err instanceof NetworkError) {
    return err.timedOut ? "응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요." : "인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
  }
  if (err instanceof ApiError) {
    if (err.status === 429) {
      if (err.reason === "minute") return "요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.";
      if (err.reason === "daily") return "오늘 이용 횟수를 모두 썼어요. 내일 다시 이용해 주세요.";
      if (err.reason === "global") return "지금 이용량이 많아 잠시 쉬고 있어요. 나중에 다시 시도해 주세요.";
      return "잠시 후 다시 시도해 주세요.";
    }
    if (err.status === 401) {
      return err.code === "reauth_required" ? "보안을 위해 다시 로그인한 뒤 시도해 주세요." : "로그인이 필요해요.";
    }
    if (err.status === 403 && err.code === "account_deleted") {
      return "탈퇴 처리 중인 계정이에요. 복구 후 이용해 주세요.";
    }
    if (err.status === 503) return "지금은 잠시 이용할 수 없어요. 조금 뒤 다시 시도해 주세요.";
    if (err.status === 400) return "입력한 내용을 다시 확인해 주세요.";
    if (err.status === 404) return "요청한 정보를 찾을 수 없어요.";
  }
  return "알 수 없는 문제가 생겼어요. 다시 시도해 주세요.";
}
