/**
 * Config + helpers for the client session journal form.
 *
 * Flow: parts checklist -> session type -> location -> journal kind (A/B/C)
 * -> the kind-specific form (A Coach / B Physiotherapy / C Pilates).
 * Everything lives in the free-form `journal_json.form` object.
 */

export type JournalKind = "COACH" | "PHYSIOTHERAPY" | "PILATES";

export const JOURNAL_PARTS = [
  "Check out",
  "Journal",
  "ParQ",
  "Lifestyle & Health",
  "Posture & Foot",
  "Core & Balance",
  "Body Composition",
  "Movement Test",
  "Fitness Test",
  "Body Building",
] as const;

/** cannot be unchecked */
export const REQUIRED_PARTS: string[] = ["Check out", "Journal"];

export const SESSION_TYPES = [
  "Trial",
  "Assessment",
  "Re-Assessment",
  "Follow-up session",
  "Discharge/Last session",
];

export const TRAINING_LOCATIONS = [
  "Gym Club",
  "CampFire",
  "Private 1",
  "Private 2",
  "Studio",
  "Physiotheraphy",
  "Hydrotheraphy",
];

export const JOURNAL_KINDS: {
  key: JournalKind;
  label: string;
  title: string;
}[] = [
  { key: "COACH", label: "A. Coach", title: "Coach" },
  {
    key: "PHYSIOTHERAPY",
    label: "B. Physiotheraphy",
    title: "Physio",
  },
  { key: "PILATES", label: "C. Coach Pilates", title: "Pilates" },
];

export type TableColumn = { key: string; label: string; numeric?: boolean };

export type FormField =
  | {
      type: "text";
      key: string;
      label: string;
      multiline?: boolean;
      numeric?: boolean;
      placeholder?: string;
    }
  | { type: "choice"; key: string; label: string; options: string[] }
  | {
      type: "multi";
      key: string;
      label: string;
      options: string[];
      /** free-text "other" slots shown after the options */
      customSlots?: number;
    }
  | {
      type: "table";
      key: string;
      label: string;
      /** first column is the row title */
      columns: TableColumn[];
      initialRows?: number;
      fixedRows?: boolean;
    };

export type FormSection = {
  title: string;
  /** Body Battery scoring block instead of plain fields */
  battery?: boolean;
  fields?: FormField[];
};

export const BATTERY_PILLARS: {
  key: string;
  label: string;
  scale: [string, string, string];
}[] = [
  {
    key: "battery_sleep",
    label: "Tidur (Sleep)",
    scale: ["<6 jam, tidak segar", ">6 jam, tetap lelah", "8+ jam, merasa segar"],
  },
  {
    key: "battery_physical",
    label: "Fisik (Physical)",
    scale: [
      "Nyeri/kaku/lelah berat",
      "Nyeri/lelah ringan",
      "Bugar / tanpa keluhan",
    ],
  },
  {
    key: "battery_mood",
    label: "Mood",
    scale: ["Cemas / gelisah", "Netral", "Bersemangat (Vibrant)"],
  },
  {
    key: "battery_nutrition",
    label: "Nutrisi",
    scale: [
      "Makan & hidrasi buruk",
      "Cukup",
      "Kualitas makan & hidrasi baik",
    ],
  },
];

const FOLLOW_UP_STATUS = ["Terlalu awal", "Belum Follow-up", "Sudah Follow-up"];
const FINAL_STATUS = [
  "On Progress",
  "Renew",
  "Expired",
  "Change Coach",
  "Freeze",
  "Drop Off",
];

const sessionNo: FormField = {
  type: "text",
  key: "session_no",
  label: "Sesi ke",
  numeric: true,
};
const packageName: FormField = {
  type: "text",
  key: "package_name",
  label: "Package (Bulanan)",
};
const sessionGoal: FormField = {
  type: "text",
  key: "session_goal",
  label: "Sesi / program goal",
};

const followUpFields: FormField[] = [
  {
    type: "choice",
    key: "follow_up_status",
    label: "Klien Status Follow-Up",
    options: FOLLOW_UP_STATUS,
  },
  { type: "text", key: "follow_up_note", label: "Catatan Follow-Up" },
  {
    type: "choice",
    key: "final_status",
    label: "Klien Final status & hasil",
    options: FINAL_STATUS,
  },
  {
    type: "text",
    key: "final_report",
    label: "Laporan Akhir",
    multiline: true,
  },
];

const clientResponse: FormField = {
  type: "text",
  key: "client_response",
  label: "Respons Klien",
  multiline: true,
};

const SETS_REPS_COLUMNS = (
  titleLabel: string,
  weightLabel: string,
  durationLabel = "Durasi",
): TableColumn[] => [
  { key: "exercise", label: titleLabel },
  { key: "sets", label: "Sets", numeric: true },
  { key: "reps", label: "Reps", numeric: true },
  { key: "duration", label: durationLabel },
  { key: "tempo", label: "Tempo" },
  { key: "rest", label: "Rest", numeric: true },
  { key: "intensity", label: weightLabel },
  { key: "notes", label: "Catatan" },
];

const SIMPLE_COLUMNS: TableColumn[] = [
  { key: "exercise", label: "Gerakan (Exercise)" },
  { key: "sets", label: "Sets", numeric: true },
  { key: "duration", label: "Durasi (mnt)", numeric: true },
  { key: "notes", label: "Catatan (Notes)" },
];

const COACH_SECTIONS: FormSection[] = [
  {
    title: "1. Informasi Sesi",
    fields: [
      sessionNo,
      packageName,
      sessionGoal,
      {
        type: "choice",
        key: "phase",
        label: "Sesi Fase",
        options: [
          "Stabilization",
          "Strength End.",
          "Muscular Dev.",
          "Max Strength",
          "Power",
        ],
      },
      {
        type: "text",
        key: "body_area",
        label: "Area Tubuh yang dilatih",
        multiline: true,
      },
    ],
  },
  { title: "2. Skor Kesiapan Klien (Body Battery - Maks. 12)", battery: true },
  {
    title: "3. Catatan Latihan (Training Log)",
    fields: [
      {
        type: "table",
        key: "warm_up",
        label: "A. Warm Up",
        columns: SIMPLE_COLUMNS,
      },
      {
        type: "table",
        key: "activation",
        label: "B. Activation (Core & Balance)",
        columns: SETS_REPS_COLUMNS("Gerakan (Exercise)", "Beban/kg"),
      },
      {
        type: "table",
        key: "skill",
        label: "C. Skill Development (Plyometric & SAQ)",
        columns: SETS_REPS_COLUMNS("Gerakan (Exercise)", "Beban/kg"),
      },
      {
        type: "table",
        key: "resistance",
        label: "D. Resistance Training",
        columns: SETS_REPS_COLUMNS("Gerakan (Exercise)", "Intensity/kg"),
      },
      {
        type: "table",
        key: "client_choice",
        label: "E. Client Choice",
        columns: SETS_REPS_COLUMNS("Gerakan (Exercise)", "Intensity/kg"),
      },
      {
        type: "choice",
        key: "wod_format",
        label: "F. W.O.D - Format Latihan",
        options: ["For Time", "AMRAP", "EMOM", "Tabata"],
      },
      {
        type: "text",
        key: "wod_result",
        label: "W.O.D - Catatan & Hasil",
        multiline: true,
      },
      {
        type: "table",
        key: "cooling_down",
        label: "G. Cooling Down",
        columns: SIMPLE_COLUMNS,
      },
    ],
  },
  {
    title: "4. Evaluasi & Status Akhir",
    fields: [clientResponse, ...followUpFields],
  },
];

const PHYSIO_SECTIONS: FormSection[] = [
  {
    title: "1. Informasi Sesi & Intervensi",
    fields: [
      sessionNo,
      packageName,
      sessionGoal,
      {
        type: "multi",
        key: "interventions",
        label: "Intervensi / Tindakan",
        options: [
          "Manual Therapy",
          "Therapeutic Exercise",
          "Gait Training",
          "Stretching",
          "Balance Training",
          "Heat/Ice",
          "Electrical Stimulation",
        ],
        customSlots: 2,
      },
      {
        type: "text",
        key: "body_area",
        label: "Area Tubuh Diterapi",
        multiline: true,
      },
    ],
  },
  { title: "2. Skor Kesiapan Klien (Body Battery - Maks. 12)", battery: true },
  {
    title: "3. Log Tindakan / Terapi",
    fields: [
      {
        type: "table",
        key: "therapy_log",
        label: "Tindakan / Terapi",
        columns: [
          { key: "exercise", label: "Tindakan / Terapi" },
          { key: "sets", label: "Sets", numeric: true },
          { key: "reps", label: "Reps", numeric: true },
          { key: "duration", label: "Durasi" },
          { key: "tempo", label: "Tempo" },
          { key: "rest", label: "Rest (s)", numeric: true },
          { key: "intensity", label: "Intensity/kg" },
          { key: "notes", label: "Catatan (Notes)" },
        ],
      },
    ],
  },
  {
    title: "4. Evaluasi Perkembangan (SOAP)",
    fields: [
      { type: "text", key: "soap_s", label: "Subjektif (S)", multiline: true },
      { type: "text", key: "soap_o", label: "Objektif (O)", multiline: true },
      { type: "text", key: "soap_a", label: "Assessment (A)", multiline: true },
      {
        type: "text",
        key: "soap_p",
        label: "Perencanaan (P)",
        multiline: true,
      },
    ],
  },
  {
    title: "5. Respons Nyeri, Follow-Up & Status Akhir",
    fields: [
      clientResponse,
      {
        type: "choice",
        key: "pain_level",
        label: "Tingkat Nyeri (Sesudah Terapi)",
        options: [
          "No Pain",
          "Pain No More",
          "Greater Drop",
          "Little Drop",
          "Still the Same",
          "Getting Worse",
        ],
      },
      ...followUpFields,
    ],
  },
];

const PILATES_SECTIONS: FormSection[] = [
  {
    title: "1. Informasi Sesi",
    fields: [
      sessionNo,
      packageName,
      sessionGoal,
      {
        type: "text",
        key: "body_area",
        label: "Area Tubuh Dilatih",
        multiline: true,
      },
    ],
  },
  { title: "2. Skor Kesiapan Client (Body Battery - Maks. 12)", battery: true },
  {
    title: "3. Catatan Latihan Pilates (Session Training Log)",
    fields: [
      {
        type: "table",
        key: "pilates_log",
        label: "Gerakan (Exercise)",
        columns: [
          { key: "exercise", label: "Gerakan (Exercise)" },
          { key: "sets", label: "Sets", numeric: true },
          { key: "reps", label: "Reps", numeric: true },
          { key: "duration", label: "Durasi (mnt)", numeric: true },
          { key: "tempo", label: "Tempo (s)" },
          { key: "rest", label: "Rest (s)", numeric: true },
          { key: "intensity", label: "Intensity/kg" },
          { key: "notes", label: "Catatan (Notes)" },
        ],
      },
    ],
  },
  {
    title: "4. Evaluasi & Status Akhir",
    fields: [clientResponse, ...followUpFields],
  },
];

export const KIND_SECTIONS: Record<JournalKind, FormSection[]> = {
  COACH: COACH_SECTIONS,
  PHYSIOTHERAPY: PHYSIO_SECTIONS,
  PILATES: PILATES_SECTIONS,
};

export type TableRow = Record<string, string>;

export type JournalFormData = {
  parts: string[];
  session_type: string | null;
  location: string | null;
  kind: JournalKind | null;
  /** text + single choice answers by field key */
  values: Record<string, string>;
  /** multi choice answers by field key */
  multi: Record<string, string[]>;
  /** table rows by field key */
  tables: Record<string, TableRow[]>;
};

export const createEmptyForm = (): JournalFormData => ({
  parts: [...REQUIRED_PARTS],
  session_type: null,
  location: null,
  kind: null,
  values: {},
  multi: {},
  tables: {},
});

/** merge saved data over the empty form so older/partial saves still render */
export const normalizeForm = (raw: unknown): JournalFormData => {
  const base = createEmptyForm();
  if (!raw || typeof raw !== "object") {
    return base;
  }
  const saved = raw as Partial<JournalFormData>;
  return {
    parts: Array.from(new Set([...REQUIRED_PARTS, ...(saved.parts ?? [])])),
    session_type: saved.session_type ?? null,
    location: saved.location ?? null,
    kind: saved.kind ?? null,
    values: saved.values ?? {},
    multi: saved.multi ?? {},
    tables: saved.tables ?? {},
  };
};

export const emptyRow = (columns: TableColumn[]): TableRow =>
  Object.fromEntries(columns.map((column) => [column.key, ""]));

export const batteryTotal = (values: Record<string, string>) =>
  BATTERY_PILLARS.reduce((sum, pillar) => sum + Number(values[pillar.key] || 0), 0);

/** returns an error message, or null when the form can be saved */
export const validateJournalForm = (form: JournalFormData): string | null => {
  if (!REQUIRED_PARTS.every((part) => form.parts.includes(part))) {
    return "Check out dan Journal wajib dicentang.";
  }
  if (!form.session_type) {
    return "Pilih Session Type terlebih dahulu.";
  }
  if (!form.location) {
    return "Pilih Training / Terapi Location terlebih dahulu.";
  }
  if (!form.kind) {
    return "Pilih Client Session Journal (Coach, Physiotheraphy atau Coach Pilates).";
  }
  return null;
};
