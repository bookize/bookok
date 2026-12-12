import { z } from "zod";
import { CATEGORY_CODES, type CategoryCode } from "./categories.js";

/** 검색·목록에 쓰는 도서 요약. 앱과 API가 같은 모양을 쓴다. */
export const bookSummarySchema = z.object({
  isbn13: z.string().regex(/^\d{13}$/),
  title: z.string(),
  author: z.string(),
  publisher: z.string(),
  coverUrl: z.string(),
  pubDate: z.string(), // YYYY-MM-DD 또는 빈 문자열
  categoryCode: z.enum(CATEGORY_CODES),
  /** 원본(YES24) 분류 경로. 매핑 규칙을 바꿔도 다시 분류할 수 있도록 함께 내려준다. */
  sourceCategory: z.string(),
  /** 0.5~5.0 환산 평점, 없으면 null(bookok-api) 또는 생략(옛 Hono) */
  rating: z.number().nullish(),
  pageCount: z.number().int().positive().nullish(),
  /** 예스24 상품 상세 링크(제휴 링크 아님). 가공하지 않고 그대로 쓴다. */
  buyUrl: z.string(),
});
export type BookSummary = z.infer<typeof bookSummarySchema>;

export const bookDetailSchema = bookSummarySchema.extend({
  description: z.string(),
  toc: z.string(),
});
export type BookDetail = z.infer<typeof bookDetailSchema>;

export const bookSearchQuerySchema = z.object({
  q: z.string().trim().min(1, "검색어를 입력해주세요.").max(100),
  page: z.coerce.number().int().min(1).max(100).default(1),
});

export interface BookSearchResult {
  totalResults: number;
  page: number;
  pageSize: number;
  items: BookSummary[];
}

/**
 * YES24 분류 문자열(예: "국내도서>소설/시/희곡>한국소설")을 북콕 표준 카테고리로 바꾼다.
 * 가장 깊은 분류부터 검사하고, 판단이 안 되면 ETC. 실제 응답 형식이 바뀌어도
 * sourceCategory 원문을 저장해 두므로 이 규칙만 고쳐 다시 분류할 수 있다.
 */
export function mapYes24Category(sourcePath: string | undefined | null): CategoryCode {
  const path = (sourcePath ?? "").trim();
  if (!path) return "ETC";
  const segments = path.split(">").map((s) => s.trim()).filter(Boolean);

  if (/어린이|유아|청소년|초등|학습/.test(path)) return "CHILD_YA";
  if (/만화|라이트\s*노벨|웹툰/.test(path)) return "COMICS";

  const rules: Array<[RegExp, CategoryCode]> = [
    [/에세이|산문|^시$|시집|^시\s*\//, "POEM_ESSAY"],
    [/소설|희곡|문학/, "NOVEL"],
    [/자기\s*계발|성공|처세|심리\s*에세이/, "SELF_DEV"],
    [/경제|경영|재테크|투자|마케팅/, "ECON_BIZ"],
    [/역사|문화재|한국사|세계사/, "HISTORY"],
    [/과학|수학|물리|화학|생물|의학|천문/, "SCIENCE"],
    [/컴퓨터|프로그래|IT|모바일|인공지능/, "IT"],
    [/인문|철학|심리|교양|언어|한국어/, "HUMANITIES"],
    [/사회|정치|법|행정|교육|사회과학/, "SOCIETY"],
    [/예술|대중문화|음악|미술|영화|사진|건축|디자인/, "ART"],
    [/종교|기독교|불교|천주교|역학/, "RELIGION"],
    [/여행|취미|건강|요리|스포츠|레저|가정|육아|뷰티|패션/, "TRAVEL_HOBBY"],
  ];
  for (let i = segments.length - 1; i >= 0; i--) {
    for (const [re, code] of rules) if (re.test(segments[i])) return code;
  }
  return "ETC";
}
