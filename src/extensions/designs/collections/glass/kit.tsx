import type { DesignKit } from "maomi-ui";
import { GlassSurface } from "./surface";

export const liquidGlass: DesignKit = {
  name: "liquid-glass",
  components: {
    Button: props => props.disabled || props.loading || props.appearance === "danger" || props.color === "danger"
      ? {} : { class: "rounded-full" },
    // Native confirmation buttons live outside the content template. Preserve their backdrop.
    Dialog: props => ({ class: props.onConfirm ? "rounded-3xl" : "rounded-3xl bg-transparent border-transparent p-2" }),
  },
  templates: {
    Dialog: (props, content) => (
      <GlassSurface material="liquid" fillOpacity={0.88} style={{ padding: 20, gap: 12 }}
        testID={props.testID ? props.testID + "-glass" : undefined}>
        {content()}
      </GlassSurface>
    ),
  },
};
