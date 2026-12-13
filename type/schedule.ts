import { z } from "zod";

export const scheduleClassSchema = z.object({
  id: z.string().optional(),
  product_id: z.string().optional(),
  product_name: z.string().optional(),
  location: z.string().optional(),

  day_of_week: z.number().optional(),

  time_start: z.string().optional(),
  time_end: z.string().optional(),
  schedule_date: z.string().optional(),
  name: z.string(),
  trainer_name: z.string().optional(),
  trainers: z
    .array(
      z.object({
        trainer_profile_id: z.string().optional(),
        trainer_profile_name: z.string().optional(),
        trainer_name: z.string().optional(),
      }),
    )
    .optional(),

  capacity: z.number().optional(),
  member_count: z.number().optional(),
  is_full: z.boolean().optional(),

  created_at: z.string().optional(),
  created_by: z.string().optional(),

  updated_at: z.string().optional(),
  updated_by: z.string().optional(),

  deleted_at: z.string().optional(),
  deleted_by: z.string().optional(),
});

export type ScheduleClassSchema = z.infer<typeof scheduleClassSchema>;

export const trainerScheduleSchema = z.object({
  id: z.string(),
  trainer_id: z.string(),
  trainer_name: z.string(),
  day_of_week: z.number(),
  time_start: z.string(),
  time_end: z.string(),
  schedule_date: z.string(),
  created_at: z.string(),
  created_by: z.string(),
  updated_at: z.string().optional(),
  updated_by: z.string().optional(),
  deleted_at: z.string().optional(),
  deleted_by: z.string().optional(),
});
export type TrainerSchedule = z.infer<typeof trainerScheduleSchema>;
