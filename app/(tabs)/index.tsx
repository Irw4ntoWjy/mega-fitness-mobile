import {
  formatExpiryDate,
  getActivePeriod,
  shouldOfferRenewal,
  visiblePackages,
} from "@/app/api/combobox/purchase";
import NoImage from "@/components/NoImage/no-image";
import ZoomButton from "@/components/ImageZoomModal/zoom-button";
import SnapCarousel from "@/components/Carousel/snap-carousel";
import { getCommissionProgress } from "@/app/api/commission";
import { getPackageList } from "@/app/api/package";
import { getScheduleImageList } from "@/app/api/schedule-image";
import { ScheduleImage } from "@/type/schedule-image";
import { getPurchaseList, getPurchaseReminder } from "@/app/api/purchase";
import { getSessionLogCount } from "@/app/api/session-log";
import TermsModal from "@/components/auth/terms-and-condition-modal";
import ScheduleImages from "@/components/ScheduleImages/schedule-images";
import { WarningCard } from "@/components/Member/warning-card";
import { ActivePackagesSessionsCard } from "@/components/Profile/active-package-session";
// import { TimeAvailabilityData } from "@/components/Profile/time-availability";
import { BackgroundGlow } from "@/components/Theme/background";
import { InnerShadowOverlay } from "@/components/Theme/inner-shadow";
import { CommisionProgressBar } from "@/components/Trainer/commision-progress-bar";
import { checkSession } from "@/lib/auth-session";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAuth, getStoredAccountDetail, logout } from "@/lib/auth-storage";
import { fetcher } from "@/lib/fetcher";
import { openAdminWhatsApp } from "@/lib/whatsapp";
import { getInitials } from "@/lib/utils";
import type { CommissionProgressItem } from "@/type/commission";
import {
  DUMMY_COMMISSION_PROGRESS,
  USE_DUMMY_COMMISSION_PROGRESS,
} from "@/components/Trainer/dummy-commission-progress";
import type { PurchaseItemSchema, PurchaseReminder } from "@/type/purchase";
import type { PurchaseJoined, SessionLogCount } from "@/type/session-log";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  FileText,
  HelpCircle,
  LogOut,
  MessageCircle,
  Package,
  QrCode,
  Settings,
  Tag,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { CopilotStep, useCopilot, walkthroughable } from "react-native-copilot";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WalkableView = walkthroughable(View);

// const activePackagesData = {
//   activePackagesSummary: {
//     totalActive: 0,
//     completedSessions: 0,
//     totalSessions: 0,
//   },
//   packages: [
//     {
//       id: "class-pass",
//       label: "Class Pass",
//       currentSessions: 0,
//       totalSessions: 0,
//     },
//     {
//       id: "private-training",
//       label: "Private Training",
//       currentSessions: 0,
//       totalSessions: 0,
//     },
//   ],
// };

// const timeAvailabilityData: TimeAvailabilityData = {
//   days: [
//     { key: "Sun", label: "Sun" },
//     { key: "Mon", label: "Mon" },
//     { key: "Tue", label: "Tue" },
//     { key: "Wed", label: "Wed" },
//     { key: "Thu", label: "Thu" },
//     { key: "Fri", label: "Fri" },
//     { key: "Sat", label: "Sat" },
//   ],
//   slotsByDay: {
//     Sun: [
//       { id: "sun-1", label: "12.00 PM - 04.00 PM" },
//       { id: "sun-2", label: "12.00 PM - 04.00 PM" },
//       { id: "sun-3", label: "12.00 PM - 04.00 PM" },
//       { id: "sun-4", label: "12.00 PM - 04.00 PM" },
//     ],
//     Mon: [],
//     Tue: [],
//     Wed: [],
//     Thu: [],
//     Fri: [],
//     Sat: [],
//   },
// };

const HERO_H = 76;

function normalizeRole(role: string) {
  return role.trim().toLowerCase();
}

function getRoleTheme(role: string) {
  const r = normalizeRole(role);

  if (r.includes("trainer")) {
    return {
      container: "bg-[#F8E6FF] border-[#B44DFF]",
      text: "text-[#7A20C9]",
    };
  }

  if (r.includes("member")) {
    return {
      container: "bg-[#FFF7E6] border-[#D48B28]",
      text: "text-[#B45C17]",
    };
  }

  if (r.includes("admin")) {
    return {
      container: "bg-[#E6F0FF] border-[#3B82F6]",
      text: "text-[#1D4ED8]",
    };
  }

  if (r.includes("staff") || r.includes("employee")) {
    return {
      container: "bg-[#E6FFFA] border-[#14B8A6]",
      text: "text-[#0F766E]",
    };
  }

  return {
    container: "bg-[#F1F5F9] border-[#94A3B8]",
    text: "text-[#334155]",
  };
}

const NEW_WINDOW_DAYS = 7;

function parseBackendDate(value?: string | null) {
  if (!value) return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const [datePart, timePart] = trimmed.split(" ");
  const [year, month, day] = datePart.split("-").map((n) => Number(n));

  if (!year || !month || !day) return null;

  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  if (timePart) {
    const [h, m, s] = timePart.split(":").map((n) => Number(n));
    hours = h ?? 0;
    minutes = m ?? 0;
    seconds = s ?? 0;
  }

  const dt = new Date(year, month - 1, day, hours, minutes, seconds);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

function isNewPackage(createdAt?: string | null) {
  const created = parseBackendDate(createdAt);
  if (!created) return false;

  const today = new Date();
  const diffMs = today.getTime() - created.getTime();
  if (diffMs < 0) return false;

  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays <= NEW_WINDOW_DAYS;
}

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function getCurrentMonthRange() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const lastDay = new Date(year, month, 0).getDate();

  return {
    date_from: `${year}-${pad2(month)}-01`,
    date_to: `${year}-${pad2(month)}-${pad2(lastDay)}`,
  };
}

async function fetchAccountDetailByCode(accountCode: string) {
  const endpoint = "/account/detail/code";
  const body = { account_code: accountCode };

  const postRes = await fetcher<any>(endpoint, {
    method: "POST",
    auth: true,
    body,
  });

  if (postRes.success && postRes.data) return postRes;

  return fetcher<any>(
    `${endpoint}?account_code=${encodeURIComponent(accountCode)}`,
    { method: "GET", auth: true },
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // const window = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  // const [openNotification, setOpenNotification] = useState(false);
  const [buyPackagesData, setBuyPackagesData] = useState<any[]>([]);
  const [promotionsData, setPromotionsData] = useState<any[]>([]);
  const [specialClassData, setSpecialClassData] = useState<any[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [memberCode, setMemberCode] = useState("");
  const [profileInitials, setProfileInitials] = useState("");
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(
    null,
  );
  const [accountRole, setAccountRole] = useState("Member");
  const [customerProfileId, setCustomerProfileId] = useState<string | null>(
    null,
  );
  const [activePackagesTotal, setActivePackagesTotal] = useState(0);
  const [activePackagesTotalLoading, setActivePackagesTotalLoading] =
    useState(true);
  const [sessionLogCount, setSessionLogCount] =
    useState<SessionLogCount | null>(null);
  const [sessionLogCountLoading, setSessionLogCountLoading] = useState(true);
  const [memberQrOpen, setMemberQrOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [activePackagesPopupOpen, setActivePackagesPopupOpen] = useState(false);
  const [purchaseRemindersLoading, setPurchaseRemindersLoading] =
    useState(false);
  const [purchaseReminders, setPurchaseReminders] = useState<
    PurchaseReminder[]
  >([]);
  const [commissionProgressLoading, setCommissionProgressLoading] =
    useState(false);
  const [commissionProgress, setCommissionProgress] = useState<
    CommissionProgressItem[]
  >([]);
  const [bottomSectionLayout, setBottomSectionLayout] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const isTrainer = normalizeRole(accountRole).includes("trainer");
  const roleTheme = getRoleTheme(accountRole);

  // Hold the whole page behind one spinner until the first load is complete,
  // so sections don't flash empty and then pop in. Latched: refetches on
  // later focus keep the page on screen.
  const [accountLoaded, setAccountLoaded] = useState(false);
  const [packagesLoading, setPackagesLoading] = useState(true);
  const memberStatsReady =
    isTrainer ||
    !customerProfileId ||
    (!activePackagesTotalLoading && !sessionLogCountLoading);
  const firstLoadDone = useRef(false);
  if (!loading && accountLoaded && !packagesLoading && memberStatsReady) {
    firstLoadDone.current = true;
  }
  const pageReady = firstLoadDone.current;

  const loadAccountDetail = useCallback(async () => {
    setProfileLoading(true);

    const auth = await getAuth();
    const accountCode =
      auth?.accessPayload?.account_code ??
      (auth?.accessPayload as any)?.accountCode;

    if (auth?.accessPayload?.account_role) {
      setAccountRole(auth.accessPayload.account_role);
    }
    let detail: any = null;
    if (accountCode) {
      const res = await fetchAccountDetailByCode(accountCode);
      if (res.success && res.data) detail = res.data;
    }

    // fetch failed (token refresh, network): fall back to cached detail instead of blanking the profile
    if (!detail) {
      const cached: any = await getStoredAccountDetail().catch(() => null);
      if (cached?.account_code === accountCode) detail = cached;
    }
    if (!detail) {
      setProfileLoading(false);
      return;
    }

    setProfileName(detail?.profile_name ?? "");
    setMemberCode(detail?.account_code ?? accountCode ?? "");
    setProfileInitials(getInitials(detail?.profile_name));
    setProfilePictureUrl(detail?.picture_url);
    if (detail?.account_role) setAccountRole(detail.account_role);

    const resolvedProfileId =
      detail?.profile_id ??
      detail?.profile?.profile_id ??
      detail?.profile?.id ??
      null;
    setCustomerProfileId(
      typeof resolvedProfileId === "string" && resolvedProfileId.trim()
        ? resolvedProfileId
        : null,
    );
    console.log("[account/detail/code] resolved profile id", resolvedProfileId);

    setProfileLoading(false);
    setAccountLoaded(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const guard = async () => {
        const authenticated = await checkSession();

        if (!authenticated) {
          router.push("/(auth)/sign-in");
          return;
        }

        setLoading(false);
        await loadAccountDetail();
      };

      guard();
    }, [loadAccountDetail, router]),
  );

  useFocusEffect(
    useCallback(() => {
      // Copilot only retries start() for ~2s, so wait until steps are mounted.
      if (!pageReady) return;
      if (!isTrainer) {
        const checkNewUser = async () => {
          const auth = await getAuth();
          if (!auth?.accountDetail?.created_at) return;

          const createdAt = new Date(auth.accountDetail.created_at);
          const now = new Date();
          const diffInHours =
            (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);

          if (diffInHours <= 1) {
            // show the tutorial only once per account; account_id, not account_code (code changes US -> MB once a package is added)
            const seenKey = `tutorial_seen_${auth.accountDetail.account_id ?? auth.accountDetail.account_code}`;
            try {
              if (await AsyncStorage.getItem(seenKey)) return;
              await AsyncStorage.setItem(seenKey, "1");
            } catch {}
            setTimeout(() => start(), 500);
          }
        };
        checkNewUser();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageReady]),
  );

  const fetchBuyPackages = useCallback(async () => {
    try {
      const res = await getPackageList({
        page: 1,
        limit: 100,
        show_mobile: true,
        is_full: false,
      });

      if (res.success && res.data) {
        const formatted = res.data.data.map((item: any) => ({
          id: item.package_id,
          packageName: item.package_name,
          description: item.package_description,
          image: item.package_cover_image,
          packageTag: item.package_tag,
          createdAt: item.created_at ?? null,
        }));

        const packageListItems = formatted.filter((item: any) => {
          if (typeof item.packageTag !== "string") return true;
          const tag = item.packageTag.toLowerCase();
          return !(
            tag.includes("addon") ||
            tag.includes("add on") ||
            tag.includes("%") ||
            tag.includes("special")
          );
        });
        setBuyPackagesData(packageListItems.slice(0, 4));

        const promotions = formatted
          .filter(
            (item: any) =>
              typeof item.packageTag === "string" &&
              item.packageTag.includes("%"),
          )
          .map((item: any) => ({
            id: item.id,
            title: item.packageName,
            discount: item.packageTag,
            image: item.image,
            description: item.description,
            createdAt: item.createdAt ?? null,
          }));
        setPromotionsData(promotions);

        const specialClasses = formatted
          .filter(
            (item: any) =>
              typeof item.packageTag === "string" &&
              item.packageTag.toLowerCase().includes("special"),
          )
          .map((item: any) => ({
            id: item.id,
            title: item.packageName,
            occasion: item.packageTag,
            image: item.image,
            description: item.description,
            createdAt: item.createdAt ?? null,
          }));
        setSpecialClassData(specialClasses);
      }
    } catch (error) {
      console.log("Error fetching buy packages:", error);
    } finally {
      setPackagesLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchBuyPackages();
    }, [fetchBuyPackages]),
  );

  const [scheduleImages, setScheduleImages] = useState<ScheduleImage[]>([]);
  const fetchScheduleImages = useCallback(async () => {
    try {
      const res = await getScheduleImageList({ q: "", page: 1, limit: -1 });
      if (res.success && res.data) setScheduleImages(res.data.data ?? []);
    } catch (error) {
      console.log("Error fetching schedule images:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchScheduleImages();
    }, [fetchScheduleImages]),
  );

  const fetchActivePackagesTotal = useCallback(async () => {
    if (isTrainer) return;
    if (!customerProfileId) return;
    setActivePackagesTotalLoading(true);
    try {
      const res = await getPurchaseList({
        customer_profile_id: customerProfileId,
        purchase_status_id: "2",
      });

      if (res.success && res.data) {
        setActivePackagesTotal(
          res.data.total_data ?? res.data.data?.length ?? 0,
        );
      } else {
        setActivePackagesTotal(0);
      }
    } catch {
      setActivePackagesTotal(0);
    } finally {
      setActivePackagesTotalLoading(false);
    }
  }, [customerProfileId, isTrainer]);

  const fetchSessionLogCount = useCallback(async () => {
    if (isTrainer) {
      console.log("[session-log/count] skipped: trainer role");
      return;
    }
    if (!customerProfileId) {
      console.log("[session-log/count] skipped: missing customerProfileId");
      return;
    }
    setSessionLogCountLoading(true);
    try {
      console.log("[session-log/count] fetching", {
        member_profile_id: customerProfileId,
      });
      const res = await getSessionLogCount({
        member_profile_id: customerProfileId,
      });
      console.log("[session-log/count] response", {
        member_profile_id: customerProfileId,
        success: res.success,
        message: res.message,
        data: res.data,
      });
      if (res.success && res.data) {
        const data: any = res.data;
        const normalized: SessionLogCount = {
          active_class: Number(data?.active_class ?? data?.activeClass ?? 0),
          total_class: Number(data?.total_class ?? data?.totalClass ?? 0),
          active_private: Number(
            data?.active_private ?? data?.activePrivate ?? 0,
          ),
          total_private: Number(data?.total_private ?? data?.totalPrivate ?? 0),
          purchase_joined: Array.isArray(data?.purchase_joined)
            ? data.purchase_joined
            : [],
        };
        setSessionLogCount(normalized);
      } else {
        setSessionLogCount(null);
      }
    } catch {
      setSessionLogCount(null);
    } finally {
      setSessionLogCountLoading(false);
    }
  }, [customerProfileId, isTrainer]);

  const fetchPurchaseReminders = useCallback(async () => {
    if (isTrainer) return;
    if (!customerProfileId) return;
    setPurchaseRemindersLoading(true);
    try {
      const res = await getPurchaseReminder({
        member_profile_id: customerProfileId,
      });

      if (res.success && Array.isArray(res.data)) {
        setPurchaseReminders(res.data);
      } else {
        setPurchaseReminders([]);
      }
    } catch {
      setPurchaseReminders([]);
    } finally {
      setPurchaseRemindersLoading(false);
    }
  }, [customerProfileId, isTrainer]);

  const fetchCommissionProgress = useCallback(async () => {
    if (!isTrainer) {
      setCommissionProgress([]);
      return;
    }
    if (USE_DUMMY_COMMISSION_PROGRESS) {
      setCommissionProgress(DUMMY_COMMISSION_PROGRESS);
      return;
    }
    if (!customerProfileId) {
      setCommissionProgress([]);
      return;
    }

    setCommissionProgressLoading(true);
    try {
      const { date_from, date_to } = getCurrentMonthRange();
      const res = await getCommissionProgress({
        trainer_profile_id: customerProfileId,
        date_from,
        date_to,
      });

      if (res.success && res.data) {
        setCommissionProgress(res.data.commissions_progress ?? []);
      } else {
        setCommissionProgress([]);
      }
    } catch {
      setCommissionProgress([]);
    } finally {
      setCommissionProgressLoading(false);
    }
  }, [customerProfileId, isTrainer]);

  const popupPackages = visiblePackages(
    sessionLogCount?.purchase_joined ?? [],
  );

  const openActivePackagesPopup = useCallback(() => {
    setActivePackagesPopupOpen(true);
  }, []);

  const closeActivePackagesPopup = useCallback(() => {
    setActivePackagesPopupOpen(false);
  }, []);

  const navigating = useRef(false);

  useFocusEffect(
    useCallback(() => {
      navigating.current = false;
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      if (!customerProfileId) return;
      fetchActivePackagesTotal();
      fetchSessionLogCount();
      fetchPurchaseReminders();
      fetchCommissionProgress();
    }, [
      customerProfileId,
      fetchActivePackagesTotal,
      fetchCommissionProgress,
      fetchPurchaseReminders,
      fetchSessionLogCount,
    ]),
  );

  useFocusEffect(
    useCallback(() => {
      if (isTrainer) return;
      if (!customerProfileId) return;
      fetchActivePackagesTotal();
      fetchSessionLogCount();
      fetchPurchaseReminders();
      fetchCommissionProgress();
    }, [
      customerProfileId,
      fetchActivePackagesTotal,
      fetchCommissionProgress,
      fetchPurchaseReminders,
      fetchSessionLogCount,
      isTrainer,
    ]),
  );

  // pull-to-refresh: each fetcher already skips itself for trainers / missing profile
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      loadAccountDetail(),
      fetchBuyPackages(),
      fetchScheduleImages(),
      fetchActivePackagesTotal(),
      fetchSessionLogCount(),
      fetchPurchaseReminders(),
      fetchCommissionProgress(),
    ]);
    setRefreshing(false);
  }, [
    loadAccountDetail,
    fetchBuyPackages,
    fetchScheduleImages,
    fetchActivePackagesTotal,
    fetchSessionLogCount,
    fetchPurchaseReminders,
    fetchCommissionProgress,
  ]);

  const scrollRef = useRef<ScrollView>(null);
  const activePackagesRef = useRef<View>(null);
  // Floating BottomTabBar: 56 bar + 4 top + 10 bottom padding + safe area.
  const tabBarHeight = 70 + insets.bottom;
  const scrollHeight = useRef(0);

  const { width: screenWidth } = useWindowDimensions();
  const { start, currentStep, copilotEvents } = useCopilot();

  // Steps 4 (bell) and 6+ (tabs) sit outside the ScrollView, so scrolling then
  // doesn't move their highlight. Use step 4 to bring the Active Packages card
  // (step 5) fully above the floating tab bar before copilot measures it.
  useEffect(() => {
    const onStepChange = (step?: { name: string; order: number }) => {
      const scroll = scrollRef.current;
      // getInnerViewRef exists at runtime (RN + RN-web) but is missing from the TS types.
      const content = (scroll as any)?.getInnerViewRef?.();
      if (!scroll || !step) return;
      if (step.order <= 3) {
        scroll.scrollTo({ y: 0, animated: false });
        return;
      }
      if (step.name !== "notifications" || !content) return;
      activePackagesRef.current?.measureLayout(content, (_x, y, _w, h) => {
        const visible = scrollHeight.current - tabBarHeight;
        scroll.scrollTo({
          y: Math.max(0, y + h - visible + 12),
          animated: false,
        });
      });
    };
    const onStop = () => scrollRef.current?.scrollTo({ y: 0, animated: false });

    copilotEvents.on("stepChange", onStepChange);
    copilotEvents.on("stop", onStop);
    return () => {
      copilotEvents.off("stepChange", onStepChange);
      copilotEvents.off("stop", onStop);
    };
  }, [copilotEvents, tabBarHeight]);

  if (!pageReady) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" />
      </View>
    );
  }


  const activeClassSessions = sessionLogCount?.active_class ?? 0;
  const totalClassSessions = sessionLogCount?.total_class ?? 0;
  const activePrivateSessions = sessionLogCount?.active_private ?? 0;
  const totalPrivateSessions = sessionLogCount?.total_private ?? 0;

  const completedSessions = activeClassSessions + activePrivateSessions;
  const totalSessions = totalClassSessions + totalPrivateSessions;

  const packagesForActiveSessionsCard = [
    {
      id: "class-pass",
      label: "Class Pass",
      currentSessions: activeClassSessions,
      totalSessions: totalClassSessions,
    },
    {
      id: "private-training",
      label: "Private Training",
      currentSessions: activePrivateSessions,
      totalSessions: totalPrivateSessions,
    },
  ];

  type PromotionActivity = {
    id: string | number;
    title: string;
    discount: string;
    image?: string | null;
    createdAt?: string | null;
  };
  function PromotionCard({ item }: { item: PromotionActivity }) {
    const router = useRouter();
    const [isNavigating, setIsNavigating] = useState(false);

    const handlePress = () => {
      if (isNavigating) return;
      setIsNavigating(true);

      router.push({
        pathname: "/packages/[id]/detail",
        params: { id: String(item.id) },
      });
      setTimeout(() => setIsNavigating(false), 1000);
    };

    return (
      <Pressable
        key={item.id}
        className="w-[44vw] max-w-[240px] mb-4 mr-5"
        onPress={handlePress}
      >
        <View className="bg-white rounded-2xl shadow-md relative">
          <View className="w-full aspect-square rounded-t-2xl overflow-hidden bg-[#E6FAFF]">
            {item.image && item.image !== "null" && item.image !== "" ? (
              <>
                <Image
                  source={{
                    uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${String(item.image)}`,
                    cache: "reload",
                  }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
                <ZoomButton
                  uri={`${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${String(item.image)}`}
                />
              </>
            ) : (
              <NoImage className="w-full h-full" />
            )}
          </View>

          {isNewPackage(item.createdAt) ? (
            <View
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                backgroundColor: "#22C55E",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
                zIndex: 1000,
                elevation: 6,
              }}
            >
              <Text
                style={{
                  color: "white",
                  fontSize: 10,
                  fontWeight: "800",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                }}
              >
                New
              </Text>
            </View>
          ) : null}

          <View
            style={{
              position: "absolute",
              top: -10,
              left: -5,
              backgroundColor: "#06B6D4",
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
              {item.discount}
            </Text>
          </View>

          <View className="flex-row items-center justify-between px-4 py-4">
            <View className="flex-1">
              <Text
                numberOfLines={2}
                className="text-black font-bold text-lg leading-7 h-14"
              >
                {item.title}
              </Text>
              {/* <Text className="text-black text-xs mt-1">{item.time}</Text> */}
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  type SpecialClass = {
    id: string | number;
    title: string;
    occasion: string;
    image?: string | null;
    createdAt?: string | null;
  };
  function SpecialClassCard({ item }: { item: SpecialClass }) {
    const router = useRouter();
    const [isNavigating, setIsNavigating] = useState(false);

    const handlePress = () => {
      if (isNavigating) return;
      setIsNavigating(true);

      router.push({
        pathname: "/packages/[id]/detail",
        params: { id: String(item.id) },
      });
      setTimeout(() => setIsNavigating(false), 1000);
    };

    return (
      <Pressable
        key={item.id}
        className="w-[44vw] max-w-[240px] mb-4 mr-5"
        onPress={handlePress}
      >
        <View className="bg-white rounded-2xl shadow-md relative">
          <View className="w-full aspect-square rounded-t-2xl overflow-hidden bg-[#E6FAFF]">
            {item.image && item.image !== "null" && item.image !== "" ? (
              <>
                <Image
                  source={{
                    uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${String(item.image)}`,
                    cache: "reload",
                  }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
                <ZoomButton
                  uri={`${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${String(item.image)}`}
                />
              </>
            ) : (
              <NoImage className="w-full h-full" />
            )}
          </View>

          {isNewPackage(item.createdAt) ? (
            <View
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                backgroundColor: "#22C55E",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
                zIndex: 1000,
                elevation: 6,
              }}
            >
              <Text
                style={{
                  color: "white",
                  fontSize: 10,
                  fontWeight: "800",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                }}
              >
                New
              </Text>
            </View>
          ) : null}

          <View
            style={{
              position: "absolute",
              top: -10,
              left: -5,
              backgroundColor: "#06B6D4",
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
              {item.occasion}
            </Text>
          </View>

          <View className="flex-row items-center justify-between px-4 py-4">
            <View className="flex-1">
              <Text
                numberOfLines={2}
                className="text-black font-bold text-lg leading-7 h-14"
              >
                {item.title}
              </Text>
              {/* <Text className="text-black text-xs mt-1">{item.time}</Text> */}
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  type PackagesActivity = {
    id: string;
    packageName: string;
    description?: string;
    image?: string;
    packageTag?: string | null;
    createdAt?: string | null;
  };
  function PackageCard({ item }: { item: PackagesActivity }) {
    // supaya g double routing

    const router = useRouter();
    const [isNavigating, setIsNavigating] = useState(false);

    const handlePress = () => {
      if (isNavigating) return;
      setIsNavigating(true);

      router.push({
        pathname: "/packages/[id]/detail",
        params: {
          id: item.id,
          packageName: item.packageName,
          description: item.description ?? "",
          image: item.image ?? "",
        },
      });
      setTimeout(() => setIsNavigating(false), 1000);
    };

    return (
      <Pressable
        key={item.id}
        className="w-[44vw] max-w-[240px] mb-4 mr-5"
        onPress={handlePress}
      >
        <View className="bg-white rounded-2xl shadow-md relative">
          <View className="w-full aspect-square rounded-t-2xl overflow-hidden bg-[#E6FAFF]">
            {item.image && item.image !== "null" && item.image !== "" ? (
              <>
                <Image
                  source={{
                    uri: `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${String(item.image)}`,
                    cache: "reload",
                  }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
                <ZoomButton
                  uri={`${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${String(item.image)}`}
                />
              </>
            ) : (
              <NoImage className="w-full h-full" />
            )}
          </View>

          {isNewPackage(item.createdAt) ? (
            <View
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                backgroundColor: "#22C55E",
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 10,
                zIndex: 1000,
                elevation: 6,
              }}
            >
              <Text
                style={{
                  color: "white",
                  fontSize: 10,
                  fontWeight: "800",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                }}
              >
                New
              </Text>
            </View>
          ) : null}

          {typeof item.packageTag === "string" &&
          item.packageTag.toLowerCase().includes("bundle") ? (
            <View
              style={{
                position: "absolute",
                top: -10,
                left: -5,
                backgroundColor: "#06B6D4",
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
                {item.packageTag}
              </Text>
            </View>
          ) : null}

          <View className="flex-row items-center justify-between px-4 py-4">
            <View className="flex-1">
              <Text
                numberOfLines={2}
                className="text-black font-bold text-lg leading-7 h-14"
              >
                {item.packageName}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  function ActivePackageCard({ item }: { item: PurchaseJoined }) {
    const isWaiting = String(item.purchase_status_id) === "1";
    const isExpired = String(item.purchase_status_id) === "4";
    const isCompleted = String(item.purchase_status_id) === "3";
    return (
      <View className="mb-9 min-w-50 max-w-100">
        <View className="bg-white rounded-2xl shadow-md relative">
          <View className="flex flex-row items-center justify-start w-full min-h-20 rounded-t-2xl overflow-hidden bg-cyan-600 p-4 ">
            <View className="w-full flex flex-row justify-start items-center">
              <View
                className={`mr-2 rounded-full px-2 py-1 ${
                  isWaiting
                    ? "bg-amber-400"
                    : isExpired || isCompleted
                      ? "bg-gray-400"
                      : "bg-emerald-400"
                }`}
              >
                <Text className="text-xs font-bold text-white">
                  {isWaiting
                    ? "Waiting"
                    : isExpired
                      ? "Expired"
                      : isCompleted
                        ? "Completed"
                        : "Active"}
                </Text>
              </View>
              <Text className="flex-1 text-white font-bold text-lg">
                {item.package_name.trim()}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between px-4 py-4">
            <View className="flex-1 pr-2">
              {item.product_name ? (
                <Text className="text-gray-700 text-sm font-semibold">
                  {item.product_name}
                </Text>
              ) : null}
              {item.product_type_name ? (
                <Text className="text-gray-500 text-sm mt-1">
                  {item.product_type_name}
                </Text>
              ) : null}
              {typeof item.package_session_quota === "number" ||
              typeof item.package_expiry === "number" ? (
                <Text className="text-gray-500 text-sm mt-0.5">
                  {typeof item.package_session_quota === "number"
                    ? `Quota: ${item.package_session_quota === 0 ? "Unlimited" : item.package_session_quota}`
                    : null}
                  {typeof item.package_session_quota === "number" &&
                  typeof item.package_expiry === "number"
                    ? " • "
                    : null}
                  {typeof item.package_expiry === "number"
                    ? `Expiry: ${item.package_expiry} days`
                    : null}
                </Text>
              ) : null}
              <Text className="text-gray-700 text-sm font-semibold mt-1">
                {item.package_session_quota === 0
                  ? "Remaining: Unlimited"
                  : `Remaining: ${Math.max(item.package_session_quota - item.used_session, 0)} sessions`}
              </Text>
              <Text className="text-gray-500 text-sm mt-0.5">
                Used: {item.used_session}
                {item.package_session_quota === 0
                  ? " sessions"
                  : ` / ${item.package_session_quota} sessions`}
              </Text>
              <Text className="text-gray-500 text-sm mt-0.5">
                Active Date: {getActivePeriod(item)}
              </Text>
              {formatExpiryDate(item.expired_at) ? (
                <Text className="text-gray-700 text-sm font-semibold mt-1">
                  {item.purchase_status_id === "4" ? "Expired on" : "Expires"}:{" "}
                  {formatExpiryDate(item.expired_at)}
                </Text>
              ) : null}
              {/* Add-on CTA for completed / expired packages. */}
              {shouldOfferRenewal(item) ? (
                <Pressable
                  onPress={openAdminWhatsApp}
                  className="mt-3 flex-row items-center justify-center gap-2 rounded-xl border border-[#30B8C4] bg-[#E6FAFF] py-2.5"
                >
                  <MessageCircle size={16} color="#0F6B7E" />
                  <Text className="text-sm font-semibold text-[#0F6B7E]">
                    Add On / Perpanjang
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <BackgroundGlow showText={true} />
      <TermsModal
        visible={termsOpen}
        onView={true}
        onDecline={() => setTermsOpen(false)}
      />
      <Modal
        visible={memberQrOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMemberQrOpen(false)}
        statusBarTranslucent={true}
      >
        <Pressable
          onPress={() => setMemberQrOpen(false)}
          className="flex-1 items-center justify-center bg-[rgba(0,0,0,0.45)] px-6"
        >
          <Pressable className="w-full items-center rounded-3xl bg-white p-6">
            <View className="w-full flex-row justify-end">
              <Pressable
                onPress={() => setMemberQrOpen(false)}
                className="rounded-full p-2"
              >
                <X size={18} color="black" />
              </Pressable>
            </View>

            <QRCode
              value={JSON.stringify({
                profile_id: customerProfileId,
                profile_name: profileName,
              })}
              size={240}
              backgroundColor="white"
            />

            <Text className="mt-5 text-xl font-semibold text-gray-900">
              {profileName}
            </Text>
            {!!memberCode && (
              <View className="mt-2 rounded-xl border border-[#30B8C4] bg-[#E6FAFF] px-4 py-1">
                <Text className="text-base font-semibold tracking-widest text-[#0F6B7E]">
                  {memberCode}
                </Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
      <Modal
        visible={activePackagesPopupOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={closeActivePackagesPopup}
        statusBarTranslucent={true}
      >
        <View className="flex-1 bg-[rgba(0,0,0,0.45)]">
          <View className="flex-1 justify-center px-5">
            <View className="max-h-[80%] rounded-3xl bg-white p-6">
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-2xl font-bold text-slate-800">
                  Packages
                </Text>

                <Pressable
                  onPress={closeActivePackagesPopup}
                  className="rounded-full p-4"
                >
                  <X size={18} color="black" />
                </Pressable>
              </View>

              {sessionLogCountLoading ? (
                <View className="min-h-[220px] items-center justify-center">
                  <ActivityIndicator size="small" />
                </View>
              ) : popupPackages.length === 0 ? (
                <View className="min-h-[220px] items-center justify-center">
                  <Text className="text-gray-500">No packages.</Text>
                </View>
              ) : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: 8,
                    paddingVertical: 8,
                  }}
                >
                  {popupPackages.map((item) => (
                    <ActivePackageCard
                      key={`${item.invoice_number}-${item.package_detail_id}`}
                      item={item}
                    />
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        </View>
      </Modal>
      <View
        style={{
          flexDirection: "row",
          width: "100%",
          paddingTop: insets.top + 8,
          paddingRight: insets.right + 8,
          paddingLeft: insets.left + 8,
          paddingBottom: 12,
        }}
        className="px-4"
      >
        <View className="flex-row items-center justify-between w-full">
          <View className="flex flex-col flex-1 min-w-0">
            <Text
              className="mt-3 mx-4 font-bold"
              style={{ fontSize: screenWidth < 360 ? 18 : 24 }}
            >
              Welcome Back,
            </Text>
            <Text className="mt-1 mx-4 font-medium" numberOfLines={1}>
              {profileLoading ? "..." : profileName}
            </Text>
          </View>

          <View className="flex-row items-center justify-end shrink-0 pr-2">
            {!isTrainer && (
              <CopilotStep
                text="Tekan di sini untuk melihat tutorial lagi."
                order={3}
                name="onboarding tutorial"
              >
                <WalkableView>
                  <HeaderIcon onPress={() => start()}>
                    <HelpCircle size={18} color="black" />
                  </HeaderIcon>
                </WalkableView>
              </CopilotStep>
            )}

            <CopilotStep
              text="Lihat notifikasi terbaru kamu di sini."
              order={4}
              name="notifications"
            >
              <WalkableView>
                <HeaderIcon
                  onPress={() => router.push("/notification/notification")}
                >
                  <Bell size={18} color="black" />
                </HeaderIcon>
              </WalkableView>
            </CopilotStep>

            <HeaderIcon onPress={() => router.push("/profile/profile")}>
              <Settings size={18} color="black" />
            </HeaderIcon>

            <HeaderIcon
              onPress={async () => {
                await logout();
                router.replace("/(auth)/sign-in");
              }}
            >
              <LogOut size={18} color="black" />
            </HeaderIcon>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        onLayout={(e) => {
          scrollHeight.current = e.nativeEvent.layout.height;
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View>
          <View className="px-4">
            <View className="relative z-10">
              <View style={{ height: HERO_H }} />

              <View className="absolute right-0 bottom-4 flex-row gap-2">
                <Pressable
                  onPress={() => setTermsOpen(true)}
                  className="flex-row items-center gap-2 rounded-xl border border-[#30B8C4] bg-[#E6FAFF] px-4 py-2"
                >
                  <FileText size={20} color="#0F6B7E" />
                  <Text className="text-base text-[#0F6B7E] font-semibold">
                    {"S&K"}
                  </Text>
                </Pressable>
                {!isTrainer && customerProfileId && (
                  <Pressable
                    onPress={() => setMemberQrOpen(true)}
                    className="flex-row items-center gap-2 rounded-xl border border-[#30B8C4] bg-[#E6FAFF] px-4 py-2"
                  >
                    <QrCode size={20} color="#0F6B7E" />
                    <Text className="text-base text-[#0F6B7E] font-semibold">
                      My QR
                    </Text>
                  </Pressable>
                )}
              </View>

              <View className="absolute -bottom-15 z-50">
                <View>
                  <CopilotStep
                    text="Tekan foto profil untuk melihat dan mengubah profil."
                    order={2}
                    name="profile-avatar"
                  >
                    <WalkableView>
                      <Pressable
                        onPress={() => router.push("/profile/profile")}
                      >
                        <View className="w-30 h-30 rounded-full bg-[#E6FAFF] border-[3px] border-[#30B8C4] items-center justify-center overflow-hidden">
                          {profileLoading ? (
                            <ActivityIndicator size="small" />
                          ) : profilePictureUrl && profilePictureUrl !== "" ? (
                            <Image
                              source={{
                                uri:
                                  process.env.EXPO_PUBLIC_ASSET_BASE_URL +
                                  profilePictureUrl,
                                cache: "reload",
                              }}
                              className="w-full h-full"
                              resizeMode="cover"
                            />
                          ) : (
                            <Text className="text-[#0F6B7E] text-2xl font-semibold">
                              {getInitials(profileName) || "?"}
                            </Text>
                          )}
                        </View>
                      </Pressable>
                    </WalkableView>
                  </CopilotStep>
                </View>
              </View>
            </View>
            <View className="-mx-4 px-4 pt-16 pb-6 bg-[#EEEEEE]">
              {/* {profileLoading ? (
                <View className="items-center justify-center py-10">
                  <Text className="text-gray-500 text-base">Loading profile...</Text>
                </View>
              ) : ( */}
              <>
                <InnerShadowOverlay height={25} />
                <View className="absolute right-4 top-4 z-40">
                  <View
                    className={`px-5 py-2 rounded-xl border shadow-sm ${roleTheme.container}`}
                  >
                    <Text className={`text-sm font-semibold ${roleTheme.text}`}>
                      {accountRole}
                    </Text>
                  </View>
                </View>

                {isTrainer ? (
                  <View>
                    {commissionProgressLoading ? (
                      <View className="py-8 items-center justify-center">
                        <ActivityIndicator size="small" />
                      </View>
                    ) : commissionProgress.length > 0 ? (
                      <CommisionProgressBar items={commissionProgress} />
                    ) : (
                      <View className="py-6 items-center justify-center">
                        <Text className="text-sm text-gray-500">
                          No commissions yet.
                        </Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <View>
                    <View>
                      <View
                        ref={activePackagesRef}
                        collapsable={false}
                        className="max-w-[640px]"
                      >
                        <CopilotStep
                          text="Pantau sesi aktif dan penggunaan paket kamu."
                          order={5}
                          name="active-packages"
                        >
                          <WalkableView>
                            {activePackagesTotalLoading || sessionLogCountLoading ? (
                              <View className="py-8 items-center justify-center">
                                <ActivityIndicator size="small" />
                              </View>
                            ) : (
                              <ActivePackagesSessionsCard
                                summary={{
                                  totalActive: activePackagesTotal,
                                  completedSessions,
                                  totalSessions,
                                }}
                                packages={packagesForActiveSessionsCard}
                                onPress={openActivePackagesPopup}
                              />
                            )}
                          </WalkableView>
                        </CopilotStep>
                      </View>
                      <WarningCard
                        reminders={purchaseReminders}
                        loading={purchaseRemindersLoading}
                      />
                    </View>
                  </View>
                )}
              </>
              {/* )} */}
            </View>
          </View>
        </View>

        <View
          className="pt-5 rounded-t-xl overflow-visible"
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setBottomSectionLayout((prev) =>
              prev?.width === width && prev?.height === height
                ? prev
                : { width, height },
            );
          }}
        >
          {/* <View className="flex flex-row justify-between">
            <Text className="text-2xl font-bold text-slate-800 mb-4 mx-5">
              Schedule Activities
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="p-5"
          >
            <View className="flex-col gap-4">
              <View className="flex-row">
                {topRow.map((item) => (
                  <TodayCard key={item.id} item={item} />
                ))}
              </View>
              <View className="flex-row">
                {bottomRow.map((item) => (
                  <TodayCard key={item.id} item={item} />
                ))}
              </View>
            </View>
          </ScrollView> */}

          {/* <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="px-5 py-5"
          >
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                width: 600, // make wider than screen so it scrolls
              }}
            >
              {todaysActivityData.map((item) => (
                <TodayCard key={item.id} item={item} />
              ))}
            </View>
          </ScrollView> */}

          {/* <ScrollView
            horizontal={true}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            className="overflow-hidden p-5"
          >
            {todaysActivityData.map((item) => (
              <TodayCard key={item.id} item={item} />
            ))}
          </ScrollView> */}

          {/* <View className="flex flex-row justify-between">
            <Text className="text-2xl font-bold text-slate-800 mb-4 mx-5">
              Promotions
            </Text>
            <Pressable className="bg-cyan-600 w-8 h-8 rounded-full mx-5 items-center justify-center">
              <ArrowRight size={20} color="white" />
            </Pressable>
          </View>
          <View className="flex flex-row flex-wrap justify-between mx-5">
            {promotionsData.map((item) => (
              <PromotionCard key={item.id} item={item} />
            ))}
          </View> */}
          <View className="flex flex-row justify-between">
            <Text className="text-2xl font-bold text-slate-800 mb-4 mx-5">
              Promotions
            </Text>
            {/* <Pressable className="bg-cyan-600 w-8 h-8 rounded-full mx-5 items-center justify-center">
              <ArrowRight size={20} color="white" />
            </Pressable> */}
          </View>

          {promotionsData.length === 0 ? (
            <EmptySection
              icon={Tag}
              title="No promotions right now"
              text="New deals will show up here."
            />
          ) : (
            <SnapCarousel>
              {promotionsData.map((item) => (
                <PromotionCard key={item.id} item={item} />
              ))}
            </SnapCarousel>
          )}

          <View className="flex flex-row justify-between">
            <Text className="text-2xl font-bold text-slate-800 mb-4 mx-5">
              Special Class & Event
            </Text>
            {/* <Pressable className="bg-cyan-600 w-8 h-8 rounded-full mx-5 items-center justify-center">
              <ArrowRight size={20} color="white" />
            </Pressable> */}
          </View>

          {specialClassData.length === 0 ? (
            <EmptySection
              icon={CalendarDays}
              title="No special classes or events yet"
              text="Check back soon for upcoming sessions."
            />
          ) : (
            <SnapCarousel>
              {specialClassData.map((item) => (
                <SpecialClassCard key={item.id} item={item} />
              ))}
            </SnapCarousel>
          )}

          <ScheduleImages
            images={scheduleImages}
            empty={
              <EmptySection
                icon={CalendarDays}
                title="No schedules yet"
                text="Class schedules will appear here."
              />
            }
          />

          <View className="flex flex-row justify-between">
            <Text className="text-2xl font-bold text-slate-800 mb-4 mx-5">
              Package List
            </Text>
            <Pressable
              onPress={() => {
                if (navigating.current) return;
                navigating.current = true;
                router.push("./packages/list-package");
              }}
              className="bg-cyan-600 w-8 h-8 rounded-full mx-5 items-center justify-center"
            >
              <ArrowRight size={20} color="white" />
            </Pressable>
          </View>

          {buyPackagesData.length === 0 ? (
            <EmptySection
              icon={Package}
              title="No packages available yet"
              text="Packages you can buy will appear here."
            />
          ) : (
            <SnapCarousel>
              {buyPackagesData.map((item) => (
                <PackageCard key={item.id} item={item} />
              ))}
            </SnapCarousel>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function EmptySection({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Tag;
  title: string;
  text: string;
}) {
  return (
    <View className="mx-5 mb-6 px-5 py-6 rounded-2xl border-2 border-dashed border-cyan-300 bg-[#E6FAFF] items-center justify-center">
      <View className="w-12 h-12 rounded-full bg-cyan-600 items-center justify-center mb-3">
        <Icon size={24} color="white" />
      </View>
      <Text className="text-base font-semibold text-slate-800 text-center">
        {title}
      </Text>
      <Text className="text-sm text-slate-600 text-center mt-1">{text}</Text>
    </View>
  );
}

function HeaderIcon({
  children,
  onPress,
}: {
  children: React.ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="w-10 h-10 mx-0.5 rounded-xl items-center justify-center bg-white shadow-sm"
    >
      {children}
    </Pressable>
  );
}
