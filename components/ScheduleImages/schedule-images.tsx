import { ScheduleImage } from "@/app/api/schedule-image";
import ImageZoomModal from "@/components/ImageZoomModal/image-zoom-modal";
import SnapCarousel from "@/components/Carousel/snap-carousel";
import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

// API returns "/path" (needs the asset base URL); dummy is a resolved local uri.
export const toUri = (path: string) =>
  path.startsWith("/")
    ? `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${path}`
    : path;

// ponytail: dummy data until the UI is approved; swap for
// getScheduleImageList() (res.data.data) from @/app/api/schedule-image.
// react-native-web has no Image.resolveAssetSource; there require() already
// yields a uri string (or { uri }).
const dummyAsset = require("@/assets/png/dummy-class-schedule.jpeg");
const DUMMY_URI: string =
  typeof Image.resolveAssetSource === "function"
    ? Image.resolveAssetSource(dummyAsset).uri
    : typeof dummyAsset === "string"
      ? dummyAsset
      : dummyAsset.uri;
export const DUMMY_SCHEDULE_IMAGES: ScheduleImage[] = [
  "Monday",
  "Selasa • Royal Caribbean Theme",
  "Class Schedule Dec 7-13 • Wednesday — Active Pilates, Active Flow, Campfire & Super Kids",
  null,
  "Jumat",
].map((caption, i) => ({
  schedule_image_id: `dummy-${i}`,
  cover_image: DUMMY_URI,
  caption,
}));

// Admin uploads at 4:5; other ratios get cropped by the fixed card.
export function ScheduleImageCard({
  img,
  onPress,
  className = "w-[44vw] max-w-[240px] mr-5",
}: {
  img: ScheduleImage;
  onPress: () => void;
  // Width + spacing; default matches the home carousel cards.
  className?: string;
}) {
  return (
    <Pressable onPress={onPress} className={`mb-4 ${className}`}>
      {/* grow (not flex-1, whose 0 basis collapses the card): the row
          stretches every card to the tallest one. */}
      <View className="grow bg-white rounded-2xl shadow-md overflow-hidden">
        <Image
          source={{ uri: toUri(img.cover_image), cache: "reload" }}
          style={{ width: "100%", aspectRatio: 4 / 5 }}
          resizeMode="cover"
        />
        <View className="px-4 py-3">
          <Text
            className="text-base font-semibold text-slate-800"
            numberOfLines={2}
          >
            {img.caption ?? ""}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ScheduleImages() {
  const images = DUMMY_SCHEDULE_IMAGES;
  const [zoomUri, setZoomUri] = useState<string | null>(null);
  const navigating = useRef(false);

  return (
    <>
      {/* Header matches the Package List section below it. */}
      <View className="flex flex-row justify-between">
        <Text className="text-2xl font-bold text-slate-800 mb-4 mx-5">
          Schedule List
        </Text>
        <Pressable
          onPress={() => {
            if (navigating.current) return;
            navigating.current = true;
            router.push("/schedules/list-schedule");
            setTimeout(() => (navigating.current = false), 1000);
          }}
          className="bg-cyan-600 w-8 h-8 rounded-full mx-5 items-center justify-center"
        >
          <ArrowRight size={20} color="white" />
        </Pressable>
      </View>
      <SnapCarousel>
        {images.map((img) => (
          <ScheduleImageCard
            key={img.schedule_image_id}
            img={img}
            onPress={() => setZoomUri(toUri(img.cover_image))}
          />
        ))}
      </SnapCarousel>
      <ImageZoomModal uri={zoomUri} onClose={() => setZoomUri(null)} />
    </>
  );
}
