import { computed, effect, openUrl, signal, Text, View } from "nsh";
import { availableWidth, Button, Sheet, Tabs, typography, useFeedback, useI18n, useTheme } from "maomi-ui";
import { CopyButton } from "maomi-ui-designs";
import { Editor, type EditorRef } from "maomi-ui-editor";
import { galleryDocUrl } from "./galleryDocs";
import { gallerySources } from "./gallerySources";
import type { ShowcaseGroup } from "./showcaseCatalog";

const repository = "https://github.com/whuanle/nsh_maomiui/blob/main/";

async function openInBrowser(url: string) {
  try { return (await openUrl(url)).opened; }
  catch { return false; }
}

function useLabels(group: ShowcaseGroup, name: string) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const title = () => {
    if (group.id === "basics") {
      if (name === "Avatar") return i18n.t("playground.primitives");
      if (name === "Checkbox") return i18n.t("playground.controls");
      if (name === "Dialog") return i18n.t("playground.composites");
    }
    return name || t(group.title[0], group.title[1]);
  };
  return { t, title };
}

export function DemoLinks(props: {
  group: ShowcaseGroup; name: string; snippet?: () => string; onCode: () => void;
}) {
  const theme = useTheme();
  const i18n = useI18n();
  const { message } = useFeedback();
  const { t, title } = useLabels(props.group, props.name);
  async function openDocs() {
    const url = galleryDocUrl(props.group.id, props.name, i18n.locale());
    if (!await openInBrowser(url)) {
      message.error({ key: "gallery-docs", content: t("无法打开浏览器", "Browser unavailable") });
    }
  }
  const suffix = props.name ? "-" + props.name : "";
  return <View style={{ flexGrow: props.group.id === "basics" ? 1 : 0, justifyContent: "flex-end" }}>
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
      <Button size="small" variant="text" testID={"gallery-code" + suffix}
        label={t("查看代码", "View code")} accessibilityHint={title()} onPress={props.onCode} />
      <View style={{ width: 1, height: 12, backgroundColor: theme.tokens.border }} />
      <Button size="small" variant="text" testID={"gallery-docs" + suffix}
        label={t("打开文档", "Open docs")} onPress={openDocs}
        accessibilityHint={t("在浏览器中打开 ", "Open in browser · ") + title()} />
      <If when={!!props.snippet}>
        <View style={{ width: 1, height: 12, backgroundColor: theme.tokens.border }} />
        <CopyButton testID={"gallery-copy" + suffix} size="small" variant="text" value={props.snippet!()}
          labels={{ idle: props.name === "Button" ? t("复制所选按钮", "Copy selected button") : t("复制按钮", "Copy button") }} />
      </If>
    </View>
  </View>;
}

export function GalleryCode(props: { group: ShowcaseGroup; name: string; close: () => void }) {
  const theme = useTheme();
  const { name } = props;
  const { t, title } = useLabels(props.group, name);
  const source = gallerySources[props.group.id];
  const range = source.sections[name];
  const origin = source.files[range?.[0] ?? 0].path;
  const path = signal(origin);
  const content = signal("");
  const failed = signal(false);
  const feedback = signal("");
  const retry = signal(0);
  const paths = source.files.map(file => file.path);
  const options = paths.map(key => {
    const label = key.split("/").pop()!;
    return { key, label: paths.some(other => other !== key && other.endsWith("/" + label)) ? key : label };
  });
  let editor: EditorRef;
  const section = () => path() === origin && range;
  const decorations = computed(() => {
    const focus = section();
    if (!focus) return [];
    return [{
      range: { start: { line: focus[1], column: 0 }, end: { line: focus[2], column: 0 } },
      gutter: { style: { backgroundColor: theme.tokens.accent } },
    }];
  });
  async function openSource() {
    if (!await openInBrowser(repository + path())) feedback.set(t("无法打开浏览器", "Browser unavailable"));
  }
  effect(() => {
    retry();
    const file = source.files.find(item => item.path === path());
    feedback.set("");
    failed.set(!file);
    content.set("");
    if (!file) return;
    let stale = false;
    void fetch(file.url).then(response => {
      if (!response.ok) throw new Error("Asset unavailable");
      return response.text();
    }).then(text => {
      if (!stale) content.set(text);
    }).catch(() => { if (!stale) failed.set(true); });
    return () => { stale = true; };
  });
  return <Sheet testID="gallery-reader" side="right" open onOpenChange={open => { if (!open) props.close(); }}>
    <View style={{ flex: 1, gap: 8, width: Math.min(availableWidth(18), Math.max(510, Math.min(940, availableWidth() * 0.64))) }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
        <View style={{ flex: 1 }}>
          {/* Keep the highlight on the tab itself when filenames wrap to multiple rows. */}
          <Tabs testID="gallery-tabs" accessibilityLabel={t("示例文件", "Example files")} variant="line" size="small"
            indicatorClass="opacity-0!" itemClass="selected:bg-accent!"
            value={path()} options={options} onValueChange={path.set} />
        </View>
        <Button size="small" appearance="subtle" label="GitHub" testID="gallery-github" onPress={openSource} />
        <Button size="small" appearance="subtle" label="×" testID="gallery-close-code"
          accessibilityLabel={t("关闭代码", "Close code")} onPress={props.close} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text testID="gallery-file" style={{ ...typography.caption, flex: 1, color: theme.tokens.textSecondary }}>{path()}</Text>
        <If when={!!section() && !!content()}>
          <Button testID="gallery-location" size="small" variant="text" label={"L" + (range[1] + 1) + "–" + range[2]}
            accessibilityHint={t("定位到示例 ", "Jump to example · ") + title()} onPress={() => editor.revealLineAtTop(range[1])} />
        </If>
        <CopyButton testID="gallery-copy" size="small" labels={{ idle: t("复制文件", "Copy file") }} value={content()} disabled={!content()}
          onCopied={() => feedback.set(t("已复制", "Copied"))}
          onError={() => feedback.set(t("复制失败，可在代码框中手动复制", "Select and copy the code manually"))} />
      </View>
      <If when={failed()}><Button testID="gallery-retry" label={t("读取失败，重试", "Retry loading")}
        onPress={() => retry.update(n => n + 1)} /></If>
      <If when={!!content()}>
        <Editor testID="gallery-source" language={path()} value={content()} readOnly lineNumbers highlighting
          ref={ref => { editor = ref; if (section()) ref.revealLineAtTop(range[1]); }}
          decorations={decorations()} variant="outlined" softWrap
          accessibilityLabel={path()} style={{ flex: 1 }} />
        <If when={source.assets.length > 0}>
          <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
            {t("本地资源  ", "Local assets  ") + source.assets.join(", ")}
          </Text>
        </If>
      </If>
      <If when={!!feedback()}><Text testID="gallery-feedback" accessibilityLiveRegion="polite"
        style={{ color: theme.tokens.text }}>{feedback()}</Text></If>
    </View>
  </Sheet>;
}
