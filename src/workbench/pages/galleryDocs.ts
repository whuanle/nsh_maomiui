import { plotPages, type BasicPage, type PlotPage, type ShowcaseGroup } from "./showcaseCatalog";

type Group = ShowcaseGroup["id"];

// Paths on the documentation site are case-sensitive. A composite example
// can link to a guide, with a more specific page for each of its demos.
const pages: Record<Exclude<Group, BasicPage | PlotPage>, string> = {
  basics: "overview", buttons: "Button", form: "Form", files: "FileUpload", input: "ToggleGroup", dates: "DatePicker",
  dialogDemo: "Dialog", navigation: "Tabs", interaction: "Link", commands: "Command", overlays: "overlay-manager",
  router: "RouterView", bottom: "BottomNavigation", media: "Image", svg: "Svg", video: "Video",
  environment: "context", layout: "SplitView", orders: "DataTable", adaptive: "adaptive-layout", grid: "data-grid",
  actions: "commands-focus", tasks: "async-tasks", touch: "mobile-interactions", platform: "desktop",
  editing: "Editor", editorStudio: "Editor", plot: "Plot", plotStudio: "Plot", marks: "Plot", explorer: "Plot",
  chatStudio: "ai-chat", browser: "extensions", browserShell: "extensions", terminalStudio: "extensions", desktopStudio: "desktop",
  floating: "window-manager", native: "window-host", themeStudio: "theme-presets", kits: "component-styles",
  motion: "motion", widgets: "design-system", glass: "theme-presets", glassStudio: "theme-presets",
  experimental: "ColorPicker", lab: "extensions", shader: "extensions", desktopPalette: "desktop",
};

const demos: Partial<Record<Group, Record<string, string>>> = {
  CoreMotionView: { CoreMotionView: "MotionView" },
  SystemDialog: { SystemDialog: "platform-services" },
  basics: { Avatar: "Avatar", Checkbox: "Checkbox", Dialog: "Dialog" },
  buttons: { Tailwind: "tailwind" },
  input: { TextArea: "TextArea", OtpInput: "OtpInput", Slider: "Slider" },
  dates: { TimeField: "TimeField", Calendar: "Calendar" },
  navigation: { Accordion: "Accordion" },
  interaction: { Collapsible: "Collapsible", HoverCard: "HoverCard" },
  media: { AvatarGroup: "AvatarGroup", Scroll: "Scroll" },
  editing: { TextView: "TextView", DiffView: "DiffView" },
  platform: { Canvas: "Canvas" },
  touch: { Draggable: "drag-drop" },
  lab: { ColorPicker: "ColorPicker" },
  explorer: { DataTable: "DataTable" },
  plotStudio: { DataTable: "DataTable", Sales: "DataTable" },
  desktopStudio: {
    Transfers: "async-tasks", DesktopWorkspace: "commands-focus", Connections: "platform-services",
    skeleton: "Skeleton", otp: "OtpInput", slider: "Slider", tabs: "Tabs", accordion: "Accordion",
    scroll: "Scroll", avatars: "AvatarGroup", upload: "FileUpload", calendar: "Calendar",
  },
};

export function galleryDocUrl(group: Group, name: string, locale: string) {
  const language = locale.startsWith("zh") ? "zh" : "en";
  // These two design guides are published directly in the repository.
  if (language === "zh" && (group === "widgets" || group === "glass" || group === "glassStudio")) {
    return "https://github.com/whuanle/nsh_maomiui/blob/main/docs/" + (group === "widgets" ? "widgets.md" : "glass.md");
  }
  const page = demos[group]?.[name] ?? (plotPages.some(([id]) => id === group) ? "Plot"
    : group in pages ? pages[group as keyof typeof pages] : group);
  const section = group === "terminalStudio" ? (language === "zh" ? "#在窗口中显示终端日志" : "#show-a-terminal-log-in-a-window") : "";
  return new URL("https://docs.whuanle.cn/" + language + "/nsh__maomiui/" + page + section).href;
}
