import { getScheduleImageList } from "@/app/api/schedule-image";
import ImageZoomModal from "@/components/ImageZoomModal/image-zoom-modal";
import {
  ScheduleImageCard,
  toUri,
} from "@/components/ScheduleImages/schedule-images";
import { BackgroundGlow } from "@/components/Theme/background";
import { ScheduleImage } from "@/type/schedule-image";
import { router } from "expo-router";
import { ChevronLeft, Search } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

// Full schedule list (search by caption only), opened from the home section.
export default function ListSchedules() {
  const [images, setImages] = useState<ScheduleImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [zoomUri, setZoomUri] = useState<string | null>(null);

  const fetchScheduleImages = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getScheduleImageList({ q: "", page: 1, limit: -1 });
      if (res.success && res.data) setImages(res.data.data ?? []);
    } catch (error) {
      console.log("Error fetching schedule images:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScheduleImages();
  }, [fetchScheduleImages]);

  // pull-to-refresh
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchScheduleImages();
    setRefreshing(false);
  }, [fetchScheduleImages]);

  const query = searchQuery.trim().toLowerCase();
  const visible = query
    ? images.filter((img) => img.caption?.toLowerCase().includes(query))
    : images;

  return (
    <View style={{ flex: 1 }}>
      <BackgroundGlow />
      <View className="mt-20 h-14 px-4 justify-center">
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 items-center justify-center"
        >
          <ChevronLeft size={22} color="#000" />
        </Pressable>
      </View>

      <View className="px-6">
        <View className="flex-row items-center bg-white rounded-full px-4 py-3 shadow">
          <Search size={18} color="#6b7280" />
          <TextInput
            placeholder="Search schedule ..."
            placeholderTextColor="#9ca3af"
            className="ml-2 flex-1 text-base text-gray-700"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(img) => img.schedule_image_id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: "space-between" }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 120,
        }}
        renderItem={({ item }) => (
          <ScheduleImageCard
            img={item}
            className="w-[48%]"
            onPress={() =>
              setZoomUri(item.cover_image && toUri(item.cover_image))
            }
          />
        )}
        ListEmptyComponent={
          <Text className="mt-10 text-center text-gray-500">
            {loading ? "Loading..." : "No schedules found."}
          </Text>
        }
      />

      <ImageZoomModal uri={zoomUri} onClose={() => setZoomUri(null)} />
    </View>
  );
}
