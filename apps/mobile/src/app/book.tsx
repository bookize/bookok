import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { BookMarked, ChevronDown, SearchX } from "lucide-react-native";
import { AppHeader, BookCover, EmptyState, Screen, Skeleton, Stars } from "@/shared/ui";
import { categoryName, type MockBook } from "@/shared/mock";
import { catalog } from "@/shared/api";
import { useAuth } from "@/shared/auth";
import { useBookRecords } from "@/shared/records";
import { formatDateKo } from "@/shared/lib/date";
import RecordSheet from "@/features/records/RecordSheet";
import Yes24PurchaseButton from "@/features/books/Yes24PurchaseButton";
import Yes24Attribution from "@/features/books/Yes24Attribution";

export default function BookScreen() {
  const router = useRouter();
  const { isbn: rawIsbn } = useLocalSearchParams<{ isbn?: string }>();
  const isbn = (Array.isArray(rawIsbn) ? rawIsbn[0] : rawIsbn) ?? "";
  const { user } = useAuth();
  // 이 책에 대한 내 기록(로그인하지 않았으면 비어 있다). 서버는 읽은 날짜 최신순으로 준다.
  const { entries: mine } = useBookRecords(isbn);

  const [result, setResult] = useState<{ isbn: string; book: MockBook | null } | null>(null);
  const [descOpen, setDescOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);

  useEffect(() => {
    if (!isbn) return;
    let alive = true;
    catalog
      .getBook(isbn)
      .then((b) => alive && setResult({ isbn, book: b }))
      .catch(() => alive && setResult({ isbn, book: null }));
    return () => {
      alive = false;
    };
  }, [isbn]);

  const loading = !!isbn && result?.isbn !== isbn;
  const book = result && result.isbn === isbn ? result.book : null;

  const header = <AppHeader back hideSearch />;

  if (!isbn || (!loading && !book)) {
    return (
      <Screen header={header} contentClassName="px-4 py-10">
        <EmptyState icon={SearchX} title="책을 찾을 수 없어요" description={isbn ? "도서 정보를 불러오지 못했어요." : "잘못된 주소예요."} actionLabel="검색으로 돌아가기" onAction={() => router.replace("/search")} />
      </Screen>
    );
  }

  if (loading || !book) {
    return (
      <Screen header={header} contentClassName="px-5 py-6">
        <View className="flex-row gap-5">
          <Skeleton className="w-[148px] rounded-xl" style={{ aspectRatio: 3 / 4.2 }} />
          <View className="flex-1 gap-3 pt-1">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-6 w-full rounded" />
            <Skeleton className="h-4 w-1/2 rounded" />
          </View>
        </View>
        <Skeleton className="mt-6 h-12 w-full rounded-2xl" />
        <Skeleton className="mt-3 h-12 w-full rounded-lg" />
      </Screen>
    );
  }

  const latest = mine[0];
  const onRecord = () => (user ? setRecordOpen(true) : router.push("/login"));
  const description = book.description;

  return (
    <Screen header={header} contentClassName="pb-10">
      <View className="px-5 pb-6 pt-4">
        <View className="flex-row gap-5">
          <View className="w-[148px]">
            <BookCover book={book} size="lg" />
          </View>
          <View className="min-w-0 flex-1 gap-2 pt-1">
            <View className="self-start rounded-full px-2.5 py-0.5" style={{ backgroundColor: "rgba(22,163,74,0.1)" }}>
              <Text className="text-[11px] font-bold text-cta">{categoryName(book.categoryCode)}</Text>
            </View>
            <Text className="text-[20px] font-black leading-snug tracking-tight text-ink">{book.title}</Text>
            <Text numberOfLines={1} className="text-sm font-semibold text-gray-600">
              {book.author}
            </Text>
            <Text numberOfLines={2} className="text-xs text-gray-400">
              {[book.publisher, book.pubDate].filter(Boolean).join(" · ")}
              {book.pageCount ? ` · ${book.pageCount}쪽` : ""}
            </Text>
            {book.rating ? (
              <View className="flex-row items-center gap-1.5">
                <Stars rating={book.rating} size={13} />
                <Text className="text-xs font-bold text-gray-600">{book.rating}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {mine.length > 0 && latest ? (
          <View className="mt-5 rounded-2xl border border-emerald-100 p-4" style={{ backgroundColor: "rgba(236,253,245,0.6)" }}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[13px] font-black text-brand">기록 {mine.length}건</Text>
              {/* 독서 분석 탭은 계속 마운트돼 있어서 tab·at을 함께 보내야 내 서재가 새로(필터 없이) 열린다. MY와 같은 방식 */}
              <Pressable
                onPress={() => router.push({ pathname: "/analysis", params: { tab: "library", at: String(Date.now()) } })}
                accessibilityRole="link"
                accessibilityLabel="독서 분석 내 서재에서 보기"
                hitSlop={10}
                className="min-h-11 justify-center"
              >
                <Text className="text-[13px] font-bold text-cta">기록 보기</Text>
              </Pressable>
            </View>
            <View className="flex-row items-center gap-2">
              <Stars rating={latest.rating} size={13} />
              <Text className="text-xs text-gray-500">{formatDateKo(latest.readDate)}에 읽음</Text>
            </View>
            {latest.review ? (
              <Text numberOfLines={2} className="mt-2 text-[13px] leading-relaxed text-gray-600">
                {latest.review}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View className="mt-6 gap-3">
          <Pressable
            onPress={onRecord}
            accessibilityRole="button"
            accessibilityLabel="읽은 책으로 기록하기"
            className="h-12 w-full flex-row items-center justify-center gap-2 rounded-2xl bg-cta active:opacity-80"
            style={{ shadowColor: "#16A34A", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 }}
          >
            <BookMarked size={18} color="#fff" />
            <Text className="text-[15px] font-bold text-white">읽은 책으로 기록하기</Text>
          </Pressable>
          <Yes24PurchaseButton url={book.buyUrl} />
        </View>
      </View>

      {description ? (
        <View className="px-5 py-5 border-t border-gray-100">
          <Text accessibilityRole="header" className="text-base font-black mb-2 text-ink">
            책 소개
          </Text>
          <Text numberOfLines={descOpen ? undefined : 5} className="text-sm leading-relaxed text-gray-700">
            {description}
          </Text>
          {description.length > 120 ? (
            <Pressable onPress={() => setDescOpen((v) => !v)} accessibilityRole="button" accessibilityLabel={descOpen ? "책 소개 접기" : "책 소개 더보기"} className="min-h-11 justify-center self-start">
              <Text className="text-[13px] font-bold text-gray-400">{descOpen ? "접기" : "더보기"}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {book.toc && book.toc.length > 0 ? (
        <View className="px-5 py-5 border-t border-gray-100">
          <Pressable onPress={() => setTocOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: tocOpen }} accessibilityLabel="목차" className="min-h-11 flex-row items-center justify-between">
            <Text className="text-base font-black text-ink">목차</Text>
            <View style={{ transform: [{ rotate: tocOpen ? "180deg" : "0deg" }] }}>
              <ChevronDown size={20} color="#9CA3AF" />
            </View>
          </Pressable>
          {tocOpen ? (
            <View className="mt-1 gap-1">
              {book.toc.map((t, i) => (
                <Text key={i} className="text-sm leading-relaxed text-gray-600">
                  {t}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <View className="px-5">
        <Yes24Attribution className="mt-4" />
      </View>

      <RecordSheet open={recordOpen} onClose={() => setRecordOpen(false)} book={book} />
    </Screen>
  );
}
