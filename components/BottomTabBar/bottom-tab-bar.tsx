import { useAuth } from "@/hooks/useAuth";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import {
  BookText,
  Clock3,
  House,
  NotebookPenIcon,
  NotepadText,
  ScanQrCode,
  Wallet,
} from "lucide-react-native";
import React from "react";
import {
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { CopilotStep, walkthroughable } from "react-native-copilot";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const WalkableView = walkthroughable(View);

const BottomTabBar = ({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  // Shrink tabs on narrow phones so the 5-tab bar always fits the screen.
  const tabWidth = Math.max(54, Math.min(70, Math.floor((screenWidth - 40) / 5)));
  const barPadding = 12;
  const { auth } = useAuth();
  const isTrainer = auth?.accountDetail?.account_role === "Trainer";

  const getIcon = (routeName: string, isFocused: boolean) => {
    const color = isFocused ? "#ffff" : "#797496";
    let size = 25;

    switch (routeName) {
      case "classes":
        return <ScanQrCode color="#ffff" size={40} />;
      case "history":
        return <Clock3 color={color} size={size} />;
      case "transaction":
        return isTrainer ? (
          <NotepadText color={color} size={size} />
        ) : (
          <Wallet color={color} size={size} />
        );
      case "bookings":
        return isTrainer ? (
          <NotebookPenIcon color={color} size={size} />
        ) : (
          <BookText color={color} size={size} />
        );
      default:
        return <House color={color} size={size} />;
    }
  };

  const getDisplayLabel = (routeName: string) => {
    if (routeName === "index") return "Home";
    if (routeName === "history") return "Schedule";

    if (isTrainer) {
      if (routeName === "transaction") return "Journal";
      if (routeName === "bookings") return "Assessment";
    }

    return routeName.charAt(0).toUpperCase() + routeName.slice(1);
  };

  return (
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: "row",
        paddingVertical: 4,
        paddingBottom: insets.bottom + 10,
        justifyContent: "center",
        backgroundColor: "transparent",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "center",
          backgroundColor: "#26213B",
          borderRadius: 24,
          alignItems: "center",
          height: 56,
          paddingHorizontal: barPadding,
        }}
      >
        <View
          style={{
            position: "absolute",
            top: -7,
            left: barPadding + tabWidth * 2.5 - 35,
            width: 70,
            height: 70,
            borderRadius: 35,
            backgroundColor: "#0891B2",
          }}
        />
        {state.routes.map((route, index) => {
          const stepMap: Record<string, { order: number; text: string }> = {
            index: {
              order: 1,
              text: "Ini halaman Beranda.\nLihat paket aktif dan sisa sesi kamu, promo terbaru, kelas spesial, dan semua paket yang tersedia.",
            },
            history: {
              order: 6,
              text: "Ini halaman Jadwal.\nLihat jadwal kelas, serta riwayat sesi yang sudah kamu ikuti dan jurnal latihanmu.",
            },
            transaction: {
              order: 7,
              text: "Ini halaman Transaksi.\nSemua pembelian kamu ada di sini. Kamu bisa filter berdasarkan status.",
            },
            bookings: {
              order: 8,
              text: "Ini halaman Booking.\nLihat booking yang akan datang, selesai, atau dibatalkan. Kamu juga bisa membuat booking baru di sini.",
            },
            classes: {
              order: 9,
              text: "Ini halaman Kelas.\nBuka QR code kamu untuk check-in saat tiba di gym.",
            },
          };

          const step = stepMap[route.name];

          const { options } = descriptors[route.key];
          const labelOption =
            options.tabBarLabel ?? options.title ?? route.name;

          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          let label: React.ReactNode;
          if (typeof labelOption === "function") {
            label = labelOption({
              focused: isFocused,
              color: isFocused ? "#ffff" : "#a0aec0",
              position: "below-icon",
              children: route.name,
            });
          } else {
            let displayLabel =
              typeof labelOption === "string"
                ? getDisplayLabel(labelOption)
                : getDisplayLabel(route.name);

            label = (
              <Text
                style={{
                  color: isFocused ? "#ffff" : "#a0aec0",
                  textAlign: "center",
                  fontSize: 10,
                }}
              >
                {displayLabel}
              </Text>
            );
          }

          const tabHeight: number | undefined = undefined;
          const tabBorderRadius = 0;
          const tabPaddingVertical = 8;

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              style={{
                width: tabWidth,
                justifyContent: "center",
                alignItems: "center",
                paddingVertical: 8,
              }}
            >
              <View style={{ alignItems: "center" }}>
                {step ? (
                  <CopilotStep
                    text={step.text}
                    order={step.order}
                    name={`tab-${route.name}`}
                  >
                    <WalkableView>
                      {getIcon(route.name, isFocused)}
                    </WalkableView>
                  </CopilotStep>
                ) : (
                  getIcon(route.name, isFocused)
                )}

                {route.name !== "classes" && label}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default BottomTabBar;
