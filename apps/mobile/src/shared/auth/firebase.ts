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
  EmailAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  getAuth,
  getIdToken,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "@react-native-firebase/auth";
import { GOOGLE_WEB_CLIENT_ID, KAKAO_NATIVE_APP_KEY, KAKAO_READY } from "./config";
import { AuthCancelledError, type AuthBackend, type AuthUser, type EmailCredentials, type ReauthResult, type SignInMethod } from "./types";

type FirebaseUser = NonNullable<ReturnType<typeof getAuth>["currentUser"]>;

function methodOf(user: FirebaseUser): SignInMethod {
  const id = user.providerData[0]?.providerId;
  if (id === "google.com") return "google";
  if (id === "apple.com") return "apple";
  if (id === "oidc.kakao") return "kakao";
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

type FirebaseCredential = ReturnType<typeof GoogleAuthProvider.credential>;

/** Google 로그인 창을 띄워 Firebase 자격 증명을 만든다. 로그인과 재인증이 함께 쓴다. */
async function requestGoogleCredential(): Promise<FirebaseCredential> {
  configureGoogle();
  await GoogleSignin.hasPlayServices();
  const res = await GoogleSignin.signIn();
  if (res.type !== "success") throw new AuthCancelledError();
  const idToken = res.data.idToken;
  if (!idToken) throw new Error("Google ID 토큰을 받지 못했어요.");
  return GoogleAuthProvider.credential(idToken);
}

/**
 * Apple 로그인 창을 띄워 Firebase 자격 증명과 authorization code를 받는다. 로그인과 재인증이 함께 쓴다.
 * code는 탈퇴할 때 서버가 Apple 토큰을 해지하는 데 쓰며 5분 안에 1번만 쓸 수 있다.
 * `scopes`는 이름·이메일을 요청할지다(처음 가입할 때만 Apple이 준다).
 */
async function requestAppleCredential(scopes: boolean): Promise<{ credential: FirebaseCredential; authorizationCode: string | null }> {
  // Apple에는 해시한 nonce를, Firebase에는 원본 nonce를 준다(토큰 재사용 공격 방지).
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let apple: AppleAuthentication.AppleAuthenticationCredential;
  try {
    apple = await AppleAuthentication.signInAsync({
      requestedScopes: scopes ? [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL] : [],
      nonce: hashedNonce,
    });
  } catch (err) {
    if ((err as { code?: string }).code === "ERR_REQUEST_CANCELED") throw new AuthCancelledError();
    throw err;
  }
  if (!apple.identityToken) throw new Error("Apple ID 토큰을 받지 못했어요.");
  return { credential: AppleAuthProvider.credential(apple.identityToken, rawNonce), authorizationCode: apple.authorizationCode };
}

let kakaoInitialized = false;
async function ensureKakaoInitialized(): Promise<void> {
  if (kakaoInitialized) return;
  // 카카오 모듈은 이 기능을 켠 빌드에만 들어 있어서 쓸 때 불러온다. 없는 빌드에서 앱이 시작하자마자 죽지 않게 한다.
  const { initializeKakaoSDK } = await import("@react-native-kakao/core");
  await initializeKakaoSDK(KAKAO_NATIVE_APP_KEY);
  kakaoInitialized = true;
}

/**
 * 카카오 로그인 창을 띄워 Firebase 자격 증명을 만든다. 로그인과 재인증이 함께 쓴다.
 * 카카오가 준 OpenID Connect ID 토큰을 Firebase의 `oidc.kakao` 제공업체로 보낸다(북콕 키즈와 같은 방식).
 * 카카오 개발자 콘솔에서 OpenID Connect를 켜 둬야 ID 토큰이 온다.
 */
async function requestKakaoCredential(): Promise<FirebaseCredential> {
  await ensureKakaoInitialized();
  const { login } = await import("@react-native-kakao/user");
  let idToken: string | undefined;
  try {
    idToken = (await login()).idToken;
  } catch (err) {
    // 사용자가 로그인 창을 닫으면 SDK가 취소 오류를 던진다(오류 문구에 cancel이 들어 있다).
    const { code, message } = err as { code?: unknown; message?: unknown };
    if (/cancel/i.test(`${String(code ?? "")} ${String(message ?? "")}`)) throw new AuthCancelledError();
    throw err;
  }
  if (!idToken) throw new Error("카카오 ID 토큰을 받지 못했어요.");
  return new OAuthProvider("oidc.kakao").credential({ idToken });
}

/** 카카오 SDK에 남은 토큰을 지운다. 카카오로 로그인한 적이 없거나 실패해도 로그아웃은 막지 않는다. */
async function clearKakaoSession(): Promise<void> {
  try {
    await ensureKakaoInitialized();
    const { logout } = await import("@react-native-kakao/user");
    await logout();
  } catch {
    /* 무시 */
  }
}

async function signInWithGoogle(): Promise<void> {
  await signInWithCredential(getAuth(), await requestGoogleCredential());
}

async function signInWithKakao(): Promise<void> {
  await signInWithCredential(getAuth(), await requestKakaoCredential());
}

async function signInWithApple(): Promise<void> {
  const { credential } = await requestAppleCredential(true);
  await signInWithCredential(getAuth(), credential);
}

/** 앱에서 알 수 없는 상태라 사용자에게 안내만 하고 멈춘다(errors.ts가 문구를 붙인다). */
function reauthError(code: string): Error {
  return Object.assign(new Error(code), { code });
}

/**
 * 지금 로그인한 방식으로 다시 로그인한다. Apple로 로그인한 적 있으면(다른 방식과 연결된 계정 포함) 서버가 Apple 토큰 해지를 위해
 * code를 요구하므로 Apple로 확인한다. Apple 로그인은 iOS에서만 되니 그 밖의 기기에서는 안내만 한다.
 */
async function reauthenticate(options?: { password?: string }): Promise<ReauthResult> {
  const user = getAuth().currentUser;
  if (!user) throw reauthError("bookok/not-signed-in");
  const providers = user.providerData.map((p) => p.providerId);

  let appleAuthorizationCode: string | null = null;
  if (providers.includes("apple.com")) {
    if (Platform.OS !== "ios") throw reauthError("bookok/apple-reauth-ios-only");
    const apple = await requestAppleCredential(false);
    await reauthenticateWithCredential(user, apple.credential);
    appleAuthorizationCode = apple.authorizationCode;
  } else if (providers.includes("google.com")) {
    await reauthenticateWithCredential(user, await requestGoogleCredential());
  } else if (providers.includes("oidc.kakao")) {
    await reauthenticateWithCredential(user, await requestKakaoCredential());
  } else if (providers.includes("password") && user.email) {
    if (!options?.password) throw reauthError("auth/missing-password");
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, options.password));
  } else {
    throw reauthError("bookok/unsupported-provider");
  }

  // 서버는 ID 토큰의 `auth_time`으로 "최근에 로그인했는지"를 본다. 새 토큰을 받아 둬야 재인증이 반영된다.
  await getIdToken(user, true);
  return { appleAuthorizationCode };
}

async function signInWithEmail({ email, password }: EmailCredentials): Promise<void> {
  await signInWithEmailAndPassword(getAuth(), email.trim(), password);
}

export function createFirebaseBackend(): AuthBackend {
  const methods: SignInMethod[] = ["google"];
  // 카카오는 네이티브 앱 키가 들어간 빌드에서만 나타난다(app.config.js). 스토어 빌드는 키가 없으면 만들어지지 않는다.
  if (KAKAO_READY) methods.push("kakao");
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
      if (method === "kakao") return signInWithKakao();
      if (!credentials) throw new Error("이메일과 비밀번호가 필요해요.");
      return signInWithEmail(credentials);
    },
    async signOut() {
      const wasKakao = getAuth().currentUser?.providerData.some((p) => p.providerId === "oidc.kakao") ?? false;
      await firebaseSignOut(getAuth());
      if (wasKakao) await clearKakaoSession();
      // Google 계정 선택 상태도 비운다. 로그인한 적 없으면 실패할 수 있어 무시한다.
      await GoogleSignin.signOut().catch(() => undefined);
    },
    async getIdToken(forceRefresh = false) {
      const user = getAuth().currentUser;
      return user ? getIdToken(user, forceRefresh) : null;
    },
    reauthenticate,
  };
}
