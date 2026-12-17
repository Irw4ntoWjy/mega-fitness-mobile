import { z } from "zod";

export const journalSetSchema = z.object({
  reps: z.string(),
  weight: z.string(),
});

export const journalActivitySchema = z.object({
  sets: z.array(journalSetSchema),
  activity_name: z.string(),
});

export const journalJsonSchema = z.object({
  notes: z.string(),
  activities: z.array(journalActivitySchema),
  activity_group_id: z.string(),
  activity_group_name: z.string(),
  activity_group_duration: z.string().nullable(),
  /** structured session form (parts, session type, location, A/B/C journal) */
  form: z.unknown().optional(),
});

export type JournalJson = z.infer<typeof journalJsonSchema>;

export const journalItemSchema = z.object({
  journal_id: z.union([z.number(), z.string()]),
  session_log_id: z.string(),
  journal_json: journalJsonSchema,
  created_at: z.string(),
  created_by: z.string(),
  updated_at: z.string().nullable().optional(),
  updated_by: z.string().nullable().optional(),
});

export type JournalItem = z.infer<typeof journalItemSchema>;

/** /journal/detail response (backend: dto.JournalResponse) */
export type JournalDetail = {
  journal_id: number | string;
  session_log_id: string;
  member_profile_id: string;
  member_name: string;
  trainer_profile_id: string;
  trainer_name: string;
  schedule_id: string;
  schedule_type: string;
  schedule_name: string | null;
  schedule_date: string;
  time_start: string;
  time_end: string;
  product_id: string;
  product_name: string;
  product_type_id: string;
  product_type_name: string;
  package_id: string;
  package_name: string;
  package_detail_id: string;
  journal_json: JournalJson;
  created_at: string;
  created_by: string;
  updated_at: string | null;
  updated_by: string | null;
};

/** one journaled session inside a /journal/list group (backend: dto.JournalSessionItemResponse) */
export const journalListSessionSchema = z.object({
  session_log_id: z.string(),
  // stored as free-form jsonb, so keep it loose and read fields defensively
  journal_json: journalJsonSchema.partial().passthrough().nullable(),
  trainer_profile_id: z.string(),
  trainer_name: z.string(),
  schedule_id: z.string(),
  schedule_type: z.string(),
  schedule_name: z.string().nullable(),
  schedule_date: z.string(), // YYYY-MM-DD
  time_start: z.string(),
  time_end: z.string(),
});

export type JournalListSession = z.infer<typeof journalListSessionSchema>;

/** /journal/list returns journals grouped per member + package detail (backend: dto.JournalListResponse) */
export const journalListGroupSchema = z.object({
  member_profile_id: z.string(),
  member_name: z.string(),
  package_id: z.string(),
  package_name: z.string(),
  product_id: z.string(),
  product_type_id: z.string(),
  product_type_name: z.string(),
  product_name: z.string(),
  package_detail_id: z.string(),
  sessions: z.array(journalListSessionSchema),
});

export type JournalListGroup = z.infer<typeof journalListGroupSchema>;

export type JournalListPage = {
  current_page: number;
  total_page: number;
  total_data: number;
  data: JournalListGroup[];
};
