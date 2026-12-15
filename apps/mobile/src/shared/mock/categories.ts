/** 북콕 표준 카테고리 (packages/shared/src/categories.ts 와 동일). 순서가 화면 노출 순서다. */
export const CATEGORIES = [
  { code: "NOVEL", name: "소설" },
  { code: "POEM_ESSAY", name: "시·에세이" },
  { code: "HUMANITIES", name: "인문" },
  { code: "SOCIETY", name: "사회·정치" },
  { code: "ECON_BIZ", name: "경제·경영" },
  { code: "SELF_DEV", name: "자기계발" },
  { code: "SCIENCE", name: "과학" },
  { code: "HISTORY", name: "역사" },
  { code: "ART", name: "예술·대중문화" },
  { code: "IT", name: "IT·컴퓨터" },
  { code: "TRAVEL_HOBBY", name: "여행·취미·건강" },
  { code: "RELIGION", name: "종교" },
  { code: "COMICS", name: "만화" },
  { code: "CHILD_YA", name: "어린이·청소년" },
  { code: "ETC", name: "기타" },
] as const;

export type CategoryCode = (typeof CATEGORIES)[number]["code"];

export function categoryName(code: CategoryCode): string {
  return CATEGORIES.find((c) => c.code === code)?.name ?? "기타";
}
