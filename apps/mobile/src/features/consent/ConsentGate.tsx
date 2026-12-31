import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronLeft, ChevronRight } from "lucide-react-native";
import { LIVE_API, describeError } from "@/shared/api";
import { getConsents, postConsent } from "@/shared/api/bookok";
import { useAccountVersion, useAuth } from "@/shared/auth";
import { COLORS } from "@/shared/lib/site";
import { LegalBody } from "@/features/mypage/LegalDocument";
import { LEGAL_EFFECTIVE_DATE, PRIVACY_SECTIONS, TERMS_SECTIONS } from "@/features/mypage/legal-content";
import { CONSENT_APP, consentVersionFromDate, missingConsents, type RequiredConsent } from "./consents";

const VERSION = consentVersionFromDate(LEGAL_EFFECTIVE_DATE);

const LABELS: Record<RequiredConsent, string> = {
  terms: "이용약관에 동의합니다",
  privacy: "개인정보 처리방침에 동의합니다",
  age14: "만 14세 이상입니다",
};

type Doc = "terms" | "privacy";
const DOCS: Record<Doc, { title: string; sections: typeof TERMS_SECTIONS }> = {
  terms: { title: "이용약관", sections: TERMS_SECTIONS },
  privacy: { title: "개인정보처리방침", sections: PRIVACY_SECTIONS },
};

interface Pending {
  uid: string;
  missing: RequiredConsent[];
}

/**
 * 가입(최초 로그인) 때 필수 약관 동의와 만 14세 이상 확인을 받는다. 서버는 동의 이력만 쌓고 강제하지 않으므로 앱이 막는다.
 * 로그인한 회원이 바뀔 때마다 `GET /api/v1/me/consents`로 확인해서, 이 앱(adult)에서 현재 버전에 동의하지 않은 항목이
 * 있으면 전체 화면으로 받는다. 동의하지 않으면 서비스를 쓸 수 없으니 로그아웃한다.
 * 확인하지 못하면(네트워크 오류, 탈퇴 유예 중 403) 이번에는 묻지 않고 다음 접속에 다시 확인한다. 탈퇴 유예 계정은
 * 복구 안내가 먼저 뜨고, 복구한 뒤 다시 확인한다(`useAccountVersion`).
 */
export default function ConsentGate() {
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const accountVersion = useAccountVersion();
  // 목업 로그인이나 서버 주소가 없는 환경에서는 서버에 기록할 수 없다
  const uid = user && user.method !== "mock" && LIVE_API ? user.uid : null;

  const [pending, setPending] = useState<Pending | null>(null);
  const [checked, setChecked] = useState<RequiredConsent[]>([]);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guard = useRef(false);
  /** 이번에 이미 서버에 기록한 항목. 일부만 기록되고 실패해 다시 누를 때 같은 동의를 또 쌓지 않는다. */
  const saved = useRef<Set<RequiredConsent>>(new Set());

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getConsents()
      .then((list) => {
        if (!alive) return;
        const missing = missingConsents(list, VERSION);
        saved.current = new Set();
        setChecked([]);
        setDoc(null);
        setError(null);
        setPending(missing.length > 0 ? { uid, missing } : null);
      })
      .catch(() => {
        // 확인하지 못했다. 다른 화면이 각자 오류를 보여 주고, 다음 접속에 다시 확인한다.
      });
    return () => {
      alive = false;
    };
  }, [uid, accountVersion]);

  const open = !!uid && pending?.uid === uid;
  const missing = open ? pending.missing : [];
  const allChecked = missing.length > 0 && missing.every((t) => checked.includes(t));

  const toggle = (type: RequiredConsent) => setChecked((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  const toggleAll = () => setChecked(allChecked ? [] : [...missing]);

  const agree = async () => {
    if (guard.current || !pending || !allChecked) return;
    guard.current = true;
    setBusy(true);
    setError(null);
    try {
      for (const type of pending.missing) {
        if (saved.current.has(type)) continue;
        await postConsent({ consentType: type, version: VERSION, app: CONSENT_APP });
        saved.current.add(type);
      }
      setPending(null);
    } catch (e) {
      setError(describeError(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  const decline = async () => {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setError(null);
    try {
      await signOut();
      setPending(null);
    } catch {
      // 로그아웃하지 못했다(예: iOS 키체인 오류). 화면을 닫으면 동의하지 않은 채 로그인 상태로 앱을 쓰게 되므로 열어 두고 알린다.
      setError("로그아웃하지 못했어요. 다시 시도해 주세요.");
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={open}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => {
        // 약관을 읽는 중이면 동의 화면으로 돌아간다. 동의 화면 자체는 뒤로 가기로 닫지 못한다.
        if (doc) setDoc(null);
      }}
    >
      <View accessibilityViewIsModal className="flex-1 bg-white" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {doc ? (
          <>
            <View className="h-14 flex-row items-center px-2">
              <Pressable onPress={() => setDoc(null)} accessibilityRole="button" accessibilityLabel="동의 화면으로 돌아가기" className="h-11 w-11 items-center justify-center">
                <ChevronLeft size={26} color="#1F2937" />
              </Pressable>
              <Text className="text-[17px] font-extrabold text-[#101828]">{DOCS[doc].title}</Text>
            </View>
            <ScrollView className="flex-1" contentContainerClassName="px-5 pt-4 pb-10" showsVerticalScrollIndicator={false}>
              <LegalBody title={DOCS[doc].title} sections={DOCS[doc].sections} />
            </ScrollView>
          </>
        ) : (
          <>
            <ScrollView className="flex-1" contentContainerClassName="px-6 pt-10 pb-6" showsVerticalScrollIndicator={false}>
              <Text accessibilityRole="header" className="text-[24px] font-black leading-tight tracking-tight text-brand">
                {"북콕을 시작하기 전에\n동의가 필요해요"}
              </Text>
              <Text className="mt-2 text-sm leading-relaxed text-gray-500">서비스를 이용하려면 아래 내용을 확인하고 동의해 주세요.</Text>

              <Pressable
                onPress={toggleAll}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allChecked }}
                accessibilityLabel="전체 동의"
                className="mt-8 min-h-[56px] flex-row items-center gap-3 rounded-2xl bg-gray-50 px-4 active:opacity-70"
              >
                <Box on={allChecked} />
                <Text className="text-[16px] font-black text-ink">전체 동의</Text>
              </Pressable>

              <View className="mt-2">
                {missing.map((type) => (
                  <View key={type} className="min-h-[56px] flex-row items-center">
                    <Pressable
                      onPress={() => toggle(type)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: checked.includes(type) }}
                      accessibilityLabel={`필수, ${LABELS[type]}`}
                      className="min-h-[56px] flex-1 flex-row items-center gap-3 px-4 active:opacity-70"
                    >
                      <Box on={checked.includes(type)} />
                      <Text className="flex-1 text-[15px] text-ink">
                        <Text className="font-bold text-cta">[필수] </Text>
                        {LABELS[type]}
                      </Text>
                    </Pressable>
                    {type === "terms" || type === "privacy" ? (
                      <Pressable
                        onPress={() => setDoc(type)}
                        accessibilityRole="button"
                        accessibilityLabel={`${DOCS[type].title} 보기`}
                        hitSlop={8}
                        className="h-11 flex-row items-center pl-2 pr-3 active:opacity-60"
                      >
                        <Text className="text-[13px] font-semibold text-gray-500">보기</Text>
                        <ChevronRight size={16} color={COLORS.gray400} />
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>

              {missing.includes("age14") ? (
                <Text className="mt-1 px-4 text-xs leading-relaxed text-gray-400">만 14세 미만은 보호자의 동의 없이 가입할 수 없어요.</Text>
              ) : null}

              {error ? (
                <Text accessibilityRole="alert" className="mt-5 px-1 text-sm font-medium leading-relaxed text-[#DC2626]">
                  {error}
                </Text>
              ) : null}
            </ScrollView>

            <View className="px-6 pb-4 pt-2">
              <Pressable
                onPress={agree}
                disabled={!allChecked || busy}
                accessibilityRole="button"
                accessibilityState={{ disabled: !allChecked || busy }}
                className={`h-14 items-center justify-center rounded-2xl ${allChecked ? "bg-cta active:opacity-80" : "bg-gray-200"}`}
              >
                <Text className={`text-[16px] font-bold ${allChecked ? "text-white" : "text-gray-400"}`}>{busy ? "처리 중..." : "동의하고 시작하기"}</Text>
              </Pressable>
              <Pressable onPress={decline} disabled={busy} accessibilityRole="button" className="mt-2 h-12 items-center justify-center active:opacity-60">
                <Text className="text-sm font-semibold text-gray-400">동의하지 않고 로그아웃</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

function Box({ on }: { on: boolean }) {
  return (
    <View className={`h-6 w-6 items-center justify-center rounded-full border ${on ? "border-cta bg-cta" : "border-gray-300 bg-white"}`}>
      {on ? <Check size={15} color="#FFFFFF" strokeWidth={3} /> : null}
    </View>
  );
}
