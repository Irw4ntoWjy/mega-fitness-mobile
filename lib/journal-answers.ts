import { getQuestionList } from "@/app/api/question";
import {
  BATTERY_PILLARS,
  JOURNAL_KINDS,
  JOURNAL_PARTS,
  KIND_SECTIONS,
  SESSION_TYPES,
  TRAINING_LOCATIONS,
  createEmptyForm,
  type FormField,
  type JournalFormData,
  type JournalKind,
  type TableRow,
} from "@/components/Journal/journalFormConfig";
import type { AnswerEntry, ApiQuestion } from "@/type/question";

/**
 * The journal is saved as `[{ question_id, answer }]`, like the assessment.
 * Question codes (see the JOURNAL_* question groups on the server):
 *   jrnl.*   parts / session type / location / kind
 *   bb.*     body battery
 *   coach.* | physio.* | pilates.*   the chosen kind
 */
const GROUPS = [
  "JOURNAL_COMMON",
  "JOURNAL_BODY_BATTERY",
  "JOURNAL_COACH",
  "JOURNAL_PHYSIOTHERAPY",
  "JOURNAL_PILATES",
];

const KIND_PREFIX: Record<JournalKind, string> = {
  COACH: "coach",
  PHYSIOTHERAPY: "physio",
  PILATES: "pilates",
};

/** form key -> question code suffix, when they differ */
const KEY_TO_CODE: Record<string, string> = {
  package_name: "package",
  session_goal: "goal",
  client_response: "response",
  follow_up_status: "follow_up",
  pilates_log: "log",
};

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

/** reverse of slug() for a known option list; falls back to the raw value */
const labelFor = (value: unknown, options: string[]) =>
  options.find((option) => slug(option) === value) ?? String(value ?? "");

export async function loadJournalQuestions(): Promise<ApiQuestion[]> {
  const results = await Promise.all(
    GROUPS.map((question_group) => getQuestionList({ question_group })),
  );
  return results.flatMap((res) => (res.success && res.data ? res.data : []));
}

type Entry = {
  code: string;
  read: (form: JournalFormData) => unknown;
  write: (form: JournalFormData, answer: unknown) => void;
};

const nonEmptyRow = (row: TableRow) =>
  Object.values(row).some((value) => value.trim() !== "");

function fieldEntry(prefix: string, field: FormField): Entry[] {
  const code = `${prefix}.${KEY_TO_CODE[field.key] ?? field.key}`;

  switch (field.type) {
    case "text":
      return [
        {
          code,
          read: (form) => form.values[field.key] ?? "",
          write: (form, answer) => {
            form.values[field.key] = String(answer ?? "");
          },
        },
      ];
    case "choice":
      return [
        {
          code,
          read: (form) =>
            form.values[field.key] ? slug(form.values[field.key]) : "",
          write: (form, answer) => {
            form.values[field.key] = labelFor(answer, field.options);
          },
        },
      ];
    case "multi": {
      const entries: Entry[] = [
        {
          code,
          read: (form) => (form.multi[field.key] ?? []).map(slug),
          write: (form, answer) => {
            form.multi[field.key] = (Array.isArray(answer) ? answer : []).map(
              (value) => labelFor(value, field.options),
            );
          },
        },
      ];
      if (field.customSlots) {
        entries.push({
          code: `${code}_other`,
          read: (form) =>
            Object.fromEntries(
              Array.from({ length: field.customSlots! }, (_, index) => [
                `other_${index + 1}`,
                form.values[`${field.key}_custom_${index}`] ?? "",
              ]),
            ),
          write: (form, answer) => {
            const saved = (answer ?? {}) as Record<string, string>;
            for (let index = 0; index < field.customSlots!; index += 1) {
              form.values[`${field.key}_custom_${index}`] =
                saved[`other_${index + 1}`] ?? "";
            }
          },
        });
      }
      return entries;
    }
    case "table": {
      const keys = field.columns.map((column) => slug(column.label));
      return [
        {
          code,
          read: (form) =>
            (form.tables[field.key] ?? []).filter(nonEmptyRow).map((row) =>
              Object.fromEntries(
                field.columns.map((column, index) => [
                  keys[index],
                  row[column.key] ?? "",
                ]),
              ),
            ),
          write: (form, answer) => {
            const rows = Array.isArray(answer) ? answer : [];
            form.tables[field.key] = rows.map((row) =>
              Object.fromEntries(
                field.columns.map((column, index) => [
                  column.key,
                  String((row as Record<string, unknown>)[keys[index]] ?? ""),
                ]),
              ),
            );
          },
        },
      ];
    }
  }
}

function entriesFor(kind: JournalKind): Entry[] {
  const common: Entry[] = [
    {
      code: "jrnl.parts",
      read: (form) => form.parts.map(slug),
      write: (form, answer) => {
        const parts = Array.isArray(answer) ? answer : [];
        // keep the labels the form uses; unknown values are dropped
        form.parts = Array.from(
          new Set([...form.parts, ...parts.map((part) => labelForPart(part))]),
        );
      },
    },
    {
      code: "jrnl.session_type",
      read: (form) => (form.session_type ? slug(form.session_type) : ""),
      write: (form, answer) => {
        form.session_type = labelForSessionType(answer);
      },
    },
    {
      code: "jrnl.location",
      read: (form) => (form.location ? slug(form.location) : ""),
      write: (form, answer) => {
        form.location = labelForLocation(answer);
      },
    },
    {
      code: "jrnl.kind",
      read: (form) => {
        const label = JOURNAL_KINDS.find((item) => item.key === form.kind)?.label;
        return label ? slug(label) : "";
      },
      write: () => {},
    },
  ];

  const battery: Entry[] = BATTERY_PILLARS.map((pillar) => ({
    code: `bb.${pillar.key.replace("battery_", "")}`,
    read: (form) => form.values[pillar.key] ?? "",
    write: (form, answer) => {
      form.values[pillar.key] = String(answer ?? "");
    },
  }));

  const kindEntries = KIND_SECTIONS[kind].flatMap((section) =>
    (section.fields ?? []).flatMap((field) =>
      fieldEntry(KIND_PREFIX[kind], field),
    ),
  );

  return [...common, ...battery, ...kindEntries];
}

const labelForPart = (value: unknown) =>
  labelFor(value, JOURNAL_PARTS as unknown as string[]);
const labelForSessionType = (value: unknown) => labelFor(value, SESSION_TYPES);
const labelForLocation = (value: unknown) =>
  labelFor(value, TRAINING_LOCATIONS);

const isEmpty = (answer: unknown) =>
  answer === "" ||
  answer == null ||
  (Array.isArray(answer) && answer.length === 0) ||
  (typeof answer === "object" &&
    !Array.isArray(answer) &&
    Object.values(answer as object).every((value) => value === ""));

/** form -> [{ question_id, answer }]; throws when a question is not on the server */
export function formToAnswers(
  form: JournalFormData,
  questions: ApiQuestion[],
): AnswerEntry[] {
  if (!form.kind) return [];
  const ids = new Map(questions.map((q) => [q.question.code, q.question_id]));

  return entriesFor(form.kind).flatMap((entry) => {
    const answer = entry.read(form);
    if (isEmpty(answer)) return [];
    const questionId = ids.get(entry.code);
    if (questionId == null) {
      throw new Error(`Pertanyaan ${entry.code} belum ada di server.`);
    }
    return [{ question_id: questionId, answer }];
  });
}

/** [{ question_id, answer }] -> form */
export function answersToForm(
  answers: AnswerEntry[],
  questions: ApiQuestion[],
): JournalFormData {
  const codeById = new Map(
    questions.map((q) => [q.question_id, q.question.code]),
  );
  const byCode = new Map<string, unknown>();
  for (const { question_id, answer } of answers) {
    const code = codeById.get(question_id);
    if (code) byCode.set(code, answer);
  }

  const form = createEmptyForm();
  const kindSlug = byCode.get("jrnl.kind");
  form.kind =
    JOURNAL_KINDS.find((item) => slug(item.label) === kindSlug)?.key ?? null;
  if (!form.kind) return form;

  for (const entry of entriesFor(form.kind)) {
    if (byCode.has(entry.code)) {
      entry.write(form, byCode.get(entry.code));
    }
  }
  return form;
}
