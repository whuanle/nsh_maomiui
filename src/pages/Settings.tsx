import { signal, Text, token, View } from "nsh";
import { Dialog } from "nsh/base";
import { typography, useTheme } from "../framework/theme";
import { useI18n } from "../framework/i18n";
import { Button, Radio, Select, Switch } from "../framework/controls";
import type { createSettingsStore } from "../stores/settingsStore";

export interface SettingsPageProps {
  store: ReturnType<typeof createSettingsStore>;
}

export function SettingsPage(props: SettingsPageProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const discardOpen = signal(false);

  return (
    <View testID="settings-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <Text style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("settings.title")}</Text>

      <View style={{ maxWidth: 620, gap: 16, padding: theme.metrics.panel, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
        <View style={{ gap: 8 }}>
          <Text style={{ ...typography.body, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("settings.locale")}</Text>
          <Radio
            name="settings-locale"
            value="zh-CN"
            checked={props.store.draft().locale === "zh-CN"}
            label={i18n.t("settings.localeZh")}
            onChange={() => props.store.updateDraft({ locale: "zh-CN" })}
          />
          <Radio
            name="settings-locale"
            value="en-US"
            checked={props.store.draft().locale === "en-US"}
            label={i18n.t("settings.localeEn")}
            onChange={() => props.store.updateDraft({ locale: "en-US" })}
          />
        </View>

        <View style={{ gap: 8 }}>
          <Text style={{ ...typography.body, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("settings.density")}</Text>
          <Select
            value={props.store.draft().density}
            onChange={(value) => {
              if (value) props.store.updateDraft({ density: value as "compact" | "standard" | "comfortable" });
            }}
            items={[
              { value: "compact", title: i18n.t("settings.densityCompact") },
              { value: "standard", title: i18n.t("settings.densityStandard") },
              { value: "comfortable", title: i18n.t("settings.densityComfortable") },
            ]}
            accessibilityLabel={i18n.t("settings.density")}
            testID="settings-density"
          />
        </View>

        <Switch
          checked={props.store.draft().notifications}
          onChange={(notifications) => props.store.updateDraft({ notifications })}
          label={i18n.t("settings.notifications")}
          description={i18n.t("settings.notificationsDescription")}
          testID="settings-notifications"
        />
      </View>

      <If when={props.store.dirty()}>
        <Text style={{ color: token("destructive") }}>{i18n.t("settings.unsaved")}</Text>
      </If>
      <If when={props.store.status() === "failed"}>
        <Text style={{ color: token("destructive") }}>{i18n.t("settings.saveFailed")}</Text>
      </If>
      <If when={props.store.status() === "saved"}>
        <Text style={{ color: token("primary") }}>{i18n.t("settings.saved")}</Text>
      </If>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button
          label={i18n.t("common.reset")}
          appearance="secondary"
          disabled={!props.store.dirty()}
          onPress={() => discardOpen.set(true)}
          testID="settings-reset"
        />
        <Button
          label={props.store.status() === "submitting" ? i18n.t("common.loading") : i18n.t("common.save")}
          appearance="primary"
          loading={props.store.status() === "submitting"}
          disabled={!props.store.dirty()}
          onPress={() => void props.store.submit(async () => Promise.resolve())}
          testID="settings-save"
        />
      </View>

      <Dialog
        open={discardOpen()}
        role="alertdialog"
        accessibilityLabel={i18n.t("settings.discardTitle")}
        onOpenChange={({ open }) => discardOpen.set(open)}
        style={{ margin: "auto", width: 360, padding: theme.metrics.panel, backgroundColor: theme.tokens.raised, borderWidth: 1, borderColor: theme.tokens.border, borderRadius: 10 }}
      >
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("settings.discardTitle")}</Text>
        <Text style={{ marginTop: 8, color: theme.tokens.text }}>{i18n.t("settings.discardDescription")}</Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <Button label={i18n.t("common.keepEditing")} appearance="secondary" onPress={() => discardOpen.set(false)} />
          <Button label={i18n.t("common.discard")} appearance="danger" onPress={() => { discardOpen.set(false); props.store.reset(); }} />
        </View>
      </Dialog>
    </View>
  );
}
