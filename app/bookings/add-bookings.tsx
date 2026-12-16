import Combobox from "@/components/Combobox/combobox";
import Toast from "@/components/Toast/toast";
import { useToast } from "@/components/Toast/toast-provider";
import { useAuth } from "@/hooks/useAuth";
import { ComboboxItem } from "@/type/combobox";
import { ScheduleClassSchema } from "@/type/schedule";
import { router } from "expo-router";
import { AlertTriangle } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { getTrainerPackageCombobox } from "../api/combobox/package";
import { getPurchaseCombobox } from "../api/combobox/purchase";
import {
  getClassScheduleCombobox,
  getTrainerScheduleCombobox,
} from "../api/combobox/schedule";
import { bookClassSchedule } from "../api/schedule";

type AddBookingModalProps = {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddBookingModal({
  visible,
  onClose,
  onSuccess,
}: AddBookingModalProps) {
  const handleClose = () => {
    // reset flags
    setIsPrivate(false);

    // package
    setPackages([]);
    setPackageMap({});
    setSelectedPackage("");

    // trainer
    setTrainer([]);
    setTrainerMap({});
    setSelectedTrainer("");

    // trainer schedule
    setTrainerSchedule([]);
    setTrainerScheduleMap({});
    setSelectedTrainerSchedule(null);

    // class schedule
    setSchedule([]);
    setScheduleMap({});
    setSelectedSchedule(null);

    // UI state
    setOpenPicker(null);
    setErrorMessage("");

    // finally close modal
    onClose();

    router.push("/(tabs)/bookings");
  };
  const { auth } = useAuth();
  const { showToast } = useToast();
  // Errors render inside the Modal; the global toast sits behind it.
  const [errorMessage, setErrorMessage] = useState("");
  const hideError = useCallback(() => setErrorMessage(""), []);
  const [isPrivate, setIsPrivate] = useState<boolean>(false);

  const [packages, setPackages] = useState<string[]>([]);
  const [packageMap, setPackageMap] = useState<Record<string, ComboboxItem>>(
    {},
  );
  const [selectedPackage, setSelectedPackage] = useState("");
  const fetchPackages = async () => {
    const profileId = auth?.accountDetail?.profile_id;
    if (!profileId) return;

    const res = await getPurchaseCombobox({
      page: 1,
      limit: -1,
      customer_profile_id: profileId,
    });

    const map: Record<string, ComboboxItem> = {};

    const list = (res.data ?? []).filter((item) => {
      const status =
        (item.data as { purchase_status_id?: string })?.purchase_status_id ??
        "";
      return String(status) !== "-1";
    });

    list.forEach((item) => {
      map[item.label] = {
        label: item.label,
        value: item.value,
        data: item.data,
      };
    });

    setPackageMap(map);
    setPackages(list.map((item) => item.label));
  };

  const [trainers, setTrainer] = useState<string[]>([]);
  const [trainerMap, setTrainerMap] = useState<Record<string, ComboboxItem>>(
    {},
  );
  const [selectedTrainer, setSelectedTrainer] = useState("");

  const fetchTrainer = async () => {
    const res = await getTrainerPackageCombobox({
      package_detail_id: (packageMap[selectedPackage].data as any)
        .package_detail_id,
    });

    const map: Record<string, ComboboxItem> = {};

    res.data.forEach((item) => {
      map[item.label] = {
        label: item.label,
        value: item.value,
        data: item.data,
      };
    });

    setTrainerMap(map);
    setTrainer(res.data.map((item) => item.label));
  };
  const [trainerSchedules, setTrainerSchedule] = useState<string[]>([]);
  const [trainerScheduleMap, setTrainerScheduleMap] = useState<
    Record<string, ComboboxItem>
  >({});
  const [selectedTrainerSchedule, setSelectedTrainerSchedule] = useState<
    string | null
  >(null);
  const fetchTrainerSchedule = async (trainer: string) => {
    const selected = trainerMap[trainer];
    if (!selected) return;
    const today = new Date();
    const nextWeek = new Date(Date.now() + 7 * 86400000);

    const res = await getTrainerScheduleCombobox({
      trainer_id: (selected.data as any).trainer_profile_id,
      is_booked: false,
      date_from: today.toISOString().slice(0, 10),
      date_to: nextWeek.toISOString().slice(0, 10),
      is_available: true,
    });

    const map: Record<string, ComboboxItem> = {};

    res.data.forEach((item) => {
      map[item.value] = item;
    });

    setTrainerScheduleMap(map);

    setTrainerSchedule(res.data.map((item) => item.value));
  };

  const [schedules, setSchedule] = useState<string[]>([]);
  const [scheduleMap, setScheduleMap] = useState<Record<string, ComboboxItem>>(
    {},
  );
  const [selectedSchedule, setSelectedSchedule] = useState<string | null>(null);

  const fetchClassSchedule = async (product: string) => {
    const today = new Date();
    const nextWeek = new Date(Date.now() + 7 * 86400000);

    const res = await getClassScheduleCombobox({
      product_id: product,
      is_full: false,

      date_from: today.toISOString().slice(0, 10),
      date_to: nextWeek.toISOString().slice(0, 10),
      is_available: true,
    });
    const map: Record<string, ComboboxItem> = {};

    res.data.forEach((item) => {
      map[item.value] = {
        label: item.label,
        value: item.value,
        data: item.data,
      };
    });

    setScheduleMap(map);
    setSchedule(res.data.map((item) => item.value));
  };

  const [openPicker, setOpenPicker] = useState<string | null>(null);
  const handleSubmit = async () => {
    // Time rules (last booking 15 min before session, etc.) are validated by BE.
    const missing = isPrivate
      ? !selectedTrainerSchedule
      : !selectedSchedule || !selectedPackage;
    if (missing || !auth?.accountDetail?.profile_id) {
      setErrorMessage("Mohon untuk memilih jadwal booking yang ada");
      return;
    }
    const selectedPrivateSchedule =
      trainerScheduleMap[selectedTrainerSchedule!];
    const selectedPurchase = packageMap[selectedPackage];
    const selectedClassSchedule = scheduleMap[selectedSchedule!];

    const res = await bookClassSchedule({
      schedule_id: isPrivate
        ? String((selectedPrivateSchedule.data as any).id)
        : String((selectedClassSchedule.data as any).id),
      purchase_id: String((selectedPurchase.data as any).id),
      member_profile_id: auth?.accountDetail?.profile_id,
      schedule_type: isPrivate ? "trainer" : "class",
    });

    if (res.success !== true) {
      setErrorMessage(res.message);
      return;
    }
    showToast({ message: res.message, variant: "success" });
    onSuccess();
    handleClose();
  };

  useEffect(() => {
    if (visible && auth?.accountDetail?.profile_id) {
      fetchPackages();
    }
  }, [visible, auth?.accountDetail?.profile_id]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 24,
          backgroundColor: "rgba(0,0,0,0.5)",
        }}
        onPress={handleClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            width: "100%",
            maxWidth: 448,
            height: "80%",
            padding: 24,
            borderRadius: 16,
            backgroundColor: "#ffffff",
            elevation: 8,
            shadowColor: "#000",
            shadowOpacity: 0.15,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
            scrollEnabled={openPicker === null}
            nestedScrollEnabled
          >
            <Text className="mb-3 text-xl font-bold text-slate-900">
              Add Booking
            </Text>
            <View className="mb-6 flex-row items-center gap-3 rounded-lg bg-amber-50 p-3">
              <AlertTriangle size={20} color="#D97706" />
              <View className="flex-1">
                <Text className="text-sm text-slate-700">
                  Last booking: 15 minutes before the session starts.
                </Text>
                <Text className="text-sm text-slate-700">
                  Last check-in: 10 minutes after the session starts.
                </Text>
                <Text className="text-sm text-slate-700">
                  Last re-schedule/cancellation: 3 hours before the session
                  starts.
                </Text>
              </View>
            </View>

            {/* PACKAGE */}
            <View className="mb-5">
              <Text className="mb-2 font-semibold text-slate-700">Package</Text>
              <View className="rounded-lg border border-slate-300">
                <Combobox
                  value={selectedPackage}
                  placeholder="Select package"
                  options={packages}
                  open={openPicker === "package"}
                  onOpenChange={(nextOpen) => {
                    setOpenPicker(nextOpen ? "package" : null);
                    if (nextOpen) fetchPackages();
                  }}
                  onSelect={(label) => {
                    setSelectedPackage(label);
                    setOpenPicker(null);

                    // reset dependent selections
                    setTrainer([]);
                    setTrainerMap({});
                    setSelectedTrainer("");
                    setTrainerSchedule([]);
                    setTrainerScheduleMap({});
                    setSelectedTrainerSchedule(null);
                    setSchedule([]);
                    setScheduleMap({});
                    setSelectedSchedule(null);

                    const selected = packageMap[label];
                    if (!selected) {
                      // package was cleared
                      setIsPrivate(false);
                      return;
                    }
                    if (
                      selected &&
                      (selected.data as any)?.product_type_name === "Private"
                    ) {
                      setIsPrivate(true);
                    } else {
                      setIsPrivate(false);
                      fetchClassSchedule((selected.data as any)?.product_id);
                    }
                  }}
                  dropdownPortal
                />
              </View>
            </View>

            {selectedPackage && isPrivate && (
              <>
                {/* TRAINER */}
                <View className="mb-5">
                  <Text className="mb-2 font-semibold text-slate-700">
                    Coach
                  </Text>
                  <View className="rounded-lg border border-slate-300">
                    <Combobox
                      value={selectedTrainer}
                      placeholder="Select coach"
                      options={trainers}
                      open={openPicker === "trainer"}
                      onOpenChange={(nextOpen) => {
                        setOpenPicker(nextOpen ? "trainer" : null);
                        if (nextOpen) fetchTrainer();
                      }}
                      onSelect={(value) => {
                        if (!value) {
                          setTrainerSchedule([]);
                          setTrainerScheduleMap({});
                          setSelectedTrainer("");
                        }
                        setSelectedTrainer(value);
                        fetchTrainerSchedule(value);
                        setOpenPicker(null);
                      }}
                      dropdownPortal
                    />
                  </View>
                </View>

                {/* TRAINER SCHEDULE */}
                <View className="mb-6">
                  <Text className="mb-3 font-semibold text-slate-700">
                    Schedule
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {trainerSchedules.length === 0 && selectedTrainer ? (
                      <View>
                        <Text className="text-red-500 text-xl">
                          No schedule found
                        </Text>
                        <Text className="text-red-500">
                          Please contact admin for more information
                        </Text>
                      </View>
                    ) : (
                      <View className="flex-row flex-wrap gap-2">
                        {trainerSchedules.map((item, index) => (
                          <Pressable
                            key={`${item} ${index}`}
                            onPress={() => setSelectedTrainerSchedule(item)}
                            className={`rounded-xl border px-4 py-2 mb-2 ${
                              selectedTrainerSchedule === item
                                ? "border-[#0891B2] bg-[#0891B2]/10"
                                : "border-slate-300"
                            }`}
                          >
                            <Text className="text-slate-800 flex-wrap">
                              {trainerScheduleMap[item]?.label}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              </>
            )}

            {selectedPackage && !isPrivate && (
              <View className="mb-6">
                <Text className="mb-3 font-semibold text-slate-700">
                  Schedule
                </Text>
                {schedules.length === 0 ? (
                  <View>
                    <Text className="text-red-500 text-xl">
                      No schedule found
                    </Text>
                    <Text className="text-red-500">
                      Please contact admin for more information
                    </Text>
                  </View>
                ) : (
                  <View className="gap-3">
                    {schedules.map((item, index) => {
                      const entry = scheduleMap[item];
                      const sched =
                        (entry?.data as ScheduleClassSchema) || null;
                      const isSelected = selectedSchedule === item;
                      const coaches = (sched?.trainers ?? [])
                        .map((t) => t.trainer_profile_name || t.trainer_name)
                        .filter((n): n is string => !!n);
                      if (coaches.length === 0 && sched?.trainer_name) {
                        coaches.push(sched.trainer_name);
                      }
                      const dateLabel = sched?.schedule_date
                        ? new Date(
                            `${sched.schedule_date}T00:00:00`,
                          ).toLocaleDateString("id-ID", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })
                        : "";
                      const timeLabel = sched?.time_start
                        ? `${sched.time_start.slice(0, 5)}${
                            sched.time_end
                              ? ` - ${sched.time_end.slice(0, 5)}`
                              : ""
                          }`
                        : entry?.label;
                      return (
                        <Pressable
                          key={`${item} ${index}`}
                          onPress={() => setSelectedSchedule(item)}
                          className={`flex-row items-center rounded-xl border-2 p-3 ${
                            isSelected
                              ? "border-[#0891B2] bg-[#0891B2]/10"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <View
                            className={`mr-3 items-center justify-center rounded-lg px-3 py-2 ${
                              isSelected ? "bg-[#0891B2]" : "bg-slate-100"
                            }`}
                          >
                            <Text
                              className={`text-xs font-semibold ${
                                isSelected ? "text-white" : "text-slate-500"
                              }`}
                            >
                              {dateLabel}
                            </Text>
                            <Text
                              className={`text-sm font-bold ${
                                isSelected ? "text-white" : "text-slate-800"
                              }`}
                            >
                              {timeLabel}
                            </Text>
                          </View>
                          <View className="flex-1">
                            <Text
                              className="text-base font-bold text-slate-900"
                              numberOfLines={2}
                            >
                              {sched?.name || sched?.product_name || entry?.label}
                            </Text>
                            {coaches.length > 0 ? (
                              <Text className="mt-1 text-sm text-slate-500">
                                {coaches.length > 1 ? "Coaches" : "Coach"}:{" "}
                                {coaches.join(", ")}
                              </Text>
                            ) : null}
                          </View>
                          <View
                            className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                              isSelected
                                ? "border-[#0891B2] bg-[#0891B2]"
                                : "border-slate-300"
                            }`}
                          >
                            {isSelected ? (
                              <View className="h-2 w-2 rounded-full bg-white" />
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          {/* BUTTONS */}
          <View className="flex-row justify-end gap-3 pt-3">
            <Pressable
              onPress={handleClose}
              className="rounded-lg bg-slate-200 px-8 py-4"
            >
              <Text className="font-semibold text-slate-700">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSubmit}
              className="rounded-lg bg-[#0891B2] px-8 py-4"
            >
              <Text className="font-semibold text-white">Save</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
      <Toast
        visible={!!errorMessage}
        message={errorMessage}
        variant="error"
        duration={4000}
        onHide={hideError}
      />
    </Modal>
  );
}
