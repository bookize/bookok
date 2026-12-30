import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SearchX } from "lucide-react-native";
import { AppHeader, EmptyState, Screen, Skeleton } from "@/shared/ui";
import { type MockBook } from "@/shared/mock";
import { catalog, describeError, type SearchPage } from "@/shared/api";
import BookList from "@/features/books/BookList";
import Yes24Attribution from "@/features/books/Yes24Attribution";

const PAGE_SIZE = 10;
/** 서버가 받는 검색 쪽 번호의 최댓값(`page` ≤ 100, 101쪽부터 400). 쪽 크기 10이면 최대 1,000권까지 볼 수 있다. */
const SERVER_MAX_PAGE = 100;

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
  const keyRef = useRef(key);
  useEffect(() => {
    keyRef.current = key;
  }, [key]);
  const [result, setResult] = useState<{ key: string; books: MockBook[]; total: number; page: number; failed: boolean } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  useEffect(() => {
    if (!q) return;
    let alive = true;
    // 목업: '오류' 검색어는 오류 상태를 보여준다.
    const request = q === "오류" ? new Promise<SearchPage>((_, reject) => setTimeout(() => reject(new Error("mock")), 300)) : catalog.searchBooks(q);
    request
      .then((res) => alive && (setShown(PAGE_SIZE), setMoreError(null), setResult({ key, books: res.books, total: res.total, page: res.page, failed: false })))
      .catch(() => alive && (setShown(PAGE_SIZE), setMoreError(null), setResult({ key, books: [], total: 0, page: 1, failed: true })));
    return () => {
      alive = false;
    };
  }, [q, key]);

  const loading = !!q && result?.key !== key;
  const books = result?.books ?? [];
  const error = result?.failed && !loading ? "잠시 후 다시 시도해주세요." : null;

  const open = useCallback((book: MockBook) => router.push({ pathname: "/book", params: { isbn: book.isbn13 } }), [router]);
  // 서버가 센 전체 권수. 다만 받을 수 있는 건 SERVER_MAX_PAGE쪽까지다.
  const total = result?.total ?? 0;
  const reachable = Math.min(total, SERVER_MAX_PAGE * PAGE_SIZE);
  const visible = books.slice(0, shown);
  // 서버에서 더 받을 쪽이 남아 있는가. SERVER_MAX_PAGE쪽까지 받았으면 더 받을 수 없다.
  const pagesLeft = !!result && result.page < SERVER_MAX_PAGE;
  // isbn 중복 제거나 짧은 쪽 때문에 100쪽을 다 받아도 받은 책이 reachable(1,000)권보다 적을 수 있다. 이때 "더 보기"를
  // 남겨 두면 눌러도 아무 일도 없으므로, 받아 둔 책이 남았거나 받을 쪽이 남았을 때만 보인다.
  const hasMore = visible.length < books.length || (pagesLeft && visible.length < reachable);
  const remaining = pagesLeft ? reachable - visible.length : books.length - visible.length;
  const capped = total > reachable && !hasMore;

  const loadMore = useCallback(async () => {
    if (!result || loadingMore) return;
    // 이미 받아 둔 책이 남아 있으면 서버를 부르지 않고 더 보여 준다(목 모드는 항상 이 경우다).
    if (books.length > shown) {
      setShown((n) => n + PAGE_SIZE);
      return;
    }
    if (result.page >= SERVER_MAX_PAGE) return;
    const startKey = result.key;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const next = await catalog.searchBooks(q, result.page + 1);
      if (keyRef.current !== startKey) return; // 기다리는 사이 검색어가 바뀌었다
      setResult((prev) => {
        if (!prev || prev.key !== startKey) return prev;
        const seen = new Set(prev.books.map((b) => b.isbn13));
        const added = next.books.filter((b) => !seen.has(b.isbn13));
        // 빈 쪽이 오면 더 받을 책이 없다. 전체 권수를 받은 수로 줄여 버튼이 계속 남지 않게 한다.
        return { ...prev, books: [...prev.books, ...added], page: next.page, total: next.books.length === 0 ? prev.books.length : prev.total };
      });
      setShown((n) => n + PAGE_SIZE);
    } catch (err) {
      if (keyRef.current === startKey) setMoreError(describeError(err));
    } finally {
      setLoadingMore(false);
    }
  }, [result, loadingMore, books.length, shown, q]);

  return (
    // 검색어 없이 들어오면(홈 "책 기록하기", 독서 분석 "+ 기록" 등) 입력창이 열려 있어야 바로 검색할 수 있다.
    // 이때 검색하면 빈 검색 화면을 바꿔 넣어 뒤로 가기에 빈 화면이 남지 않게 한다.
    <Screen header={<AppHeader back title="검색" hideSearch={false} defaultQuery={q} defaultOpen={!q} replaceOnSearch={!q} />} contentClassName="px-4 py-8 min-h-[600px]">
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
              {hasMore ? (
                <Pressable
                  onPress={loadMore}
                  disabled={loadingMore}
                  accessibilityRole="button"
                  accessibilityLabel="검색 결과 더 보기"
                  className="mt-8 h-12 items-center justify-center rounded-2xl border border-gray-200 bg-white active:opacity-80"
                >
                  <Text className="text-[14px] font-bold text-gray-700">
                    {loadingMore ? "불러오는 중..." : `더 보기 (${remaining.toLocaleString()}권 남음)`}
                  </Text>
                </Pressable>
              ) : null}
              {moreError ? <Text className="mt-3 text-center text-sm text-gray-500">{moreError}</Text> : null}
              {capped ? (
                <Text className="mt-6 text-center text-xs text-gray-400">
                  검색 결과가 많아 처음 {reachable.toLocaleString()}권까지만 볼 수 있어요. 검색어를 더 구체적으로 입력해 보세요.
                </Text>
              ) : null}
            </>
          )}
          <Yes24Attribution className="mt-10" />
        </>
      )}
    </Screen>
  );
}
