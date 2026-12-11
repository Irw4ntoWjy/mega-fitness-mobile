import {
  isClassCommission,
  type CommissionProgressItem,
} from "@/type/commission";
import { Award, Users } from "lucide-react-native";
import React from "react";
import { Text, View } from "react-native";

type CommisionProgressBarProps = {
  items: CommissionProgressItem[];
};

const ACCENT = "#0891B2";
// one color per class level; cycles if there are more levels
const LEVEL_COLORS = ["#0891B2", "#30B8C4", "#DAA770", "#8B5CF6", "#F97316"];
const levelColor = (level: number) =>
  LEVEL_COLORS[(Math.max(level, 1) - 1) % LEVEL_COLORS.length];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "es"}`;
const plurals = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function normalizeProgress(progressPercentage?: number) {
  if (progressPercentage == null || !Number.isFinite(progressPercentage))
    return 0;
  if (progressPercentage <= 1)
    return Math.min(Math.max(progressPercentage, 0), 1);
  return Math.min(Math.max(progressPercentage / 100, 0), 1);
}

function TypeTag({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-[#E0F5F8] px-2 py-0.5">
      <Text className="text-[10px] font-semibold text-[#0F6B7E]">{label}</Text>
    </View>
  );
}

function CardHeader({
  item,
  right,
}: {
  item: CommissionProgressItem;
  right: React.ReactNode;
}) {
  return (
    <View className="flex-row items-start justify-between gap-3">
      <View className="flex-1">
        <Text className="text-sm text-gray-500">Commission Progress</Text>
        <Text
          className="mt-1 text-base font-bold text-gray-800"
          numberOfLines={1}
        >
          {item.product_name}
        </Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          <TypeTag label={item.product_type_name} />
          {item.commission_type &&
          item.commission_type !== item.product_type_name ? (
            <TypeTag label={item.commission_type} />
          ) : null}
        </View>
      </View>
      {right}
    </View>
  );
}

/** Flat / Percent: progress through levels by session count */
function LevelProgressCard({ item }: { item: CommissionProgressItem }) {
  const percent = Math.round(normalizeProgress(item.progress_percentage) * 100);
  const currentLevel = item.current_level ?? 0;
  const maxLevel = item.max_level ?? 0;
  const atMax = maxLevel > 0 && currentLevel >= maxLevel;
  const required = item.required_sessions ?? 0;

  return (
    <View className="mb-3 bg-white rounded-3xl border border-[#F1E6F4] p-4 overflow-hidden shadow-sm">
      <CardHeader
        item={item}
        right={
          <View className="items-end">
            {maxLevel > 0 ? (
              <View className="flex-row items-center rounded-full bg-[#0891B2] px-2.5 py-1">
                <Award size={12} color="#FFFFFF" />
                <Text className="ml-1 text-xs font-semibold text-white">
                  Level {currentLevel}/{maxLevel}
                </Text>
              </View>
            ) : null}
            <Text className="mt-1.5 text-sm font-bold text-gray-800">
              {percent}%
            </Text>
          </View>
        }
      />

      <View
        className="mt-3 overflow-hidden"
        style={{
          width: "100%",
          height: 6,
          backgroundColor: "#E5E7EB",
          borderRadius: 9999,
        }}
      >
        <View
          style={{
            height: "100%",
            width: `${percent}%`,
            backgroundColor: ACCENT,
            borderRadius: 9999,
            minWidth: percent > 0 ? 8 : 0,
          }}
        />
      </View>

      <View className="mt-3 flex-row items-center">
        <View className="mr-2 h-3 w-3 rounded-full bg-[#0891B2]" />
        <Text className="flex-1 text-sm text-gray-700">
          {atMax
            ? `${plurals(item.session_count, "session")} • Max level reached`
            : required > 0
              ? `${item.session_count}/${required} sessions to level ${currentLevel + 1}`
              : plurals(item.session_count, "session")}
        </Text>
        <Text className="text-xs text-gray-400">{item.commission_code}</Text>
      </View>
    </View>
  );
}

/** Class: classes taught, split by the level each class reached */
function ClassLevelCard({ item }: { item: CommissionProgressItem }) {
  const levels = [...(item.level_counts ?? [])]
    .filter((l) => l.class_count > 0)
    .sort((a, b) => a.level - b.level);
  const total = levels.reduce((sum, l) => sum + l.class_count, 0);

  return (
    <View className="mb-3 bg-white rounded-3xl border border-[#F1E6F4] p-4 overflow-hidden shadow-sm">
      <CardHeader
        item={item}
        right={
          <View className="items-end">
            <Text className="text-2xl font-bold text-gray-800">
              {item.session_count}
            </Text>
            <Text className="text-xs text-gray-500">
              {item.session_count === 1 ? "class taught" : "classes taught"}
            </Text>
          </View>
        }
      />

      {total > 0 ? (
        <>
          <View
            className="mt-3 flex-row overflow-hidden"
            style={{ height: 6, borderRadius: 9999, gap: 2 }}
          >
            {levels.map((l) => (
              <View
                key={l.level}
                style={{
                  flex: l.class_count,
                  backgroundColor: levelColor(l.level),
                }}
              />
            ))}
          </View>

          <View className="mt-3 flex-row flex-wrap gap-2">
            {levels.map((l) => (
              <View
                key={l.level}
                className="flex-row items-center rounded-full border border-gray-200 px-2.5 py-1"
              >
                <View
                  className="mr-1.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: levelColor(l.level) }}
                />
                <Text className="text-xs text-gray-700">
                  <Text className="font-semibold">Level {l.level}</Text>
                  {" · "}
                  {plural(l.class_count, "class")}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        <View className="mt-3 flex-row items-center">
          <Users size={14} color="#9CA3AF" />
          <Text className="ml-1.5 text-sm text-gray-500">
            No classes taught yet this month
          </Text>
        </View>
      )}

      <Text className="mt-2 text-xs text-gray-400">{item.commission_code}</Text>
    </View>
  );
}

export function CommisionProgressBar({ items }: CommisionProgressBarProps) {
  if (!items.length) return null;

  return (
    <View className="w-full my-3">
      {items.map((item) =>
        isClassCommission(item) ? (
          <ClassLevelCard key={item.commission_code} item={item} />
        ) : (
          <LevelProgressCard key={item.commission_code} item={item} />
        ),
      )}
    </View>
  );
}
