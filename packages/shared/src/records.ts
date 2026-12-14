import { z } from "zod";
import { CATEGORY_CODES } from "./categories.js";
import { isValidIsoDate, todayKst } from "./dates.js";

export const REVIEW_MAX_LENGTH = 2000;

/** 0.5~5.0, 0.5 단위 */
export const ratingSchema = z
  .number()
  .min(0.5)
  .max(5)
  .refine((v) => Number.isInteger(v * 2), { message: "평점은 0.5 단위여야 합니다." });

/** YYYY-MM-DD, 실제 날짜, 오늘(KST) 이후 금지 */
export const readDateSchema = z
  .string()
  .refine(isValidIsoDate, { message: "날짜 형식이 올바르지 않습니다." })
  .refine((v) => v <= todayKst(), { message: "미래 날짜는 기록할 수 없습니다." });

export const createRecordSchema = z.object({
  bookId: z.string().uuid(),
  readDate: readDateSchema,
  rating: ratingSchema,
  review: z.string().trim().max(REVIEW_MAX_LENGTH).optional().transform((v) => (v ? v : undefined)),
  categoryOverride: z.enum(CATEGORY_CODES).optional(),
});

export const updateRecordSchema = createRecordSchema.omit({ bookId: true }).partial();

export type CreateRecordInput = z.infer<typeof createRecordSchema>;
export type UpdateRecordInput = z.infer<typeof updateRecordSchema>;
