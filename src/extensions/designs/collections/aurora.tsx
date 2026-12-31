import { Text } from "nsh";
import { LikeButton } from "../actions";
import type { DesignPreset } from "../design";

export const aurora: DesignPreset = {
  accent: "#95fcd1", surface: "#101f28", tile: "#192f38", ink: "#e3fff6", radius: 20, reaction: "burst", loader: "orbit",
  components: {
    Button: { class: "bg-[#203c40] rounded-full border-[#375357]", labelClass: "text-[#d4ffed]" },
    Slider: { rangeClass: "bg-[#95fcd1]", thumbClass: "border-[#95fcd1] bg-[#101f28]", indicatorClass: "bg-[#375357]" },
    ...LikeButton.styles(p => p.liked ? { class: "border-[#95fcd1]" } : {}),
  },
  reactionIcon: (kind, selected) => (
    <Text style={{ color: "#95fcd1", fontSize: 18 }}>
      {kind === "like" ? selected ? "♥" : "♡" : selected ? "✦" : "✧"}
    </Text>
  ),
};
