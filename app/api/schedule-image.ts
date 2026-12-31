import { fetcher } from "@/lib/fetcher";
import { buildListPayload } from "@/type/pagination";
import { ScheduleImagePagination } from "@/type/schedule-image";

export function getScheduleImageList(payload?: {
  q?: string | null;
  page?: number;
  limit?: number;
}) {
  return fetcher<ScheduleImagePagination>("/schedule-image/list", {
    body: buildListPayload(payload),
    auth: true,
  });
}
