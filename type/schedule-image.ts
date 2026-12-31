import { z } from "zod";
import { paginationSchema } from "./pagination";

export const scheduleImageSchema = z.object({
  schedule_image_id: z.string(),
  cover_image: z.string().nullable(),
  caption: z.string().nullable(),
});

export type ScheduleImage = z.infer<typeof scheduleImageSchema>;

export const scheduleImagePaginationSchema =
  paginationSchema(scheduleImageSchema);
export type ScheduleImagePagination = z.infer<
  typeof scheduleImagePaginationSchema
>;
