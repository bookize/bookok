import { CATEGORIES, type CategoryCode } from "@bookok/shared";

const NAMES = new Map<string, string>(CATEGORIES.map((c) => [c.code, c.name]));
export const categoryName = (code: CategoryCode | string) => NAMES.get(code) ?? "기타";
