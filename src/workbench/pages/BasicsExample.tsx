import * as css from "./BasicsExample.css.ts";
import { signal, token, type JSX } from "nsh";
import {
  Avatar, Badge, Icon, MotionView as CoreMotionView, Separator, Spacer, Text, View, Dialog, Tooltip, useTheme,
  formatCalendarDate, useI18n, Button, Checkbox, Radio, Switch, TextField,
} from "maomi-ui";

export function useBasicsExample() {
  const theme = useTheme();
  const i18n = useI18n();
  const dialogOpen = signal(false);
  const checked = signal(false);
  const switched = signal(true);
  const radioValue = signal("email");
  const zh = () => i18n.locale().startsWith("zh");
  const sampleDate = new Date("2026-12-21T12:00:00Z");
  const text = signal("");
  const email = signal("name@");
  const invalid = () => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email());
  const panel = () => css.panel(theme);

  const render = (props: { footer?: (name: string) => JSX.Element } = {}) => (
    <View style={css.cards}>
      <View testID="playground-primitives" style={panel()}>
        <Text style={css.cardTitle(theme)}>{i18n.t("playground.primitives")}</Text>
        {/* @demo */}
        <View style={css.identity}>
          <Avatar name="Alex Lee" testID="playground-avatar" />
          <Text style={css.body(theme)}>Alex Lee</Text>
          <Spacer testID="playground-spacer" />
          <Icon glyph="✓" color={token("chart-2")} testID="playground-icon" />
          <Badge label={i18n.t("app.live")} tone="success" testID="playground-badge" />
        </View>
        <Separator orientation="horizontal" />
        <Text style={css.muted(theme)}>{i18n.t("playground.textSample")}</Text>
        <Text style={css.body(theme)}>
          {formatCalendarDate(i18n, sampleDate)}
        </Text>
        <Text style={css.body(theme)}>
          {i18n.formatNumber(12345.67, { style: "currency", currency: "CNY" })} · {i18n.formatPercent(0.75)}
        </Text>
        <Text style={css.muted(theme)}>{i18n.t("playground.rtl")}</Text>
        <View testID="playground-rtl" style={css.rtl}>
          <Icon glyph="←" color={theme.tokens.accent} />
          <Text style={css.body(theme)}>مرحبا بالعالم</Text>
        </View>
        {props.footer?.("Avatar")}
      </View>

      <View testID="playground-controls" style={panel()}>
        <Text style={css.cardTitle(theme)}>{i18n.t("playground.controls")}</Text>
        {/* @demo */}
        <Button
          label={i18n.t("playground.primaryAction")}
          accessibilityHint={i18n.t("playground.tooltip")}
          tooltip={<Tooltip label={i18n.t("playground.tooltip")} />}
          onPress={() => dialogOpen.set(true)}
          testID="playground-primary"
        />
        <Text style={css.focusHint(theme)}>{i18n.t("playground.focus")}</Text>
        <Checkbox checked={checked()} onChange={checked.set} label={i18n.t("playground.checkbox")} testID="playground-checkbox" />
        <Switch checked={switched()} onChange={switched.set} label={i18n.t("playground.switch")} testID="playground-switch" />
        <View style={css.contactMethods}>
          <Radio name="playground-contact" value="email" checked={radioValue() === "email"}
            testID="playground-radio-email" label={zh() ? "邮件通知" : "Email alerts"} onChange={radioValue.set} />
          <Radio name="playground-contact" value="sms" checked={radioValue() === "sms"}
            testID="playground-radio-sms" label={zh() ? "短信通知" : "SMS alerts"} onChange={radioValue.set} />
        </View>
        <TextField value={text()} onChange={text.set} label={i18n.t("playground.textField")} testID="playground-input" />
        {props.footer?.("Checkbox")}
      </View>

      <View testID="playground-composites" style={panel()}>
        <Text style={css.cardTitle(theme)}>{i18n.t("playground.composites")}</Text>
        {/* @demo */}
        <Button label={i18n.t("playground.openDialog")} appearance="secondary"
          testID="playground-dialog-entry" onPress={() => dialogOpen.set(true)} />
        <Button label={i18n.t("playground.disabled")} disabled testID="playground-disabled" />
        <Button label={i18n.t("common.save")} loading testID="playground-loading" />
        <TextField label={i18n.t("playground.email")} type="email" value={email()} onChange={email.set}
          invalid={invalid()} errorMessage={invalid() ? i18n.t("playground.error") : undefined} testID="playground-error" />
        <CoreMotionView preset="rise" visible={!invalid()} testID="playground-valid">
          <Text style={css.validMessage(theme)}>{zh() ? "邮箱格式有效" : "Valid address"}</Text>
        </CoreMotionView>
        <Text style={css.muted(theme)}>{i18n.t("playground.long")}</Text>
        <Dialog open={dialogOpen()} role="dialog" title={i18n.t("playground.composites")}
          testID="playground-dialog" onOpenChange={(open) => dialogOpen.set(open)}>
          <Button label={i18n.t("common.cancel")} testID="playground-dialog-close"
            onPress={() => dialogOpen.set(false)} />
        </Dialog>
        {props.footer?.("Dialog")}
      </View>
    </View>
  );
  return Object.assign(render, { reset() {
    dialogOpen.set(false);
    checked.set(false);
    switched.set(true);
    radioValue.set("email");
    text.set("");
    email.set("name@");
  } });
}

export function BasicsExample() {
  return useBasicsExample()();
}
