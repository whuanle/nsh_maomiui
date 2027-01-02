import { reduceMotion, Text, token, View } from "nsh";
import { Select, Switch, typography, useI18n } from "maomi-ui";
import { useGalleryTheme } from "./GalleryTheme";
import type { ApplicationAppearance, ApplicationDensity, ApplicationLocale, createAppStore } from "../stores/appStore";

export function PlaygroundSettings(props: {
  store: ReturnType<typeof createAppStore>;
  placement?: "titlebar" | "popover";
}) {
  const i18n = useI18n();
  const environment = props.store.environment;
  const session = useGalleryTheme()?.session;
  const setDensity = session?.setDensity ?? props.store.setDensity;
  const inline = props.placement === "titlebar";
  const stacked = props.placement === "popover";
  const size = inline ? "small" : "medium";
  const trigger = (zh: string, en = zh) => inline ? (i18n.locale().startsWith("zh") ? zh : en)
    : stacked ? "w-full" : undefined;
  const caption = (key: string) => stacked
    ? <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t(key)}</Text>
    : null;
  return (
    <View testID="playground-settings" role="group" accessibilityLabel={i18n.t("playground.settings")}
      style={{ flexDirection: stacked ? "column" : "row", flexWrap: props.placement ? "nowrap" : "wrap",
        alignItems: stacked ? "stretch" : "center", gap: 8 }}>
      {caption("theme.appearance")}
      <Select<ApplicationAppearance> size={size} triggerClass={trigger("min-w-[104px]", "min-w-[138px]")}
        testID="playground-appearance" accessibilityLabel={i18n.t("theme.appearance")}
        value={environment().appearance} onChange={value => { if (value) props.store.setAppearance(value); }}
        items={[
          { value: "light", title: i18n.t("theme.light") },
          { value: "dark", title: i18n.t("theme.dark") },
          { value: "highContrast", title: i18n.t("theme.highContrast") },
        ]} />
      {caption("density.title")}
      <Select<ApplicationDensity> size={size} triggerClass={trigger("min-w-[88px]", "min-w-[128px]")}
        testID="playground-density" accessibilityLabel={i18n.t("density.title")}
        value={session?.project().design.density ?? environment().density}
        onChange={value => { if (value) setDensity(value); }}
        items={[
          { value: "compact", title: i18n.t("density.compact") },
          { value: "standard", title: i18n.t("density.standard") },
          { value: "comfortable", title: i18n.t("density.comfortable") },
        ]} />
      {caption("locale.title")}
      <Select<ApplicationLocale> size={size} triggerClass={trigger("min-w-[100px]")}
        testID="playground-locale" accessibilityLabel={i18n.t("locale.title")}
        value={environment().locale} onChange={value => { if (value) props.store.setLocale(value); }}
        items={[
          { value: "zh-CN", title: i18n.t("locale.zh") },
          { value: "en-US", title: i18n.t("locale.en") },
        ]} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Switch testID="playground-reduced-motion" size={size} label={i18n.t("playground.motion")}
          checked={environment().motion === "reduced"}
          onChange={enabled => props.store.setMotion(enabled ? "reduced" : "normal")}
          description={reduceMotion() ? i18n.t("playground.systemMotion") : undefined} />
        <If when={reduceMotion()}>
          <Text testID="playground-system-motion" style={{ ...typography.caption, color: token("muted-foreground") }}>
            {i18n.t("playground.systemMotion")}
          </Text>
        </If>
      </View>
    </View>
  );
}
