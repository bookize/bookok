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
