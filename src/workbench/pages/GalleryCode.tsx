import { effect, openUrl, signal, Text, View, type ViewRef } from "nsh";
import { Button, Tabs, typography, useFeedback, useI18n, useLayoutWidth, useTheme } from "maomi-ui";
import { CopyButton } from "maomi-ui-designs";
import { Editor } from "maomi-ui-editor";
import { galleryDocUrl } from "./galleryDocs";
import { exampleText, type ExampleFile } from "./galleryExample";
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
  group: ShowcaseGroup; name: string; snippet?: () => string;
  expanded: boolean; inline: boolean; onCode: () => void;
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
  return <View style={{ alignSelf: "stretch", gap: 6, minWidth: 0,
    flexGrow: props.inline ? 0 : 1, justifyContent: "flex-end" }}>
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}
      onKeyDown={event => { if (props.expanded && event.key === "Escape") props.onCode(); }}>
      <Button size="small" variant="text" testID={"gallery-code" + suffix}
        expanded={props.expanded} label={props.expanded ? t("收起代码", "Hide code") : t("查看代码", "View code")}
        accessibilityHint={title()} onPress={props.onCode} />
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
    <If when={props.expanded && props.inline}>
      <GalleryCode group={props.group} name={props.name} close={props.onCode} />
    </If>
  </View>;
}

export function GalleryCode(props: { group: ShowcaseGroup; name: string; close: () => void }) {
  const theme = useTheme();
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 360;
  const { t } = useLabels(props.group, props.name);
  const source = gallerySources[props.group.id];
  const section = source.sections[props.name];
  const files = section.files.map(tab => ({ ...source.files[tab.file], tab }));
  const { assets } = section;
  const path = signal(files[0].path);
  const content = signal("");
  const nativeStyle = signal("");
  const failed = signal(false);
  const feedback = signal("");
  const retry = signal(0);
  let pendingReveal: ViewRef | undefined;
  const options = files.map(({ path: key }) => {
    const label = key.split("/").pop()!;
    return { key, label: files.some(other => other.path !== key && other.path.endsWith("/" + label)) ? key : label };
  });
  async function openSource() {
    if (!await openInBrowser(repository + path())) feedback.set(t("无法打开浏览器", "Browser unavailable"));
  }
  async function load(tab: ExampleFile) {
    const response = await fetch(source.files[tab.file].url);
    if (!response.ok) throw new Error("Asset unavailable");
    return exampleText(await response.text(), tab);
  }
  const copyFailed = () => feedback.set(t("复制失败，请手动选择代码", "Select and copy the code manually"));
  effect(() => {
    retry();
    const { tab } = files.find(item => item.path === path())!;
    feedback.set("");
    failed.set(false);
    content.set("");
    nativeStyle.set("");
    let stale = false;
    void Promise.all([load(tab), tab.native ? load(tab.native) : ""]).then(([text, native]) => {
      if (stale) return;
      nativeStyle.set(native);
      content.set(text);
    }).catch(() => { if (!stale) failed.set(true); });
    return () => { stale = true; };
  });
  return (
    <View testID="gallery-reader" style={{ gap: 6, minWidth: 0 }} onLayout={layout.onLayout}
      onKeyDown={event => { if (event.key === "Escape") props.close(); }}>
      <If when={options.length > 1}>
        <Tabs testID="gallery-tabs" accessibilityLabel={t("示例文件", "Example files")} variant="line" size="small"
          indicatorClass="opacity-0!" itemClass="selected:bg-accent!"
          value={path()} options={options} onValueChange={path.set} />
      </If>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
        <Text testID="gallery-file" style={{ ...typography.caption, flexGrow: 1, color: theme.tokens.textSecondary }}>
          {path().split("/").pop()}
        </Text>
        <Button size="small" variant="text" label="GitHub" testID="gallery-github" onPress={openSource} />
        <If when={!!nativeStyle()}>
          <CopyButton testID="gallery-copy-native" size="small" variant="text"
            labels={{ idle: t("复制 NSH 样式", "Copy NSH styles") }} value={nativeStyle()} onError={copyFailed} />
        </If>
        <CopyButton testID="gallery-copy" size="small" labels={{ idle: path().endsWith(".css") ? t("复制 CSS", "Copy CSS") : t("复制代码", "Copy code") }}
          value={content()} disabled={!content()} onError={copyFailed} />
      </View>
      <If when={!!nativeStyle()}>
        <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
          {t("在 NSH 工程里，点击「复制 NSH 样式」并保存为 ", "For NSH, use “Copy NSH styles” and save as ") + path().split("/").pop() + ".ts"}
        </Text>
      </If>
      <If when={failed()}><Button testID="gallery-retry" label={t("读取失败，重试", "Retry loading")}
        onPress={() => retry.update(n => n + 1)} /></If>
      <If when={!!content()}>
        <Editor testID="gallery-source" language={path()} value={content()} readOnly lineNumbers={!compact()} folding={!compact()} highlighting
          variant="outlined" softWrap accessibilityLabel={path()} ref={ref => { pendingReveal = ref.node; }}
          onLayout={({ bounds }) => {
            if (!pendingReveal || !bounds.size.width || !bounds.size.height) return;
            const node = pendingReveal;
            pendingReveal = undefined;
            node.reveal({ vertical: "nearest", animated: false });
          }}
          fontSize={compact() ? 12 : 13} style={{ height: Math.min(compact() ? 272 : 340, Math.max(120, content().split("\n").length * 20 + 16)) }} />
        <If when={assets.length > 0}>
          <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
            {t("本地资源  ", "Local assets  ") + assets.join(", ")}
          </Text>
        </If>
      </If>
      <If when={!!feedback()}><Text testID="gallery-feedback" accessibilityLiveRegion="polite"
        style={{ color: theme.tokens.text }}>{feedback()}</Text></If>
    </View>
  );
}
