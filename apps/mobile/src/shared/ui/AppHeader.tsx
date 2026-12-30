import { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, Search, X } from "lucide-react-native";
import { useAuth } from "../auth";
import { COLORS, SITE } from "../lib/site";

export interface AppHeaderProps {
  /** 검색 화면에서 검색어를 입력창에 미리 채울 때 */
  defaultQuery?: string;
  /** true 면 로고 대신 뒤로가기(+title). 상세·보조 화면용 */
  back?: boolean;
  /** back 모드에서 가운데 제목 */
  title?: string;
  /** 검색 아이콘/입력창 숨김 */
  hideSearch?: boolean;
  /** 검색창을 열어 둔 채 시작하고 입력창에 포커스한다. 검색어 없이 들어온 검색 화면(홈 "책 기록하기" 등)용 */
  defaultOpen?: boolean;
  /** 검색하면 새 화면을 쌓지 않고 지금 화면을 바꾼다(빈 검색 화면이 뒤로 가기에 남지 않게) */
  replaceOnSearch?: boolean;
}

/** 웹 Header 이식: 로고+워드마크, 검색 토글, 로그인/프로필 */
export default function AppHeader({
  defaultQuery = "",
  back = false,
  title,
  hideSearch = false,
  defaultOpen = false,
  replaceOnSearch = false,
}: AppHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [query, setQuery] = useState(defaultQuery);
  const [open, setOpen] = useState(defaultOpen && !hideSearch);

  const submit = () => {
    const q = query.trim();
    if (!q) return;
    setOpen(false);
    const target = { pathname: "/search", params: { q } } as const;
    if (replaceOnSearch) router.replace(target);
    else router.push(target);
  };

  return (
    <View className="bg-white" style={{ paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.06)" }}>
      <View className="w-full max-w-[640px] self-center h-16 px-4 flex-row items-center justify-between gap-4">
        {back ? (
          <View className="flex-row items-center gap-1 flex-1">
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
              accessibilityRole="button"
              accessibilityLabel="뒤로 가기"
              className="h-11 w-11 -ml-2 items-center justify-center"
            >
              <ChevronLeft size={26} color="#1F2937" />
            </Pressable>
            {title ? (
              <Text numberOfLines={1} className="flex-1 text-[17px] font-extrabold text-[#101828]">
                {title}
              </Text>
            ) : null}
          </View>
        ) : (
          <Pressable onPress={() => router.replace("/")} accessibilityRole="button" accessibilityLabel="홈으로" className="flex-row items-center gap-2 min-h-11">
            <View className="w-8 h-8 bg-white border border-gray-100 rounded-xl p-1.5 items-center justify-center shadow-sm">
              <Image source={require("../../../assets/images/logo_transparent.png")} style={{ width: 20, height: 20 }} resizeMode="contain" accessibilityLabel="Book,ok Logo" />
            </View>
            <Text className="text-[19px] font-extrabold text-[#101828] tracking-tight">{SITE.nameEn}</Text>
          </Pressable>
        )}

        <View className="flex-row items-center gap-2">
          {hideSearch ? null : (
            <Pressable
              onPress={() => setOpen((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={open ? "검색 닫기" : "검색 열기"}
              className="h-11 w-11 items-center justify-center"
            >
              {open ? <X size={24} color="#1F2937" /> : <Search size={24} color="#1F2937" />}
            </Pressable>
          )}
          {user ? (
            <Pressable
              onPress={() => router.push("/mypage")}
              accessibilityRole="button"
              accessibilityLabel="프로필"
              hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
              className="rounded-full px-3 py-1"
              style={{ backgroundColor: "rgba(22,163,74,0.1)", borderWidth: 1, borderColor: "rgba(22,163,74,0.2)" }}
            >
              <Text className="text-[11px] font-black tracking-tight text-cta">프로필</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push("/login")}
              accessibilityRole="button"
              accessibilityLabel="로그인"
              hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
              className="bg-black rounded-full px-3 py-1"
            >
              <Text className="text-[11px] font-black tracking-tight text-white">로그인</Text>
            </Pressable>
          )}
        </View>
      </View>

      {open && !hideSearch ? (
        <View className="border-t border-gray-100 bg-white">
          <View className="w-full max-w-[640px] self-center p-4">
            <View className="justify-center">
              <View className="absolute left-4 z-10">
                <Search size={20} color={COLORS.gray400} />
              </View>
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={submit}
                returnKeyType="search"
                placeholder="읽은 책을 검색해보세요"
                placeholderTextColor={COLORS.gray400}
                accessibilityLabel="도서 검색"
                // 서버 `GET /api/v1/books`의 q는 최대 100자다. 넘으면 422라 "다시 시도"를 눌러도 계속 실패한다
                maxLength={100}
                autoFocus
                className="w-full bg-gray-50 rounded-xl py-3 pl-12 pr-4 text-base font-medium text-ink"
              />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
