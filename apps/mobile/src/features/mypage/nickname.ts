/** 서버가 받는 닉네임 글자 수(`UpdateMeRequest`): 앞뒤 공백을 지운 뒤 1~20자 */
export const NICKNAME_MAX = 20;

/** 글자 수. 서버(Python)는 유니코드 글자 단위로 세므로 이모지 같은 두 칸짜리 문자도 한 글자로 센다. */
export function nicknameLength(value: string): number {
  return Array.from(value).length;
}

export type NicknameCheck = { ok: true; value: string } | { ok: false; message: string };

/** 입력을 서버 규칙으로 검사한다. 통과하면 서버에 보낼 값(앞뒤 공백을 뺀 것)을 돌려준다. */
export function checkNickname(raw: string): NicknameCheck {
  const value = raw.trim();
  const length = nicknameLength(value);
  if (length === 0) return { ok: false, message: "닉네임을 입력해 주세요." };
  if (length > NICKNAME_MAX) return { ok: false, message: `닉네임은 ${NICKNAME_MAX}자까지 입력할 수 있어요.` };
  return { ok: true, value };
}
