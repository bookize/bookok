import { ScrollView, Text, View } from "react-native";
import { AppHeader, Screen } from "@/shared/ui";
import { LEGAL_EFFECTIVE_DATE, type LegalSection } from "./legal-content";

export interface LegalDocumentProps {
  title: string;
  sections: LegalSection[];
}

/** 약관·개인정보 처리방침 공통 문서 틀. bookok.kr/terms · /privacy 본문 기준. */
export default function LegalDocument({ title, sections }: LegalDocumentProps) {
  return (
    <Screen header={<AppHeader back title={title} hideSearch />} scroll={false}>
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-8 pb-10" showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" className="mb-1 text-[24px] font-black tracking-tight text-brand">
          {title}
        </Text>
        <Text className="mb-8 text-xs text-gray-400">시행일자: {LEGAL_EFFECTIVE_DATE}</Text>

        {sections.map((section) => (
          <View key={section.title} className="mb-8">
            <Text accessibilityRole="header" className="mb-2 text-[17px] font-bold text-ink">
              {section.title}
            </Text>
            {section.paragraphs?.map((paragraph) => (
              <Text key={paragraph} className="mb-2 text-sm leading-relaxed text-gray-700">
                {paragraph}
              </Text>
            ))}
            {section.items?.map((item) => (
              <Text key={item} className="mt-1.5 pl-2 text-sm leading-relaxed text-gray-600">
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
