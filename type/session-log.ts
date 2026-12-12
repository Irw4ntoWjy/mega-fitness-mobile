import { z } from "zod";
import { paginationSchema } from "./pagination";

export const sessionLogTrainerSchema = z.object({
  trainer_id: z.string(),
  trainer_name: z.string(),
});

export const sessionLogProductTypeSchema = z.enum(["Private", "Class"]);
export type SessionLogProductType = z.infer<typeof sessionLogProductTypeSchema>;

export const sessionLogHistorySchema = z.object({
  session_log_id: z.string(),
  booking_id: z.string(),
  purchase_id: z.string(),
  purchase_invoice_number: z.string(),
  package_detail_id: z.string(),
  package_id: z.string(),
  package_name: z.string(),
  product_id: z.string(),
  product_name: z.string(),
  product_type_id: z.string(),
  product_type_name: sessionLogProductTypeSchema,
  member_profile_id: z.string(),
  member_name: z.string(),
  schedule_id: z.string(),
  schedule_type: z.string(),
  schedule_date: z.string(),
  schedule_name: z.string().optional(),
  time_start: z.string(),
  time_end: z.string(),
  location: z.string().nullable(),
  trainers: z.array(sessionLogTrainerSchema),
  session_log_status_id: z.number(),
  session_log_status_name: z.string(),
  created_at: z.string(),
  created_by: z.string(),
  created_by_name: z.string(),
});

export type SessionLogHistorySchema = z.infer<typeof sessionLogHistorySchema>;

export const sessionLogHistoryPaginationSchema = paginationSchema(
  sessionLogHistorySchema,
);
export type SessionLogHistoryPagination = z.infer<
  typeof sessionLogHistoryPaginationSchema
>;

export const purchaseJoinedSchema = z.object({
  invoice_number: z.string(),
  package_detail_id: z.string(),
  package_id: z.string(),
  package_name: z.string(),
  product_id: z.string(),
  product_name: z.string(),
  product_type_id: z.string(),
  product_type_name: z.string(),
  purchase_status_id: z.string(),
  purchase_status_name: z.string(),
  package_session_quota: z.number(),
  package_expiry: z.number(),
  approved_at: z.string().nullable(),
  activated_at: z.string().nullable(),
  expired_at: z.string().nullable(),
  used_session: z.number(),
});
export type PurchaseJoined = z.infer<typeof purchaseJoinedSchema>;

export const sessionLogCountSchema = z.object({
  active_class: z.number(),
  total_class: z.number(),
  active_private: z.number(),
  total_private: z.number(),
  purchase_joined: z.array(purchaseJoinedSchema).optional(),
});

export type SessionLogCount = z.infer<typeof sessionLogCountSchema>;

export const trainerSessionLogMemberSchema = z.object({
  session_log_id: z.string(),
  member_profile_id: z.string(),
  member_name: z.string(),
  member_picture_url: z.string().nullable(),
});

export const trainerSessionLogHistoryItemSchema = z.object({
  schedule_id: z.string(),
  schedule_type: z.string(),
  schedule_date: z.string(),
  schedule_name: z.string().optional(),
  time_start: z.string(),
  time_end: z.string(),
  package_id: z.string(),
  package_detail_id: z.string(),
  package_name: z.string(),
  product_id: z.string(),
  product_name: z.string(),
  product_type_id: z.string(),
  product_type_name: z.string(),
  package_cover_image: z.string().nullable(),
  trainer_profile_id: z.string(),
  trainer_name: z.string(),
  trainer_picture_url: z.string().nullable(),
  location: z.string().nullable(),
  members: z.array(trainerSessionLogMemberSchema),
  session_log_status_id: z.number(),
  session_log_status_name: z.string(),
  created_at: z.string(),
  created_by: z.string(),
  created_by_name: z.string(),
});
export type TrainerSessionLogHistoryItem = z.infer<
  typeof trainerSessionLogHistoryItemSchema
>;

export const trainerSessionLogHistoryPaginationSchema = paginationSchema(
  trainerSessionLogHistoryItemSchema,
);

export type TrainerSessionLogHistoryPagination = z.infer<
  typeof trainerSessionLogHistoryPaginationSchema
>;

export const trainerMemberSchema = z.object({
  member_profile_id: z.string(),
  member_name: z.string(),
  member_picture_url: z.string().nullable(),
  member_account_code: z.string(),
});
export type TrainerMember = z.infer<typeof trainerMemberSchema>;
export type TrainerMemberListResponse = TrainerMember[];
