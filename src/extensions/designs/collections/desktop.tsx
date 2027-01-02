import { computed, signal, Text, token, View, type JSX } from "nsh";
import { Button, defineStyledComponent, TextField, useI18n, type DesignKit, type TailwindProps } from "maomi-ui";

export const desktopTools: DesignKit = {
  name: "desktop-tools",
  components: {
    Button: { class: "rounded-md shadow-none" },
    TextField: { class: "rounded-md" },
    Dialog: { class: "rounded-xl" },
  },
};

export interface ToolItem<Key extends string = string> {
  key: Key;
  label: string;
  keywords?: readonly string[];
  icon?: () => JSX.Element;
  disabled?: boolean;
}

export interface ToolLauncherProps<Key extends string = string> extends TailwindProps {
  items: readonly ToolItem<Key>[];
  selected?: Key;
  onLaunch: (key: Key) => void;
  placeholder?: string;
  emptyLabel?: string;
  testID?: string;
}

/** Only emits an application-defined key. The host decides what opening a tool means. */
export function ToolLauncher<Key extends string>(props: ToolLauncherProps<Key>) {
  const i18n = useI18n();
  const query = signal("");
  const zh = () => i18n.locale().startsWith("zh");
  const search = () => props.placeholder ?? (zh() ? "搜索工具" : "Search tools");
  const id = (part: string) => props.testID ? props.testID + "-" + part : undefined;
  const results = computed(() => {
    const q = query().trim().toLowerCase();
    return props.items.filter(item => !q || [item.label, ...(item.keywords ?? [])].some(s => s.toLowerCase().includes(q)));
  });
  return (
    <LauncherPanel class={props.class} classList={props.classList} testID={props.testID}>
      <TextField type="search" accessibilityLabel={search()} placeholder={search()} testID={id("search")}
        value={query()} onChange={query.set} onSubmit={() => {
          const first = results().find(item => !item.disabled);
          if (first) props.onLaunch(first.key);
        }} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Each of={results()} key={(item: ToolItem<Key>) => item.key}>{item => (
          <Button label={item().label} testID={id("item-" + item().key)} iconStart={item().icon?.()}
            selected={item().key === props.selected} disabled={item().disabled}
            appearance={item().key === props.selected ? "primary" : "secondary"}
            onPress={() => props.onLaunch(item().key)} />
        )}</Each>
        <If when={results().length === 0}>
          <Text role="status" style={{ color: token("muted-foreground") }}>
            {props.emptyLabel ?? (zh() ? "未找到匹配的工具" : "No matching tools")}
          </Text>
        </If>
      </View>
    </LauncherPanel>
  );
}

const LauncherPanel = /* @__PURE__ */ defineStyledComponent<TailwindProps & { children?: JSX.Element; testID?: string }>(
  "designs.desktop.ToolLauncher", [], props => (
    <View class={props.class} classList={props.classList} testID={props.testID} style={{ gap: 12 }}>
      {props.children}
    </View>
  ));

export { createTransferQueue, useTransferQueue, type TransferEntry, type TransferStatus,
  type TransferWork, type TransferRequest, type TransferQueueOptions } from "./desktop/transfer";
export { AsyncActionButton, TransferItem, DesktopGauge, useDesktopMotionActive, type DesktopGaugeProps, type AsyncActionButtonProps, type AsyncActionStatus,
  type TransferItemProps } from "./desktop/actions";
export { createDesktopConnection, useDesktopConnection, type DesktopConnectionOptions, type DesktopSource, type DesktopLink, type DesktopMessage,
  type DesktopSample } from "./desktop/channel";
export { DesktopConnectionPanel, type DesktopConnectionPanelProps } from "./desktop/connection";

// Compact controls and animated indicators for desktop surfaces.
export type { MotionControl } from "./desktop/motion";
export { BurstReaction, CartButton, ThemeSwitch, LockSwitch, CopyFeedback, DiscardTarget, AnimatedSubmit,
  PlayToggle, UndoAction, type BurstReactionProps } from "./desktop/reactions";
export { SegmentedRing, BatteryLevel, SignalStrength, WaveMeter, SweepClock, FingerprintScan, VoicePulse,
  TransferProgress, RollingNumber, TrendLine, type ReadingProps } from "./desktop/readings";
export { TiltSlider, PinDots, RevealField, ExpandingSearch, StrengthField, VolumeSlider, QuantityStepper,
  StarRating, CheckTags } from "./desktop/fields";
export { SlidingTabs, CompactAccordion, StepTrack, ScrollCue, FlipCard, FlipCalendar, PageStepper,
  SlideDeck } from "./desktop/navigation";
export { ChatTyping, NoticeStack, DecodeText, AvatarStack, InboxBadge, Presence,
  Countdown } from "./desktop/social";
export { TableSkeleton, ListSkeleton, CardSkeleton, ArticleSkeleton, FormSkeleton, DashboardSkeleton,
  ChatSkeleton, GallerySkeleton, ProfileSkeleton, type SkeletonAnimation, type SkeletonScreenProps,
  type TableSkeletonProps, type ListSkeletonProps, type ContentSkeletonProps, type GridSkeletonProps } from "./desktop/skeletons";
