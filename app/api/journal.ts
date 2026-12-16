import { fetcher } from "@/lib/fetcher";
import type { JournalDetail, JournalListPage } from "@/type/journal";

export function createJournal(payload: {
  session_log_id: string;
  journal_json: Record<string, unknown>;
}) {
  return fetcher("/journal/create", {
    body: {
      session_log_id: payload.session_log_id,
      journal_json: payload.journal_json,
    },
    auth: true,
  });
}

export function updateJournal(payload: {
  journal_id: number | string;
  session_log_id: string;
  journal_json: Record<string, unknown>;
}) {
  return fetcher("/journal/update", {
    body: {
      journal_id: payload.journal_id,
      session_log_id: payload.session_log_id,
      journal_json: payload.journal_json,
    },
    auth: true,
  });
}

export function getJournalDetail(payload: { session_log_id: string }) {
  return fetcher<JournalDetail>("/journal/detail", {
    body: { session_log_id: payload.session_log_id },
    auth: true,
  });
}

/** journals grouped per package, paged by package; both filters are optional */
export function getJournalList(payload: {
  member_profile_id?: string;
  package_detail_id?: string;
  page: number;
  limit: number;
}) {
  return fetcher<JournalListPage>("/journal/list", {
    body: payload,
    auth: true,
  });
}
