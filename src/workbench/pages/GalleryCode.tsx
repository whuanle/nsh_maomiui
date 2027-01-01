import { computed, effect, openUrl, signal, Text, View } from "nsh";
import { Button, Select, typography, useI18n, useTheme } from "maomi-ui";
import { CopyButton } from "maomi-ui-designs";
import { Editor } from "maomi-ui-editor";
import app from "../../../nsh.json";
import { gallerySources } from "./gallerySources";
import type { ShowcaseGroup } from "./showcaseCatalog";

const docs: Partial<Record<ShowcaseGroup["id"], string>> = {
  chatStudio: "ai-conversation-ui", editorStudio: "editor-studio", plotStudio: "plot-studio",
  marks: "plot-studio", explorer: "plot-studio", video: "video-studio", browser: "webview-studio", terminalStudio: "terminal-studio",
  desktopStudio: "desktop-studio", floating: "floating-window", themeStudio: "theme-studio",
  glass: "glass", glassStudio: "glass", motion: "motion", native: "gallery-samples", lab: "gallery-samples",
};

export function GalleryCode(props: { group: ShowcaseGroup; reset: () => void }) {
  const i18n = useI18n();
  const theme = useTheme();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const source = computed(() => gallerySources[props.group.id]);
  const visible = signal(false);
  const selected = signal("");
  const code = signal("");
  const failed = signal(false);
  const feedback = signal("");
  const retry = signal(0);
  async function openFile(file: string) {
    try { await openUrl("https://github.com/whuanle/nsh_maomiui/blob/main/" + file); }
    catch { feedback.set(t("无法打开浏览器", "Browser unavailable")); }
  }
  const options = computed(() => [...source().files.map(file => ({ value: file.path, title: file.path })),
    { value: "App.tsx", title: "App.tsx" }]);
  const path = () => options().some(item => item.value === selected()) ? selected() : source().files[0].path;
  const metadata = () => source().packages.map(pkg => {
    const dep = app.dependencies[pkg as keyof typeof app.dependencies];
    return pkg + " " + dep.version.slice(1);
  }).join("  ·  ");
  effect(() => {
    retry();
    const example = source();
    const file = example.files.find(item => item.path === path());
    feedback.set("");
    failed.set(false);
    code.set("");
    if (!visible()) return;
    if (!file) { code.set(example.entry); return; }
    let stale = false;
    void fetch(file.url).then(response => {
      if (!response.ok) throw new Error("Asset unavailable");
      return response.text();
    }).then(text => { if (!stale) code.set(text); }, () => { if (!stale) failed.set(true); });
    return () => { stale = true; };
  });
  return <View style={{ gap: 10 }}>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <Button size="small" testID="gallery-code" expanded={visible()}
        label={visible() ? t("收起代码", "Hide code") : t("查看代码", "View code")}
        onPress={() => visible.set(!visible())} />
      <Button size="small" label={t("重置示例", "Reset")} testID="gallery-reset" onPress={props.reset} appearance="secondary" />
      <Text style={{ ...typography.caption, color: theme.tokens.textSecondary, flexShrink: 1 }}>{metadata()}</Text>
    </View>
    <If when={visible()}>
      <View style={{ gap: 8, padding: 12, backgroundColor: theme.tokens.base, borderRadius: 10 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <Select testID="gallery-file" accessibilityLabel={t("示例文件", "Example file")} value={path()}
              items={options()} onChange={value => selected.set(value ?? "")} />
          </View>
          <CopyButton testID="gallery-copy" value={code()} disabled={!code()}
            onCopied={() => feedback.set(t("已复制", "Copied"))}
            onError={() => feedback.set(t("复制失败，可在代码框中手动复制", "Select and copy the code manually"))} />
          <Button size="small" appearance="subtle" label={t("使用文档", "Docs")}
            onPress={() => void openFile("docs/" + (docs[props.group.id] ?? "gallery") + ".md")} />
          <Button size="small" appearance="subtle" label="GitHub"
            onPress={() => void openFile(path() === "App.tsx" ? source().files[0].path : path())} />
        </View>
        <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
          {t("按上方路径复制各文件，使用 App.tsx 启动。", "Copy each file at its shown path and launch App.tsx.") +
            (source().assets.length ? t("  本地资源  ", "  Local assets  ") + source().assets.join(", ") : "")}
        </Text>
        <If when={!!feedback()}><Text testID="gallery-feedback" accessibilityLiveRegion="polite"
          style={{ color: theme.tokens.text }}>{feedback()}</Text></If>
        <If when={failed()}><Button testID="gallery-retry" label={t("读取失败，重试", "Retry loading")}
          onPress={() => retry.update(n => n + 1)} /></If>
        <If when={!!code()}>
          <Editor testID="gallery-source" language={path()} value={code()} readOnly lineNumbers highlighting
            variant="outlined" softWrap={false} accessibilityLabel={path()} style={{ height: 318 }} />
        </If>
      </View>
    </If>
  </View>;
}
