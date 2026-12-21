// shadcn-style primitives for React Native (shadcn/ui itself is web only)
import { cn } from "@/lib/utils";
import type { Block } from "@/type/question";
import { useTheme } from "./theme";
import { toYmd } from "@/utils/datetimeFormat";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  Calendar,
  Check,
  CircleCheck,
  OctagonAlert,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";



export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const theme = useTheme();
  return (
    <View className={cn("mb-3 overflow-hidden rounded-xl border bg-white", theme.border, className)}>
      {children}
    </View>
  );
}

export function Checkbox({ checked, round }: { checked: boolean; round?: boolean }) {
  const theme = useTheme();
  return (
    <View
      className={cn(
        "h-5 w-5 items-center justify-center border",
        round ? "rounded-full" : "rounded-[5px]",
        checked ? theme.primary : ["bg-white", theme.border],
      )}
    >
      {checked ? <Check size={13} color="#fff" strokeWidth={3} /> : null}
    </View>
  );
}

export function Choice({
  label,
  checked,
  round,
  disabled,
  onPress,
}: {
  label?: string;
  checked: boolean;
  round?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole={round ? "radio" : "checkbox"}
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      className={cn("flex-row items-start py-1.5", disabled && "opacity-50")}
    >
      <Checkbox checked={checked} round={round} />
      {label ? <Text className="ml-2 flex-shrink text-sm text-slate-800">{label}</Text> : null}
    </Pressable>
  );
}

export function Input({ className, ...props }: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="#94a3b8"
      textAlignVertical={props.multiline ? "top" : "center"}
      className={cn(
        "rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900",
        props.multiline && "min-h-20",
        props.editable === false && "bg-slate-50 text-slate-500",
        className,
      )}
      {...props}
    />
  );
}

/** value is YYYY-MM-DD */
export function DateInput({
  value,
  onChange,
  disabled,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(`${value}T00:00:00`) : new Date();
  return (
    <View>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={cn(
          "flex-row items-center justify-between rounded-md border border-slate-200 px-3 py-2",
          disabled ? "bg-slate-50" : "bg-white",
        )}
      >
        <Text className={cn("text-sm", value ? "text-slate-900" : "text-slate-400")}>
          {value || "YYYY-MM-DD"}
        </Text>
        <Calendar size={15} color="#64748b" />
      </Pressable>
      {open ? (
        <DateTimePicker
          mode="date"
          value={Number.isNaN(date.getTime()) ? new Date() : date}
          display={Platform.OS === "ios" ? "inline" : "default"}
          onChange={(event, picked) => {
            setOpen(false);
            if (event.type !== "dismissed" && picked) onChange(toYmd(picked));
          }}
        />
      ) : null}
    </View>
  );
}

export function TableRow({
  children,
  head,
  background,
}: {
  children: ReactNode;
  head?: boolean;
  /** bg-* class */
  background?: string;
}) {
  const theme = useTheme();
  return (
    <View className={cn("flex-row border-b", theme.border, head ? theme.headBg : background)}>
      {children}
    </View>
  );
}

export function TableCell({
  children,
  text,
  head,
  className,
}: {
  children?: ReactNode;
  text?: string;
  head?: boolean;
  className?: string;
}) {
  const theme = useTheme();
  return (
    <View className={cn("flex-1 justify-center p-2", theme.border, className)}>
      {text ? (
        <Text className={cn("text-xs", head ? "font-semibold" : "font-medium", head ? theme.headText : theme.text)}>
          {text}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

// box/title are class names; border stays hex for the icon color
const TONES: Record<string, { border: string; box: string; title: string; Icon: LucideIcon }> = {
  green: { border: "#1E9E4A", box: "border-[#1E9E4A] bg-[#F1FAF4]", title: "text-[#14713A]", Icon: CircleCheck },
  red: { border: "#C1272D", box: "border-[#C1272D] bg-[#FDF2F2]", title: "text-[#A11D23]", Icon: OctagonAlert },
  orange: { border: "#F9B233", box: "border-[#F9B233] bg-[#FFF9EC]", title: "text-[#8A5A00]", Icon: TriangleAlert },
};

export function BlockView({ block }: { block: Block }) {
  const theme = useTheme();
  if (block.kind === "title")
    return (
      <View className="mb-3 mt-1">
        <Text className={cn("text-center text-lg font-extrabold", theme.heading)}>
          {block.text}
        </Text>
        {block.sub ? <Text className="mt-1 text-center text-xs text-slate-500">{block.sub}</Text> : null}
      </View>
    );
  if (block.kind === "banner")
    return (
      <View className={cn("mb-3 mt-4 rounded-lg px-4 py-3", theme.primary)}>
        <Text className="text-center text-sm font-bold text-white">{block.text}</Text>
      </View>
    );
  if (block.kind === "heading")
    return theme.headingBand ? (
      <View className={cn("mb-3 mt-4 rounded-md px-3 py-3", theme.headingBand)}>
        <Text className={cn("text-center text-base font-bold", theme.heading)}>
          {block.text}
        </Text>
      </View>
    ) : (
      <View className={cn("mb-2 mt-4 border-b-2 pb-2", theme.headingRule)}>
        <Text className={cn("text-base font-bold", theme.heading)}>
          {block.text}
        </Text>
      </View>
    );
  if (block.kind === "paragraph")
    return <Text className="mb-3 text-xs leading-5 text-slate-500">{block.text}</Text>;

  const { border, box, title, Icon } = TONES[block.tone ?? "orange"];
  return (
    <View className={cn("mb-3 flex-row rounded-2xl border-[3px] p-3", box)}>
      <Icon size={20} color={border} />
      <View className="ml-2 flex-1">
        <Text className={cn("text-xs font-bold leading-5", title)}>
          {block.title}
        </Text>
        {block.items?.map((item) => (
          <Text key={item} className="mt-1 text-xs leading-5 text-slate-700">
            • {item}
          </Text>
        ))}
      </View>
    </View>
  );
}
