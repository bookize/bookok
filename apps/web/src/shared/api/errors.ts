/**
 * bookok-api는 오류를 `{"error": "<코드>"}`(입력 오류는 `field`도)로 내려준다. 코드를 사용자에게
 * 보여줄 한글 문장으로 바꾼다. 모르는 코드는 상태 코드로 대신한다.
 *
 * 화면에서 특별히 다르게 다룰 오류(예: 기록 등록의 중복 409, 탈퇴의 재로그인 요구)는
 * `ApiError.code`·`status`로 분기하고, 나머지는 `ApiError.message`를 그대로 보여준다.
 */
const BY_CODE: Record<string, string> = {
    invalid_input: "입력한 내용을 확인해주세요.",
    unauthorized: "로그인이 필요해요. 다시 로그인해주세요.",
    account_deleted: "탈퇴를 요청한 계정이에요. 삭제는 요청 7일 뒤에 진행돼요.",
    reauth_required: "보안을 위해 다시 로그인한 뒤 시도해주세요.",
    not_found: "찾을 수 없어요. 이미 삭제됐을 수 있어요.",
    book_not_found: "책 정보를 찾을 수 없어요.",
    duplicate_record: "이미 같은 날짜에 기록한 책이에요.",
    rate_limited: "요청이 너무 많아요. 잠시 후 다시 시도해주세요.",
    upstream_unavailable: "도서 정보 서버가 잠시 응답하지 않아요. 잠시 후 다시 시도해주세요.",
};

function byStatus(status: number): string {
    if (status === 400) return "요청 내용을 확인해주세요.";
    if (status === 401) return "로그인이 필요해요. 다시 로그인해주세요.";
    if (status === 403) return "이용할 수 없는 요청이에요.";
    if (status === 404) return "찾을 수 없어요.";
    if (status === 409) return "이미 처리된 요청이에요.";
    if (status === 429) return BY_CODE.rate_limited;
    if (status >= 500) return "서버에 문제가 생겼어요. 잠시 후 다시 시도해주세요.";
    return "요청을 처리하지 못했어요.";
}

export function apiErrorMessage(code: string | undefined, status: number): string {
    return (code && BY_CODE[code]) || byStatus(status);
}
