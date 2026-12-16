import { Dumbbell } from "lucide-react-native";
import { View } from "react-native";

// Placeholder for a missing cover image; size comes from className.
export default function NoImage({ className = "" }: { className?: string }) {
  return (
    <View className={`items-center justify-center bg-[#E6FAFF] ${className}`}>
      <View className="h-12 w-12 items-center justify-center rounded-full bg-[#CFF3FA]">
        <Dumbbell size={24} color="#30B8C4" />
      </View>
    </View>
  );
}
