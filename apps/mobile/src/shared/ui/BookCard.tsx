import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Star } from "lucide-react-native";
import type { MockBook } from "../mock/types";
import { COLORS } from "../lib/site";
import BookCover from "./BookCover";

export interface BookCardProps {
  book: MockBook;
  /** shelf = 홈 가로 선반(폭 112), grid = 3열 그리드 작은 카드(테두리 카드). 기본 grid */
  variant?: "grid" | "shelf";
  /** 기본: /book?isbn=… 으로 이동 */
  onPress?: (book: MockBook) => void;
}

function Rating({ rating, size }: { rating: number; size: number }) {
  if (!rating) return null;
  return (
    <View className="flex-row items-center gap-0.5">
      <Star size={size} color={COLORS.highlight} fill={COLORS.highlight} />
      <Text className="text-[10px] font-black text-gray-700">{rating}</Text>
    </View>
  );
}

export default function BookCard({ book, variant = "grid", onPress }: BookCardProps) {
  const router = useRouter();
  const press = () => (onPress ? onPress(book) : router.push({ pathname: "/book", params: { isbn: book.isbn13 } }));
  const label = `${book.title}, ${book.author}`;

  if (variant === "shelf") {
    return (
      <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={label} className="w-28 active:opacity-80">
        <BookCover book={book} size="md" />
        <Text numberOfLines={2} className="mt-2 text-[12px] font-bold leading-snug text-ink">
          {book.title}
        </Text>
        <Text numberOfLines={1} className="text-[10px] font-semibold text-gray-400">
          {book.author}
        </Text>
        <Rating rating={book.rating} size={9} />
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="bg-white rounded-[20px] p-2 border border-gray-100 justify-between active:opacity-80"
      style={{ shadowColor: "#000", shadowOpacity: 0.02, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}
    >
      <View>
        <View className="mb-2">
          <BookCover book={book} size="sm" radius={14} />
        </View>
        <Text numberOfLines={1} className="text-[11px] font-extrabold tracking-tight text-gray-900 mb-0.5">
          {book.title}
        </Text>
        <Text numberOfLines={1} className="text-[8.5px] font-bold tracking-tight text-gray-400 mb-1">
          {book.author}
        </Text>
      </View>
      <View className="mt-1.5">
        <Rating rating={book.rating} size={9} />
      </View>
    </Pressable>
  );
}
