import { z } from "zod";

/** "Flat" | "Percent" track levels by session count; "Class" counts classes per level */
export const commissionTypeSchema = z.string();

/** how many classes fell into a commission level (Class commissions only) */
export const commissionLevelCountSchema = z.object({
  level: z.coerce.number(),
  class_count: z.coerce.number(),
});

export type CommissionLevelCount = z.infer<typeof commissionLevelCountSchema>;

/**
 * One item of /commission/progress (backend: dto.CommissionProgressResponse).
 * Flat/Percent: session_count, current_level, max_level, required_sessions, progress_percentage.
 * Class: session_count = classes taught, level_counts = classes per level (progress is not meaningful).
 */
export const commissionProgressItemSchema = z.object({
  commission_code: z.string(),
  commission_type: commissionTypeSchema.optional(),
  product_id: z.string(),
  product_name: z.string(),
  product_type_id: z.string(),
  product_type_name: z.string(),
  session_count: z.coerce.number(),
  current_level: z.coerce.number().optional(),
  max_level: z.coerce.number().optional(),
  required_sessions: z.coerce.number().optional(),
  progress_percentage: z.coerce.number().optional(),
  level_counts: z.array(commissionLevelCountSchema).optional(),
});

export type CommissionProgressItem = z.infer<
  typeof commissionProgressItemSchema
>;

export const commissionProgressSchema = z.object({
  commissions_progress: z.array(commissionProgressItemSchema),
});

export type CommissionProgressResponse = z.infer<
  typeof commissionProgressSchema
>;

export function isClassCommission(item: CommissionProgressItem) {
  return item.commission_type === "Class" || Array.isArray(item.level_counts);
}
