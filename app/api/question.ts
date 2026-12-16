import { fetcher } from "@/lib/fetcher";
import type { ApiQuestion } from "@/type/question";

export function getQuestionList(payload: { question_group?: string } = {}) {
  return fetcher<ApiQuestion[]>("/question/list", {
    body: payload,
    auth: true,
  });
}
