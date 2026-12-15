import { Text, View } from "react-native";
import type { MockBook } from "../mock/types";
import BookCard from "./BookCard";

export interface BookGridProps {
  books: MockBook[];
  /** 기본 3열 */
  columns?: number;
  onSelectBook?: (book: MockBook) => void;
  emptyText?: string;
}

/** 3열 도서 그리드 (gap 12). 부모에 가로 패딩(px-5 등)을 주세요. */
export default function BookGrid({ books, columns = 3, onSelectBook, emptyText = "해당 추천 도서가 아직 없습니다." }: BookGridProps) {
  if (books.length === 0) {
    return <Text className="text-center py-20 text-gray-400 font-bold">{emptyText}</Text>;
  }
  const gap = 12;
  const width = `${100 / columns}%` as const;
  return (
    <View className="flex-row flex-wrap" style={{ marginHorizontal: -gap / 2 }}>
      {books.map((book) => (
        <View key={book.isbn13} style={{ width, padding: gap / 2 }}>
          <BookCard book={book} variant="grid" onPress={onSelectBook} />
        </View>
      ))}
    </View>
  );
}
