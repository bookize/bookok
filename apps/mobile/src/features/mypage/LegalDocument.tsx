import { ScrollView, Text, View } from "react-native";
import { Info } from "lucide-react-native";
import { AppHeader, Screen } from "@/shared/ui";
import type { LegalSection } from "./legal-content";

export interface LegalDocumentProps {
  title: string;
  sections: LegalSection[];
}

/** 약관·개인정보 처리방침 공통 문서 틀. 초안 안내 + TODO 섹션. */
export default function LegalDocument({ title, sections }: LegalDocumentProps) {
  return (
    <Screen header={<AppHeader back title={title} hideSearch />} scroll={false}>
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-8 pb-10" showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" className="mb-6 text-[24px] font-black tracking-tight text-brand">
          {title}
        </Text>

        <View accessible accessibilityRole="text" accessibilityLabel="본 문서는 시행 전 초안이며 법무 검토 후 확정됩니다." className="mb-8 flex-row gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <Info size={18} color="#78350F" className="mt-0.5" />
          <Text className="flex-1 text-sm font-semibold leading-relaxed text-amber-900">본 문서는 시행 전 초안이며 법무 검토 후 확정됩니다.</Text>
        </View>

        {sections.map((section) => (
          <View key={section.title} className="mb-8">
            <Text accessibilityRole="header" className="mb-2 text-[17px] font-bold text-ink">
              {section.title}
            </Text>
            <Text className="rounded-xl bg-[#F9FAFB] px-4 py-3 text-sm text-gray-400">[TODO] {section.todo}</Text>
            {section.items?.map((item) => (
              <Text key={item} className="mt-1.5 pl-2 text-sm text-gray-500">
                {"• "}
                {item}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
