import { computed, signal, Text, token, View } from "nsh";
import { Button, Dialog, TextField, ThemeProvider, useI18n } from "maomi-ui";
import { MotionSwitch } from "maomi-ui-designs";
import { desktopTools, ToolLauncher } from "maomi-ui-designs/desktop";
import { liquidGlass } from "maomi-ui-designs/glass";
import { softFade } from "maomi-ui-designs/fade";

export function KitsExample() {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const tools = computed(() => [
    { key: "count", label: t("字符统计", "Count"), keywords: ["count", "统计"] },
    { key: "upper", label: t("转为大写", "Uppercase"), keywords: ["upper", "大写"] },
    { key: "trim", label: t("清理空格", "Trim"), keywords: ["trim", "空格"] },
  ]);
  const active = signal("count");
  const draft = signal("  Hello, Maomi!  ");
  const open = signal(false);
  const result = (key: string) => key === "count"
    ? Array.from(draft()).length + t(" 个字符", " characters")
    : key === "upper" ? draft().toUpperCase() : draft().trim();

  return (
    <ThemeProvider kits={[desktopTools, liquidGlass, softFade]}>
      <View testID="kits-example" style={{ padding: 20, gap: 18, borderRadius: 20, backgroundColor: token("card") }}>
        <Text style={{ color: token("foreground"), fontWeight: "600", fontSize: 20 }}>{t("文本工具箱", "Text tools")}</Text>
        <ToolLauncher testID="tools" items={tools()} selected={active()} onLaunch={active.set} />
        <TextField testID="source" label={t("原文", "Source")} value={draft()} onChange={draft.set} />
        <MotionSwitch value={active()} render={key => (
          <View style={{ padding: 16, backgroundColor: token("secondary"), borderRadius: 12 }}>
            <Text style={{ fontSize: 16, color: token("foreground") }}>{result(key)}</Text>
          </View>
        )} />
        <Button testID="inspect" label={t("查看结果", "Show result")} onPress={() => open.set(true)} />
        <Dialog testID="details" title={t("处理结果", "Result")} open={open()} onOpenChange={open.set}>
          <Text style={{ color: token("foreground") }}>{result(active())}</Text>
          <Button testID="close-result" label={t("关闭", "Close")} onPress={() => open.set(false)} />
        </Dialog>
      </View>
    </ThemeProvider>
  );
}
