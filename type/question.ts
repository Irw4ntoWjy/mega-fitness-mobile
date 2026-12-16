export type Option = { value: string; label: string };

export type ShowIf = {
  code?: string;
  any_of?: string[];
  equals?: boolean | string;
  not_equals?: string;
  has_selection?: boolean;
};

export type Block = {
  kind: "title" | "banner" | "heading" | "paragraph" | "callout";
  text?: string;
  sub?: string;
  tone?: "green" | "red" | "orange";
  title?: string;
  items?: string[];
  show_if?: ShowIf;
};

/** the free-form `question` JSON column */
export type QuestionSpec = {
  code: string;
  order: number;
  section: string;
  type:
    | "boolean"
    | "boolean_text"
    | "single_choice"
    | "multi_choice"
    | "text"
    | "number"
    | "date"
    | "fields"
    | "table"
    | "signature";
  ui: string;
  label: { en: string; id?: string };
  title?: string;
  filled_by: "member" | "trainer";
  required: boolean;
  options?: Option[];
  fields?: { key: string; label: string }[];
  columns?: { key: string; label: string }[];
  max_rows?: number;
  layout?: string;
  table?: {
    id: string;
    head: string;
    columns: string[];
    row: string;
    column: string | null;
    row_note?: string;
  };
  skip_note?: string;
  autofill?: "member.name" | "member.date_of_birth" | "member.package_name" | "member.package_expired_date";
  max_length?: number;
  must_check_all?: boolean;
  scale?: { min: number; max: number };
  text_prompt?: string;
  hint_on_no?: string;
  show_if?: ShowIf;
  before?: Block[];
  after?: Block[];
};

export type ApiQuestion = {
  question_id: number;
  parent_id: number | null;
  question_group: string;
  question: QuestionSpec;
};

/** keyed by question code; `code.sub` holds the parts of a multi-input answer */
export type Answers = Record<string, unknown>;

/** one item of assessment `answer_json` */
export type AnswerEntry = { question_id: number; answer: unknown };
