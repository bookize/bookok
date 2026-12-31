import { ScrollView, Text, View } from "react-native";
import { AppHeader, Screen } from "@/shared/ui";
import { LEGAL_EFFECTIVE_DATE, type LegalSection } from "./legal-content";

export interface LegalDocumentProps {
  title: string;
  sections: LegalSection[];
}

/**
 * 약관·처리방침 본문(제목·시행일·조항 목록). 문서 화면과 가입 때의 동의 화면이 함께 쓴다.
 * 스크롤은 감싸는 쪽이 맡는다.
 */
export function LegalBody({ title, sections }: LegalDocumentProps) {
  return (
    <>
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
    </>
  );
}

/** 약관·개인정보 처리방침 공통 문서 틀. bookok.kr/terms · /privacy 본문 기준. */
export default function LegalDocument({ title, sections }: LegalDocumentProps) {
  return (
    <Screen header={<AppHeader back title={title} hideSearch />} scroll={false}>
      <ScrollView className="flex-1" contentContainerClassName="px-5 pt-8 pb-10" showsVerticalScrollIndicator={false}>
        <LegalBody title={title} sections={sections} />
      </ScrollView>
    </Screen>
  );
}
