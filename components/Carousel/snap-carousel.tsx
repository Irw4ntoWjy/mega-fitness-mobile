import { Children, ReactNode, useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";

// Horizontal card carousel with snapping + dot indicator. Children must use the
// home card size: w-[44vw] max-w-[240px] mr-5.
export default function SnapCarousel({ children }: { children: ReactNode }) {
  const count = Children.count(children);
  const [activeIndex, setActiveIndex] = useState(0);
  const { width } = useWindowDimensions();
  const snapInterval = Math.min(width * 0.44, 240) + 20;

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="pt-5"
        // Left gutter here; the last card's mr-5 is the right gutter.
        contentContainerStyle={{ paddingLeft: 20, alignItems: "stretch" }}
        // Offsets + snapToEnd so the final (partial) position is a snap
        // point too; snapToInterval alone bounced back before the end.
        snapToOffsets={Array.from({ length: count }, (_, i) => i * snapInterval)}
        snapToEnd
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } =
            e.nativeEvent;
          // ~2 cards are visible, so the scroll ends before the last card
          // reaches the left edge; treat "scrolled to the end" as the last.
          const atEnd =
            contentOffset.x + layoutMeasurement.width >= contentSize.width - 1;
          const i = atEnd
            ? count - 1
            : Math.round(contentOffset.x / snapInterval);
          setActiveIndex(Math.min(Math.max(i, 0), count - 1));
        }}
      >
        {children}
      </ScrollView>
      {count > 1 ? (
        <View className="flex-row justify-center gap-1.5 mb-5">
          {Array.from({ length: count }, (_, i) => (
            <View
              key={i}
              className={`h-2 rounded-full ${
                i === activeIndex ? "w-5 bg-cyan-600" : "w-2 bg-slate-300"
              }`}
            />
          ))}
        </View>
      ) : null}
    </>
  );
}
