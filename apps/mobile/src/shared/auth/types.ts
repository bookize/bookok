/** 로그인 방식. 서버는 토큰의 제공업체를 google·apple·email·kakao로 구분한다(bookok-api `app/core/auth.py`). */
export type SignInMethod = "google" | "apple" | "email";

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
}
