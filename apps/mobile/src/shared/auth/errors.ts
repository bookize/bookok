import { AuthCancelledError } from "./types";

/** 로그인 오류를 사용자에게 보여 줄 문구로 바꾼다. 사용자가 취소한 경우는 null(보여 주지 않는다). */
export function describeAuthError(err: unknown): string | null {
  if (err instanceof AuthCancelledError) return null;
  const code = String((err as { code?: unknown } | null)?.code ?? "");
  switch (code) {
    case "auth/network-request-failed":
      return "인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
    case "auth/too-many-requests":
      return "시도가 너무 많았어요. 잠시 후 다시 시도해 주세요.";
    case "auth/user-disabled":
      return "사용할 수 없는 계정이에요.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "이메일 또는 비밀번호를 확인해 주세요.";
    case "auth/account-exists-with-different-credential":
      return "같은 이메일로 가입한 다른 로그인 방식이 있어요.";
    default:
      return "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}

/**
 * 본인 확인(재인증) 오류를 사용자에게 보여 줄 문구로 바꾼다. 취소는 null.
 * 네트워크·시도 횟수 같은 공통 오류는 로그인과 같은 문구를 쓰고, 재인증에만 있는 경우를 먼저 가른다.
 */
export function describeReauthError(err: unknown): string | null {
  if (err instanceof AuthCancelledError) return null;
  const code = String((err as { code?: unknown } | null)?.code ?? "");
  switch (code) {
    case "auth/user-mismatch":
      // 다른 Google·카카오 계정으로 로그인했을 때
      return "지금 로그인한 계정으로 다시 로그인해 주세요.";
    case "auth/missing-password":
      return "비밀번호를 입력해 주세요.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "비밀번호를 확인해 주세요.";
    case "bookok/apple-reauth-ios-only":
      return "Apple로 로그인한 계정은 iPhone·iPad의 북콕 앱에서 삭제할 수 있어요.";
    case "auth/network-request-failed":
    case "auth/too-many-requests":
    case "auth/user-disabled":
      return describeAuthError(err);
    default:
      return "본인 확인을 하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
}
