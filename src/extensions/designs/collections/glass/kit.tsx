import type { DesignKit } from "maomi-ui";
import { useGlassMaterial } from "./material";
import { GlassSurface } from "./surface";

export const liquidGlass: DesignKit = {
  name: "liquid-glass",
  components: {
    Button: props => props.disabled || props.loading || props.appearance === "danger" || props.color === "danger"
      ? {} : { class: "rounded-full" },
    TextField: props => props.invalid ? {} : { class: "rounded-xl" },
    TextArea: props => props.invalid ? {} : { class: "rounded-xl" },
    Toolbar: { class: "rounded-2xl" }, Tabs: { class: "rounded-2xl" },
    Select: { class: "rounded-xl" }, Menu: { class: "rounded-xl" },
    Sheet: { class: "rounded-3xl" }, Popover: { class: "rounded-2xl" },
    Tooltip: { class: "rounded-xl" }, Message: { class: "rounded-2xl" },
    Notify: { class: "rounded-2xl" }, Badge: { class: "rounded-full" },
    WindowTitleBar: { titleClass: "font-semibold" },
    // Native confirmation buttons live outside the content template. Preserve their backdrop.
    Dialog: props => ({ class: props.onConfirm ? "rounded-3xl" : "rounded-3xl bg-transparent border-transparent p-2" }),
  },
  templates: {
    Dialog: (props, content) => {
      const material = useGlassMaterial();
      return (
        <GlassSurface material={material()?.material ?? "liquid"} fillOpacity={material()?.fillOpacity ?? 0.88} style={{ padding: 20, gap: 12 }}
          testID={props.testID ? props.testID + "-glass" : undefined}>
          {content()}
        </GlassSurface>
      );
    },
  },
};
