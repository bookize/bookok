import { ApiError, NetworkError, describeError } from "@/shared/api";
import { describeReauthError } from "@/shared/auth";

/**
 * 계정 삭제 중 생긴 오류를 대화상자에 보여 줄 문구로 바꾼다. 취소는 null(알리지 않고 대화상자를 유지한다).
 * 본인 확인(Firebase 재인증) 오류와 서버(`DELETE /api/v1/me`) 오류를 함께 다룬다.
 */
export function describeDeleteError(err: unknown): string | null {
  if (err instanceof ApiError || err instanceof NetworkError) {
    // Apple 회원의 authorization code가 없거나 5분이 지났거나 이미 쓰였을 때(서버가 400)
    if (err instanceof ApiError && err.status === 400 && (err.field === "appleAuthorizationCode" || err.field === "app")) {
      return "Apple 인증이 만료됐거나 올바르지 않아요. 다시 시도해 주세요.";
    }
    return describeError(err);
  }
  return describeReauthError(err);
}
