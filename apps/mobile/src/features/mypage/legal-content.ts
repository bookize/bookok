export interface LegalSection {
  title: string;
  /** 아직 작성되지 않은 본문 안내. 법무 검토 후 실제 조항으로 교체한다. */
  todo: string;
  items?: string[];
}

// TODO(P4): 성인 서비스용 이용약관 — 법률 검토 후 본문 작성. 키즈 약관(아동·커뮤니티 조항 포함)은 사용하지 않는다.
export const TERMS_SECTIONS: LegalSection[] = [
  { title: "제1조 (목적)", todo: "이 약관의 목적 작성" },
  { title: "제2조 (정의)", todo: "서비스, 회원, 독서 기록 등 용어 정의 작성" },
  { title: "제3조 (서비스 제공)", todo: "제공 기능, 변경·중단 조건 작성" },
  { title: "제4조 (회원 탈퇴)", todo: "탈퇴 절차와 데이터 삭제 기준 작성" },
  { title: "제5조 (면책)", todo: "면책 범위 작성" },
  { title: "제6조 (분쟁 해결)", todo: "준거법, 관할 법원 작성" },
];

// TODO(P4): 개인정보처리방침 — 수집 항목(이메일·닉네임·독서 기록), 국외 이전(Firebase), 계정 삭제 절차 명시 후 본문 작성. 스토어 심사 필수.
export const PRIVACY_SECTIONS: LegalSection[] = [
  { title: "1. 수집하는 개인정보 항목", todo: "수집 항목(이메일, 닉네임, 독서 기록 등)과 수집 방법 작성" },
  { title: "2. 개인정보의 이용 목적", todo: "항목별 이용 목적 작성" },
  { title: "3. 개인정보의 보관 및 파기", todo: "보관 기간, 계정 삭제 시 파기 절차 작성" },
  {
    title: "4. 개인정보의 제3자 제공 및 처리위탁",
    todo: "제공·위탁 여부, 목적, 항목, 보관 기간 확인 후 작성",
    items: ["YES24 (도서 정보 제공)", "OpenAI (AI 사서 기능)", "Google Cloud / Firebase (인증 및 서버 운영, 국외 이전 포함)"],
  },
  { title: "5. 이용자의 권리와 행사 방법", todo: "열람, 정정, 삭제, 처리정지 요청 방법 작성" },
  { title: "6. 문의처", todo: "개인정보 보호 담당 연락처 작성" },
];
