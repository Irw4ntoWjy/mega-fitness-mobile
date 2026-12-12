// Bookings.tsx
import { BackgroundGlow } from "@/components/Theme/background";
import NoImage from "@/components/NoImage/no-image";
import { useAuth } from "@/hooks/useAuth";
import { getInitials } from "@/lib/utils";
import { PurchaseItemSchema } from "@/type/purchase";
import { formatDurationFromMinutes } from "@/utils/datetimeFormat";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { CalendarX, CheckCircle, Clock, XCircle } from "lucide-react-native";
import React, { useCallback, useState } from "react";
import { FlatList, Image, Pressable, Text, View } from "react-native";
import { getPurchaseList } from "../api/purchase";
import { getTrainerSessionLogHistory } from "../api/session-log";
import { transactions } from "../transactions/dummy_data";

const statusToTab = {
  "1": "Completed",
  "2": "Completed",
  "3": "Completed",
  "4": "Completed",
  "5": "Completed",
  "0": "Pending",
  "-1": "Rejected",
} as const;

const statusLabels = {
  "1": "Waiting",
  "2": "Active",
  "3": "Completed",
  "4": "Expired",
  "5": "Refunded",
  "0": "Pending",
  "-1": "Rejected",
} as const;

const tabConfig = {
  Waiting: { icon: Clock, color: "#D97706" },
  Active: { icon: CheckCircle, color: "#16A34A" },
  Expired: { icon: CalendarX, color: "#6B7280" },
  Completed: { icon: CheckCircle, color: "#0891B2" },
  Refunded: { icon: CheckCircle, color: "#16A34A" },
  Pending: { icon: Clock, color: "#EAB308" },
  Rejected: { icon: XCircle, color: "#E11D48" },
};

type Status = keyof typeof statusToTab;
type StatusBadgeProps = {
  status: Status;
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const tab = statusToTab[status];
  const label = statusLabels[status];
  if (!tab || !label) return null;
  const { icon: Icon, color } = tabConfig[label];

  return (
    <View className="flex-row items-center gap-1">
      <Icon size={14} color={color} />
      <Text className="text-[12px]" style={{ color }}>
        {label}
      </Text>
    </View>
  );
};

type TabKey = "All" | "Completed" | "Pending" | "Rejected";
const TABS: TabKey[] = ["All", "Completed", "Pending", "Rejected"];

type Transaction = (typeof transactions)[number];

function TabPill({
  label,
  active,
  onPress,
}: {
  label: TabKey;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={[
        "flex-1 items-center justify-center rounded-xl py-2",
        active ? "bg-[#0891B2]" : "bg-transparent",
      ].join(" ")}
    >
      <Text
        className={[
          "text-md font-semibold",
          active ? "text-white" : "text-slate-600",
        ].join(" ")}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function TransactionCard({ item }: { item: PurchaseItemSchema }) {
  return (
    // <Pressable
    //   onPress={() =>
    //     router.push({
    //       pathname: "/transactions/[id]/detail",
    //       params: { id: item.id },
    //     })
    //   }
    // >
    <View className="rounded-2xl bg-white p-3 shadow-sm mb-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-lg text-slate-500">{item.requested_at}</Text>
        <Text className="text-lg text-slate-400">{item.invoice_number}</Text>
      </View>

      <View className="mt-2 flex-row">
        {item.package_cover_image ? (
          <Image
            source={{
              uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${item.package_cover_image}`,
              cache: "reload",
            }}
            className="h-24 w-24 rounded-xl"
            resizeMode="cover"
          />
        ) : (
          <NoImage className="h-24 w-24 rounded-xl" />
        )}

        <View className="ml-3 flex-1">
          <Text className="text-base font-bold tracking-wide text-slate-900">
            {item.package_name}
          </Text>
          <Text className="text-base tracking-wide text-slate-900">
            {item.product_name}
          </Text>
          <View className="mt-6 items-end justify-between flex-1">
            <StatusBadge status={item.purchase_status_id as Status} />
          </View>
        </View>
      </View>
    </View>
    // </Pressable>
  );
}

export default function Transactions() {
  const [isNavigating, setIsNavigating] = useState(false);
  const [tab, setTab] = useState<TabKey>("All");
  const [list, setList] = useState<Transaction[]>(transactions);
  const { auth, loading: loadingAuth } = useAuth();
  const [data, setData] = useState<PurchaseItemSchema[]>([]);
  const [loading, setLoading] = useState(false);

  const [sessionLogs, setSessionLogs] = useState<any[]>([]);
  const [loadingSessionLogs, setLoadingSessionLogs] = useState(false);

  const fetchPurchases = useCallback(async () => {
    if (loadingAuth) return;

    const profileId = auth?.accountDetail?.profile_id;
    if (!profileId) return;
    if (auth?.accountDetail?.account_role === "Trainer") return;

    try {
      setLoading(true);
      const res = await getPurchaseList({
        customer_profile_id: profileId,
      });
      const data = res.data;
      if (data) setData(data.data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [loadingAuth, auth]);

  useFocusEffect(
    useCallback(() => {
      fetchPurchases();
    }, [fetchPurchases]),
  );

  // pull-to-refresh
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPurchases();
    setRefreshing(false);
  }, [fetchPurchases]);

  useFocusEffect(
    useCallback(() => {
      if (loadingAuth) return;
      if (auth?.accountDetail?.account_role !== "Trainer") return;
      if (!auth?.accountDetail?.profile_id) return;

      setLoadingSessionLogs(true);
      getTrainerSessionLogHistory({
        page: 1,
        limit: 100,
        trainer_profile_id: auth.accountDetail.profile_id,
        product_type_id: "3",
      })
        .then((res) => {
          setSessionLogs(res?.data?.data ?? []);
        })
        .catch(() => setSessionLogs([]))
        .finally(() => setLoadingSessionLogs(false));
    }, [loadingAuth, auth]),
  );

  const filteredData =
    tab === "All"
      ? data
      : data.filter(
          (item) => statusToTab[item.purchase_status_id as Status] === tab,
        );

  if (loadingAuth) return null;

  if (auth?.accountDetail?.account_role === "Trainer") {
    return (
      <View className="flex-1 mb-20">
        <BackgroundGlow showText={true} />

        <View className="mx-5 mt-20 mb-4">
          <Text className="text-3xl font-extrabold tracking-wide text-slate-900">
            JOURNAL
          </Text>
          <Text className="mt-2 text-base text-slate-500">
            Pilih sesi member untuk mulai mengisi jurnal.
          </Text>
        </View>
        <View className="flex-1 px-4 pt-3">
          {loadingSessionLogs ? (
            <Text className="text-center mt-10 text-slate-500">Loading...</Text>
          ) : sessionLogs.length === 0 ? (
            <Text className="text-center mt-10 text-slate-500">
              Belum ada sesi log.
            </Text>
          ) : (
            <FlatList
              data={sessionLogs}
              keyExtractor={(item) => item.schedule_id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24 }}
              renderItem={({ item }) => (
                <View className="mb-4">
                  {item.members && item.members.length === 1 && (
                    <View className="flex-row items-center gap-3 bg-cyan-600 rounded-t-2xl px-4 py-3">
                      {item.members[0].member_picture_url ? (
                        <Image
                          source={{
                            uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${item.members[0].member_picture_url}`,
                            cache: "reload",
                          }}
                          className="w-12 h-12 rounded-full border-2 border-white bg-white"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="w-12 h-12 rounded-full border-2 border-white items-center justify-center">
                          <Text className="text-xl font-bold text-white">
                            {getInitials(item.members[0]?.member_name) || "?"}
                          </Text>
                        </View>
                      )}
                      <Text className="text-lg font-semibold text-white">
                        {item.members[0].member_name}
                      </Text>
                    </View>
                  )}
                  <Pressable
                    className="bg-white rounded-b-2xl px-4 pb-4 pt-3 shadow-sm"
                    disabled={isNavigating}
                    onPress={() => {
                      if (isNavigating) return;
                      setIsNavigating(true);
                      if (item.members && item.members.length === 1) {
                        const getDurationMinutes = (
                          start: string,
                          end: string,
                        ) => {
                          const [startH, startM] = start.split(":").map(Number);
                          const [endH, endM] = end.split(":").map(Number);
                          return Math.max(
                            0,
                            endH * 60 + endM - (startH * 60 + startM),
                          );
                        };
                        const sessionDuration = formatDurationFromMinutes(
                          getDurationMinutes(item.time_start, item.time_end),
                        );
                        let editable = true;
                        if (item.schedule_date) {
                          const sessionDate = new Date(item.schedule_date);
                          const now = new Date();
                          sessionDate.setHours(0, 0, 0, 0);
                          now.setHours(0, 0, 0, 0);
                          const diffMs = now.getTime() - sessionDate.getTime();
                          const diffDays = diffMs / (1000 * 60 * 60 * 24);
                          editable = diffDays <= 7 && diffDays >= 0;
                        }
                        router.push({
                          pathname: "/journal/journal",
                          params: {
                            sessionLogId: item.members[0].session_log_id,
                            sessionDuration,
                            editable: editable ? "false" : "true",
                          },
                        });
                      }
                      setTimeout(() => setIsNavigating(false), 1000);
                    }}
                  >
                    <Text className="text-lg font-bold text-slate-900">
                      {item.product_name} - {item.package_name}
                    </Text>
                    <Text className="text-base text-slate-700 mt-1">
                      {item.schedule_date}
                    </Text>
                    <Text className="text-base text-slate-700">
                      {item.time_start} - {item.time_end}
                    </Text>
                  </Pressable>
                </View>
              )}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 mb-20">
      <BackgroundGlow showText={true} />

      <View className="mx-3 mt-20">
        <Text className="mt-4 text-3xl font-extrabold tracking-wide text-slate-900">
          TRANSACTIONS
        </Text>

        <View className="mt-4 flex-row rounded-2xl bg-white px-1 py-1">
          {TABS.map((t) => (
            <TabPill
              key={t}
              label={t}
              active={tab === t}
              onPress={() => setTab(t)}
            />
          ))}
        </View>
      </View>

      <View className="flex-1 px-4 pt-3">
        <FlatList
          key={tab}
          data={filteredData}
          keyExtractor={(i) => String(i.id)}
          refreshing={refreshing}
          onRefresh={onRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => <TransactionCard item={item} />}
          ListEmptyComponent={
            <View className="mt-10 items-center">
              <Text className="text-sm text-slate-500">
                No {tab.toLowerCase()} transactions.
              </Text>
            </View>
          }
        />
      </View>
    </View>
  );
}
