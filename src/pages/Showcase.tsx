import { signal, Text, token, View } from "nsh";
import { Dialog } from "../framework/composites";
import { useI18n } from "../framework/i18n";
import { Button, Checkbox, Radio, Select, Switch, TextField } from "../framework/controls";
import type { createAppStore } from "../stores/appStore";

export interface ShowcasePageProps {
  store?: ReturnType<typeof createAppStore>;
}

export function ShowcasePage(props: ShowcasePageProps = {}) {
  const i18n = useI18n();
  const dialogOpen = signal(false);
  const checked = signal(false);
  const switched = signal(true);
  const radioValue = signal("standard");
  const text = signal("");

  const appearance = () => props.store?.environment().appearance ?? "light";
  const density = () => props.store?.environment().density ?? "standard";
  const locale = () => props.store?.environment().locale ?? i18n.locale();

  return (
    <View testID="component-showcase" style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600" }}>{i18n.t("playground.title")}</Text>
      <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{i18n.t("playground.description")}</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Select
          value={appearance()}
          onChange={(value) => {
            if (value && props.store) props.store.setAppearance(value as "light" | "dark" | "highContrast");
          }}
          items={[
            { value: "light", title: i18n.t("theme.light") },
            { value: "dark", title: i18n.t("theme.dark") },
            { value: "highContrast", title: i18n.t("theme.highContrast") },
          ]}
          accessibilityLabel={i18n.t("theme.appearance")}
          testID="playground-appearance"
        />
        <Select
          value={density()}
          onChange={(value) => {
            if (value && props.store) props.store.setDensity(value as "compact" | "standard" | "comfortable");
          }}
          items={[
            { value: "compact", title: i18n.t("density.compact") },
            { value: "standard", title: i18n.t("density.standard") },
            { value: "comfortable", title: i18n.t("density.comfortable") },
          ]}
          accessibilityLabel={i18n.t("density.title")}
          testID="playground-density"
        />
        <Select
          value={locale()}
          onChange={(value) => {
            if (value && props.store) props.store.setLocale(value as "zh-CN" | "en-US");
          }}
          items={[
            { value: "zh-CN", title: i18n.t("locale.zh") },
            { value: "en-US", title: i18n.t("locale.en") },
          ]}
          accessibilityLabel={i18n.t("locale.title")}
          testID="playground-locale"
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <View testID="playground-primitives" style={{ minWidth: 240, flex: 1, gap: 8, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ fontSize: 13, fontWeight: "600" }}>{i18n.t("playground.primitives")}</Text>
          <Text>{i18n.t("playground.textSample")}</Text>
          <View style={{ height: 8, width: 72, borderRadius: 4, backgroundColor: token("primary") }} />
        </View>

        <View testID="playground-controls" style={{ minWidth: 240, flex: 1, gap: 8, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ fontSize: 13, fontWeight: "600" }}>{i18n.t("playground.controls")}</Text>
          <Button label={i18n.t("playground.primaryAction")} appearance="primary" testID="playground-primary" />
          <Checkbox checked={checked()} onChange={checked.set} label={i18n.t("playground.checkbox")} testID="playground-checkbox" />
          <Switch checked={switched()} onChange={switched.set} label={i18n.t("playground.switch")} testID="playground-switch" />
          <Radio name="playground-density" value="standard" checked={radioValue() === "standard"} label={i18n.t("density.standard")} onChange={radioValue.set} />
          <TextField value={text()} onChange={text.set} label={i18n.t("playground.textField")} testID="playground-input" />
        </View>

        <View testID="playground-composites" style={{ minWidth: 240, flex: 1, gap: 8, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ fontSize: 13, fontWeight: "600" }}>{i18n.t("playground.composites")}</Text>
          <Text>{i18n.t("playground.compositeSample")}</Text>
          <Button label={i18n.t("playground.openDialog")} appearance="secondary"
            testID="playground-dialog-entry" onPress={() => dialogOpen.set(true)} />
          <Dialog open={dialogOpen()} role="dialog" title={i18n.t("playground.composites")}
            onOpenChange={(open) => dialogOpen.set(open)}>
            <Button label={i18n.t("common.cancel")} testID="playground-dialog-close"
              onPress={() => dialogOpen.set(false)} />
          </Dialog>
        </View>
      </View>
    </View>
  );
}
