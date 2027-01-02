import * as css from "./theme-preview.css.ts";
import { effect, signal, Text, View } from "nsh";
import { Button, Dialog, Image, MotionView, Table, TextField, useI18n, useTheme, type ThemeAppearance } from "maomi-ui";
import { DesktopGauge } from "maomi-ui-designs/desktop";
import { GlassSurface } from "maomi-ui-designs/glass";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "../../cases/glass-lens";
import { ProjectTheme, palette, type Lens } from "../../cases/project-theme";
import { gradient, radius, type Project } from "../../cases/theme-project";
import scene from "./media/vista-2.jpg";
import sea from "./media/vista-1.jpg";

export type Backdrop = "solid" | "photo" | "cycle";
const row = css.row;
const lens: Lens = value => <GlassLens value={value} />;

function ControlPreview(props: { id: string; text: string; label: string }) {
  const value = signal(.32);
  const theme = useTheme();
  const time = () => theme.motion === "reduced" ? 0 : theme.transitions.control ?? 280;
  return <View style={row}>
    <DesktopGauge testID={props.id + "-gauge"} label={props.label} variant="battery" size={36} value={value()} />
    <Button size="small" testID={props.id + "-update"} label={props.text}
      onPress={() => value.update(n => n > .5 ? .32 : .91)} />
    <Text testID={props.id + "-timing"} style={css.label(theme)}>{time() + " ms"}</Text>
  </View>;
}

export function ThemePreview(props: {
  project: Project; mode: ThemeAppearance; reduced: boolean; id: string; background: Backdrop; single: boolean; controls?: boolean;
}) {
  const lang = useI18n();
  const t = (zh: string, en: string) => lang.locale().startsWith("zh") ? zh : en;
  const color = (key: string) => palette(props.project, props.mode)(key);
  const bg = () => color("background");
  const fg = () => color("foreground");
  const design = () => props.project.design;
  const id = (name: string) => props.id + "-" + name;
  const open = signal(false);
  const orders = signal(false);
  const replay = signal(0);
  const mail = signal("team@maomi.dev");
  const invalid = () => !/.+@.+\..+/.test(mail());
  const picture = signal(false);
  const motion = useTheme();
  effect(() => {
    if (props.background !== "cycle" || props.reduced || motion.motion === "reduced") return;
    const timer = setInterval(() => picture.update(value => !value), 1700);
    return () => clearInterval(timer);
  });
  const advanced = () => props.mode !== "highContrast" && canMountShader() && design().optics;
  const font = () => ({ color: fg(), fontSize: design().fontSize, lineHeight: design().lineHeight, fontWeight: design().weight });
  const rounded = () => radius(props.project);
  return <ProjectTheme scoped mode={props.mode} project={props.project} reduced={props.reduced} renderLens={advanced() ? lens : undefined}>
    <View testID={id("preview")} style={{ ...css.panel, gap: design().gap, backgroundColor: bg(), borderColor: color("border") }}>
      <View style={row}>
        <Text style={{ ...font(), ...css.grow }}>{props.project.theme.name}</Text>
        <Button size="small" testID={id("replay")} label={t("重播", "Replay")} onPress={() => replay.update(n => n + 1)} />
        <If when={!props.single}>
          <Button size="small" testID={id("page")} label={orders() ? t("概览", "Overview") : t("交易明细", "Orders")}
            onPress={() => orders.set(!orders())} />
        </If>
      </View>
      <If when={props.controls}>
        <ControlPreview id={props.id} label={t("电池电量", "Battery")} text={t("更新读数", "Update reading")} />
      </If>
      <Each of={[replay()]} key={key => key}>{() => <MotionView appear style={{ gap: design().gap }}>
        <If when={!props.single}>
          <View style={{ ...css.inset, borderRadius: rounded(), backgroundColor: color("primary"), backgroundImage: props.mode === "highContrast" ? undefined : gradient(design()) }}>
            <If when={props.background !== "solid" && props.mode !== "highContrast"}>
              <Image alt="" src={props.background === "cycle" && picture() ? sea : scene} objectFit="cover" fadeDuration={props.reduced ? 0 : 350}
                style={css.image} />
            </If>
            <GlassSurface testID={id("surface")} renderBackdrop={advanced() ? lens : undefined}
              style={css.glassSurface}>
              <Text style={{ ...font(), color: props.mode === "highContrast" ? fg() : "#172039" }}>{t("本月净收入", "Net revenue")}</Text>
              <Text style={{ ...css.title, color: props.mode === "highContrast" ? fg() : "#172039" }}>¥ 86,420.00</Text>
            </GlassSurface>
          </View>
          <MotionView visible={orders()} testID={id("table")}>
            <Table columns={[{ key: "id", title: t("订单", "Order") }, { key: "amount", title: t("金额", "Total"), align: "end" }]}
              rows={[{ id: "a", cells: ["MO-1248", "¥ 620.00"] }, { id: "b", cells: ["MO-1251", "¥ 930.00"] }]} />
          </MotionView>
          <MotionView visible={!orders()} style={css.motionView}>
            <TextField label={t("报表收件人", "Recipient")} testID={id("email")} value={mail()} onChange={mail.set} invalid={invalid()} />
            <Text style={{ ...css.help, color: color(invalid() ? "destructive" : "muted-foreground") }}>
              {invalid() ? t("请补全邮件地址", "Enter a valid email address") : t("清空地址可查看校验状态", "Clear the address to preview validation")}
            </Text>
          </MotionView>
        </If>
        <View style={row}>
          <Button testID={id("open")} label={t("打开弹窗", "Open dialog")} onPress={() => open.set(true)} />
          <Button disabled label={t("已归档", "Archived")} />
        </View>
      </MotionView>}</Each>
      <Text testID={id("values")} style={{ ...css.description, color: fg() }}>
        {["Global", "Button", "TextField", "Dialog"].map((name, i) => name + " " +
          (i ? radius(props.project, name as "Button" | "TextField" | "Dialog") : rounded()) + " px").join("   ·   ")}
      </Text>
      <Dialog testID={id("dialog")} title={t("确认发送月报？", "Send the monthly report?")}
        description={mail()} open={open()} onOpenChange={open.set}>
        <View style={row}>
          <Button label={t("取消", "Cancel")} onPress={() => open.set(false)} />
          <Button testID={id("confirm")} label={t("确认", "Confirm")} disabled={invalid()} onPress={() => open.set(false)} />
        </View>
      </Dialog>
    </View>
  </ProjectTheme>;
}
