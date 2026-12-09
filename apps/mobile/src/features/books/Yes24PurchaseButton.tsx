import { Pressable, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { ExternalLink } from "lucide-react-native";

interface Props {
  url?: string;
  className?: string;
}

/** 예스24 상품 페이지로 이동하는 구매 버튼 (목업: 가짜 URL) */
export default function Yes24PurchaseButton({ url, className = "" }: Props) {
  if (!url) return null;
  return (
    <View className={className}>
      <Pressable
        onPress={() => void WebBrowser.openBrowserAsync(url)}
        accessibilityRole="link"
        accessibilityLabel="예스24에서 구매하기"
        className="h-12 w-full flex-row items-center justify-center gap-1.5 rounded-lg border bg-white active:opacity-80"
        style={{ borderColor: "#00AD31" }}
      >
        <Text className="text-[14px] font-bold" style={{ color: "#00AD31" }}>
          구매하기
        </Text>
        <ExternalLink size={14} color="#00AD31" />
      </Pressable>
      <Text className="mt-2 text-center text-[11px] leading-relaxed text-gray-400">
        예스24 제휴(애드온) 링크예요. 이 링크로 구매하시면 북콕이 소정의 수수료를 받을 수 있어요.
      </Text>
    </View>
  );
}
