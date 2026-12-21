// answer_json <-> form state. No React here so it can be run on its own.
import type { AnswerEntry, Answers, ApiQuestion, QuestionSpec, ShowIf } from "@/type/question";

const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v != null && v !== "");

export function isVisible(rule: ShowIf | undefined, answers: Answers) {
  if (!rule) return true;
  const match = (code: string) => {
    const value = answers[code];
    if (rule.has_selection) return filled(value);
    if (rule.not_equals !== undefined) return filled(value) && value !== rule.not_equals;
    return value === rule.equals;
  };
  return rule.any_of ? rule.any_of.some(match) : match(rule.code!);
}

const toNumber = (v: unknown) => {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : v;
};

const pick = (keys: string[], read: (key: string) => unknown) => {
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const v = read(key);
    if (filled(v)) out[key] = v;
  }
  return Object.keys(out).length ? out : undefined;
};

/** the value stored for one question, or undefined when it is unanswered */
export function toAnswer(q: QuestionSpec, a: Answers): unknown {
  const value = a[q.code];
  switch (q.type) {
    case "number":
      return filled(value) ? toNumber(value) : undefined;
    case "boolean_text":
      return value === undefined ? undefined : { value, text: a[`${q.code}.text`] ?? "" };
    case "fields":
      return pick(q.fields!.map((f) => f.key), (k) => {
        const v = a[`${q.code}.${k}`];
        return filled(v) ? toNumber(v) : undefined;
      });
    case "table": {
      const rows = Array.from({ length: q.max_rows ?? 1 }, (_, i) =>
        pick(q.columns!.map((c) => c.key), (k) => a[`${q.code}.${i}.${k}`]),
      ).filter(Boolean);
      return rows.length ? rows : undefined;
    }
    case "signature":
      return filled(a[`${q.code}.name`])
        ? pick(["name", "date"], (k) => a[`${q.code}.${k}`])
        : undefined;
    default:
      return filled(value) ? value : undefined;
  }
}

/** puts a stored value back into the form state */
function fromAnswer(q: QuestionSpec, stored: any, a: Answers) {
  if (stored === undefined || stored === null) return;
  switch (q.type) {
    case "number":
      a[q.code] = String(stored);
      break;
    case "boolean_text":
      a[q.code] = stored.value;
      a[`${q.code}.text`] = stored.text ?? "";
      break;
    case "fields":
    case "signature":
      for (const [k, v] of Object.entries(stored)) a[`${q.code}.${k}`] = String(v);
      break;
    case "table":
      (stored as Record<string, string>[]).forEach((row, i) => {
        for (const [k, v] of Object.entries(row)) a[`${q.code}.${i}.${k}`] = v;
      });
      break;
    default:
      a[q.code] = stored;
  }
}

export const isEntry = (x: any): x is AnswerEntry => typeof x?.question_id === "number";

/** records saved before the question API: [{section, subtitle, data:[{key, value}]}] */
export const isLegacy = (json: unknown) =>
  Array.isArray(json) && json.some((x: any) => Array.isArray(x?.data));

export function toFormState(entries: AnswerEntry[], questions: ApiQuestion[]) {
  const byId = new Map(entries.map((e) => [e.question_id, e.answer]));
  const answers: Answers = {};
  for (const q of questions) fromAnswer(q.question, byId.get(q.question_id), answers);
  return answers;
}

/** matches an old record to today's questions by their wording */
export function fromLegacy(json: any[], questions: ApiQuestion[]): AnswerEntry[] {
  const old = new Map<string, any>();
  for (const section of json)
    for (const item of section?.data ?? []) old.set(item.key?.en, item.value);

  return questions.flatMap(({ question_id, question: q }) => {
    if (!q?.label) return [];
    const v = old.get(q.label.en);
    if (!v) return [];
    const optionValue = (text: string) =>
      q.options?.find((o) => o.label === text || o.value === text)?.value;
    let answer: unknown;
    if (q.type === "boolean" && typeof v.value === "boolean") answer = v.value;
    else if (q.type === "boolean_text" && typeof v.value === "boolean")
      answer = { value: v.value, text: v.desc ?? "" };
    else if (typeof v.value === "string" && v.value !== "" && v.value !== "-") {
      if (q.type === "text") answer = v.value;
      else if (q.type === "number") answer = toNumber(v.value);
      else if (q.type === "single_choice") answer = optionValue(v.value);
      else if (q.type === "multi_choice") {
        const picked = v.value.split("; ").map(optionValue).filter(Boolean);
        answer = picked.length ? picked : undefined;
      }
    }
    return answer === undefined ? [] : [{ question_id, answer }];
  });
}

/**
 * New answer_json: the saved entries, with only the questions edited here replaced,
 * so a save never wipes what someone else filled in.
 */
export function buildAnswerJson(
  saved: unknown[],
  questions: ApiQuestion[],
  answers: Answers,
  dirty: Set<string>,
): unknown[] {
  const byId = new Map(saved.filter(isEntry).map((e) => [e.question_id, e.answer]));
  const editedGroups = new Set(
    questions.filter((x) => dirty.has(x.question.code)).map((x) => x.question_group),
  );
  for (const { question_id, question_group, question: q } of questions) {
    // auto-filled values are written once, with the first edit of their group
    const fill = q.autofill && !byId.has(question_id) && editedGroups.has(question_group);
    if (!dirty.has(q.code) && !fill) continue;
    const answer = toAnswer(q, answers);
    if (answer === undefined) byId.delete(question_id);
    else byId.set(question_id, answer);
  }

  // drop follow-ups whose condition no longer holds
  const merged = toFormState(
    [...byId].map(([question_id, answer]) => ({ question_id, answer })),
    questions,
  );
  for (const { question_id, question: q } of questions)
    if (!q.table && !isVisible(q.show_if, merged)) byId.delete(question_id);

  return [
    // anything that is not an entry (old-format sections) is kept as it was
    ...saved.filter((x) => !isEntry(x)),
    ...[...byId]
      .sort((a, b) => a[0] - b[0])
      .map(([question_id, answer]) => ({ question_id, answer })),
  ];
}

/** acknowledgments only count when the answer is yes */
export const isDeclined = (q: QuestionSpec, answers: Answers) =>
  q.section === "Member Acknowledgment" && answers[q.code] === false;

/** codes of the questions that block a save */
export function findProblems(questions: ApiQuestion[], answers: Answers) {
  return questions
    .map((x) => x.question)
    .sort((a, b) => a.order - b.order)
    .filter((q) => {
      if (!isVisible(q.show_if, answers)) return false;
      const answer = toAnswer(q, answers);
      if (answer === undefined) return q.required;
      if (isDeclined(q, answers)) return true;
      // on a required question, "Yes" opens a follow-up box (e.g. "Please list") that must be filled
      if (q.type === "boolean_text" && q.required && answers[q.code] === true)
        return !String(answers[`${q.code}.text`] ?? "").trim();
      if (q.must_check_all) return (answer as string[]).length < (q.options?.length ?? 0);
      if (q.scale)
        return typeof answer !== "number" || answer < q.scale.min || answer > q.scale.max;
      return false;
    })
    .map((q) => q.code);
}
