import type { DesignKit } from "maomi-ui";
import { useGlassMaterial } from "./material";
import { GlassSurface } from "./surface";

// Keep text and focus rings opaque. Use palette colours so a nested light or
// dark scope does not have to follow the system window's appearance.
const field = "rounded-xl bg-card/85 hover:bg-card focus:bg-card";
const popup = "rounded-2xl bg-card/95";

export const liquidGlass: DesignKit = {
  name: "liquid-glass",
  components: {
    Button: props => props.disabled || props.loading || props.appearance === "danger" || props.color === "danger"
      ? {} : { class: !props.selected && props.appearance === "secondary" && !props.variant
        ? "rounded-full bg-card/80 hover:bg-card active:bg-secondary" : "rounded-full" },
    TextField: props => props.invalid || props.disabled || props.variant || props.color ? {} : { class: field },
    NumberInput: p => p.invalid || p.disabled || p.variant || p.color ? {} : { class: "rounded-xl" },
    Combobox: p => p.invalid || p.disabled ? {} : { class: "rounded-xl" },
    SearchBox: { class: "rounded-full" },
    Slider: { trackClass: "rounded-full", rangeClass: "rounded-full", thumbClass: "rounded-full" },
    TextArea: props => props.invalid || props.disabled || props.variant || props.color ? {} : { class: field },
    Toolbar: { class: "rounded-2xl", itemClass: "rounded-full hover:bg-secondary" },
    Tabs: { class: "rounded-2xl", indicatorClass: "rounded-full" },
    ToggleGroup: { itemClass: "rounded-full" },
    OtpInput: { cellClass: "rounded-xl" },
    Select: { class: "rounded-xl" }, Menu: { class: popup, itemClass: "rounded-lg" },
    Sheet: { class: "rounded-3xl bg-card/95" }, Popover: { class: popup },
    ContextMenu: { class: popup, itemClass: "rounded-lg" },
    HoverCard: { class: popup },
    Command: { class: "rounded-2xl", itemClass: "rounded-lg", searchBarClass: "rounded-xl" },
    BottomNavigation: { class: "rounded-2xl", indicatorClass: "rounded-full" },
    BottomSheet: { class: "rounded-t-3xl" }, ActionSheet: { class: "rounded-2xl" },
    Accordion: { class: "rounded-xl" },
    TimeField: { class: "rounded-xl" }, Calendar: { class: "rounded-2xl" },
    DatePicker: { class: "rounded-xl" },
    Progress: { trackClass: "rounded-full", indicatorClass: "rounded-full" },
    Tree: { itemClass: "rounded-lg" }, Table: { class: "rounded-xl" },
    DataGrid: { class: "rounded-xl" }, DataTable: { class: "rounded-xl" },
    List: { class: "rounded-xl" }, Skeleton: { class: "rounded-lg" },
    FileUpload: { dropClass: "rounded-2xl", itemClass: "rounded-lg" },
    DropZone: { class: "rounded-xl", overClass: "border-ring" },
    SplitView: { handleThumbClass: "rounded-full" },
    ResizablePanelGroup: { handleThumbClass: "rounded-full" },
    // Only outer corners. Never draw a filter over text, plots or a native view.
    Editor: { class: "rounded-xl" }, RichEditor: { class: "rounded-xl" }, DiffView: { class: "rounded-xl" },
    Plot: { class: "rounded-xl" }, Video: { class: "rounded-xl" },
    Terminal: { class: "rounded-xl" }, WebView: { class: "rounded-xl" },
    "custom:chat.Panel": { class: "rounded-xl", toolbarClass: "rounded-xl bg-card/95" },
    "custom:plot.Metric": { class: "rounded-xl" },
    Toast: { class: "rounded-2xl" },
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
