import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SearchX } from "lucide-react-native";
import { AppHeader, EmptyState, Screen, Skeleton } from "@/shared/ui";
import { type MockBook } from "@/shared/mock";
import { catalog } from "@/shared/api";
import BookList from "@/features/books/BookList";
import Yes24Attribution from "@/features/books/Yes24Attribution";

const PAGE_SIZE = 10;

function ResultSkeleton() {
  return (
    <View className="gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <View key={i} className="flex-row gap-4 p-4 bg-white border border-gray-100 rounded-xl">
          <Skeleton className="w-24 rounded-lg" style={{ aspectRatio: 3 / 4.2 }} />
          <View className="flex-1 gap-2 pt-1">
            <Skeleton className="h-5 w-3/4 rounded" />
            <Skeleton className="h-3 w-1/2 rounded" />
            <Skeleton className="h-3 w-full rounded" />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function SearchScreen() {
  const router = useRouter();
  const { q: rawQ } = useLocalSearchParams<{ q?: string }>();
  const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ)?.trim() ?? "";

  const [shown, setShown] = useState(PAGE_SIZE);
  const [retry, setRetry] = useState(0);
  const key = `${q}#${retry}`;
  const [result, setResult] = useState<{ key: string; books: MockBook[]; failed: boolean } | null>(null);

  useEffect(() => {
    if (!q) return;
    let alive = true;
    // 목업: '오류' 검색어는 오류 상태를 보여준다.
    const request = q === "오류" ? new Promise<MockBook[]>((_, reject) => setTimeout(() => reject(new Error("mock")), 300)) : catalog.searchBooks(q);
    request
      .then((res) => alive && (setShown(PAGE_SIZE), setResult({ key, books: res, failed: false })))
      .catch(() => alive && (setShown(PAGE_SIZE), setResult({ key, books: [], failed: true })));
    return () => {
      alive = false;
    };
  }, [q, key]);

  const loading = !!q && result?.key !== key;
  const books = result?.books ?? [];
  const error = result?.failed && !loading ? "잠시 후 다시 시도해주세요." : null;

  const open = useCallback((book: MockBook) => router.push({ pathname: "/book", params: { isbn: book.isbn13 } }), [router]);
  const total = books.length;
  const visible = books.slice(0, shown);

  return (
    <Screen header={<AppHeader back title="검색" hideSearch={false} defaultQuery={q} />} contentClassName="px-4 py-8 min-h-[600px]">
      {!q ? (
        <EmptyState icon={SearchX} title="검색어를 입력해주세요" description={"제목, 저자, 출판사로\n읽은 책을 찾아보세요."} />
      ) : (
        <>
          <View className="mb-6">
            <Text className="text-xl font-black text-gray-900 mb-1">&apos;{q}&apos; 검색 결과</Text>
            {!loading && !error && total > 0 ? (
              <Text className="text-gray-500 text-sm">
                전체 {total.toLocaleString()}권 중 {visible.length}권 표시
              </Text>
            ) : null}
          </View>

          {loading ? (
            <ResultSkeleton />
          ) : error ? (
            <EmptyState icon={SearchX} title="검색하지 못했어요" description={error} actionLabel="다시 시도" onAction={() => setRetry((n) => n + 1)} />
          ) : total === 0 ? (
            <EmptyState icon={SearchX} title="검색 결과가 없어요" description="다른 검색어로 다시 찾아보세요." />
          ) : (
            <>
              <BookList books={visible} onSelectBook={open} />
              {visible.length < total ? (
                <Pressable
                  onPress={() => setShown((n) => n + PAGE_SIZE)}
                  accessibilityRole="button"
                  accessibilityLabel="검색 결과 더 보기"
                  className="mt-8 h-12 items-center justify-center rounded-2xl border border-gray-200 bg-white active:opacity-80"
                >
                  <Text className="text-[14px] font-bold text-gray-700">더 보기 ({total - visible.length}권 남음)</Text>
                </Pressable>
              ) : null}
            </>
          )}
          <Yes24Attribution className="mt-10" />
        </>
      )}
    </Screen>
  );
}
