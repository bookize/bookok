export const SITE = {
  name: "북콕",
  nameEn: "Book,ok",
  tagline: "읽은 책을 기록하고, 나의 독서를 돌아보세요",
} as const;

/** 앱 공통 색상 (tailwind.config.js 와 동일). className 으로 못 쓰는 곳(아이콘 color 등)에서 사용 */
export const COLORS = {
  brand: "#2E5A44",
  cta: "#16A34A",
  aiGreen: "#01C54F",
  highlight: "#FACC15",
  ink: "#1A1A1A",
  inactive: "#999999",
  gray200: "#E5E7EB",
  gray300: "#D1D5DB",
  gray400: "#9CA3AF",
  gray500: "#6B7280",
} as const;
