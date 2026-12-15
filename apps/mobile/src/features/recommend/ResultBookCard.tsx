import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { Check, ExternalLink } from "lucide-react-native";
import { BookCover } from "@/shared/ui";
import { sendFeedback, trackBuyClick } from "./api";
import type { RecommendItem, Vote } from "./types";

const VOTES: { value: Vote; label: string }[] = [
  { value: "like", label: "딱 내 얘기예요" },
  { value: "already_read", label: "이미 읽었어요" },
  { value: "dislike", label: "조금 안 맞아요" },
];

const CARD_SHADOW = { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 } as const;

interface Props {
  rank: number;
  requestId: string;
  item: RecommendItem;
}

export default function ResultBookCard({ rank, requestId, item }: Props) {
  const [vote, setVote] = useState<Vote | null>(null);

  const openStore = () => {
    trackBuyClick(requestId, item.isbn);
    void WebBrowser.openBrowserAsync(item.buyUrl);
  };

  const onVote = (v: Vote) => {
    setVote(v);
    void sendFeedback(requestId, item.isbn, v);
  };

  return (
    <View className="bg-white rounded-[28px] border border-gray-100 p-5" style={CARD_SHADOW}>
      <View className="flex-row gap-4">
        <View className="w-24">
          <BookCover book={{ title: item.title, author: item.author, coverColor: item.coverColor, coverUrl: item.coverUrl }} size="sm" />
          <View className="absolute left-1.5 top-1.5 w-6 h-6 rounded-full bg-highlight items-center justify-center">
            <Text className="text-xs font-black text-ink">{rank}</Text>
          </View>
        </View>
        <View className="flex-1 min-w-0">
          <Text numberOfLines={2} className="text-base font-bold text-ink">
            {item.title}
          </Text>
          <Text numberOfLines={1} className="mt-1 text-xs text-[#6B7280]">
            {item.author}
            {item.pages ? ` · ${item.pages}쪽` : ""}
          </Text>
          <Text className="mt-3 text-sm leading-relaxed text-ink">{item.reason}</Text>
          <Text className="mt-1.5 text-[11px] text-[#9CA3AF]">{item.reasonType === "llm" ? "AI가 고민을 반영해 쓴 이유예요" : "기본 안내 문장이에요"}</Text>
        </View>
      </View>

      <View className="mt-4">
        <Pressable
          onPress={openStore}
          accessibilityRole="link"
          accessibilityLabel={`${item.title} 구매하기 (예스24)`}
          className="h-12 w-full flex-row items-center justify-center gap-1.5 rounded-[8px] border border-[#00AD31] bg-white active:opacity-70"
        >
          <Text className="text-[14px] font-bold text-[#00AD31]">구매하기</Text>
          <ExternalLink size={14} color="#00AD31" />
        </Pressable>
        <Text className="mt-2 text-center text-[11px] leading-relaxed text-gray-400">예스24 제휴(애드온) 링크예요. 이 링크로 구매하시면 북콕이 소정의 수수료를 받을 수 있어요.</Text>
      </View>

      <View className="mt-4 border-t border-gray-100 pt-3" accessibilityLabel={`${item.title} 추천이 어땠나요`}>
        <View className="flex-row flex-wrap gap-2">
          {VOTES.map((o) => {
            const selected = vote === o.value;
            return (
              <Pressable
                key={o.value}
                disabled={vote !== null}
                onPress={() => onVote(o.value)}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: vote !== null }}
                className={`min-h-[44px] px-3.5 rounded-full border flex-row items-center gap-1 active:opacity-80 ${
                  selected ? "bg-cta/10 border-cta" : vote ? "bg-white border-[#E5E7EB] opacity-50" : "bg-white border-[#E5E7EB]"
                }`}
              >
                {selected ? <Check size={14} color="#15803D" /> : null}
                <Text className={`text-[13px] ${selected ? "font-bold text-[#15803D]" : "font-medium text-[#4B5563]"}`}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {vote ? <Text className="mt-2 text-xs text-[#6B7280]">의견 고마워요.</Text> : null}
      </View>
    </View>
  );
}
