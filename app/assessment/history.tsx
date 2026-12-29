import { getAssessmentList } from "@/app/api/assessment";
import Combobox from "@/components/Combobox/combobox";
import { BackgroundGlow } from "@/components/Theme/background";
import { useAuth } from "@/hooks/useAuth";
import { formatDate } from "@/utils/datetimeFormat";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Pencil,
} from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type HistoryItem = {
  assessment_id: number;
  created_at?: string;
  created_by?: string;
  created_name?: string;
};

type SortOrder = "Latest" | "Oldest";

const SORT_OPTIONS: SortOrder[] = ["Latest", "Oldest"];

export default function AssessmentHistory() {
  const { auth, loading: loadingAuth } = useAuth();
  const insets = useSafeAreaInsets();
  const { memberProfileId } = useLocalSearchParams<{
    memberProfileId?: string;
  }>();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState<SortOrder>("Latest");
  const [sortOpen, setSortOpen] = useState(false);

  const profileId = memberProfileId
    ? String(memberProfileId)
    : auth?.accountDetail?.profile_id;

  const fetchItems = useCallback(async () => {
    // wait until auth has resolved and the profile id is available
    if (loadingAuth || !profileId) return;
    try {
      const res = await getAssessmentList({
        limit: -1,
        profile_id: profileId,
      });
      setItems((res.data as any)?.data ?? []);
    } catch (err) {
      console.error(err);
    }
  }, [loadingAuth, profileId]);

  // refetch on every focus so entries saved meanwhile (e.g. by the trainer) show up
  useFocusEffect(
    useCallback(() => {
      if (loadingAuth || !profileId) return;
      setLoading(true);
      fetchItems().finally(() => setLoading(false));
    }, [fetchItems, loadingAuth, profileId]),
  );

  // pull-to-refresh: keeps the list on screen instead of the full-page spinner
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchItems();
    setRefreshing(false);
  }, [fetchItems]);
  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
  );

  const isWaiting = loadingAuth || !profileId || loading;

  const sortedItems = useMemo(() => {
    const toTime = (value?: string) => {
      if (!value) return 0;
      const time = new Date(value).getTime();
      return Number.isNaN(time) ? 0 : time;
    };

    return [...items].sort((a, b) => {
      const diff = toTime(a.created_at) - toTime(b.created_at);
      return sortOrder === "Latest" ? -diff : diff;
    });
  }, [items, sortOrder]);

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
        <Text className="ml-2 flex-1 text-xl font-bold text-black">
          Mega Assessment Center (MAC) History
        </Text>
      </View>

      {/* sorting needs 2+ items */}
      {!isWaiting && items.length > 1 && (
        <View className="px-4">
          <Combobox
            value={sortOrder}
            placeholder="Sort by date"
            options={SORT_OPTIONS}
            open={sortOpen}
            onOpenChange={setSortOpen}
            onSelect={(value) => {
              if (value === "Latest" || value === "Oldest") setSortOrder(value);
              setSortOpen(false);
            }}
            showClear={false}
            dropdownInline
          />
        </View>
      )}

      {isWaiting ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" />
        </View>
      ) : items.length === 0 ? (
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 24,
          }}
          refreshControl={refreshControl}
        >
          <ClipboardList size={40} color="#9CA3AF" />
          <Text className="mt-3 text-gray-500">No Mega Assessment Center (MAC) history yet</Text>
        </ScrollView>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {sortedItems.map((item) => (
            <Pressable
              key={item.assessment_id}
              onPress={() =>
                router.push({
                  pathname: "/assessment/detail",
                  params: {
                    assessmentId: String(item.assessment_id),
                    ...(memberProfileId
                      ? { memberProfileId: String(memberProfileId) }
                      : {}),
                  },
                })
              }
              className="mb-3 flex-row items-center justify-between rounded-xl border border-[#30B8C4] bg-white px-4 py-4"
            >
              <View>
                <Text className="text-base font-semibold text-black">
                  {formatDate(item.created_at)}
                </Text>
              </View>
              <ChevronRight size={20} color="#0F6B7E" />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {!memberProfileId && (
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/assessment/detail",
              params: { edit: "1" },
            })
          }
          style={{
            position: "absolute",
            right: 20,
            bottom: insets.bottom + 20,
          }}
        >
          <View className="w-16 h-16 rounded-full items-center justify-center shadow-lg bg-[#0891B2]">
            <Pencil size={24} color="#FFFFFF" />
          </View>
        </Pressable>
      )}
    </View>
  );
}
