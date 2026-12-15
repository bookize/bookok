import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useToast } from "@/shared/ui";
import Chip from "./Chip";
import { AGE_OPTIONS, CONCERN_MAX, KDC_OPTIONS, MAX_KDC, PAGE_OPTIONS } from "./constants";
import type { AgeCode, KdcCode, PageRange, RecommendRequest } from "./types";

interface Props {
  onSubmit: (req: RecommendRequest) => void;
}

const CARD_SHADOW = { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 1 } as const;

export default function RecommendForm({ onSubmit }: Props) {
  const toast = useToast();
  const [age, setAge] = useState<AgeCode>("30");
  const [kdc, setKdc] = useState<KdcCode[]>([]);
  const [pageRange, setPageRange] = useState<PageRange>("any");
  const [concern, setConcern] = useState("");
  const [error, setError] = useState<{ kdc?: string; concern?: string }>({});

  const toggleKdc = (v: KdcCode) => {
    setError((e) => ({ ...e, kdc: undefined }));
    if (kdc.includes(v)) {
      setKdc(kdc.filter((x) => x !== v));
    } else if (kdc.length >= MAX_KDC) {
      toast.info(`분야는 최대 ${MAX_KDC}개까지 고를 수 있어요.`);
    } else {
      setKdc([...kdc, v]);
    }
  };

  const submit = () => {
    const text = concern.trim();
    const next: { kdc?: string; concern?: string } = {};
    if (kdc.length === 0) next.kdc = "읽고 싶은 분야를 1개 이상 골라 주세요.";
    if (text.length === 0) next.concern = "요즘 고민이나 읽고 싶은 주제를 적어 주세요.";
    setError(next);
    if (next.kdc || next.concern) return;
    onSubmit({ ageGroup: age, kdc, pageRange, concern: text });
  };

  return (
    <View className="gap-4">
      <View className="bg-white rounded-[28px] border border-gray-100 p-5 gap-6" style={CARD_SHADOW}>
        <View className="gap-2.5">
          <Text className="text-[15px] font-bold text-ink">연령대</Text>
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel="연령대">
            {AGE_OPTIONS.map((o) => (
              <Chip key={o.value} role="radio" label={o.label} selected={age === o.value} onPress={() => setAge(o.value)} />
            ))}
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-[15px] font-bold text-ink">
              읽고 싶은 분야 <Text className="text-xs font-medium text-[#6B7280]">최대 {MAX_KDC}개</Text>
            </Text>
            <Text className="text-xs font-bold text-cta">
              {kdc.length} / {MAX_KDC}
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2" accessibilityLabel="읽고 싶은 분야">
            {KDC_OPTIONS.map((o) => (
              <Chip key={o.value} label={o.label} selected={kdc.includes(o.value)} onPress={() => toggleKdc(o.value)} />
            ))}
          </View>
          {error.kdc ? (
            <Text accessibilityRole="alert" className="text-xs font-semibold text-[#DC2626]">
              {error.kdc}
            </Text>
          ) : null}
        </View>

        <View className="gap-2.5">
          <Text className="text-[15px] font-bold text-ink">원하는 분량</Text>
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup" accessibilityLabel="원하는 분량">
            {PAGE_OPTIONS.map((o) => (
              <Chip key={o.value} role="radio" label={o.label} selected={pageRange === o.value} onPress={() => setPageRange(o.value)} />
            ))}
          </View>
        </View>

        <View className="gap-2.5">
          <Text className="text-[15px] font-bold text-ink">요즘 고민이나 읽고 싶은 주제</Text>
          <TextInput
            value={concern}
            onChangeText={(t) => {
              setConcern(t.slice(0, CONCERN_MAX));
              setError((er) => ({ ...er, concern: undefined }));
            }}
            maxLength={CONCERN_MAX}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            accessibilityLabel="요즘 고민이나 읽고 싶은 주제"
            placeholder="예) 이직을 고민 중인데 용기가 나지 않아요"
            placeholderTextColor="#9CA3AF"
            className={`w-full min-h-[112px] rounded-2xl border bg-white p-3.5 text-base leading-relaxed text-ink ${
              error.concern ? "border-[#DC2626]" : "border-[#E5E7EB] focus:border-cta"
            }`}
          />
          <View className="flex-row items-start justify-between gap-2">
            <Text accessibilityRole="alert" className="flex-1 text-xs font-semibold text-[#DC2626]">
              {error.concern}
            </Text>
            <Text className="text-xs text-[#6B7280]">
              {concern.length} / {CONCERN_MAX}
            </Text>
          </View>
          <Text className="text-xs leading-relaxed text-[#6B7280]">
            입력한 내용은 추천을 만들기 위해 외부 AI 서비스(임베딩·문장 생성)로 처리되며, 제공사는 입력을 학습에 쓰지 않고 오남용 모니터링을 위해 최대 30일 보관할 수 있어요. 북콕에는 90일간 보관한 뒤 삭제돼요. 개인정보나 민감한 내용은 적지 말아 주세요.
          </Text>
        </View>
      </View>

      <Pressable
        onPress={submit}
        accessibilityRole="button"
        accessibilityLabel="추천받기"
        className="w-full min-h-[52px] rounded-2xl bg-cta items-center justify-center active:opacity-90"
      >
        <Text className="text-white font-bold text-base">추천받기</Text>
      </Pressable>
    </View>
  );
}
