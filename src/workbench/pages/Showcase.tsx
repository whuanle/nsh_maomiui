import { computed, Scroll, signal, token } from "nsh";
import { Avatar, Badge, Icon, Separator, Spacer, Text, View } from "../../framework/ui/controls/primitives";
import { Dialog, Tooltip } from "../../framework/ui/composites/composites";
import { useTheme, typography } from "../../framework/ui/design/theme";
import { formatCalendarDate, useI18n } from "../../framework/ui/design/i18n";
import { Button, Checkbox, Radio, Select, Switch, TextField } from "../../framework/ui/controls/controls";
import type { createAppStore } from "../stores/appStore";
import { findComponents, showcaseGroups, showcaseIndex, type ShowcaseGroup } from "./showcaseCatalog";
import { ShowcaseExamples } from "./ShowcaseExamples";
import { StyleLab, styleTarget } from "./StyleLab";

export interface ShowcasePageProps {
  store?: ReturnType<typeof createAppStore>;
}

function ComponentIndex(props: { group: ShowcaseGroup; select: (group: ShowcaseGroup) => void }) {
  const i18n = useI18n();
  const theme = useTheme();
  const copy = (pair: readonly [string, string]) => pair[i18n.locale().startsWith("zh") ? 0 : 1];
  const query = signal("");
  const matches = computed(() => findComponents(query()));
  const lab = signal(false);
  const target = signal(styleTarget(props.group.names));
  const choose = (group: ShowcaseGroup, name?: string) => {
    lab.set(false);
    target.set(styleTarget(name ? [name, ...group.names] : group.names));
    query.set("");
    props.select(group);
  };
  const search = () => copy(["按组件名查找，如 Slider", "Find a component, e.g. Slider"]);
  return (
    <View testID="playground-index" style={{ gap: 8, padding: 12, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>
          {copy(["组件索引", "Component index"]) + " · " + showcaseIndex.length}
        </Text>
        <Select testID="playground-group" value={props.group.id} accessibilityLabel={copy(["组件分组", "Component group"])}
          items={showcaseGroups.map(group => ({ value: group.id, title: copy(group.title) }))}
          onChange={id => {
            const next = showcaseGroups.find(group => group.id === id);
            if (next) choose(next);
          }} />
        <View style={{ minWidth: 220, flex: 1 }}>
          <TextField type="search" value={query()} onChange={query.set} testID="playground-search"
            accessibilityLabel={search()} placeholder={search()} submitBehavior="submit"
            onSubmit={() => { if (matches().length) choose(matches()[0].group, matches()[0].name); }} />
        </View>
        {query() ? <Button testID="playground-clear" label={copy(["清除查找", "Clear search"])}
          appearance="secondary" onPress={() => query.set("")} /> : null}
        <Button testID="playground-styles" variant={lab() ? "solid" : "filled"} expanded={lab()}
          label={lab() ? copy(["收起样式调试", "Hide style editor"]) : copy(["样式调试", "Style editor"])}
          onPress={() => lab.set(!lab())} />
      </View>
      {query().trim() ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {matches().length ? matches().map(({ name, group }) => (
            <Button label={name} appearance="secondary" size="small" testID={"playground-match-" + name}
              accessibilityHint={copy(group.title)} onPress={() => choose(group, name)} />
          )) : <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: theme.tokens.textSecondary }}>
            {copy(["没有匹配的组件", "No matching components"])}
          </Text>}
        </View>
      ) : null}
      <Text testID="playground-components" style={{ ...typography.body, color: theme.tokens.accent }}>
        {props.group.names.join(" · ")}
      </Text>
      <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{copy(props.group.hint)}</Text>
      {lab() ? <StyleLab initial={target()} /> : null}
    </View>
  );
}

export function ShowcasePage(props: ShowcasePageProps = {}) {
  const theme = useTheme();
  const i18n = useI18n();
  const dialogOpen = signal(false);
  const group = signal<ShowcaseGroup>(showcaseGroups[0]);
  const checked = signal(false);
  const switched = signal(true);
  const radioValue = signal("email");
  const zh = () => i18n.locale().startsWith("zh");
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

        <ComponentIndex group={group()} select={group.set} />
        <ShowcaseExamples group={group()} openOrders={props.store ? () => props.store?.navigate("orders") : undefined}>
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
              <Separator orientation="horizontal" />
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
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
                <Radio name="playground-contact" value="email" checked={radioValue() === "email"}
                  testID="playground-radio-email" label={zh() ? "邮件通知" : "Email alerts"} onChange={radioValue.set} />
                <Radio name="playground-contact" value="sms" checked={radioValue() === "sms"}
                  testID="playground-radio-sms" label={zh() ? "短信通知" : "SMS alerts"} onChange={radioValue.set} />
              </View>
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
        </ShowcaseExamples>
      </View>
    </Scroll>
  );
}
