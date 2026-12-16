import {
  getSessionLogHistoryList,
  getTrainerSessionLogHistory,
} from "@/app/api/session-log";
import ClassScheduleTab from "@/components/Schedule/class-schedule-tab";
import { useAuth } from "@/hooks/useAuth";
import { SessionLogProductType } from "@/type/session-log";
import { formatDurationFromMinutes } from "@/utils/datetimeFormat";
import { BackgroundGlow } from "@components/Theme/background";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Timer,
  type LucideIcon,
} from "lucide-react-native";
import React, { useCallback, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { getMembershipSessionLogList } from "../api/membership";

type Response = {
  id: string;
  schedule_date: string;
  schedule_name?: string;
  time_start: string;
  time_end: string;
  title: string;
  coach: string;
  color: string;
  durationMinutes: number;
  eventType: "Class" | "Private" | "Member";
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function dayKeyFromScheduleDate(scheduleDate: string) {
  const d = new Date(scheduleDate);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatMonthLabelFromKey(dayKey: string) {
  const [y, m, d] = dayKey.split("-").map((x) => Number(x));
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("en", { month: "long" }).format(dt);
}

function formatDayNumberFromKey(dayKey: string) {
  return Number(dayKey.split("-")[2]);
}

function toHM(value: string) {
  return value.slice(0, 5);
}

function formatTimeRange(startTime: string, endTime: string) {
  if (!endTime) return toHM(startTime);
  return `${toHM(startTime)} - ${toHM(endTime)}`;
}

function getDurationMinutes(timeStart: string, timeEnd: string) {
  const [startH, startM] = timeStart.split(":").map(Number);
  const [endH, endM] = timeEnd.split(":").map(Number);

  const startTotal = startH * 60 + startM;
  const endTotal = endH * 60 + endM;

  return Math.max(0, endTotal - startTotal);
}

function getCardColor(productType: SessionLogProductType) {
  return productType === "Private" ? "#0891B2" : "#DAA770";
}

function EventCard({
  title,
  scheduleName,
  coach,
  time,
  bgColor,
  // status,
  durationMinutes,
  onFirstLayout,
  onPress,
}: {
  title: string;
  scheduleName?: string;
  coach: string;
  time: string;
  bgColor: string;
  // status?: "completed" | "upcoming";
  durationMinutes?: number;
  onFirstLayout?: (height: number) => void;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <View className="flex-col">
        <View style={{ backgroundColor: bgColor, borderRadius: 16 }}>
          <View
            className="rounded-2xl p-4 shadow-sm max-w-full"
            onLayout={(e) => {
              if (!onFirstLayout) return;
              onFirstLayout(e.nativeEvent.layout.height);
            }}
          >
            <View className="flex-row">
              <View className="justify-between">
                <Text
                  className="text-white font-extrabold text-lg uppercase"
                  numberOfLines={2}
                >
                  {title}
                </Text>

                {scheduleName ? (
                  <Text
                    className="text-white/90 text-sm mt-1"
                    numberOfLines={1}
                  >
                    {scheduleName}
                  </Text>
                ) : null}

                <View className="flex-row justify-between w-full gap-3">
                  <Text className="text-white/90 text-sm" numberOfLines={1}>
                    {coach}
                  </Text>

                  <Text className="text-white text-sm font-semibold ml-auto">
                    {time}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View className="flex-row gap-2 mt-3">
          {/* <View className="bg-white/90 px-3 py-1 rounded-full flex-row items-center shadow-sm shadow-neutral-400/50">
            <Text className="text-xs font-semibold text-gray-800 leading-none">
              {status === "completed" ? "Completed" : "Upcoming"}
            </Text>
          </View> */}

          {durationMinutes !== undefined && durationMinutes > 0 && (
            <View className="bg-white/90 px-3 py-1 rounded-full flex-row items-center gap-1 shadow-sm shadow-neutral-400/50">
              <Timer size={16} color="black" />
              <Text className="text-xs font-semibold text-gray-800 leading-none">
                {durationMinutes} mins
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

function DayRow({
  dayNumber,
  monthLabel,
  events,
  firstEventHeight,
  eventsHeight,
  onEventsColumnLayout,
  onFirstCardHeight,
  onEventPress,
}: {
  dayNumber: number;
  monthLabel: string;
  events: {
    id: string;
    title: string;
    scheduleName?: string;
    coach: string;
    time: string;
    durationMinutes: number;
    color: string;
  }[];
  firstEventHeight: number | null;
  eventsHeight: number | null;
  onEventsColumnLayout: (height: number) => void;
  onFirstCardHeight: (height: number) => void;
  onEventPress: (eventId: string, durationMinutes: number) => void;
}) {
  return (
    <View className="flex-row justify-between gap-6">
      <View
        style={
          firstEventHeight
            ? { height: firstEventHeight, justifyContent: "center" }
            : { justifyContent: "center" }
        }
      >
        <Text className="text-4xl font-bold text-gray-900 text-center">
          {dayNumber}
        </Text>
        <Text className="text-xl  text-gray-500 text-center">{monthLabel}</Text>
      </View>

      <View
        style={{
          alignItems: "center",
          justifyContent: "center",
          height: eventsHeight ?? undefined,
        }}
      >
        <View
          style={{
            alignSelf: "stretch",
            minHeight: eventsHeight ?? undefined,
            borderLeftWidth: 3,
            borderColor: "#D1D5DB",
          }}
        />
        {firstEventHeight ? (
          <View
            style={{
              position: "absolute",
              top: (firstEventHeight ?? 0) / 2,
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: "#fff",
              borderWidth: 2,
              borderColor: "#9CA3AF",
            }}
          />
        ) : null}
      </View>

      <View
        style={{
          gap: 16,
          paddingBottom: 16,
          flexShrink: 1,
        }}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          onEventsColumnLayout(h);
        }}
      >
        {events.map((ev, idx) => {
          return (
            <EventCard
              key={ev.id}
              title={ev.title}
              scheduleName={ev.scheduleName}
              coach={ev.coach}
              time={ev.time}
              bgColor={ev.color}
              // status="completed"
              durationMinutes={ev.durationMinutes}
              onFirstLayout={idx === 0 ? onFirstCardHeight : undefined}
              onPress={() => onEventPress(ev.id, ev.durationMinutes)}
            />
          );
        })}
      </View>
    </View>
  );
}

type TabKey = "class" | "history";

const TABS: { key: TabKey; label: string; Icon: LucideIcon }[] = [
  { key: "class", label: "Class Schedule", Icon: CalendarDays },
  { key: "history", label: "History", Icon: Clock3 },
];

export default function ScheduleScreen() {
  const [activeTab, setActiveTab] = useState<TabKey>("class");

  return (
    <View className="flex-1">
      <BackgroundGlow />

      <View className="mx-6 mt-20 mb-3 flex-row rounded-2xl bg-white p-1 shadow-sm">
        {TABS.map(({ key, label, Icon }) => {
          const active = key === activeTab;
          return (
            <Pressable
              key={key}
              onPress={() => setActiveTab(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              className={`flex-1 flex-row items-center justify-center rounded-xl py-2.5 ${
                active ? "bg-[#0891B2]" : ""
              }`}
            >
              <Icon size={18} color={active ? "#FFFFFF" : "#6B7280"} />
              <Text
                className={`ml-2 text-sm font-semibold ${
                  active ? "text-white" : "text-gray-500"
                }`}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === "class" ? <ClassScheduleTab /> : <HistoryTab />}
    </View>
  );
}

function HistoryTab() {
  const { auth } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [pickerOpen, setPickerOpen] = useState(false);
  // picker edits a draft; selectedDate (and the fetch) only changes on confirm
  const [draftDate, setDraftDate] = useState(selectedDate);
  const openPicker = () => {
    setDraftDate(selectedDate);
    setPickerOpen(true);
  };
  const confirmPicker = () => {
    setSelectedDate(draftDate);
    setPickerOpen(false);
  };
  const [response, setResponse] = useState<Response[]>([]);

  const [firstEventHeightByDay, setFirstEventHeightByDay] = useState<
    Record<string, number | null>
  >({});
  const [eventsHeightByDay, setEventsHeightByDay] = useState<
    Record<string, number | null>
  >({});

  const { monthLabel, year } = useMemo(() => {
    const formatter = new Intl.DateTimeFormat("en", { month: "long" });
    return {
      monthLabel: formatter.format(selectedDate),
      year: selectedDate.getFullYear(),
    };
  }, [selectedDate]);

  const months = useMemo(
    () => [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ],
    [],
  );

  // day 1 so switching months never overflows (e.g. Jan 31 -> "Feb 31" = Mar 3)
  const handleMonthSelect = (monthIndex: number) => {
    setDraftDate(new Date(draftDate.getFullYear(), monthIndex, 1));
  };

  const changeYear = (delta: number) => {
    setDraftDate(
      new Date(draftDate.getFullYear() + delta, draftDate.getMonth(), 1),
    );
  };

  const loadHistory = useCallback(async () => {
    const profileId = auth?.accountDetail?.profile_id;
    const accountRole = auth?.accountDetail?.account_role;
    if (!profileId || !accountRole) return;

    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth() + 1;
    const date_from = `${year}-${pad2(month)}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const date_to = `${year}-${pad2(month)}-${pad2(lastDay)}`;

    const fetchSessionHistory = async () => {
      try {
        if (accountRole === "Trainer") {
          const res = await getTrainerSessionLogHistory({
            page: 1,
            limit: -1,
            trainer_profile_id: profileId,
            date_from,
            date_to,
          });
          if (!res.success || !res.data) {
            setResponse([]);
            return;
          }
          const mapped: Response[] = res.data.data.map((item) => {
            return {
              id: item.schedule_id,
              schedule_date: item.schedule_date,
              time_start: item.time_start,
              time_end: item.time_end,
              title: item.product_name,
              schedule_name: item.schedule_name,
              coach: item.trainer_name,
              color: getCardColor(
                item.product_type_name === "Private" ? "Private" : "Class",
              ),
              durationMinutes: getDurationMinutes(
                item.time_start,
                item.time_end,
              ),
              eventType:
                item.product_type_name === "Private" ? "Private" : "Class",
            };
          });
          setResponse(mapped);
        } else {
          const [sessionRes, membershipRes] = await Promise.all([
            getSessionLogHistoryList({
              page: 1,
              limit: -1,
              member_profile_id: profileId,
              date_from,
              date_to,
            }),
            getMembershipSessionLogList({
              member_profile_id: profileId,
              date_from,
              date_to,
            }),
          ]);
          let mapped: Response[] = [];
          if (sessionRes.success && sessionRes.data) {
            mapped = sessionRes.data.data.map((item) => {
              const productType: SessionLogProductType =
                item.product_type_name;
              return {
                id: item.session_log_id,
                schedule_date: item.schedule_date,
                schedule_name: item.schedule_name,
                time_start: item.time_start,
                time_end: item.time_end,
                title: item.product_name,
                coach:
                  item.trainers[0]?.trainer_name?.trim() || "Unknown Coach",
                color: getCardColor(productType),
                durationMinutes: getDurationMinutes(
                  item.time_start,
                  item.time_end,
                ),
                eventType: productType === "Private" ? "Private" : "Class",
              };
            });
          }
          if (
            membershipRes.success &&
            membershipRes.data &&
            membershipRes.data.data
          ) {
            const membershipMapped: Response[] = membershipRes.data.data.map(
              (item: any) => ({
                id: item.membership_session_log_id,
                schedule_date: item.time_start.slice(0, 10),
                time_start: item.time_start.slice(11, 16),
                time_end: "",
                title: item.product_name || item.package_name || "Membership",
                coach: item.member_name || "-",
                color: "#B5C47A",
                durationMinutes: 0,
                eventType: "Member",
              }),
            );
            mapped = [...mapped, ...membershipMapped];
          }
          setResponse(mapped);
        }
      } catch (error) {
        console.error(error);
        setResponse([]);
      }
    };

    await fetchSessionHistory();
  }, [
    auth?.accountDetail?.profile_id,
    auth?.accountDetail?.account_role,
    selectedDate,
  ]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  // pull-to-refresh
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  }, [loadHistory]);

  const sessionsByDay = useMemo(() => {
    const grouped: Record<string, Response[]> = {};
    for (const ev of response) {
      const key = dayKeyFromScheduleDate(ev.schedule_date);
      (grouped[key] ||= []).push(ev);
    }
    Object.keys(grouped).forEach((k) => {
      grouped[k].sort((a, b) => a.time_start.localeCompare(b.time_start));
    });
    return grouped;
  }, [response]);

  const dayKeysSorted = useMemo(() => {
    return Object.keys(sessionsByDay).sort(
      (a, b) => +new Date(a) - +new Date(b),
    );
  }, [sessionsByDay]);

  const [isNavigating, setIsNavigating] = useState(false);

  const handleEventPress = useCallback(
    (
      sessionLogId: string,
      durationMinutes: number,
      eventType: Response["eventType"],
    ) => {
      if (auth?.accountDetail?.account_role === "Member") {
        if (isNavigating) return;
        setIsNavigating(true);
        router.push({
          pathname: "/journal/journal",
          params: {
            sessionLogId,
            sessionDuration: formatDurationFromMinutes(durationMinutes),
            eventType,
            ...(eventType === "Private" ? { editable: "false" } : {}),
            ...(eventType === "Member" ? { membership: "true" } : {}),
          },
        });
        setTimeout(() => setIsNavigating(false), 1000);
      }
    },
    [auth?.accountDetail?.account_role, isNavigating],
  );

  return (
    <View className="flex-1">
      <View className="mx-6 mb-4">
        <Pressable
          className="bg-white shadow-neutral-400/50 shadow-sm rounded-2xl p-4"
          onPress={openPicker}
        >
          <View className="flex-row items-center justify-between">
            <View className="w-10 h-10 rounded-full bg-gray-300 items-center justify-center">
              <Text className="text-2xl font-semibold text-white">
                {response.length}
              </Text>
            </View>

            <View className="items-end">
              <Text className="font-semibold text-2xl uppercase text-gray-800">
                {monthLabel}
              </Text>
              <Text className="text-lg text-gray-800">{year}</Text>
            </View>
          </View>
        </Pressable>

        <Modal
          animationType="fade"
          visible={pickerOpen}
          transparent
          onRequestClose={() => setPickerOpen(false)}
        >
          <Pressable
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(0,0,0,0.5)",
            }}
            onPress={() => setPickerOpen(false)}
          >
            <Pressable className="w-6/8 bg-white shadow-neutral-400/50 shadow-sm rounded-4xl pb-6">
              <View className="flex-row items-center justify-between mb-4 px-6 py-4">
                <Pressable onPress={() => changeYear(-1)} className="p-2">
                  <ChevronLeft size={24} color="black" />
                </Pressable>
                <Text className="text-xl font-bold text-black">
                  {draftDate.getFullYear()}
                </Text>
                <Pressable onPress={() => changeYear(1)} className="p-2">
                  <ChevronRight size={24} color="black" />
                </Pressable>
              </View>

              <View className="flex-row flex-wrap -mx-1">
                {months.map((m, idx) => {
                  const isSelected = idx === draftDate.getMonth();
                  return (
                    <Pressable
                      key={m}
                      onPress={() => handleMonthSelect(idx)}
                      className="w-1/3 px-6 mb-2"
                    >
                      <View
                        className={`rounded-lg py-3 items-center ${
                          isSelected ? "bg-cyan-600" : "bg-white"
                        }`}
                      >
                        <Text
                          className={`text-xl font-semibold ${
                            isSelected ? "text-white" : "text-gray-400"
                          }`}
                        >
                          {m}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row gap-3 px-6 mt-4">
                <Pressable
                  onPress={() => setPickerOpen(false)}
                  className="flex-1 rounded-xl py-3 items-center border border-gray-300"
                >
                  <Text className="text-base font-semibold text-gray-600">
                    Batal
                  </Text>
                </Pressable>
                <Pressable
                  onPress={confirmPicker}
                  className="flex-1 rounded-xl py-3 items-center bg-cyan-600"
                >
                  <Text className="text-base font-semibold text-white">
                    Terapkan
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      </View>

      <View className="flex-1 background-white">
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="mb-36"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View className="bg-white rounded-2xl px-8 py-6">
            <View className="flex-col">
              {dayKeysSorted.length === 0 ? (
                <Text className="text-gray-400 text-center text-xl py-6">
                  No events in this month.
                </Text>
              ) : null}

              {dayKeysSorted.map((dayKey) => {
                const dayEvents = sessionsByDay[dayKey];

                const cardEvents = dayEvents.map((ev) => ({
                  id: ev.id,
                  title: ev.title,
                  scheduleName: ev.schedule_name,
                  coach: ev.coach,
                  time: formatTimeRange(ev.time_start, ev.time_end),
                  durationMinutes: ev.durationMinutes,
                  color: ev.color,
                  eventType: ev.eventType,
                }));

                const firstEventHeight = firstEventHeightByDay[dayKey] ?? null;
                const eventsHeight = eventsHeightByDay[dayKey] ?? null;

                return (
                  <DayRow
                    key={dayKey}
                    dayNumber={formatDayNumberFromKey(dayKey)}
                    monthLabel={formatMonthLabelFromKey(dayKey)}
                    events={cardEvents}
                    firstEventHeight={firstEventHeight}
                    eventsHeight={eventsHeight}
                    onEventsColumnLayout={(h) =>
                      setEventsHeightByDay((prev) => ({ ...prev, [dayKey]: h }))
                    }
                    onFirstCardHeight={(h) =>
                      setFirstEventHeightByDay((prev) => {
                        if (prev[dayKey]) return prev;
                        return { ...prev, [dayKey]: h };
                      })
                    }
                    onEventPress={(id, durationMinutes) => {
                      const event = cardEvents.find((ev) => ev.id === id);
                      handleEventPress(
                        id,
                        durationMinutes,
                        (event?.eventType as Response["eventType"]) ?? "Class",
                      );
                    }}
                  />
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
