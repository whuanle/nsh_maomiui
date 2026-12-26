import { Scroll, signal, Text, token, View } from "nsh";
import { Avatar, Badge, Icon, Spacer } from "../framework/primitives";
import { Dialog, Tooltip } from "../framework/composites";
import { useTheme, typography } from "../framework/theme";
import { formatCalendarDate, useI18n } from "../framework/i18n";
import { Button, Checkbox, Radio, Select, Switch, TextField } from "../framework/controls";
import type { createAppStore } from "../stores/appStore";

export interface ShowcasePageProps {
  store?: ReturnType<typeof createAppStore>;
}

export function ShowcasePage(props: ShowcasePageProps = {}) {
  const theme = useTheme();
  const i18n = useI18n();
  const dialogOpen = signal(false);
  const checked = signal(false);
  const switched = signal(true);
  const radioValue = signal("standard");
  const sampleDate = new Date("2026-12-21T12:00:00Z");
  const text = signal("");
  const email = signal("name@");
  const invalid = () => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email());
  const panel = () => ({
    minWidth: 240, flex: 1, gap: 12, padding: theme.metrics.panel,
    borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base,
  });

  const appearance = () => props.store?.environment().appearance ?? "light";
  const density = () => props.store?.environment().density ?? "standard";
  const locale = () => props.store?.environment().locale ?? i18n.locale();

  return (
    <Scroll testID="component-showcase" style={{ flex: 1 }}>
      <View style={{ padding: theme.metrics.gutter, gap: 12 }}>
        <Text style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.title")}</Text>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>{i18n.t("playground.description")}</Text>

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
          <Switch
            checked={theme.motion === "reduced"}
            label={i18n.t("playground.motion")}
            onChange={(enabled) => props.store?.setMotion(enabled ? "reduced" : "normal")}
            testID="playground-reduced-motion"
          />
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <View testID="playground-primitives" style={panel()}>
            <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.primitives")}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Avatar name="Alex Lee" testID="playground-avatar" />
              <Text style={{ ...typography.body, color: theme.tokens.text }}>Alex Lee</Text>
              <Spacer testID="playground-spacer" />
              <Icon glyph="✓" color={token("chart-2")} testID="playground-icon" />
              <Badge label={i18n.t("app.live")} tone="success" testID="playground-badge" />
            </View>
            <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{i18n.t("playground.textSample")}</Text>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>
              {formatCalendarDate(i18n, sampleDate)}
            </Text>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>
              {i18n.formatNumber(12345.67, { style: "currency", currency: "CNY" })} · {i18n.formatPercent(0.75)}
            </Text>
            <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{i18n.t("playground.rtl")}</Text>
            <View testID="playground-rtl" style={{ direction: "rtl", flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon glyph="←" color={theme.tokens.accent} />
              <Text style={{ ...typography.body, color: theme.tokens.text }}>مرحبا بالعالم</Text>
            </View>
          </View>

          <View testID="playground-controls" style={panel()}>
            <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.controls")}</Text>
            <Button
              label={i18n.t("playground.primaryAction")}
              accessibilityHint={i18n.t("playground.tooltip")}
              tooltip={<Tooltip label={i18n.t("playground.tooltip")} />}
              onPress={() => dialogOpen.set(true)}
              testID="playground-primary"
            />
            <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t("playground.focus")}</Text>
            <Checkbox checked={checked()} onChange={checked.set} label={i18n.t("playground.checkbox")} testID="playground-checkbox" />
            <Switch checked={switched()} onChange={switched.set} label={i18n.t("playground.switch")} testID="playground-switch" />
            <Radio name="playground-density" value="standard" checked={radioValue() === "standard"} label={i18n.t("density.standard")} onChange={radioValue.set} />
            <TextField value={text()} onChange={text.set} label={i18n.t("playground.textField")} testID="playground-input" />
          </View>

          <View testID="playground-composites" style={panel()}>
            <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("playground.composites")}</Text>
            <Button label={i18n.t("playground.openDialog")} appearance="secondary"
              testID="playground-dialog-entry" onPress={() => dialogOpen.set(true)} />
            <Button label={i18n.t("playground.disabled")} disabled testID="playground-disabled" />
            <Button label={i18n.t("common.save")} loading testID="playground-loading" />
            <TextField label={i18n.t("playground.email")} type="email" value={email()} onChange={email.set}
              invalid={invalid()} errorMessage={invalid() ? i18n.t("playground.error") : undefined} testID="playground-error" />
            <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{i18n.t("playground.long")}</Text>
            <Dialog open={dialogOpen()} role="dialog" title={i18n.t("playground.composites")}
              testID="playground-dialog" onOpenChange={(open) => dialogOpen.set(open)}>
              <Button label={i18n.t("common.cancel")} testID="playground-dialog-close"
                onPress={() => dialogOpen.set(false)} />
            </Dialog>
          </View>
        </View>
      </View>
    </Scroll>
  );
}
