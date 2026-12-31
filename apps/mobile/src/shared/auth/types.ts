/** 로그인 방식. 서버는 토큰의 제공업체를 google·apple·email·kakao로 구분한다(bookok-api `app/core/auth.py`). */
export type SignInMethod = "google" | "apple" | "kakao" | "email";

/** 화면이 보는 로그인 사용자. `displayName`·`email`은 기존 목업 사용자(MockUser)와 같은 모양이다. */
export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
  method: SignInMethod | "mock";
}

/** 사용자가 로그인 창을 닫거나 취소했다. 오류로 보여 주지 않는다. */
export class AuthCancelledError extends Error {
  constructor() {
    super("로그인을 취소했어요.");
    this.name = "AuthCancelledError";
  }
}

export interface EmailCredentials {
  email: string;
  password: string;
}

/**
 * 본인 확인(재인증) 결과. Apple로 로그인한 적 있는 회원은 탈퇴 요청에 실어 보낼 authorization code를 받는다
 * (Apple 로그인을 다시 받아 얻은 것으로 5분 안에 1번만 쓸 수 있다). 그 밖의 회원은 null.
 */
export interface ReauthResult {
  appleAuthorizationCode: string | null;
}

/** 실제 로그인 구현(Firebase)이 따르는 약속. 설정 파일이 없는 빌드에서는 목업이 대신한다. */
export interface AuthBackend {
  /** 이 빌드에서 쓸 수 있는 로그인 방식 */
  methods: SignInMethod[];
  /** 로그인 상태가 바뀔 때마다 알려 준다. 처음 한 번은 저장된 로그인을 복원한 결과다. */
  subscribe(listener: (user: AuthUser | null) => void): () => void;
  signIn(method: SignInMethod, credentials?: EmailCredentials): Promise<void>;
  signOut(): Promise<void>;
  /** 서버 호출에 붙일 Firebase ID 토큰. 로그인하지 않았으면 null. */
  getIdToken(forceRefresh?: boolean): Promise<string | null>;
  /**
   * 탈퇴처럼 최근 로그인(5분 이내)이 필요한 요청 전에, 지금 로그인한 방식으로 다시 로그인해 본인을 확인한다.
   * 끝나면 ID 토큰을 새로 받아 둬서 서버가 보는 `auth_time`이 지금으로 바뀐다. 이메일 로그인은 비밀번호를 받는다.
   * 사용자가 취소하면 AuthCancelledError를 던진다.
   */
  reauthenticate(options?: { password?: string }): Promise<ReauthResult>;
}
