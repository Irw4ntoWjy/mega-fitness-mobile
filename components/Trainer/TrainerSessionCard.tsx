import {
  approveSessionLog,
  createTrainerAttendance,
  getTrainerAttendanceList,
} from "@/app/api/session-log";
import { getVariableDetail } from "@/app/api/variable";
import NoImage from "@/components/NoImage/no-image";
import { useToast } from "@/components/Toast/toast-provider";
import { getDistanceMeters, getInitials } from "@/lib/utils";
import { TrainerSessionLogHistoryItem } from "@/type/session-log";
import { useFocusEffect } from "@react-navigation/native";
import * as Location from "expo-location";
import { router } from "expo-router";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  Clock,
  LogIn,
  MapPin,
  Users,
} from "lucide-react-native";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const GYM_LOCATION = { latitude: 3.6338338, longitude: 98.7022789 };

async function getSignInPosition() {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  return Location.getLastKnownPositionAsync({ maxAge: 60_000 });
}

interface TrainerSessionCardProps {
  item: TrainerSessionLogHistoryItem;
  onRefresh?: () => void;
  // Ongoing sessions: trainer must sign in (attendance) before the checklist opens.
  requireSignIn?: boolean;
}

export function TrainerSessionCard({
  item,
  onRefresh,
  requireSignIn = false,
}: TrainerSessionCardProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [signInVisible, setSignInVisible] = useState(false);
  const [checkingAttendance, setCheckingAttendance] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [checked, setChecked] = useState<{ [id: string]: boolean }>(() => {
    const initial: { [id: string]: boolean } = {};
    (item.members || []).forEach((m) => {
      initial[m.session_log_id] = false;
    });
    return initial;
  });
  const [loadingApprove, setLoadingApprove] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  // RN Modals sit above every screen, so pushing the journal with the
  // checklist open drags the Modal along. Slide the Modal out first, push the
  // journal once it's gone, and reopen the checklist when the trainer returns.
  const returningFromJournal = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!returningFromJournal.current) return;
      returningFromJournal.current = false;
      setModalVisible(true);
    }, []),
  );
  const openJournal = (params: Record<string, string>) => {
    setModalVisible(false);
    // ponytail: ≈ the Modal's slide-out duration; Modal.onDismiss is iOS-only.
    setTimeout(() => {
      returningFromJournal.current = true;
      router.push({ pathname: "/journal/journal", params });
    }, 320);
  };
  const { showToast } = useToast();

  const statusId = String(item.session_log_status_id);
  const statusBg = statusId === "1" ? "#64748B" : "#16A34A";
  const statusName =
    statusId === "1" ? "Belum Dikonfirmasi" : "Telah Dikonfirmasi";

  const attendancePayload = {
    trainer_profile_id: item.trainer_profile_id,
    schedule_id: item.schedule_id,
    schedule_type: item.schedule_type,
  };

  const handlePress = async () => {
    if (statusId === "3" || checkingAttendance) return;
    if (!requireSignIn) {
      setModalVisible(true);
      return;
    }
    setCheckingAttendance(true);
    try {
      const res = await getTrainerAttendanceList(attendancePayload);
      if (!res.success) {
        showToast({ message: res.message, variant: "error" });
        return;
      }
      if ((res.data?.data?.length ?? 0) > 0) {
        setModalVisible(true);
      } else {
        setSignInError("");
        setSignInVisible(true);
      }
    } catch {
      showToast({ message: "Gagal cek kehadiran coach.", variant: "error" });
    } finally {
      setCheckingAttendance(false);
    }
  };

  // Errors stay inline: the global toast renders behind the Modal.
  const handleSignIn = async () => {
    setSigningIn(true);
    setSignInError("");
    try {
      const radiusRes = await getVariableDetail({ variable: "Radius" });
      const radiusMeters = Number(radiusRes.data?.value) || 10;
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setSignInError("Aktifkan izin lokasi untuk sign in coach.");
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        setSignInError(
          "GPS/lokasi di HP sedang mati. Nyalakan dulu lalu coba lagi.",
        );
        return;
      }
      const position = await getSignInPosition();
      if (!position) {
        setSignInError(
          "Lokasi belum terdeteksi. Tunggu sebentar (coba di dekat jendela/area terbuka) lalu tekan Sign In lagi.",
        );
        return;
      }
      const { latitude, longitude } = position.coords;
      const distance = getDistanceMeters({ latitude, longitude }, GYM_LOCATION);
      if (distance > radiusMeters) {
        const away =
          distance >= 1000
            ? `${(distance / 1000).toFixed(1).replace(".", ",")} km`
            : `${Math.round(distance)} m`;
        setSignInError(
          `Kamu sedang berada sekitar ${away} dari gym. Sign in hanya bisa dilakukan di area gym.`,
        );
        return;
      }
      const res = await createTrainerAttendance({
        ...attendancePayload,
        latitude: String(latitude),
        longitude: String(longitude),
      });
      if (!res.success) {
        setSignInError(res.message);
        return;
      }
      setSignInVisible(false);
      showToast({ message: "Sign in successful!", variant: "success" });
    } catch {
      setSignInError("Failed to sign in. Please try again.");
    } finally {
      setSigningIn(false);
    }
  };

  const handleCheck = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleApprove = async () => {
    setLoadingApprove(true);
    try {
      const checkedIds = Object.entries(checked)
        .filter(([_, v]) => v)
        .map(([id]) => id);
      for (const session_log_id of checkedIds) {
        await approveSessionLog(session_log_id);
      }
      showToast({
        message: "Kehadiran member berhasil dikonfirmasi!",
        variant: "success",
      });
      setModalVisible(false);
      if (onRefresh) onRefresh();
    } catch (e) {
      showToast({
        message: "Gagal konfirmasi kehadiran member.",
        variant: "error",
      });
      console.error(e);
    } finally {
      setLoadingApprove(false);
    }
  };

  return (
    <>
      <Pressable className="w-[48%] mb-4" onPress={handlePress}>
        <View className="bg-white rounded-2xl shadow-md relative">
          {checkingAttendance && (
            <View className="absolute inset-0 z-50 items-center justify-center rounded-2xl bg-[rgba(255,255,255,0.6)]">
              <ActivityIndicator size="small" />
            </View>
          )}
          <View className="w-full aspect-square rounded-t-2xl overflow-hidden">
            {item.package_cover_image ? (
              <Image
                source={{
                  uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${item.package_cover_image}`,
                  cache: "reload",
                }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <NoImage className="w-full h-full" />
            )}
          </View>
          <View
            style={{
              position: "absolute",
              top: -10,
              left: -5,
              backgroundColor: statusBg,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 8,
              zIndex: 1000,
              elevation: 6,
            }}
          >
            <Text
              style={{
                color: "white",
                fontSize: 10,
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: 0.8,
              }}
            >
              {statusName}
            </Text>
          </View>
          <View className="flex-row items-center justify-between px-4 py-4">
            <View>
              <Text className="text-black font-bold text-lg">
                {item.product_name}
              </Text>
              <Text className="text-black text-xs mt-1">
                {item.schedule_date} • {item.time_start} - {item.time_end}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.3)",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <View
            style={{
              backgroundColor: "white",
              borderRadius: 16,
              padding: 24,
              minWidth: 320,
              maxWidth: 360,
              maxHeight: 480,
            }}
          >
            <View className="mb-2">
              <Text className="text-black font-semibold text-xl mb-1">
                {item.product_name}
              </Text>
              <Text className="text-gray-500 text-sm">
                {item.schedule_date} • {item.time_start} - {item.time_end}
              </Text>
            </View>
            <Text className="text-gray-500 text-sm mb-2">
              Checklist member yang hadir dalam sesi ini.
            </Text>
            <View className="flex-row items-center mb-2">
              <Text className="text-cyan-600 font-semibold text-xs mr-1">
                {Object.values(checked).filter(Boolean).length}
              </Text>
              <Text className="text-gray-500 text-xs">
                hadir dari {item.members?.length || 0} member
              </Text>
            </View>
            <View className="h-px bg-gray-200 mb-3" />
            <ScrollView style={{ maxHeight: 320 }}>
              {(item.members || []).length === 0 ? (
                <Text style={{ color: "#888" }}>
                  No members in this session.
                </Text>
              ) : (
                item.members.map((member) => (
                  <Pressable
                    key={member.session_log_id}
                    onPress={() => handleCheck(member.session_log_id)}
                    className="flex-row items-center mb-3"
                  >
                    <View
                      className={`w-6 h-6 rounded-md border-2 mr-3 items-center justify-center ${
                        checked[member.session_log_id]
                          ? "border-cyan-600 bg-cyan-600"
                          : "border-gray-400 bg-white"
                      }`}
                    >
                      {checked[member.session_log_id] && (
                        <Check size={18} color="#fff" strokeWidth={3} />
                      )}
                    </View>
                    {member.member_picture_url ? (
                      <Image
                        source={{
                          uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${member.member_picture_url}`,
                          cache: "reload",
                        }}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 16,
                          marginRight: 10,
                          backgroundColor: "#eee",
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          marginRight: 10,
                          backgroundColor: "#eee",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text className="text-gray-400 text-md">
                          {getInitials(member.member_name)}
                        </Text>
                      </View>
                    )}

                    <View style={{ flexShrink: 1, flexGrow: 1 }}>
                      <Text
                        style={{
                          fontSize: 16,
                          flexShrink: 1,
                          flexWrap: "wrap",
                        }}
                      >
                        {member.member_name}
                      </Text>
                    </View>
                    {item.product_type_id === "3" && (
                      <>
                        <View style={{ marginLeft: "auto" }}>
                          <Pressable
                            onPress={() => {
                              if (isNavigating) return;
                              setIsNavigating(true);
                              const getDurationMinutes = (
                                start: string,
                                end: string,
                              ) => {
                                const [startH, startM] = start
                                  .split(":")
                                  .map(Number);
                                const [endH, endM] = end.split(":").map(Number);
                                return Math.max(
                                  0,
                                  endH * 60 + endM - (startH * 60 + startM),
                                );
                              };
                              const formatDurationFromMinutes = (
                                minutes: number,
                              ) => {
                                if (minutes <= 0) return "-";
                                const h = Math.floor(minutes / 60);
                                const m = minutes % 60;
                                return h > 0 ? `${h}h ${m}m` : `${m}m`;
                              };
                              const sessionDuration = formatDurationFromMinutes(
                                getDurationMinutes(
                                  item.time_start,
                                  item.time_end,
                                ),
                              );
                              let editable = true;
                              if (item.schedule_date) {
                                const sessionDate = new Date(
                                  item.schedule_date,
                                );
                                const now = new Date();
                                sessionDate.setHours(0, 0, 0, 0);
                                now.setHours(0, 0, 0, 0);
                                const diffMs =
                                  now.getTime() - sessionDate.getTime();
                                const diffDays = diffMs / (1000 * 60 * 60 * 24);
                                editable = diffDays <= 7 && diffDays >= 0;
                              }
                              openJournal({
                                sessionLogId: member.session_log_id,
                                sessionDuration,
                                eventType: "Private",
                                editable: editable ? "false" : "true",
                              });
                              setTimeout(() => setIsNavigating(false), 1000);
                            }}
                            style={{ marginLeft: 8 }}
                          >
                            <Text
                              style={{
                                textDecorationLine: "underline",
                                color: "#0891B2",
                                fontSize: 14,
                                fontWeight: "500",
                              }}
                            >
                              Journal
                            </Text>
                          </Pressable>
                        </View>
                      </>
                    )}
                  </Pressable>
                ))
              )}
            </ScrollView>
            {statusId !== "3" && (
              <Pressable
                onPress={handleApprove}
                className={`mt-5 bg-cyan-600 rounded-lg py-2.5 items-center ${loadingApprove ? "opacity-60" : ""}`}
                disabled={
                  loadingApprove ||
                  Object.values(checked).filter(Boolean).length === 0
                }
              >
                <Text className="text-white font-bold text-base">
                  {loadingApprove ? "Menyimpan..." : "Konfirmasi Kehadiran"}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => setModalVisible(false)}
              className="mt-2 bg-gray-200 rounded-lg py-2.5 items-center"
              disabled={loadingApprove}
            >
              <Text className="text-gray-700 font-bold text-base">Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={signInVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => !signingIn && setSignInVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-[rgba(0,0,0,0.45)] px-6">
          <View className="w-full max-w-[360px] rounded-3xl bg-white p-6">
            <View className="items-center">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-[#E6FAFF]">
                <LogIn size={26} color="#0891B2" />
              </View>
              <Text className="mt-3 text-xl font-bold text-slate-900">
                Sign In Sesi
              </Text>
              <Text className="mt-1 text-center text-sm text-slate-500">
                Sign in dulu sebelum mengisi kehadiran member.
              </Text>
            </View>

            <View className="mt-5 gap-2 rounded-2xl bg-slate-50 p-4">
              <View className="flex-row items-center gap-2">
                <Text
                  className="flex-1 text-base font-semibold text-slate-900"
                  numberOfLines={2}
                >
                  {item.product_name}
                </Text>
                <View className="rounded-full bg-[#E6FAFF] px-2.5 py-1">
                  <Text className="text-xs font-semibold text-[#0F6B7E]">
                    {item.product_type_name}
                  </Text>
                </View>
              </View>
              <View className="flex-row items-center gap-2">
                <CalendarDays size={15} color="#64748B" />
                <Text className="text-sm text-slate-600">
                  {item.schedule_date}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Clock size={15} color="#64748B" />
                <Text className="text-sm text-slate-600">
                  {item.time_start} - {item.time_end}
                </Text>
              </View>
              {item.location ? (
                <View className="flex-row items-center gap-2">
                  <MapPin size={15} color="#64748B" />
                  <Text className="text-sm text-slate-600">
                    {item.location}
                  </Text>
                </View>
              ) : null}
              <View className="flex-row items-center gap-2">
                <Users size={15} color="#64748B" />
                <Text className="text-sm text-slate-600">
                  {item.members?.length ?? 0} member
                </Text>
              </View>
            </View>

            <View className="mt-3 flex-row items-center gap-1.5">
              <MapPin size={13} color="#94A3B8" />
              <Text className="flex-1 text-xs text-slate-400">
                Pastikan kamu berada di area gym dan izin lokasi aktif.
              </Text>
            </View>

            {signInError ? (
              <View className="mt-3 flex-row items-start gap-2 rounded-xl bg-red-50 p-3">
                <AlertTriangle size={16} color="#B91C1C" />
                <Text className="flex-1 text-sm text-red-700">
                  {signInError}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSignIn}
              disabled={signingIn}
              className={`mt-5 flex-row items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3.5 ${signingIn ? "opacity-60" : ""}`}
            >
              {signingIn ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <LogIn size={18} color="#fff" />
              )}
              <Text className="text-white font-bold text-base">
                {signingIn ? "Checking location..." : "Sign In"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSignInVisible(false)}
              disabled={signingIn}
              className="mt-1 items-center py-3"
            >
              <Text className="text-sm font-semibold text-slate-500">
                Nanti saja
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
