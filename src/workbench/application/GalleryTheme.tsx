import {
  cleanup, createAnimatedValue, Overlay, signal, Text, View,
  type JSX, type MouseEvent, type Point, type Signal, type ViewRef,
} from "nsh";
import { Button } from "nsh/base";
import { createContext, typography, useI18n, useTheme, type ThemePreset } from "maomi-ui";
import { canMountShader } from "maomi-ui-shader";
import { useThemeSession, type LiveTheme } from "../../../apps/theme-studio/theme-session";
import { ThemeStudio } from "../../../apps/theme-studio/theme-studio";
import { GlassLens } from "../../../cases/glass-lens";
import { ProjectTheme, type Lens } from "../../../cases/project-theme";
import { gradient } from "../../../cases/theme-project";
import type { createAppStore } from "../stores/appStore";

interface GalleryState extends LiveTheme {
  designer: Signal<"closed" | "hover" | "open">;
}

export const useGalleryTheme = createContext<GalleryState | undefined>(undefined);
const lens: Lens = value => <GlassLens value={value} />;

// The first theme provider owns NSH's native palette for every window. Keep it
// and the history mounted while the gallery replaces individual examples.
export function GalleryTheme(props: { store: ReturnType<typeof createAppStore>; preview?: ThemePreset; children?: JSX.Element }) {
  const { environment, setAppearance, setMotion } = props.store;
  const session = useThemeSession(props.preview);
  const live: GalleryState = {
    session, setAppearance, designer: signal(props.preview ? "open" : "closed"),
    reduced: () => environment().motion === "reduced",
    setReduced: value => setMotion(value ? "reduced" : "normal"),
  };
  return (
    <useGalleryTheme.Provider value={live}>
      <ProjectTheme project={session.project()} mode={environment().appearance} reduced={live.reduced()}
        renderLens={canMountShader() ? lens : undefined}>
        {props.children}
      </ProjectTheme>
    </useGalleryTheme.Provider>
  );
}

export function GalleryThemeMenu(props: { compact: boolean }) {
  const live = useGalleryTheme()!;
  const theme = useTheme();
  const i18n = useI18n();
  const title = () => i18n.locale().startsWith("zh") ? "主题设计器" : "Theme studio";
  const state = live.designer;
  const open = () => state() !== "closed";
  let anchor: ViewRef | undefined;
  let menuOpen = false;
  let dismissed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => clearTimeout(timer);
  function close() {
    cancel();
    menuOpen = false;
    state.set("closed");
  }
  cleanup(close);
  function enter() {
    cancel();
    if (!open() && !dismissed) timer = setTimeout(() => state.set("hover"), 120);
  }
  function toggle() {
    cancel();
    // A click keeps the editor handy when the pointer leaves. A second click
    // must not reopen it from the hover event that follows a touch or press.
    dismissed = state() === "open";
    if (dismissed) close();
    else state.set("open");
  }
  function leave(event: MouseEvent) {
    cancel();
    if (!menuOpen && !event.pressedButton && state() === "hover") timer = setTimeout(() => {
      if (state() === "hover" && !live.session.files.busy()) close();
    }, 350);
  }
  // An unanchored overlay stays in the main window on macOS so text fields
  // receive keyboard input. Exclude the trigger from outside dismissal here.
  async function outside({ pagePosition: p }: { pagePosition: Point }) {
    const rect = await anchor?.measure();
    if (rect) {
      const { x, y } = rect.pagePosition;
      if (p.x >= x && p.x <= x + rect.bounds.size.width && p.y >= y && p.y <= y + rect.bounds.size.height) return;
    }
    close();
  }
  function Panel() {
    const animate = theme.motion === "normal" && theme.transitions.preset !== "none";
    const progress = createAnimatedValue(animate ? 0 : 1);
    const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] });
    if (animate) void progress.timing(1, { duration: 140, easing: "easeOut" });
    return (
      <Overlay testID="gallery-theme-panel"
        onMouseEnter={cancel} onMouseLeave={leave} onPressOutside={outside} onCancel={close}
        style={{ position: "absolute", right: props.compact ? 9 : 14, top: 42, borderRadius: 14,
          opacity: progress, transform: [{ translateY }], backgroundColor: theme.tokens.base, borderWidth: 1,
          borderColor: theme.tokens.border, boxShadow: "0 8px 28px #091a3630" }}>
        <ThemeStudio live={live} onClose={close} onMenuChange={open => { cancel(); menuOpen = open; }} />
      </Overlay>
    );
  }
  const trigger = (
    <Button testID="gallery-theme-trigger" class="focus-visible:outline-2! focus-visible:outline-ring!"
      accessibilityLabel={title()} expanded={open()} selected={open()}
      ref={node => { anchor = node; }}
      onPress={toggle} onMouseEnter={enter} onMouseLeave={e => { dismissed = false; leave(e); }}
      style={{ flexDirection: "row", alignItems: "center", height: 30, gap: 7, paddingHorizontal: 8,
        borderRadius: 8, borderWidth: 1, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base }}
      hoverStyle={{ backgroundColor: theme.tokens.selected }} selectedStyle={{ borderColor: theme.tokens.accent }}>
      <View style={{ width: 18, height: 18, borderRadius: 6, justifyContent: "center", alignItems: "center",
        backgroundColor: theme.tokens.accent,
        backgroundImage: theme.appearance !== "highContrast" ? gradient(live.session.project().design) : undefined }}>
        <View testID="gallery-swatch" style={{ width: 10, height: 10, borderRadius: 5,
          backgroundColor: theme.tokens.accent, borderWidth: 1.5, borderColor: theme.tokens.accentText }} />
      </View>
      <If when={!props.compact}>
        <Text style={{ ...typography.body, fontWeight: "600", color: theme.tokens.text }}>{title()}</Text>
        <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{open() ? "▴" : "▾"}</Text>
      </If>
    </Button>
  );
  return (
    <View desktop={{ windowDrag: false }}>
      {trigger}
      <If when={open()}><Panel /></If>
    </View>
  );
}
