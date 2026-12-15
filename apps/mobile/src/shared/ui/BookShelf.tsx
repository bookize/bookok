import { ScrollView, View } from "react-native";
import type { MockBook } from "../mock/types";
import BookCard from "./BookCard";
import SectionHeader from "./SectionHeader";
import Skeleton from "./Skeleton";

export interface BookShelfProps {
  title: string;
  /** undefined/null = 로딩 중(스켈레톤) */
  books?: MockBook[] | null;
  onSelectBook?: (book: MockBook) => void;
}

/** 홈 가로 도서 선반 (웹 BookShelf 이식) */
export default function BookShelf({ title, books, onSelectBook }: BookShelfProps) {
  if (books && books.length === 0) return null;
  return (
    <View className="mt-8">
      <SectionHeader title={title} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-5 pb-2">
        {books
          ? books.map((b) => <BookCard key={b.isbn13} book={b} variant="shelf" onPress={onSelectBook} />)
          : Array.from({ length: 4 }).map((_, i) => (
              <View key={i} className="w-28">
                <Skeleton className="rounded-xl" style={{ aspectRatio: 3 / 4.2 }} />
                <Skeleton className="mt-2 h-3 w-20 rounded" />
              </View>
            ))}
      </ScrollView>
    </View>
  );
}
