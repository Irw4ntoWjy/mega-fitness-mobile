import { Check, Plus, Trash } from "lucide-react-native";
import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  BATTERY_PILLARS,
  JOURNAL_KINDS,
  JOURNAL_PARTS,
  KIND_SECTIONS,
  REQUIRED_PARTS,
  SESSION_TYPES,
  TRAINING_LOCATIONS,
  batteryTotal,
  emptyRow,
  type FormField,
  type FormSection,
  type JournalFormData,
  type JournalKind,
  type TableRow,
} from "./journalFormConfig";

// palette taken from the Formulir Sesi MFC docx files
const NAVY = "#2C3E50"; // section / table header fill
const INK = "#1A2530"; // title bar, battery header, body text
const MIST = "#F0F4F8"; // label cells
const SKY = "#E3F2FD"; // highlight fill (total score, selected)
const BLUE = "#0D47A1"; // section headings, highlight text
const LINE = "#CBD5E1";

type Props = {
  data: JournalFormData;
  onChange: (updater: (prev: JournalFormData) => JournalFormData) => void;
  readOnly: boolean;
};

const Card = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View
    className="w-full bg-white rounded-xl overflow-hidden"
    style={{ borderWidth: 1, borderColor: LINE }}
  >
    <View style={{ backgroundColor: NAVY }} className="px-4 py-3">
      <Text className="text-base font-bold text-white">{title}</Text>
    </View>
    <View className="p-4 gap-4">{children}</View>
  </View>
);

const Label = ({ children }: { children: React.ReactNode }) => (
  <View
    style={{ backgroundColor: MIST }}
    className="self-start rounded-md px-2 py-1"
  >
    <Text style={{ color: INK }} className="text-sm font-semibold">
      {children}
    </Text>
  </View>
);

const Chip = ({
  label,
  selected,
  disabled,
  onPress,
  checkbox,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  checkbox?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={{
      backgroundColor: selected ? NAVY : "#FFFFFF",
      borderColor: selected ? NAVY : LINE,
      borderWidth: 1,
    }}
    className="flex-row items-center gap-2 px-3 py-2 rounded-lg"
  >
    <View
      style={{
        borderColor: selected ? "#FFFFFF" : NAVY,
        borderWidth: 1.5,
        backgroundColor: selected ? "#FFFFFF" : "transparent",
        borderRadius: checkbox ? 3 : 9,
      }}
      className="w-[18px] h-[18px] items-center justify-center"
    >
      {selected ? (
        checkbox ? (
          <Check size={12} color={NAVY} />
        ) : (
          <View
            style={{ backgroundColor: NAVY }}
            className="w-2 h-2 rounded-full"
          />
        )
      ) : null}
    </View>
    <Text style={{ color: selected ? "#FFFFFF" : INK }}>{label}</Text>
  </Pressable>
);

const Input = ({
  value,
  onChangeText,
  readOnly,
  numeric,
  multiline,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  readOnly: boolean;
  numeric?: boolean;
  multiline?: boolean;
  placeholder?: string;
}) => (
  <TextInput
    style={{ borderColor: LINE, borderWidth: 1, color: INK }}
    className={`bg-white rounded-lg px-3 py-2 text-base ${
      multiline ? "min-h-[80px]" : ""
    }`}
    value={value}
    editable={!readOnly}
    multiline={multiline}
    textAlignVertical={multiline ? "top" : "center"}
    keyboardType={numeric ? "numeric" : "default"}
    placeholder={readOnly ? "-" : (placeholder ?? "")}
    placeholderTextColor="#9CA3AF"
    onChangeText={(text) =>
      onChangeText(numeric ? text.replace(/[^0-9]/g, "") : text)
    }
  />
);

const JournalForm = ({ data, onChange, readOnly }: Props) => {
  const setValue = (key: string, value: string) =>
    onChange((prev) => ({ ...prev, values: { ...prev.values, [key]: value } }));

  const toggleChoice = (key: string, option: string) => {
    if (readOnly) return;
    onChange((prev) => ({
      ...prev,
      values: {
        ...prev.values,
        [key]: prev.values[key] === option ? "" : option,
      },
    }));
  };

  const toggleMulti = (key: string, option: string) => {
    if (readOnly) return;
    onChange((prev) => {
      const current = prev.multi[key] ?? [];
      return {
        ...prev,
        multi: {
          ...prev.multi,
          [key]: current.includes(option)
            ? current.filter((item) => item !== option)
            : [...current, option],
        },
      };
    });
  };

  const togglePart = (part: string) => {
    if (readOnly || REQUIRED_PARTS.includes(part)) return;
    onChange((prev) => ({
      ...prev,
      parts: prev.parts.includes(part)
        ? prev.parts.filter((item) => item !== part)
        : [...prev.parts, part],
    }));
  };

  const selectKind = (kind: JournalKind) => {
    if (readOnly || data.kind === kind) return;
    onChange((prev) => ({ ...prev, kind }));
  };

  const getRows = (field: Extract<FormField, { type: "table" }>): TableRow[] =>
    data.tables[field.key] ??
    Array.from({ length: field.initialRows ?? 1 }, () =>
      emptyRow(field.columns),
    );

  const setRows = (key: string, rows: TableRow[]) =>
    onChange((prev) => ({ ...prev, tables: { ...prev.tables, [key]: rows } }));

  const renderTable = (field: Extract<FormField, { type: "table" }>) => {
    const rows = getRows(field);
    const [titleColumn, ...otherColumns] = field.columns;

    return (
      <View key={field.key} className="gap-2">
        <Text style={{ color: BLUE }} className="text-base font-bold">
          {field.label}
        </Text>
        {rows.map((row, rowIndex) => (
          <View
            key={`${field.key}-${rowIndex}`}
            style={{ borderColor: LINE, borderWidth: 1 }}
            className="rounded-lg overflow-hidden"
          >
            <View
              style={{ backgroundColor: NAVY }}
              className="flex-row items-center gap-2 px-3 py-2"
            >
              <Text className="text-white font-bold">{rowIndex + 1}</Text>
              <Text className="flex-1 text-white font-semibold">
                {titleColumn.label}
              </Text>
              {!readOnly && !field.fixedRows && rows.length > 1 ? (
                <Pressable
                  onPress={() =>
                    setRows(
                      field.key,
                      rows.filter((_, index) => index !== rowIndex),
                    )
                  }
                  className="w-7 h-7 rounded-md bg-white items-center justify-center"
                >
                  <Trash size={14} color="#C62828" />
                </Pressable>
              ) : null}
            </View>
            <View style={{ backgroundColor: MIST }} className="p-3 gap-2">
            <Input
              value={row[titleColumn.key] ?? ""}
              readOnly={readOnly}
              onChangeText={(text) =>
                setRows(
                  field.key,
                  rows.map((item, index) =>
                    index === rowIndex
                      ? { ...item, [titleColumn.key]: text }
                      : item,
                  ),
                )
              }
            />
            <View className="flex-row flex-wrap items-end gap-2">
              {otherColumns.map((column) => {
                const isNotes = column.key === "notes";
                return (
                  <View
                    key={column.key}
                    className={isNotes ? "w-full" : "w-[31%]"}
                  >
                    <Label>{column.label}</Label>
                    <Input
                      value={row[column.key] ?? ""}
                      readOnly={readOnly}
                      numeric={column.numeric}
                      multiline={isNotes}
                      onChangeText={(text) =>
                        setRows(
                          field.key,
                          rows.map((item, index) =>
                            index === rowIndex
                              ? { ...item, [column.key]: text }
                              : item,
                          ),
                        )
                      }
                    />
                  </View>
                );
              })}
            </View>
            </View>
          </View>
        ))}
        {!readOnly && !field.fixedRows ? (
          <Pressable
            onPress={() =>
              setRows(field.key, [...rows, emptyRow(field.columns)])
            }
            style={{ borderColor: NAVY, borderWidth: 1 }}
            className="p-3 flex-row justify-center gap-2 bg-white items-center rounded-lg"
          >
            <Plus size={18} color={NAVY} />
            <Text style={{ color: NAVY }} className="font-semibold">
              Tambah baris
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  const renderField = (field: FormField) => {
    switch (field.type) {
      case "text":
        return (
          <View key={field.key} className="gap-1">
            <Label>{field.label}</Label>
            <Input
              value={data.values[field.key] ?? ""}
              readOnly={readOnly}
              numeric={field.numeric}
              multiline={field.multiline}
              placeholder={field.placeholder}
              onChangeText={(text) => setValue(field.key, text)}
            />
          </View>
        );
      case "choice":
        return (
          <View key={field.key} className="gap-2">
            <Label>{field.label}</Label>
            <View className="flex-row flex-wrap gap-2">
              {field.options.map((option) => (
                <Chip
                  key={option}
                  label={option}
                  selected={data.values[field.key] === option}
                  disabled={readOnly}
                  onPress={() => toggleChoice(field.key, option)}
                />
              ))}
            </View>
          </View>
        );
      case "multi":
        return (
          <View key={field.key} className="gap-2">
            <Label>{field.label}</Label>
            <View className="flex-row flex-wrap gap-2">
              {field.options.map((option) => (
                <Chip
                  key={option}
                  checkbox
                  label={option}
                  selected={(data.multi[field.key] ?? []).includes(option)}
                  disabled={readOnly}
                  onPress={() => toggleMulti(field.key, option)}
                />
              ))}
            </View>
            {Array.from({ length: field.customSlots ?? 0 }, (_, index) => (
              <Input
                key={`${field.key}_custom_${index}`}
                value={data.values[`${field.key}_custom_${index}`] ?? ""}
                readOnly={readOnly}
                placeholder="Lainnya..."
                onChangeText={(text) =>
                  setValue(`${field.key}_custom_${index}`, text)
                }
              />
            ))}
          </View>
        );
      case "table":
        return renderTable(field);
    }
  };

  const renderBattery = () => (
    <View className="gap-4">
      {BATTERY_PILLARS.map((pillar) => (
        <View key={pillar.key} className="gap-2">
          <Label>{pillar.label}</Label>
          {pillar.scale.map((description, index) => {
            const score = String(index + 1);
            const selected = data.values[pillar.key] === score;
            return (
              <Pressable
                key={score}
                disabled={readOnly}
                onPress={() => toggleChoice(pillar.key, score)}
                style={{
                  backgroundColor: selected ? SKY : "#FFFFFF",
                  borderColor: selected ? BLUE : LINE,
                  borderWidth: 1,
                }}
                className="flex-row items-center gap-3 rounded-lg px-3 py-2"
              >
                <View
                  style={{ backgroundColor: selected ? BLUE : MIST }}
                  className="w-7 h-7 rounded-md items-center justify-center"
                >
                  <Text
                    style={{ color: selected ? "#FFFFFF" : INK }}
                    className="font-bold"
                  >
                    {score}
                  </Text>
                </View>
                <Text style={{ color: INK }} className="flex-1">
                  {description}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <View
        style={{ backgroundColor: SKY, borderColor: BLUE, borderWidth: 1 }}
        className="flex-row justify-between items-center rounded-lg p-3"
      >
        <Text style={{ color: BLUE }} className="text-base font-bold">
          TOTAL SKOR
        </Text>
        <Text style={{ color: BLUE }} className="text-xl font-bold">
          {batteryTotal(data.values)} / 12
        </Text>
      </View>
    </View>
  );

  const renderSection = (section: FormSection) => (
    <Card key={section.title} title={section.title}>
      {section.battery ? renderBattery() : section.fields?.map(renderField)}
    </Card>
  );

  return (
    <View className="gap-4">
      <Card title="Bagian Jurnal">
        <Label>Check out dan Journal wajib dicentang.</Label>
        <View className="flex-row flex-wrap gap-2">
          {JOURNAL_PARTS.map((part) => (
            <Chip
              key={part}
              checkbox
              label={part}
              selected={data.parts.includes(part)}
              disabled={readOnly || REQUIRED_PARTS.includes(part)}
              onPress={() => togglePart(part)}
            />
          ))}
        </View>
      </Card>

      <Card title="I. Session Type (Wajib)">
        <View className="flex-row flex-wrap gap-2">
          {SESSION_TYPES.map((option) => (
            <Chip
              key={option}
              label={option}
              selected={data.session_type === option}
              disabled={readOnly}
              onPress={() =>
                onChange((prev) => ({ ...prev, session_type: option }))
              }
            />
          ))}
        </View>
      </Card>

      <Card title="II. Training / Terapi Location (Wajib)">
        <View className="flex-row flex-wrap gap-2">
          {TRAINING_LOCATIONS.map((option) => (
            <Chip
              key={option}
              label={option}
              selected={data.location === option}
              disabled={readOnly}
              onPress={() => onChange((prev) => ({ ...prev, location: option }))}
            />
          ))}
        </View>
      </Card>

      <Card title="III. Choose Client Session Journal">
        <View className="flex-row flex-wrap gap-2">
          {JOURNAL_KINDS.map((kind) => (
            <Chip
              key={kind.key}
              label={kind.label}
              selected={data.kind === kind.key}
              disabled={readOnly}
              onPress={() => selectKind(kind.key)}
            />
          ))}
        </View>
      </Card>

      {data.kind ? (
        <>
          <View
            style={{ backgroundColor: INK }}
            className="rounded-xl px-4 py-4"
          >
            <Text className="text-xl font-bold text-white">
              {JOURNAL_KINDS.find((kind) => kind.key === data.kind)?.title.toUpperCase()}
            </Text>
          </View>
          {KIND_SECTIONS[data.kind].map(renderSection)}
        </>
      ) : null}
    </View>
  );
};

export default JournalForm;
