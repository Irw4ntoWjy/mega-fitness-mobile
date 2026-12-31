import ImageZoomModal from "@/components/ImageZoomModal/image-zoom-modal";
import SnapCarousel from "@/components/Carousel/snap-carousel";
import NoImage from "@/components/NoImage/no-image";
import { ScheduleImage } from "@/type/schedule-image";
import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { ReactNode, useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

// API returns "/path", which needs the asset base URL.
export const toUri = (path: string) =>
  path.startsWith("/")
    ? `${process.env.EXPO_PUBLIC_ASSET_BASE_URL}${path}`
    : path;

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
    <Pressable
      onPress={onPress}
      disabled={!img.cover_image}
      className={`mb-4 ${className}`}
    >
      {/* grow (not flex-1, whose 0 basis collapses the card): the row
          stretches every card to the tallest one. */}
      <View className="grow bg-white rounded-2xl shadow-md overflow-hidden">
        <View style={{ width: "100%", aspectRatio: 4 / 5 }}>
          {img.cover_image ? (
            <Image
              source={{ uri: toUri(img.cover_image), cache: "reload" }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <NoImage className="w-full h-full" />
          )}
        </View>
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

export default function ScheduleImages({
  images,
  empty,
}: {
  images: ScheduleImage[];
  // Shown instead of the carousel when there are no images.
  empty: ReactNode;
}) {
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
      {images.length === 0 ? (
        empty
      ) : (
        <SnapCarousel>
          {images.map((img) => (
            <ScheduleImageCard
              key={img.schedule_image_id}
              img={img}
              onPress={() =>
                setZoomUri(img.cover_image && toUri(img.cover_image))
              }
            />
          ))}
        </SnapCarousel>
      )}
      <ImageZoomModal uri={zoomUri} onClose={() => setZoomUri(null)} />
    </>
  );
}
