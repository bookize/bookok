import { test } from "node:test";
import assert from "node:assert/strict";
import { bookSearchQuerySchema, mapYes24Category } from "./books.js";

test("YES24 분류 → 표준 카테고리", () => {
  const cases: Array<[string, string]> = [
    ["국내도서>소설/시/희곡>한국소설", "NOVEL"],
    ["국내도서>소설/시/희곡>시", "POEM_ESSAY"],
    ["국내도서>에세이>명사에세이", "POEM_ESSAY"],
    ["국내도서>경제 경영>마케팅/세일즈", "ECON_BIZ"],
    ["국내도서>자기계발>성공/처세", "SELF_DEV"],
    ["국내도서>컴퓨터/모바일>프로그래밍 언어", "IT"],
    ["국내도서>역사>한국사", "HISTORY"],
    ["국내도서>어린이>동화/명작/고전", "CHILD_YA"],
    ["국내도서>만화>드라마 웹툰", "COMICS"],
    ["국내도서>건강 취미>요리", "TRAVEL_HOBBY"],
    ["국내도서>종교/역학>불교", "RELIGION"],
    ["", "ETC"],
    ["국내도서>알 수 없는 분류", "ETC"],
  ];
  for (const [src, want] of cases) assert.equal(mapYes24Category(src), want, src);
});

test("검색어 검증: 공백만이면 거부, page 기본값 1", () => {
  assert.equal(bookSearchQuerySchema.safeParse({ q: "   " }).success, false);
  const ok = bookSearchQuerySchema.parse({ q: "불편한 편의점" });
  assert.equal(ok.page, 1);
});
