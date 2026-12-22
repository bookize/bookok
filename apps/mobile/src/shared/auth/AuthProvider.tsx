import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setAuthTokenProvider } from "../api";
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
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Firebase 설정 파일이 있는 빌드에서만 실제 로그인을 불러온다. 네이티브 모듈이 빠진 오래된 개발 빌드처럼
 * 불러오기에 실패해도 앱이 죽지 않고 목업 로그인으로 돌아간다.
 */
function loadBackend(): AuthBackend | null {
  if (!FIREBASE_READY) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require("./firebase") as typeof import("./firebase")).createFirebaseBackend();
  } catch {
    console.warn("[auth] Firebase를 불러오지 못해 목업 로그인으로 동작합니다. 개발 빌드를 다시 만들어야 할 수 있어요.");
    return null;
  }
}

const MOCK_METHODS: SignInMethod[] = ["google", "apple"];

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
      await new Promise((resolve) => setTimeout(resolve, 500)); // 목업: 로그인하는 것처럼 잠깐 기다린다
      mockSignIn(method === "apple" ? "apple" : "google");
    },
    [backend, mockSignIn],
  );
  const signOut = useCallback(async () => {
    if (backend) return backend.signOut();
    mockSignOut();
  }, [backend, mockSignOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: backend ? firebaseUser : mockUser,
      initializing,
      methods: backend ? backend.methods : MOCK_METHODS,
      signIn,
      signOut,
    }),
    [backend, firebaseUser, mockUser, initializing, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth는 AuthProvider 안에서만 쓸 수 있어요.");
  return value;
}
