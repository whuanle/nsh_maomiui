import { useProviderStyles } from "../ui/design/component-styles";
import { StyledContent, type TailwindProps } from "../ui/design/tailwind";
import { cleanup, computed, createAnimatedValue, untracked, View, type JSX, type PanEvent } from "nsh";
import { onSystemBack } from "../platform/navigation";
import type { RouteLocation, Router } from "../runtime/router";
import { CachedPages, type RouteCacheOptions } from "./route-cache";
import { usePageActive } from "../foundation/page-active";
import { ServiceBoundary } from "./service-scope";
import { createContext } from "../foundation/scope";
import { usePlatform } from "../ui/design/context";
import { motionTokens, MotionView, type MotionPreset } from "../ui/design/motion";
import { useTheme } from "../ui/design/theme";
import { useI18n } from "../ui/design/i18n";

export type RoutePages<Name extends string> = {
  [Page in Name]: (route: RouteLocation<Page>) => JSX.Element;
};
export type RouteLayout<Name extends string = string> = (props: {
  current: () => RouteLocation<Name>; children?: JSX.Element;
}) => JSX.Element;

export const RouterContext = createContext<Router | null>(null);

export function useRouter() {
  const router = RouterContext();
  if (!router) throw new Error("useRouter requires a RouterView");
  return router;
}

export interface RouterViewProps<Name extends string> extends TailwindProps {
  router: Router<Name>;
  pages: RoutePages<NoInfer<Name>>;
  /** Stays mounted while its child pages change. RouterViews may be nested. */
  layout?: RouteLayout<NoInfer<Name>>;
  keepAlive?: boolean | RouteCacheOptions<NoInfer<Name>>;
  /** Claim Android back only when this view is active and can navigate back. */
  systemBack?: boolean;
  transition?: MotionPreset | "auto";
  /** For full-screen history views that own the leading screen edge. */
  gestureEnabled?: boolean;
}

function BackGesture(props: { enabled: boolean; children?: JSX.Element }) {
  const router = useRouter();
  const theme = useTheme();
  const i18n = useI18n();
  const rtl = () => i18n.direction() === "rtl";
  const drag = createAnimatedValue(0);
  let width = 0;
  const release = (event: PanEvent) => {
    const sign = rtl() ? -1 : 1;
    const distance = event.translation.x * sign;
    const speed = event.velocity.x * sign;
    const commit = distance >= width / 3 || (distance >= 32 && speed > 650);
    if (props.enabled && !event.cancelled && width > 0 && commit && router.back()) return;
    if (theme.motion === "reduced") drag.set(0);
    else void drag.spring(0, { ...motionTokens.spring, velocity: event.velocity.x });
  };
  return (
    <View style={{ flexGrow: 1, flexShrink: 1, transform: props.enabled && theme.motion === "normal" ? [{ translateX: drag }] : undefined }}
      onLayout={({ bounds }) => { width = bounds.size.width; }}
      pan={props.enabled ? { x: drag } : undefined}
      panActivation={props.enabled ? { edge: rtl() ? "right" : "left", activeOffsetX: 10, failOffsetY: 12 } : undefined}
      onPanEnd={props.enabled ? release : undefined}>
      {props.children}
    </View>
  );
}

export function RouterView<Name extends string>(source: RouterViewProps<Name>) {
  const props = useProviderStyles("RouterView", source);
  const defaults = useTheme().transitions;
  const platform = usePlatform();
  const active = usePageActive();
  const caching = computed(() => !!props.keepAlive);
  if ("systemBack" in props && platform.os === "android") {
    cleanup(onSystemBack(() => {
      if (!props.systemBack || !active() || !props.router.canGoBack()) return false;
      props.router.back();
      // A veto (including a pending guard) must not exit the application.
      return true;
    }));
  }
  let previousPath: string | undefined;
  const page = (route: RouteLocation<Name>) => {
    const render = props.pages[route.name];
    const transition = untracked(() => props.transition ?? defaults.page ?? "none");
    const gesture = "gestureEnabled" in props && (caching() || props.router.canGoBack());
    const appear = previousPath !== undefined && previousPath !== route.path;
    previousPath = route.path;
    const content = () => (
      <ServiceBoundary scope="page">
        {gesture
          ? <BackGesture enabled={!!props.gestureEnabled && props.router.canGoBack()}>{render(route)}</BackGesture>
          : render(route)}
      </ServiceBoundary>
    );
    if (transition === "none") return <StyledContent source={props}>{content()}</StyledContent>;
    const action = untracked(() => props.router.lastAction());
    const mobile = platform.os === "android" || platform.os === "ios";
    const preset = transition === "auto" ? (mobile && action !== "replace" ? "slide" : "fade") : transition;
    return (
      <MotionView class={props.class} classList={props.classList} appear={appear} preset={preset} reverse={action === "back"}>
        {content()}
      </MotionView>
    );
  };
  const outlet = () => caching()
    ? <CachedPages router={props.router} options={props.keepAlive!} render={page} />
    : <>{page(props.router.current())}</>;
  const Layout = props.layout;
  // The shared context erases each view's route-name union. The router validates targets at runtime.
  return (
    <RouterContext.Provider value={props.router as unknown as Router}>
      {Layout ? <Layout current={props.router.current}>{outlet()}</Layout> : outlet()}
    </RouterContext.Provider>
  );
}
