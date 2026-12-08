import { z } from "zod";

/**
 * bookok-api(고민 기반 3권 추천)의 요청·응답 계약. 기준은 bookok-api 의 openapi.json 이다.
 * 게이트웨이는 이 스키마로 입력을 검증하고(비용이 드는 호출 전에 거른다), 업스트림 응답 모양도 확인한다.
 */

export const CONCERN_MAX_LENGTH = 500;

/**
 * 정보나루 연령 코드. bookok-api 는 `8`(초등)도 받지만 북콕은 만 14세 이상 대상이라 허용하지 않는다.
 * 생년월일은 받지 않으므로 사용자가 추천할 때마다 고르고, 저장하지 않는다.
 */
export const RECOMMEND_AGE_GROUPS = ["14", "20", "30", "40", "50", "60"] as const;
/** KDC 대주제: 0 총류 1 철학 2 종교 3 사회과학 4 자연과학 5 기술과학 6 예술 7 언어 8 문학 9 역사 */
export const KDC_CODES = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
export const PAGE_RANGES = ["0-200", "201-350", "351+", "any"] as const;

export const recommendRequestSchema = z.object({
  ageGroup: z.enum(RECOMMEND_AGE_GROUPS, { errorMap: () => ({ message: "연령대를 선택해주세요." }) }),
  kdc: z
    .array(z.enum(KDC_CODES, { errorMap: () => ({ message: "분야를 다시 선택해주세요." }) }))
    .min(1, "분야를 1개 이상 선택해주세요.")
    .max(3, "분야는 3개까지 선택할 수 있어요.")
    .refine((v) => new Set(v).size === v.length, { message: "같은 분야를 두 번 선택할 수 없어요." }),
  pageRange: z.enum(PAGE_RANGES, { errorMap: () => ({ message: "분량을 선택해주세요." }) }),
  concern: z
    .string({ required_error: "고민을 입력해주세요.", invalid_type_error: "고민을 입력해주세요." })
    .trim()
    .min(1, "고민을 입력해주세요.")
    .max(CONCERN_MAX_LENGTH, `고민은 ${CONCERN_MAX_LENGTH}자까지 입력할 수 있어요.`),
});
export type RecommendRequest = z.infer<typeof recommendRequestSchema>;

export const recommendItemSchema = z.object({
  isbn: z.string().regex(/^\d{13}$/),
  title: z.string(),
  author: z.string(),
  coverUrl: z.string(),
  pages: z.number().int().nullable(),
  reason: z.string(),
  /** llm: 고민을 반영해 생성 / template: 장애·유사도 미달·검사 실패 시 정해진 문장 */
  reasonType: z.enum(["llm", "template"]),
  buyUrl: z.string(),
});
export type RecommendItem = z.infer<typeof recommendItemSchema>;

export const relaxSuggestionSchema = z.object({
  field: z.string(),
  value: z.string(),
  extraCount: z.number().int(),
});

export const recommendResponseSchema = z.object({
  requestId: z.string().uuid(),
  /** false 면 임베딩 장애로 대출 많은 순 3권(고민이 반영되지 않음) */
  concernApplied: z.boolean(),
  items: z.array(recommendItemSchema).max(3),
  /** 지금은 항상 빈 배열(bookok-api 에서 구현 전) */
  relaxSuggestions: z.array(relaxSuggestionSchema).default([]),
});
export type RecommendResponse = z.infer<typeof recommendResponseSchema>;

/** 좋아요 / 이미 읽었어요 / 별로예요 */
export const FEEDBACK_VOTES = ["like", "already_read", "dislike"] as const;

const requestIdSchema = z.string().uuid("추천 결과를 다시 확인해주세요.");
const isbn13Schema = z.string().regex(/^\d{13}$/, "책 정보를 다시 확인해주세요.");

/** 책 1권당 1회, 수정·취소 없음 */
export const feedbackRequestSchema = z.object({
  requestId: requestIdSchema,
  isbn: isbn13Schema,
  vote: z.enum(FEEDBACK_VOTES, { errorMap: () => ({ message: "의견을 다시 선택해주세요." }) }),
});
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;

/** 이번 범위는 예스24 구매 링크(buy)만 기록한다 */
export const clickRequestSchema = z.object({
  requestId: requestIdSchema,
  isbn: isbn13Schema,
  target: z.literal("buy", { errorMap: () => ({ message: "기록할 수 없는 링크입니다." }) }),
});
export type ClickRequest = z.infer<typeof clickRequestSchema>;
