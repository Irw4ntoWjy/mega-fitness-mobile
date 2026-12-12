import { Maximize2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable } from "react-native";
import ImageZoomModal from "./image-zoom-modal";

// Corner button on a card cover: opens the zoom viewer without triggering the
// card's own onPress (a nested Pressable claims the touch).
export default function ZoomButton({ uri }: { uri: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={{
          position: "absolute",
          right: 8,
          bottom: 8,
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: "rgba(0,0,0,0.45)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Maximize2 size={16} color="#fff" />
      </Pressable>
      <ImageZoomModal uri={open ? uri : null} onClose={() => setOpen(false)} />
    </>
  );
}
