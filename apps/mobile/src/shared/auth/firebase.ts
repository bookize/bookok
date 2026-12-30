/**
 * Firebase 로그인 구현(네이티브). 이 파일은 설정 파일이 있는 빌드에서만 불러온다(AuthProvider가 지연 로드).
 * 서버는 운영 Firebase 프로젝트(bookok-491905)가 발급한 ID 토큰만 받는다.
 *
 * 개인정보: uid·이메일·이름·토큰을 로그에 남기지 않는다.
 */
import { Platform } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import {
  AppleAuthProvider,
  GoogleAuthProvider,
  getAuth,
  getIdToken,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "@react-native-firebase/auth";
import { GOOGLE_WEB_CLIENT_ID } from "./config";
import { AuthCancelledError, type AuthBackend, type AuthUser, type EmailCredentials, type SignInMethod } from "./types";

type FirebaseUser = NonNullable<ReturnType<typeof getAuth>["currentUser"]>;

function methodOf(user: FirebaseUser): SignInMethod {
  const id = user.providerData[0]?.providerId;
  if (id === "google.com") return "google";
  if (id === "apple.com") return "apple";
  return "email";
}

function toAuthUser(user: FirebaseUser): AuthUser {
  const email = user.email ?? "";
  return {
    uid: user.uid,
    displayName: user.displayName ?? (email ? email.split("@")[0] : "북콕 회원"),
    email,
    method: methodOf(user),
  };
}

let googleConfigured = false;
function configureGoogle(): void {
  if (googleConfigured) return;
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  googleConfigured = true;
}

async function signInWithGoogle(): Promise<void> {
  configureGoogle();
  await GoogleSignin.hasPlayServices();
  const res = await GoogleSignin.signIn();
  if (res.type !== "success") throw new AuthCancelledError();
  const idToken = res.data.idToken;
  if (!idToken) throw new Error("Google ID 토큰을 받지 못했어요.");
  await signInWithCredential(getAuth(), GoogleAuthProvider.credential(idToken));
}

async function signInWithApple(): Promise<void> {
  // Apple에는 해시한 nonce를, Firebase에는 원본 nonce를 준다(토큰 재사용 공격 방지).
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
  } catch (err) {
    if ((err as { code?: string }).code === "ERR_REQUEST_CANCELED") throw new AuthCancelledError();
    throw err;
  }
  if (!credential.identityToken) throw new Error("Apple ID 토큰을 받지 못했어요.");
  await signInWithCredential(getAuth(), AppleAuthProvider.credential(credential.identityToken, rawNonce));
}

async function signInWithEmail({ email, password }: EmailCredentials): Promise<void> {
  await signInWithEmailAndPassword(getAuth(), email.trim(), password);
}

export function createFirebaseBackend(): AuthBackend {
  const methods: SignInMethod[] = ["google"];
  if (Platform.OS === "ios") methods.push("apple");
  // 개발 전용: 테스트 계정(이메일·비밀번호)으로 실제 토큰을 받아 서버 흐름을 확인한다. 릴리스 빌드에는 나타나지 않는다.
  if (__DEV__) methods.push("email");

  return {
    methods,
    subscribe(listener) {
      return onAuthStateChanged(getAuth(), (user) => listener(user ? toAuthUser(user) : null));
    },
    async signIn(method, credentials) {
      if (method === "google") return signInWithGoogle();
      if (method === "apple") return signInWithApple();
      if (!credentials) throw new Error("이메일과 비밀번호가 필요해요.");
      return signInWithEmail(credentials);
    },
    async signOut() {
      await firebaseSignOut(getAuth());
      // Google 계정 선택 상태도 비운다. 로그인한 적 없으면 실패할 수 있어 무시한다.
      await GoogleSignin.signOut().catch(() => undefined);
    },
    async getIdToken(forceRefresh = false) {
      const user = getAuth().currentUser;
      return user ? getIdToken(user, forceRefresh) : null;
    },
  };
}
