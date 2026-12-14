import type { AgeCode, KdcCode, PageRange } from "@shared/api/recommend";

export const AGE_OPTIONS: { value: AgeCode; label: string }[] = [
    { value: "8", label: "초등" },
    { value: "14", label: "청소년" },
    { value: "20", label: "20대" },
    { value: "30", label: "30대" },
    { value: "40", label: "40대" },
    { value: "50", label: "50대" },
    { value: "60", label: "60대 이상" },
];

/** KDC 대주제 */
export const KDC_OPTIONS: { value: KdcCode; label: string }[] = [
    { value: "8", label: "문학" },
    { value: "1", label: "철학·심리" },
    { value: "3", label: "사회과학" },
    { value: "9", label: "역사" },
    { value: "4", label: "자연과학" },
    { value: "5", label: "기술과학" },
    { value: "6", label: "예술" },
    { value: "2", label: "종교" },
    { value: "7", label: "언어" },
    { value: "0", label: "총류" },
];

export const PAGE_OPTIONS: { value: PageRange; label: string }[] = [
    { value: "0-200", label: "200쪽 이하" },
    { value: "201-350", label: "201~350쪽" },
    { value: "351+", label: "351쪽 이상" },
    { value: "any", label: "상관없음" },
];

export const MAX_KDC = 3;
export const CONCERN_MAX = 500;

export const PAGE_LABEL: Record<PageRange, string> = {
    "0-200": "200쪽 이하",
    "201-350": "201~350쪽",
    "351+": "351쪽 이상",
    any: "분량 상관없음",
};
