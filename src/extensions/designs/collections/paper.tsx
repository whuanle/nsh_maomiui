import { Text } from "nsh";
import type { DesignPreset } from "../design";

export const paper: DesignPreset = {
  accent: "#aa3d24", surface: "#f4e8d6", tile: "#fffaf1", ink: "#542a23", radius: 2, segments: 1, reaction: "bounce", loader: "morph", buttonColor: "volcano",
  components: {
    Slider: { rangeClass: "bg-[#aa3d24]", thumbClass: "rounded-none border-[#aa3d24] bg-[#fffaf1]", indicatorClass: "bg-[#dabca9]" },
    Button: { class: "rounded-none border-[#76321e] bg-[#fffaf1] shadow-none", labelClass: "font-bold text-[#76321e]" },
  },
  reactionIcon: (kind, selected) => (
    <Text style={{ color: "#aa3d24", fontSize: 17 }}>
      {kind === "like" ? selected ? "♥" : "♡" : selected ? "★" : "☆"}
    </Text>
  ),
};
