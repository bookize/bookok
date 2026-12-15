export type AgeCode = "8" | "14" | "20" | "30" | "40" | "50" | "60";
export type KdcCode = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
export type PageRange = "0-200" | "201-350" | "351+" | "any";
export type Vote = "like" | "already_read" | "dislike";

export interface RecommendRequest {
  ageGroup: AgeCode;
  kdc: KdcCode[];
  pageRange: PageRange;
  concern: string;
}

export interface RecommendItem {
  isbn: string;
  title: string;
  author: string;
  pages: number | null;
  reason: string;
  reasonType: "llm" | "template";
  buyUrl: string;
  coverColor: string;
  coverUrl?: string;
}

export interface RelaxSuggestion {
  field: string;
  value: string;
  extraCount: number;
}

export interface RecommendResponse {
  requestId: string;
  concernApplied: boolean;
  items: RecommendItem[];
  relaxSuggestions: RelaxSuggestion[];
}
