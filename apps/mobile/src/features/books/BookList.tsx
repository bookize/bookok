import { Pressable, Text, View } from "react-native";
import { Star } from "lucide-react-native";
import { BookCover } from "@/shared/ui";
import { categoryName, type MockBook } from "@/shared/mock";
import { COLORS } from "@/shared/lib/site";

interface Props {
  books: MockBook[];
  onSelectBook: (book: MockBook) => void;
}

/** 검색 결과 세로 목록 (웹 BookList 이식, 모바일 축약) */
export default function BookList({ books, onSelectBook }: Props) {
  return (
    <View className="gap-4">
      {books.map((book, index) => (
        <Pressable
          key={book.isbn13}
          onPress={() => onSelectBook(book)}
          accessibilityRole="button"
          accessibilityLabel={`${book.title}, ${book.author} 상세 보기`}
          className="flex-row gap-4 p-4 bg-white border border-gray-100 rounded-xl active:opacity-80"
          style={{ shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 }}
        >
          <View className="w-24">
            <BookCover book={book} size="sm" radius={8} />
          </View>
          <View className="flex-1 min-w-0 justify-between">
            <View>
              <Text numberOfLines={2} className="font-black text-[17px] leading-tight text-blue-900 mb-1">
                {index + 1}. {book.title}
              </Text>
              <Text numberOfLines={1} className="text-xs font-medium text-gray-600 mb-1">
                {book.author}
                {book.publisher ? ` | ${book.publisher}` : ""}
              </Text>
              <Text numberOfLines={1} className="text-xs text-gray-400 mb-2">
                {categoryName(book.categoryCode)} · {book.pubDate}
              </Text>
              {book.description ? (
                <Text numberOfLines={2} className="text-[13px] leading-relaxed text-gray-500">
                  {book.description}
                </Text>
              ) : null}
            </View>
            {book.rating ? (
              <View className="flex-row items-center gap-1 mt-2">
                <Star size={12} color={COLORS.highlight} fill={COLORS.highlight} />
                <Text className="text-xs font-black text-gray-700">{book.rating}</Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      ))}
    </View>
  );
}
