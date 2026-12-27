import { cleanup, effect, signal, split, Text, token, View, type JSX } from "nsh";
import { useComponentStyles } from "../ui/design/component-styles";
import { Sheet, type MenuItemOption, type OverlayCloseReason, type SheetProps } from "../ui/composites/composites";
import { usePlatform } from "../ui/design/context";
import { Button } from "../ui/controls/controls";
import { useI18n } from "../ui/design/i18n";
import { Scroll, type ScrollProps } from "../ui/controls/media";
import { usePageActive } from "../foundation/page-active";
import { tw } from "../ui/design/tailwind";
import { useWindowInfo } from "../platform/window-info";

export interface BottomSheetProps extends Omit<SheetProps, "side"> {
  /** Reserve the bottom system inset under the footer. Defaults to true. */
  safeArea?: boolean;
}

export function BottomSheet(source: BottomSheetProps) {
  const props = useComponentStyles("BottomSheet", source, "titleClass", "backdropClass", "footerClass", "grabberClass");
  const [local, sheet] = split(props, [
    "safeArea", "grabber", "grabberClass", "grabberAccessibilityLabel", "closeOnSwipe", "footer", "children",
  ] as const);
  const window = useWindowInfo();
  const i18n = useI18n();
  const inset = () => local.safeArea === false ? 0 : window.safeArea.bottom;
  return (
    <Sheet {...sheet} side="bottom" closeOnSwipe={local.closeOnSwipe ?? true}
      grabber={local.grabber ?? !!props.detents?.length}
      grabberClass={tw(local.grabberClass, "self-center w-10 h-1 rounded-full bg-muted-foreground mb-3")}
      grabberAccessibilityLabel={local.grabberAccessibilityLabel ?? i18n.t("sheet.resize")}
      footer={"footer" in local || inset() > 0
        ? <View style={{ paddingBottom: inset() }}>{local.footer}</View> : undefined}>
      {local.children}
    </Sheet>
  );
}

export interface ActionSheetItem extends Omit<MenuItemOption, "shortcut"> {
  icon?: JSX.Element;
}

export interface ActionSheetProps extends Omit<BottomSheetProps, "children" | "footer" | "title"> {
  title: string;
  items: readonly ActionSheetItem[];
  onSelect: (id: string) => void;
  cancelLabel?: string;
  itemClass?: string;
  cancelClass?: string;
}

export function ActionSheet(source: ActionSheetProps) {
  const props = useComponentStyles("ActionSheet", source, "titleClass", "backdropClass", "footerClass",
    "grabberClass", "itemClass", "cancelClass");
  const [local, sheet] = split(props, [
    "items", "onSelect", "cancelLabel", "itemClass", "cancelClass", "open", "defaultOpen", "onOpenChange", "onCancel",
  ] as const);
  const draft = signal(local.defaultOpen ?? false);
  const open = () => local.open ?? draft();
  const i18n = useI18n();
  const window = useWindowInfo();
  function close(reason: OverlayCloseReason, item?: ActionSheetItem) {
    if (!open() || item?.disabled) return;
    if (local.open === undefined) draft.set(false);
    local.onOpenChange?.(false, reason);
    if (item) local.onSelect(item.id);
    else local.onCancel?.();
  }
  return (
    <BottomSheet {...sheet} open={open()} onOpenChange={(_, reason) => close(reason)}
      footer={<Button label={local.cancelLabel ?? i18n.t("common.cancel")} variant="outlined" color="default"
        class={tw(local.cancelClass, "min-h-11")} onPress={() => close("cancel")} />}>
      <Scroll style={{ maxHeight: window.availableSize.height * 0.6, flexShrink: 1 }}
        contentStyle={{ paddingVertical: 8, gap: 4 }}>
        <Each of={local.items} key={(item: ActionSheetItem) => item.id}>{item =>
          <Button testID={item().testID} label={item().label} disabled={item().disabled} selected={item().checked}
            iconStart={item().icon} color={item().destructive ? "danger" : item().checked ? "primary" : "default"}
            variant={item().checked ? "filled" : "text"} class={tw(local.itemClass, "min-h-11")}
            onPress={() => close("select", item())} />
        }</Each>
      </Scroll>
    </BottomSheet>
  );
}

export interface RefreshController {
  refresh(): Promise<boolean>;
  refreshing(): boolean;
  cancel(): void;
}

export interface PullToRefreshProps extends Omit<ScrollProps, "onRefresh" | "refreshing" | "direction"> {
  onRefresh: (signal: AbortSignal) => Promise<unknown> | void;
  onError?: (error: unknown) => void;
  refreshRef?: (controller: RefreshController) => void;
  disabled?: boolean;
  /** Show a keyboard-accessible alternative to the native pull gesture. */
  showButton?: boolean;
  buttonLabel?: string;
  buttonClass?: string;
  errorLabel?: string;
  errorClass?: string;
}

export function PullToRefresh(source: PullToRefreshProps) {
  const props = useComponentStyles("PullToRefresh", source, "contentClass", "buttonClass", "errorClass");
  const [local, scroll] = split(props, [
    "children", "onRefresh", "onError", "refreshRef", "disabled", "showButton",
    "buttonLabel", "buttonClass", "errorLabel", "errorClass",
  ] as const);
  const pageActive = usePageActive();
  const i18n = useI18n();
  const refreshing = signal(false);
  const failed = signal(false);
  let pending: AbortController | undefined;
  let disposed = false;
  const enabled = () => !disposed && !local.disabled && pageActive();
  const platform = usePlatform();
  const showButton = () => local.showButton ?? (platform.os !== "ios" && platform.os !== "android");
  function cancel() {
    const request = pending;
    pending = undefined;
    refreshing.set(false);
    request?.abort();
  }
  async function refresh() {
    if (!enabled() || pending) return false;
    const request = new AbortController();
    pending = request;
    refreshing.set(true);
    failed.set(false);
    try {
      await local.onRefresh(request.signal);
      return pending === request;
    } catch (error) {
      if (pending === request) {
        failed.set(true);
        local.onError?.(error);
      }
      return false;
    } finally {
      if (pending === request) {
        pending = undefined;
        refreshing.set(false);
      }
    }
  }
  effect(() => { if (!enabled()) cancel(); });
  cleanup(() => { disposed = true; cancel(); });
  local.refreshRef?.({ refresh, refreshing, cancel });
  return (
    <Scroll {...scroll} refreshing={refreshing()} onRefresh={enabled() ? refresh : undefined}>
      <If when={showButton() || failed()}>
        <View style={{ alignItems: "center", gap: 4, paddingVertical: 4 }}>
          <If when={failed()}>
            <Text class={tw(local.errorClass)} accessibilityLiveRegion="polite" style={{ color: token("destructive") }}>
              {local.errorLabel ?? i18n.t("common.refreshFailed")}
            </Text>
          </If>
          <Button class={local.buttonClass} label={local.buttonLabel ?? i18n.t("common.refresh")}
            disabled={!enabled()} loading={refreshing()} appearance="secondary" onPress={refresh} />
        </View>
      </If>
      {local.children}
    </Scroll>
  );
}
