import type { RecordItem } from "@bookok/shared";

/** 책 정보를 불러오지 못했을 때 제목 자리에 보여주는 문구 */
export const TITLE_UNAVAILABLE = "책 정보를 불러오지 못했어요";

/**
 * 기록에 딸린 책의 제목. 예스24 조회에 실패한 ISBN 도서는 `title`이 null이다(기록 자체는 그대로).
 * 문자열 템플릿에 null을 그대로 넣으면 "null"이 화면에 찍히므로 항상 이 함수를 거친다.
 */
export function bookTitle(book: RecordItem["book"]): string {
    return book.title ?? TITLE_UNAVAILABLE;
}
