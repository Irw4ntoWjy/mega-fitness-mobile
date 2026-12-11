import { getAssessmentList } from "@/app/api/assessment";
import { getJournalList } from "@/app/api/journal";
import { BackgroundGlow } from "@/components/Theme/background";
import { useAuth } from "@/hooks/useAuth";
import type { JournalListGroup, JournalListSession } from "@/type/journal";
import { formatDate, formatDurationFromMinutes } from "@/utils/datetimeFormat";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  NotebookPen,
  Pencil,
  type LucideIcon,
} from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type TabKey = "assessment" | "journal";

const TABS: { key: TabKey; label: string; Icon: LucideIcon }[] = [
  { key: "assessment", label: "Assessment", Icon: ClipboardList },
  { key: "journal", label: "Journal", Icon: NotebookPen },
];

const ACCENT = "#0891B2";

export default function AssessmentJournalScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<TabKey>(
    tab === "journal" ? "journal" : "assessment",
  );

  return (
    <View className="flex-1">
      <BackgroundGlow showText />

      <View className="mt-20 h-14 px-4 flex-row items-center">
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 items-center justify-center"
        >
          <ChevronLeft size={22} color="#000" />
        </Pressable>
        <Text className="ml-2 text-xl font-bold text-black">
          Assessment & Journal
        </Text>
      </View>

      <View className="mx-4 mt-2 mb-3 flex-row rounded-2xl bg-white p-1 shadow-sm">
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

      {activeTab === "assessment" ? <AssessmentTab /> : <JournalTab />}
    </View>
  );
}

function useProfileId() {
  const { auth, loading } = useAuth();
  return {
    loadingAuth: loading,
    profileId: auth?.accountDetail?.profile_id as string | undefined,
  };
}

function toTime(value?: string) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function EmptyState({ Icon, text }: { Icon: LucideIcon; text: string }) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      <Icon size={40} color="#9CA3AF" />
      <Text className="mt-3 text-gray-500">{text}</Text>
    </View>
  );
}

function Loading() {
  return (
    <View className="flex-1 items-center justify-center">
      <ActivityIndicator size="large" />
    </View>
  );
}

type AssessmentItem = {
  assessment_id: number;
  created_at?: string;
};

function AssessmentTab() {
  const insets = useSafeAreaInsets();
  const { loadingAuth, profileId } = useProfileId();
  const [items, setItems] = useState<AssessmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  // refetch on focus so entries saved meanwhile show up
  useFocusEffect(
    useCallback(() => {
      if (loadingAuth || !profileId) return;
      let cancelled = false;

      (async () => {
        try {
          setLoading(true);
          const res = await getAssessmentList({
            limit: -1,
            profile_id: profileId,
          });
          const list = ((res.data as any)?.data ?? []) as AssessmentItem[];
          if (!cancelled) {
            setItems(
              [...list].sort(
                (a, b) => toTime(b.created_at) - toTime(a.created_at),
              ),
            );
          }
        } catch (err) {
          console.error(err);
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [loadingAuth, profileId]),
  );

  if (loadingAuth || !profileId || loading) return <Loading />;

  return (
    <View className="flex-1">
      {items.length === 0 ? (
        <EmptyState Icon={ClipboardList} text="No assessment history yet" />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {items.map((item) => (
            <Pressable
              key={item.assessment_id}
              onPress={() =>
                router.push({
                  pathname: "/assessment/detail",
                  params: { assessmentId: String(item.assessment_id) },
                })
              }
              className="mb-3 flex-row items-center rounded-xl border border-[#30B8C4] bg-white px-4 py-4"
            >
              <View className="w-10 h-10 rounded-full bg-[#E0F5F8] items-center justify-center">
                <ClipboardList size={20} color={ACCENT} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-base font-semibold text-black">
                  Assessment
                </Text>
                <Text className="text-sm text-gray-500">
                  {formatDate(item.created_at)}
                </Text>
              </View>
              <ChevronRight size={20} color="#0F6B7E" />
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Pressable
        onPress={() =>
          router.push({ pathname: "/assessment/detail", params: { edit: "1" } })
        }
        accessibilityLabel="New assessment"
        style={{ position: "absolute", right: 20, bottom: insets.bottom + 20 }}
      >
        <View className="w-16 h-16 rounded-full items-center justify-center shadow-lg bg-[#0891B2]">
          <Pencil size={24} color="#FFFFFF" />
        </View>
      </Pressable>
    </View>
  );
}

function getDurationMinutes(timeStart: string, timeEnd: string) {
  const [sh, sm] = timeStart.split(":").map(Number);
  const [eh, em] = timeEnd.split(":").map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

const toHM = (time: string) => time?.slice(0, 5) ?? "";

type SessionType = "Class" | "Private";

const TYPE_FILTERS: { key: SessionType; color: string }[] = [
  { key: "Class", color: "#DAA770" },
  { key: "Private", color: ACCENT },
];

function TypeCheckbox({
  label,
  color,
  checked,
  count,
  onToggle,
}: {
  label: string;
  color: string;
  checked: boolean;
  count: number;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      hitSlop={6}
      className="mr-5 flex-row items-center"
    >
      <View
        className="w-5 h-5 rounded-md items-center justify-center border-2"
        style={{
          borderColor: checked ? color : "#9CA3AF",
          backgroundColor: checked ? color : "#FFFFFF",
        }}
      >
        {checked ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
      <Text className="ml-2 text-sm font-medium text-gray-700">
        {label} <Text className="text-gray-400">({count})</Text>
      </Text>
    </Pressable>
  );
}

function JournalTab() {
  const { loadingAuth, profileId } = useProfileId();
  const [groups, setGroups] = useState<JournalListGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<Record<SessionType, boolean>>({
    Class: true,
    Private: true,
  });

  useFocusEffect(
    useCallback(() => {
      if (loadingAuth || !profileId) return;
      let cancelled = false;

      (async () => {
        try {
          setLoading(true);
          const res = await getJournalList({ member_profile_id: profileId });
          if (!cancelled) {
            setGroups(
              res.success && Array.isArray(res.data)
                ? res.data.filter((g) => g.sessions?.length > 0)
                : [],
            );
          }
        } catch (err) {
          console.error(err);
          if (!cancelled) setGroups([]);
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [loadingAuth, profileId]),
  );

  // backend already sorts sessions newest first; order groups by their latest session
  const sortedGroups = useMemo(() => {
    const latest = (g: JournalListGroup) =>
      Math.max(
        ...g.sessions.map((x) => toTime(`${x.schedule_date}T${x.time_start}`)),
      );
    return [...groups].sort((a, b) => latest(b) - latest(a));
  }, [groups]);

  // anything that isn't Private (e.g. "Class") counts as a class
  const typeOf = (g: JournalListGroup): SessionType =>
    g.product_type_name === "Private" ? "Private" : "Class";

  const counts = useMemo(() => {
    const c: Record<SessionType, number> = { Class: 0, Private: 0 };
    for (const g of groups) c[typeOf(g)] += g.sessions.length;
    return c;
  }, [groups]);

  const visibleGroups = useMemo(
    () => sortedGroups.filter((g) => typeFilter[typeOf(g)]),
    [sortedGroups, typeFilter],
  );

  if (loadingAuth || !profileId || loading) return <Loading />;
  if (sortedGroups.length === 0) {
    return <EmptyState Icon={NotebookPen} text="No journal entries yet" />;
  }

  return (
    <View className="flex-1">
      <View className="mx-4 mb-1 flex-row items-center rounded-xl bg-white px-4 py-3 shadow-sm">
        {TYPE_FILTERS.map(({ key, color }) => (
          <TypeCheckbox
            key={key}
            label={key}
            color={color}
            checked={typeFilter[key]}
            count={counts[key]}
            onToggle={() =>
              setTypeFilter((prev) => ({ ...prev, [key]: !prev[key] }))
            }
          />
        ))}
      </View>

      {visibleGroups.length === 0 ? (
        <EmptyState
          Icon={NotebookPen}
          text={
            typeFilter.Class || typeFilter.Private
              ? "No journal entries for this filter"
              : "Select Class or Private to see entries"
          }
        />
      ) : (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {visibleGroups.map((group) => {
        const isPrivate = group.product_type_name === "Private";
        return (
          <View
            key={`${group.member_profile_id}-${group.package_detail_id}`}
            className="mb-4"
          >
            <View className="mb-2 flex-row items-center px-1">
              <Text
                className="flex-shrink text-base font-bold text-gray-800"
                numberOfLines={1}
              >
                {group.package_name || group.product_name}
              </Text>
              <View
                className="ml-2 rounded-full px-2 py-0.5"
                style={{ backgroundColor: isPrivate ? ACCENT : "#DAA770" }}
              >
                <Text className="text-[10px] font-semibold text-white">
                  {group.product_type_name}
                </Text>
              </View>
              <Text className="ml-auto text-xs text-gray-500">
                {group.sessions.length}{" "}
                {group.sessions.length === 1 ? "entry" : "entries"}
              </Text>
            </View>

            {group.sessions.map((session) => (
              <JournalSessionCard
                key={session.session_log_id}
                session={session}
                group={group}
              />
            ))}
          </View>
        );
      })}
    </ScrollView>
      )}
    </View>
  );
}

function JournalSessionCard({
  session,
  group,
}: {
  session: JournalListSession;
  group: JournalListGroup;
}) {
  const isPrivate = group.product_type_name === "Private";
  const journal = session.journal_json ?? {};
  const title =
    journal.activity_group_name ||
    session.schedule_name ||
    group.product_name;
  const activityCount = Array.isArray(journal.activities)
    ? journal.activities.length
    : 0;
  const coach = session.trainer_name?.trim();

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/journal/journal",
          params: {
            sessionLogId: session.session_log_id,
            sessionDuration: formatDurationFromMinutes(
              getDurationMinutes(session.time_start, session.time_end),
            ),
            eventType: isPrivate ? "Private" : "Class",
            ...(isPrivate ? { editable: "false" } : {}),
          },
        })
      }
      className="mb-3 flex-row items-center rounded-xl border border-[#30B8C4] bg-white px-4 py-4"
    >
      <View className="w-10 h-10 rounded-full bg-[#E0F5F8] items-center justify-center">
        <NotebookPen size={20} color={ACCENT} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-base font-semibold text-black" numberOfLines={1}>
          {title}
        </Text>
        <View className="mt-1 flex-row items-center">
          <CalendarDays size={14} color="#6B7280" />
          <Text className="ml-1 text-sm text-gray-500">
            {formatDate(session.schedule_date)} · {toHM(session.time_start)}
            {session.time_end ? ` - ${toHM(session.time_end)}` : ""}
          </Text>
        </View>
        <View className="mt-0.5 flex-row items-center">
          {activityCount > 0 ? (
            <>
              <Dumbbell size={14} color="#6B7280" />
              <Text className="ml-1 mr-2 text-sm text-gray-500">
                {activityCount} {activityCount === 1 ? "activity" : "activities"}
              </Text>
            </>
          ) : null}
          {coach ? (
            <Text className="flex-1 text-sm text-gray-500" numberOfLines={1}>
              Coach {coach}
            </Text>
          ) : null}
        </View>
      </View>
      <ChevronRight size={20} color="#0F6B7E" />
    </Pressable>
  );
}
