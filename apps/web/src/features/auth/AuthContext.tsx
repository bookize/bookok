"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { FirebaseAuthentication, type User } from "@capacitor-firebase/authentication";
import { initFirebase, isFirebaseConfigured } from "@shared/lib/firebase";
import { setAuthTokenGetter } from "@shared/api/client";

export interface AppUser {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
}

interface AuthContextType {
    user: AppUser | null;
    /** 최초 인증 상태 확인이 끝났는지. false 인 동안에는 로그인/로그아웃 UI를 확정하지 않는다. */
    isInitialized: boolean;
    /** Firebase 설정이 있는지. false 이면 로그인 버튼을 눌러도 안내만 보여준다. */
    isConfigured: boolean;
    signInWithGoogle: () => Promise<void>;
    signInWithApple: () => Promise<void>;
    /**
     * 지금 로그인한 방법(구글·애플)으로 다시 로그인한다. 탈퇴처럼 최근 로그인이 필요한 요청에서 서버가
     * `reauth_required`(마지막 로그인이 5분을 넘음)를 돌려줄 때 쓴다. 사용자가 창을 닫으면 취소 오류가 난다.
     */
    reauthenticate: () => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const toAppUser = (u: User | null): AppUser | null =>
    u ? { uid: u.uid, email: u.email, displayName: u.displayName, photoURL: u.photoUrl } : null;

/**
 * 인증 상태 관리 (Firebase Authentication).
 *
 * 주의: authStateChange 리스너 안에서는 상태만 갱신한다. 사용자 데이터 조회 같은 무거운 작업은
 * 이 컨텍스트가 아니라 화면(컴포넌트)에서 user 변화에 반응해 실행한다. (키즈 앱에서 인증 락과
 * 충돌해 영구 로딩이 생겼던 구조를 반복하지 않기 위함)
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<AppUser | null>(null);
    // Firebase 설정이 없으면 확인할 인증 상태가 없으므로 처음부터 초기화 완료로 본다.
    const [isInitialized, setIsInitialized] = useState(!isFirebaseConfigured);

    useEffect(() => {
        if (!initFirebase()) return;

        let cancelled = false;
        let removeListener: (() => Promise<void>) | undefined;

        // API 클라이언트가 호출 시점마다 최신 ID 토큰(만료 시 자동 갱신)을 얻는다.
        setAuthTokenGetter(async () => {
            const { token } = await FirebaseAuthentication.getIdToken();
            return token ?? null;
        });

        (async () => {
            const handle = await FirebaseAuthentication.addListener("authStateChange", ({ user: next }) => {
                if (!cancelled) setUser(toAppUser(next));
            });
            removeListener = () => handle.remove();
            try {
                const { user: current } = await FirebaseAuthentication.getCurrentUser();
                if (!cancelled) setUser(toAppUser(current));
            } finally {
                if (!cancelled) setIsInitialized(true);
            }
        })().catch(() => {
            if (!cancelled) setIsInitialized(true);
        });

        return () => {
            cancelled = true;
            setAuthTokenGetter(null);
            void removeListener?.();
        };
    }, []);

    const signInWithGoogle = useCallback(async () => {
        if (!initFirebase()) throw new Error("로그인 설정이 아직 준비되지 않았어요.");
        await FirebaseAuthentication.signInWithGoogle();
    }, []);

    const signInWithApple = useCallback(async () => {
        if (!initFirebase()) throw new Error("로그인 설정이 아직 준비되지 않았어요.");
        await FirebaseAuthentication.signInWithApple();
    }, []);

    const reauthenticate = useCallback(async () => {
        if (!initFirebase()) throw new Error("로그인 설정이 아직 준비되지 않았어요.");
        const { user: current } = await FirebaseAuthentication.getCurrentUser();
        if (current?.providerData.some((p) => p.providerId === "apple.com")) {
            await FirebaseAuthentication.signInWithApple();
        } else {
            await FirebaseAuthentication.signInWithGoogle();
        }
        // 방금 로그인한 세션의 토큰으로 갱신해 두어, 바로 이어지는 요청이 새 로그인 시각을 쓰게 한다
        await FirebaseAuthentication.getIdToken({ forceRefresh: true });
    }, []);

    const signOut = useCallback(async () => {
        if (!isFirebaseConfigured) return;
        await FirebaseAuthentication.signOut();
        setUser(null);
    }, []);

    const value = useMemo(
        () => ({
            user,
            isInitialized,
            isConfigured: isFirebaseConfigured,
            signInWithGoogle,
            signInWithApple,
            reauthenticate,
            signOut,
        }),
        [user, isInitialized, signInWithGoogle, signInWithApple, reauthenticate, signOut],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) throw new Error("useAuth must be used within an AuthProvider");
    return context;
};

/** 사용자가 로그인 창을 닫거나 취소한 경우인지 (오류 토스트를 띄우지 않기 위함) */
export function isAuthCancelled(err: unknown): boolean {
    const text = `${(err as { code?: string })?.code ?? ""} ${(err as { message?: string })?.message ?? ""}`.toLowerCase();
    return /cancel|popup-closed|1001|12501/.test(text);
}
