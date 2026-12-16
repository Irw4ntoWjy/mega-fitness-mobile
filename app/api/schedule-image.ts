import { fetcher } from "@/lib/fetcher";

export type ScheduleImage = {
  schedule_image_id: string;
  cover_image: string;
  caption: string | null;
};

export function getScheduleImageList() {
  return fetcher<{ total_data: number; data: ScheduleImage[] }>(
    "/schedule-image/list",
    {
      body: { q: "", page: 1, limit: -1 },
      auth: true,
    },
  );
}
