import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, setAuthTokenProvider } from "../api";
import { deleteMe } from "../api/bookok";
import { useMockStore } from "../mock";
import { FIREBASE_READY } from "./config";
import type { AuthBackend, AuthUser, EmailCredentials, SignInMethod } from "./types";

interface AuthContextValue {
  /** 로그인한 사용자. 로그인하지 않았으면 null */
  user: AuthUser | null;
  /** 저장된 로그인을 복원하는 중(앱을 막 켠 직후) */
  initializing: boolean;
  /** 이 빌드에서 쓸 수 있는 로그인 방식 */
  methods: SignInMethod[];
  /** 사용자가 취소하면 AuthCancelledError를 던진다 */
  signIn: (method: SignInMethod, credentials?: EmailCredentials) => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * 탈퇴를 요청한다(7일 유예, 그 안에는 같은 계정으로 로그인해 복구할 수 있다). 본인 확인을 위해 로그인한 방식으로 다시
   * 로그인한 뒤 `DELETE /api/v1/me`를 부르고, 끝나면 로그아웃한다. 이메일 로그인(개발 빌드)은 `password`가 필요하다.
   * 사용자가 본인 확인을 취소하면 AuthCancelledError를 던지고 탈퇴하지 않는다.
   */
  deleteAccount: (options?: { password?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Firebase 설정 파일이 있는 빌드에서만 실제 로그인을 불러온다. 네이티브 모듈이 빠진 오래된 개발 빌드처럼
 * 불러오기에 실패해도 앱이 죽지 않고 목업 로그인으로 돌아간다. **목업은 개발 빌드(`__DEV__`)에서만 쓴다.**
 * 릴리스 빌드에서 설정이 빠졌는데 목업으로 동작하면 사용자는 가짜 로그인과 샘플 데이터를 진짜로 믿게 되므로,
 * 릴리스에서는 로그인 방식을 내놓지 않고 안내만 보여 준다.
 */
function loadBackend(): AuthBackend | null {
  if (!FIREBASE_READY) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("./firebase") as typeof import("./firebase")).createFirebaseBackend();
  } catch {
    console.warn("[auth] Firebase를 불러오지 못했습니다. 개발 빌드는 목업 로그인으로 동작하니 개발 빌드를 다시 만들어야 할 수 있어요.");
    return null;
  }
}

const MOCK_METHODS: SignInMethod[] = ["google", "apple"];
/** 실제 로그인(backend)이 없는 빌드에서 내놓는 로그인 방식. 개발 빌드만 목업을 허용한다. */
const FALLBACK_METHODS: SignInMethod[] = __DEV__ ? MOCK_METHODS : [];

export function AuthProvider({ children }: { children: ReactNode }) {
  const mock = useMockStore();
  const backend = useMemo(() => loadBackend(), []);
  const [firebaseUser, setFirebaseUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(backend !== null);

  useEffect(() => {
    if (!backend) return;
    setAuthTokenProvider(() => backend.getIdToken());
    const unsubscribe = backend.subscribe((next) => {
      setFirebaseUser(next);
      setInitializing(false);
    });
    return () => {
      unsubscribe();
      setAuthTokenProvider(null);
    };
  }, [backend]);

  const mockUser = useMemo<AuthUser | null>(
    () => (mock.user ? { uid: "mock", displayName: mock.user.displayName, email: mock.user.email, method: "mock" } : null),
    [mock.user],
  );

  const { signIn: mockSignIn, signOut: mockSignOut } = mock;
  const signIn = useCallback(
    async (method: SignInMethod, credentials?: EmailCredentials) => {
      if (backend) return backend.signIn(method, credentials);
      // 릴리스 빌드에서는 가짜 로그인을 만들지 않는다(login.tsx도 이때 방식 목록이 비어 안내만 보여 준다)
      if (!__DEV__) throw new Error("로그인을 사용할 수 없는 빌드입니다.");
      await new Promise((resolve) => setTimeout(resolve, 500)); // 목업: 로그인하는 것처럼 잠깐 기다린다
      mockSignIn(method === "apple" ? "apple" : "google");
    },
    [backend, mockSignIn],
  );
  const signOut = useCallback(async () => {
    if (backend) return backend.signOut();
    mockSignOut();
  }, [backend, mockSignOut]);

  const deleteAccount = useCallback(
    async (options?: { password?: string }) => {
      if (!backend) {
        // 목업(개발 빌드 전용): 서버 요청 없이 로컬 로그인 상태만 지운다. 릴리스에는 이 경로가 없다(로그인 자체가 막혀 있다).
        if (!__DEV__) throw new Error("계정을 삭제할 수 없는 빌드입니다.");
        await new Promise((resolve) => setTimeout(resolve, 500));
        mockSignOut();
        return;
      }
      const { appleAuthorizationCode } = await backend.reauthenticate(options);
      try {
        await deleteMe(appleAuthorizationCode ? { app: "adult", appleAuthorizationCode } : undefined);
      } catch (e) {
        // 이미 탈퇴 처리 중(403 account_deleted)이면 하려던 일은 이미 됐으니 로그아웃으로 마무리한다.
        if (!(e instanceof ApiError && e.status === 403 && e.code === "account_deleted")) throw e;
      }
      // 탈퇴는 이미 접수됐다. 로그아웃이 실패해도 오류로 알리지 않는다(남아 있어도 서버가 403으로 막고, 다음에 복구 안내가 나온다).
      await backend.signOut().catch(() => undefined);
    },
    [backend, mockSignOut],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: backend ? firebaseUser : mockUser,
      initializing,
      methods: backend ? backend.methods : FALLBACK_METHODS,
      signIn,
      signOut,
      deleteAccount,
    }),
    [backend, firebaseUser, mockUser, initializing, signIn, signOut, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth는 AuthProvider 안에서만 쓸 수 있어요.");
  return value;
}
