import type { ApiConsent, ApiConsentType } from "@/shared/api/bookok";

/** 성인 앱이 가입(최초 로그인)할 때 받는 필수 동의. 순서는 화면에 보이는 순서이자 서버에 기록하는 순서다. */
export const REQUIRED_CONSENTS = ["terms", "privacy", "age14"] as const satisfies readonly ApiConsentType[];
export type RequiredConsent = (typeof REQUIRED_CONSENTS)[number];

/** 동의를 받는 앱. 키즈·웹에서 한 동의는 성인 앱의 동의로 치지 않는다(앱마다 약관이 다르다). */
export const CONSENT_APP = "adult" as const;

/**
 * 동의 버전은 약관·처리방침 본문의 시행일로 정한다("2026년 12월 30일" → "2026-12-30"). 본문을 새로 확정해
 * 시행일이 바뀌면 버전이 바뀌어 다시 동의를 받는다. 읽지 못하면 원문을 그대로 쓴다(서버는 1~50자만 본다).
 */
export function consentVersionFromDate(effectiveDate: string): string {
  const m = effectiveDate.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  if (!m) return effectiveDate.trim().slice(0, 50) || "unknown";
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

/**
 * 아직 받지 못한 필수 동의를 가려낸다.
 * - 이 앱(adult)에서 한, 철회하지 않은 동의만 센다
 * - 이용약관·개인정보 처리방침은 현재 버전으로 동의한 것만 인정한다(본문이 바뀌면 다시 받는다)
 * - 만 14세 이상 확인은 약관 버전과 상관없어 한 번이면 된다
 */
export function missingConsents(consents: readonly ApiConsent[], version: string): RequiredConsent[] {
  return REQUIRED_CONSENTS.filter(
    (type) =>
      !consents.some(
        (c) => c.app === CONSENT_APP && c.consentType === type && c.withdrawnAt === null && (type === "age14" || c.version === version),
      ),
  );
}
