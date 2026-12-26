import { CommandBar, PageHeader } from "../application/Workbench";
import { cleanup, platform, signal, Text, token, View } from "nsh";
import { Dialog } from "nsh/base";
import { typography, useTheme } from "../framework/theme";
import { useI18n } from "../framework/i18n";
import { Button, RadioGroup, Select, Switch } from "../framework/controls";
import { Form, FormField } from "../framework/forms";
import { Scroll } from "../framework/media";
import { canMount, type DesktopNotifications } from "../framework/platform";
import { notificationDurations, type createSettingsStore } from "../stores/settingsStore";

export interface SettingsPageProps {
  store: ReturnType<typeof createSettingsStore>;
  desktop?: DesktopNotifications;
  leaving?: boolean;
  onLeave?: (discard: boolean) => void;
}

function NotificationSettings(props: Pick<SettingsPageProps, "store" | "desktop">) {
  const { store, desktop } = props;
  const i18n = useI18n();
  const status = signal("");
  const busy = signal(false);
  let timer: number | undefined;
  let active = true;
  cleanup(() => {
    active = false;
    clearTimeout(timer);
  });

  async function testNotification() {
    if (!desktop || busy() || store.dirty()) return;
    busy.set(true);
    status.set("requesting");
    const permission = await desktop.requestPermission();
    if (!active) return;
    if (permission !== "granted") {
      busy.set(false);
      status.set(permission);
      return;
    }
    status.set("waiting");
    timer = setTimeout(async () => {
      const result = await desktop.show({
        id: "workbench.test", title: i18n.t("notifications.testTitle"),
        body: i18n.t("notifications.testBody"), foreground: true,
      });
      if (active) {
        busy.set(false);
        status.set(result);
      }
    }, 3000);
  }

  if (!desktop || !canMount("Window")) {
    return <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("notifications.unavailable")}</Text>;
  }
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        <View style={{ flex: 1, minWidth: 168 }}>
          <FormField label={i18n.t("notifications.quietLabel")} children={field => (
            <Select<"off" | "night" | "always"> {...field} testID="notification-quiet"
              value={store.draft().quiet ?? "off"}
              items={[
                { value: "off", title: i18n.t("notifications.off") },
                { value: "night", title: "22:00 – 08:00" },
                { value: "always", title: i18n.t("notifications.always") },
              ]}
              onChange={value => store.updateDraft({ quiet: value === "night" || value === "always" ? value : undefined })}
            />
          )} />
        </View>
        <View style={{ flex: 1, minWidth: 168 }}>
          <FormField label={i18n.t("notifications.duration")} children={field => (
            <Select {...field} testID="notification-duration"
              value={String(store.draft().notificationDuration ?? 0)}
              items={[
                { value: "0", title: i18n.t("notifications.system") },
                ...notificationDurations.map(seconds => ({ value: String(seconds), title: i18n.t("notifications.seconds", { seconds }) })),
              ]}
              onChange={value => store.updateDraft({ notificationDuration: notificationDurations.find(seconds => String(seconds) === value) })}
            />
          )} />
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        <Switch testID="notification-silent" label={i18n.t("notifications.silent")} checked={!!store.draft().silent}
          onChange={value => store.updateDraft({ silent: value || undefined })} />
        <Switch testID="notification-private" label={i18n.t("notifications.hide")} checked={!!store.draft().hidePreview}
          onChange={value => store.updateDraft({ hidePreview: value || undefined })} />
        <Switch testID="notification-attention" label={i18n.t("notifications.attention." + platform.os)} checked={!!store.draft().attention}
          onChange={value => store.updateDraft({ attention: value || undefined })} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Button testID="notification-test" label={i18n.t("notifications.test")} appearance="secondary" size="small"
          disabled={busy() || store.dirty() || !store.ready()} onPress={() => void testNotification()} />
        <Text testID="notification-result" style={{ flex: 1, ...typography.caption, color: token("muted-foreground") }}>
          {i18n.t("notifications." + (store.dirty() ? "saveFirst" : status() || "hint"))}
        </Text>
      </View>
    </View>
  );
}

export function SettingsPage(props: SettingsPageProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const { store } = props;
  const resetting = signal(false);
  const close = (discard: boolean) => {
    resetting.set(false);
    if (discard) store.reset();
    if (props.leaving) props.onLeave?.(discard);
  };

  return (
    <View testID="settings-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <PageHeader title={i18n.t("settings.title")} />

      <Scroll style={{ flex: 1 }} contentStyle={{ padding: 4 }}>
      <Form accessibilityLabel={i18n.t("settings.title")} onSubmit={store.submit} children={({ submit, submitting }) => (
        <View style={{ gap: 12 }}>
          <View style={{ maxWidth: 620, gap: 16, padding: theme.metrics.panel, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
            <FormField label={i18n.t("settings.locale")} children={(field) => (
              <RadioGroup
                {...field}
                value={store.draft().locale}
                options={[
                  { value: "zh-CN", label: i18n.t("settings.localeZh") },
                  { value: "en-US", label: i18n.t("settings.localeEn") },
                ]}
                onChange={(locale) => store.updateDraft({ locale })}
              />
            )} />

            <FormField label={i18n.t("settings.density")} children={(field) => (
              <Select
                {...field}
                value={store.draft().density}
                onChange={(density) => { if (density) store.updateDraft({ density }); }}
                items={[
                  { value: "compact", title: i18n.t("settings.densityCompact") },
                  { value: "standard", title: i18n.t("settings.densityStandard") },
                  { value: "comfortable", title: i18n.t("settings.densityComfortable") },
                ]}
                testID="settings-density"
              />
            )} />

            <Switch
              checked={store.draft().notifications}
              onChange={(notifications) => store.updateDraft({ notifications })}
              label={i18n.t("settings.notifications")}
              description={i18n.t("settings.notificationsDescription")}
              testID="settings-notifications"
            />
            <If when={store.draft().notifications}>
              <NotificationSettings store={store} desktop={props.desktop} />
            </If>
          </View>

          <If when={store.dirty()}>
            <Text style={{ color: token("destructive") }}>{i18n.t("settings.unsaved")}</Text>
          </If>
          <If when={store.status() === "failed"}>
            <Text style={{ color: token("destructive") }}>{i18n.t("settings.saveFailed")}</Text>
          </If>
          <If when={store.status() === "saved"}>
            <Text style={{ color: token("primary") }}>{i18n.t("settings.saved")}</Text>
          </If>

          <CommandBar label={i18n.t("settings.title")}>
            <Button
              label={i18n.t("common.reset")}
              appearance="secondary"
              disabled={!store.dirty() || submitting()}
              onPress={() => resetting.set(true)}
              testID="settings-reset"
            />
            <Button
              label={submitting() ? i18n.t("common.loading") : i18n.t("common.save")}
              appearance="primary"
              loading={submitting()}
              disabled={!store.dirty() || submitting()}
              onPress={() => void submit()}
              testID="settings-save"
            />
          </CommandBar>
        </View>
      )} />
      </Scroll>

      <Dialog
        open={resetting() || !!props.leaving}
        role="alertdialog"
        accessibilityLabel={i18n.t("settings.discardTitle")}
        onOpenChange={({ open }) => { if (!open) close(false); }}
        style={{ margin: "auto", width: 360, maxWidth: "90%", padding: theme.metrics.panel, backgroundColor: theme.tokens.raised, borderWidth: 1, borderColor: theme.tokens.border, borderRadius: 10 }}
      >
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("settings.discardTitle")}</Text>
        <Text style={{ marginTop: 8, color: theme.tokens.text }}>{i18n.t("settings.discardDescription")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <Button label={i18n.t("common.keepEditing")} appearance="secondary" onPress={() => close(false)} />
          <Button label={i18n.t("common.discard")} appearance="danger" onPress={() => close(true)} />
        </View>
      </Dialog>
    </View>
  );
}
