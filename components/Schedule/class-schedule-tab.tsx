import { getClassScheduleList } from "@/app/api/schedule";
import { ScheduleClassSchema } from "@/type/schedule";
import { useFocusEffect } from "@react-navigation/native";
import { CalendarX2, Clock3, MapPin, User, Users } from "lucide-react-native";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const DAYS_AHEAD = 7;

// local date, not toISOString(): that is UTC and shows yesterday before 07:00 WIB
function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function getUpcomingDays() {
  const today = new Date();
  return Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    return {
      key: toDateKey(date),
      dayNumber: date.getDate(),
      dayName: date.toLocaleDateString("id-ID", { weekday: "short" }),
    };
  });
}

function getCoachNames(item: ScheduleClassSchema) {
  const names = (item.trainers ?? [])
    .map((t) => t.trainer_profile_name || t.trainer_name)
    .filter(Boolean);
  return names.length > 0 ? names.join(", ") : item.trainer_name || "-";
}

function ClassCard({ item }: { item: ScheduleClassSchema }) {
  const time = [item.time_start, item.time_end]
    .filter(Boolean)
    .map((t) => t!.slice(0, 5))
    .join(" - ");

  return (
    <View className="mb-3 rounded-2xl border border-[#30B8C4] bg-white p-4">
      <View className="flex-row items-start justify-between gap-3">
        <Text className="flex-1 text-lg font-bold text-gray-900">
          {item.name || item.product_name}
        </Text>
        {item.is_full ? (
          <View className="rounded-full bg-red-600 px-3 py-1">
            <Text className="text-xs font-bold text-white">Full</Text>
          </View>
        ) : null}
      </View>

      {item.name && item.product_name ? (
        <Text className="text-sm text-gray-500">{item.product_name}</Text>
      ) : null}

      <View className="mt-2 flex-row items-center gap-2">
        <Clock3 size={14} color="#0891B2" />
        <Text className="text-sm font-semibold text-gray-800">{time}</Text>
      </View>
      <View className="mt-1 flex-row items-center gap-2">
        <User size={14} color="#6B7280" />
        <Text className="flex-1 text-sm text-gray-500">
          {getCoachNames(item)}
        </Text>
      </View>
      {item.location ? (
        <View className="mt-1 flex-row items-center gap-2">
          <MapPin size={14} color="#6B7280" />
          <Text className="flex-1 text-sm text-gray-500">{item.location}</Text>
        </View>
      ) : null}
      {item.capacity ? (
        <View className="mt-1 flex-row items-center gap-2">
          <Users size={14} color="#6B7280" />
          <Text className="text-sm text-gray-500">
            {item.member_count ?? 0}/{item.capacity} peserta
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function ClassScheduleTab() {
  const [days, setDays] = useState(getUpcomingDays);
  const [selectedDay, setSelectedDay] = useState(days[0].key);
  const [items, setItems] = useState<ScheduleClassSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      // the app can stay open past midnight, so roll the dates on every focus
      const nextDays = getUpcomingDays();
      setDays(nextDays);
      setSelectedDay((day) =>
        nextDays.some((d) => d.key === day) ? day : nextDays[0].key,
      );
      setLoading(true);

      getClassScheduleList({
        date_from: nextDays[0].key,
        date_to: nextDays[nextDays.length - 1].key,
      }).then((res) => {
        if (cancelled) return;
        setError(!res.success);
        setItems(res.success && Array.isArray(res.data) ? res.data : []);
        setLoading(false);
      });

      return () => {
        cancelled = true;
      };
    }, []),
  );

  const dayItems = items
    .filter((item) => item.schedule_date === selectedDay)
    .sort((a, b) => (a.time_start ?? "").localeCompare(b.time_start ?? ""));

  return (
    <View className="flex-1">
      <View className="mx-6 mb-3 flex-row gap-1.5">
        {days.map((day) => {
          const active = day.key === selectedDay;
          return (
            <Pressable
              key={day.key}
              onPress={() => setSelectedDay(day.key)}
              accessibilityState={{ selected: active }}
              className={`flex-1 items-center rounded-xl py-2 ${
                active ? "bg-[#0891B2]" : "bg-white"
              }`}
            >
              <Text
                className={`text-xs ${active ? "text-white" : "text-gray-500"}`}
              >
                {day.dayName}
              </Text>
              <Text
                className={`text-lg font-bold ${
                  active ? "text-white" : "text-gray-900"
                }`}
              >
                {day.dayNumber}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" className="mt-10" />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 140 }}
          showsVerticalScrollIndicator={false}
        >
          {dayItems.length > 0 ? (
            dayItems.map((item) => <ClassCard key={item.id} item={item} />)
          ) : (
            <View className="items-center py-12">
              <CalendarX2 size={40} color="#9CA3AF" />
              <Text className="mt-3 text-gray-500">
                {error
                  ? "Gagal memuat jadwal kelas"
                  : "Tidak ada kelas di tanggal ini"}
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
