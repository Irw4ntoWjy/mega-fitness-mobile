import { isVisible } from "@/lib/assessment-answers";
import { cn } from "@/lib/utils";
import type { Answers, ApiQuestion, QuestionSpec } from "@/type/question";
import { toYmd } from "@/utils/datetimeFormat";
import type { ReactNode } from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import { themeFor, ThemeContext } from "./theme";
import { BlockView, Card, Choice, DateInput, Input, TableCell, TableRow } from "./ui";

type Props = {
  questions: ApiQuestion[];
  answers: Answers;
  onChange: (key: string, value: unknown) => void;
  isDisabled: (q: QuestionSpec) => boolean;
  /** question codes to highlight */
  problems: Set<string>;
  onLayoutQuestion: (code: string, y: number) => void;
};

const YES_NO = [
  { value: true, label: "Yes" },
  { value: false, label: "No" },
];

// yes/no rows and matrix rows that share one card
function groupKey(q: QuestionSpec) {
  if (q.layout === "admin") return "admin";
  if (q.table) return `table:${q.table.id}`;
  if (q.layout === "yes_no_table" || q.layout === "inline") return "yesno";
  if (q.layout === "condition_header" || q.layout === "follow_up")
    return `condition:${q.code.replace(/[a-e]$/, "")}`;
  return q.code;
}

export default function QuestionForm({
  questions,
  answers,
  onChange,
  isDisabled,
  problems,
  onLayoutQuestion,
}: Props) {
  const theme = themeFor(questions[0]?.question_group ?? "");
  const specs = questions.map((q) => q.question).sort((a, b) => a.order - b.order);

  const input = (q: QuestionSpec, key: string, numeric: boolean, placeholder?: string, multiline?: boolean) => (
    <Input
      value={String(answers[key] ?? "")}
      onChangeText={(text) => onChange(key, text)}
      editable={!isDisabled(q)}
      maxLength={q.max_length}
      keyboardType={numeric ? "decimal-pad" : "default"}
      placeholder={placeholder}
      multiline={multiline}
      accessibilityLabel={placeholder ?? q.label.en}
    />
  );

  const yesNo = (q: QuestionSpec, value: boolean, label?: string) => (
    <Choice
      round
      label={label}
      disabled={isDisabled(q)}
      checked={answers[q.code] === value}
      onPress={() => onChange(q.code, value)}
    />
  );

  const control = (q: QuestionSpec): ReactNode => {
    switch (q.type) {
      case "boolean":
      case "boolean_text":
        return (
          <View className="gap-2">
            <View className="flex-row gap-6">
              {YES_NO.map((o) => (
                <View key={o.label}>{yesNo(q, o.value, o.label)}</View>
              ))}
            </View>
            {q.type === "boolean_text" && answers[q.code] === true
              ? input(q, `${q.code}.text`, false, q.text_prompt ?? "Please explain", true)
              : null}
          </View>
        );
      case "single_choice":
      case "multi_choice": {
        const multi = q.type === "multi_choice";
        const selected = (answers[q.code] as string[] | undefined) ?? [];
        return (
          <View className={q.layout === "option_row" ? "flex-row flex-wrap gap-x-4" : undefined}>
            {q.options?.map((o) => (
              <Choice
                key={o.value}
                label={o.label}
                round={!multi}
                disabled={isDisabled(q)}
                checked={multi ? selected.includes(o.value) : answers[q.code] === o.value}
                onPress={() =>
                  onChange(
                    q.code,
                    !multi
                      ? o.value
                      : selected.includes(o.value)
                        ? selected.filter((v) => v !== o.value)
                        : [...selected, o.value],
                  )
                }
              />
            ))}
          </View>
        );
      }
      case "fields":
        return (
          <View className="flex-row gap-2">
            {q.fields?.map((f) => (
              <View key={f.key} className="flex-1">
                {input(q, `${q.code}.${f.key}`, true, f.label)}
              </View>
            ))}
          </View>
        );
      case "table":
        return Array.from({ length: q.max_rows ?? 1 }, (_, i) => (
          <View key={i} className="mb-3 gap-2 rounded-lg border border-slate-200 p-2">
            <Text className="text-xs font-semibold text-slate-500">Exercise {i + 1}</Text>
            {q.columns?.map((c) => (
              <View key={c.key}>{input(q, `${q.code}.${i}.${c.key}`, false, c.label)}</View>
            ))}
          </View>
        ));
      case "number":
        return input(q, q.code, true);
      case "date":
        return (
          <DateInput
            value={String(answers[q.code] ?? "")}
            onChange={(v) => onChange(q.code, v)}
            disabled={isDisabled(q)}
            label={q.label.en}
          />
        );
      case "signature": {
        const name = String(answers[`${q.code}.name`] ?? "");
        return (
          <View className="gap-1">
            <Input
              value={name}
              editable={!isDisabled(q)}
              placeholder="Type full name to sign"
              accessibilityLabel={`${q.label.en}: full name`}
              onChangeText={(text) => {
                onChange(`${q.code}.name`, text);
                onChange(`${q.code}.date`, text.trim() ? toYmd(new Date()) : "");
              }}
            />
            <Text className="text-xs text-slate-500">
              {name ? `Signed on ${answers[`${q.code}.date`]}` : "Date is filled in when the name is typed"}
            </Text>
          </View>
        );
      }
      default:
        return input(q, q.code, false, undefined, q.ui !== "text_input");
    }
  };

  const label = (q: QuestionSpec, strong?: boolean) => (
    <Text
      className={cn("text-sm", strong && "font-bold")}
      style={{ color: problems.has(q.code) ? "#dc2626" : theme.text }}
    >
      {q.title ?? q.label.en}
      {q.max_length ? ` (max ${q.max_length} chars)` : null}
      {q.required ? <Text className="text-red-500"> *</Text> : null}
      {q.autofill ? <Text className="text-xs text-slate-500"> (auto-filled)</Text> : null}
    </Text>
  );

  // rows report their position inside the card; the card's own offset is added below
  const offsets: Record<string, number> = {};
  const track = (q: QuestionSpec) => ({
    onLayout: (e: LayoutChangeEvent) => {
      offsets[q.code] = e.nativeEvent.layout.y;
    },
  });

  // question on the left, Yes and No columns on the right
  const yesNoRow = (q: QuestionSpec) =>
    q.type === "multi_choice" ? (
      <View key={q.code} {...track(q)} className="border-b p-3" style={{ borderColor: theme.border }}>
        {label(q)}
        {control(q)}
      </View>
    ) : (
      <View
        key={q.code}
        {...track(q)}
        className={cn("border-b", problems.has(q.code) && "bg-red-50")}
        style={{ borderColor: theme.border }}
      >
        <View className="flex-row">
          <View className="flex-1 p-3">
            {label(q, q.layout === "condition_header")}
            {q.skip_note ? <Text className="mt-1 text-xs text-slate-500">{q.skip_note}</Text> : null}
          </View>
          {YES_NO.map((o) => (
            <View key={o.label} className="w-12 items-center border-l pt-2" style={{ borderColor: theme.border }}>
              {yesNo(q, o.value)}
            </View>
          ))}
        </View>
        {q.type === "boolean_text" && answers[q.code] === true ? (
          <View className="px-3 pb-3">{input(q, `${q.code}.text`, false, q.text_prompt, true)}</View>
        ) : null}
      </View>
    );

  const yesNoTable = (rows: QuestionSpec[]) => (
    <Card
      style={
        theme.divider && rows[0].layout !== "yes_no_table"
          ? { borderBottomWidth: 5, borderBottomColor: theme.divider }
          : undefined
      }
    >
      <TableRow head>
        <TableCell head text="Question" className="px-3" />
        {YES_NO.map((o) => (
          <View
            key={o.label}
            className="w-12 items-center justify-center border-l"
            style={{ borderColor: theme.border }}
          >
            <Text className="text-xs font-bold" style={{ color: theme.headText }}>
              {o.label}
            </Text>
          </View>
        ))}
      </TableRow>
      {rows.map(yesNoRow)}
    </Card>
  );

  const matrix = (cells: QuestionSpec[]) => {
    const table = cells[0].table!;
    const rows = [...new Set(cells.map((q) => q.table!.row))];
    return (
      <Card>
        <TableRow head>
          <TableCell head text={table.head} />
          {table.columns.map((c) => (
            <TableCell key={c} head text={c} className="border-l" />
          ))}
        </TableRow>
        {rows.map((row, rowIndex) => (
          <TableRow
            key={row}
            background={row === "Total" && theme.totalBg ? theme.totalBg : theme.stripes[rowIndex % 2]}
          >
            <TableCell text={row}>
              {cells.find((q) => q.table!.row === row)?.table?.row_note ? (
                <Text className="mt-1 text-[10px] text-slate-500">
                  {cells.find((q) => q.table!.row === row)!.table!.row_note}
                </Text>
              ) : null}
            </TableCell>
            {table.columns.map((column, index) => (
              <TableCell key={column} className="border-l">
                {cells
                  .filter((q) => q.table!.row === row)
                  .map((q) => {
                    // a `fields` question fills one cell per input
                    if (!q.table!.column) {
                      const f = q.fields?.[index];
                      return f ? <View key={q.code}>{input(q, `${q.code}.${f.key}`, true)}</View> : null;
                    }
                    return q.table!.column === column ? <View key={q.code}>{control(q)}</View> : null;
                  })}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </Card>
    );
  };

  // one question in its own card
  const singleCard = (q: QuestionSpec, background?: string) => {
    // note boxes and signatures carry a tinted title strip in the documents
    const strip =
      theme.labelBg && (q.type === "signature" || (q.type === "text" && q.ui !== "text_input"));
    const scale = q.layout === "scale_row";
    return (
      <Card style={background ? { backgroundColor: background } : undefined}>
        {strip ? (
          <View className="border-b px-3 py-2" style={{ backgroundColor: theme.labelBg, borderColor: theme.border }}>
            {label(q, true)}
          </View>
        ) : null}
        <View className={cn("p-3", scale ? "flex-row items-center justify-between" : "gap-2")}>
          {strip ? null : label(q)}
          <View className={scale ? "w-20" : undefined}>{control(q)}</View>
        </View>
        {q.hint_on_no && answers[q.code] === false ? (
          <View className="px-3">
            <BlockView block={{ kind: "callout", tone: "red", title: q.hint_on_no }} />
          </View>
        ) : null}
      </Card>
    );
  };

  const groups: QuestionSpec[][] = [];
  for (const q of specs) {
    const last = groups[groups.length - 1];
    // a heading or banner always starts a new card
    if (last && !q.before && groupKey(last[0]) === groupKey(q)) last.push(q);
    else groups.push([q]);
  }

  const blocks = (q: QuestionSpec, where: "before" | "after") =>
    q[where]?.map((b, i) =>
      isVisible(b.show_if, answers) ? <BlockView key={`${q.code}-${where}-${i}`} block={b} /> : null,
    );

  return (
    <ThemeContext.Provider value={theme}>
      {groups.map((group, groupIndex) => {
        const first = group[0];
        const shown = group.filter((q) => q.table || isVisible(q.show_if, answers));
        const key = groupKey(first);
        return (
          <View
            key={first.code}
            onLayout={(e) => {
              const y = e.nativeEvent.layout.y;
              for (const q of group) onLayoutQuestion(q.code, y + (offsets[q.code] ?? 0));
            }}
          >
            {blocks(first, "before")}
            {shown.length === 0 ? null : key === "admin" ? (
              <Card className="flex-row flex-wrap items-end p-1">
                {shown.map((q) => (
                  <View key={q.code} className={cn("gap-1 p-2", q.type === "single_choice" ? "w-full" : "w-1/2")}>
                    {label(q)}
                    {control(q)}
                  </View>
                ))}
              </Card>
            ) : first.table ? (
              matrix(shown)
            ) : key === "yesno" || key.startsWith("condition:") ? (
              yesNoTable(shown)
            ) : (
              singleCard(first, theme.stripeCards ? theme.stripes[groupIndex % 2] : undefined)
            )}
            {group.map((q) => blocks(q, "after"))}
          </View>
        );
      })}
    </ThemeContext.Provider>
  );
}
