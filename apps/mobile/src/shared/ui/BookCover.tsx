import { Image, Text, View } from "react-native";
import type { MockBook } from "../mock/types";

export interface BookCoverProps {
  book: Pick<MockBook, "title" | "author" | "coverColor" | "coverUrl">;
  /** 텍스트 크기. sm=작은 카드, md=선반, lg=상세 */
  size?: "sm" | "md" | "lg";
  /** 모서리 반경(px). 기본 12 (rounded-xl) */
  radius?: number;
  className?: string;
}

const TEXT = { sm: "text-[10px] leading-[13px]", md: "text-[13px] leading-[17px]", lg: "text-[18px] leading-[24px]" } as const;

/** 표지 이미지(coverUrl) 또는 색상 타일 + 제목 플레이스홀더. 비율 3:4.2. 부모 너비를 채운다. */
export default function BookCover({ book, size = "md", radius = 12, className = "" }: BookCoverProps) {
  return (
    <View
      className={`w-full overflow-hidden border border-gray-100 bg-white ${className}`}
      style={{ aspectRatio: 3 / 4.2, borderRadius: radius, shadowColor: "#000", shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 1 }}
      accessibilityRole="image"
      accessibilityLabel={`${book.title} 표지`}
    >
      {book.coverUrl ? (
        <Image source={{ uri: book.coverUrl }} className="w-full h-full" resizeMode="cover" />
      ) : (
        <View className="flex-1 justify-between p-[10%]" style={{ backgroundColor: book.coverColor }}>
          <View className="absolute left-0 top-0 bottom-0 w-[6%]" style={{ backgroundColor: "rgba(0,0,0,0.12)" }} />
          <Text numberOfLines={4} className={`font-black text-white ${TEXT[size]}`}>
            {book.title}
          </Text>
          <Text numberOfLines={1} className="font-semibold text-white/80 text-[8px]">
            {book.author}
          </Text>
        </View>
      )}
    </View>
  );
}
