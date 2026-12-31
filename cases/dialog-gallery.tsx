import { signal, View } from "nsh";
import { Button, Dialog, Switch, Text, ThemeProvider, useI18n } from "maomi-ui";
import { liquidGlass } from "maomi-ui-designs/glass";

export function DialogGallery() {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const glass = signal(false);
  const open = signal(false);
  const disabled = signal(false);
  const result = signal("");
  return <View testID="dialog-gallery" style={{ gap: 16, padding: 20 }} class="bg-card border border-border rounded-xl">
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 18 }}>
      <Switch testID="demo-glass" checked={glass()} onChange={glass.set} label={t("液态玻璃", "Liquid glass")} />
      <Switch checked={disabled()} onChange={disabled.set} label={t("禁用确认", "Disable confirmation")} />
    </View>
    <ThemeProvider kits={glass() ? [liquidGlass] : []}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <Button testID="demo-open" label={t("打开弹窗", "Open dialog")} onPress={() => open.set(true)} />
        <Text testID="demo-event" accessibilityLiveRegion="polite" class="text-muted-foreground">
          {result() ? "onOpenChange · " + result() : t("按 Esc 也可关闭", "Esc also dismisses the dialog")}
        </Text>
      </View>
      <Dialog testID="demo-dialog" open={open()} title={t("保存视图？", "Save view?")}
        description={t("确认后将保留当前筛选条件。", "Confirm to keep the current filters.")}
        confirmDisabled={disabled()} onConfirm={() => result.set("confirm")}
        onOpenChange={(value, reason) => { open.set(value); result.set(reason); }} />
    </ThemeProvider>
  </View>;
}
