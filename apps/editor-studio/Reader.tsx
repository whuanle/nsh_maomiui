import { keymap, Scroll, Text, token, View } from "nsh";
import { TextView, type TextViewDocument } from "maomi-ui-editor/view";
import { html, type DocumentState } from "./Documents";

function styles(size: number) {
  return {
    root: { fontSize: size, lineHeight: size + 10, color: token("foreground") },
    heading1: { fontSize: size + 11, lineHeight: size + 21 },
    heading2: { fontSize: size + 4, lineHeight: size + 12 },
    link: { color: token("primary") },
    codeBlock: { backgroundColor: token("background"), borderRadius: 8 },
  };
}

export function Reader(props: {
  state: DocumentState; fontSize: number; onLink: (url: string) => void; split: boolean;
}) {
  const { state } = props;
  const onLinkPress = ({ url }: { url: string }) => props.onLink(url);
  return <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
    <If when={props.split}>
      <Text style={{ fontSize: 13, lineHeight: 30, color: token("muted-foreground") }}>
        {html(state.name()) ? "HTML 预览" : "Markdown 预览"}
      </Text>
    </If>
    <Scroll testID="studio-scroll" contentOffset={{ y: state.previewY }}
      onScroll={({ offset }) => { state.previewY = offset.y; }}
      style={{ flex: 1, backgroundColor: token("card"), borderColor: token("border"), borderWidth: 1, borderRadius: 8 }}
      contentStyle={{ padding: props.split ? 20 : 36 }}>
      <View style={{ width: "100%", maxWidth: 760, alignSelf: "center" }}>
        {html(state.name())
          ? <TextView testID="studio-preview" html={state.doc.text()} styles={styles(props.fontSize)} onLinkPress={onLinkPress} />
          : <TextView testID="studio-preview" markdown={state.doc.text()} styles={styles(props.fontSize)} onLinkPress={onLinkPress} />}
      </View>
    </Scroll>
  </View>;
}

// The third TextView input is a typed document. Build the key labels for this host.
export function Guide() {
  const keys = [
    ["mod+o", "打开本地文件"], ["mod+n", "新建代码文件"], ["mod+s", "保存并核对磁盘内容"],
    ["mod+shift+s", "另存为"], ["mod+w", "关闭当前文档"], ["mod+f", "查找和替换"],
    ["mod+z", "撤销"], ["mod+shift+z", "重做"], ["mod+b", "切换图文粗体"],
  ];
  const guide: TextViewDocument = { blocks: [
    { type: "heading", level: 1, content: [{ type: "text", text: "编辑器使用指南" }] },
    { type: "paragraph", content: [{ type: "text", text: "左侧示例可直接编辑。修改只留在本窗口，保存时再选择本地路径。切换文档会保留草稿和撤销记录。右上角的「示例代码」可查看和复制当前页的实现。" }] },
    { type: "paragraph", content: [{ type: "strong", content: [{ type: "text", text: "自定义工具栏  " }] },
      { type: "text", text: "点击查找替换右侧的调节图标，可隐藏或移动按钮，也可以添加插入时间、行内代码或切换注释。图文和源码的配置分别自动保存到本机，重启后恢复。点击「恢复默认」可清除当前类型的配置。查看 Tools.tsx 和 ToolbarSettings.tsx 可了解接入方式。" }] },
    { type: "heading", level: 2, content: [{ type: "text", text: "文件与格式" }] },
    { type: "paragraph", content: [{ type: "strong", content: [{ type: "text", text: "图文笔记  " }] },
      { type: "text", text: "选中文字后使用工具栏，悬停可查看按钮说明。图片嵌入 .maomi 文件，每张最多 2 MiB。光标进入表格可增删行列，Tab 移到下一格。审阅时对比结构化 JSON。" }] },
    { type: "paragraph", content: [{ type: "strong", content: [{ type: "text", text: "源码与阅读  " }] },
      { type: "text", text: "选择多行后按 Tab 或 Shift + Tab 调整缩进。Markdown 与 HTML 可切换源码、分栏和阅读。预览不运行脚本，链接只显示地址，源码不会转换成图文笔记。" }] },
    { type: "paragraph", content: [{ type: "strong", content: [{ type: "text", text: "本地保存  " }] },
      { type: "text", text: "支持 8 MiB 以内的 UTF-8 文件，保留 BOM 和统一的 LF 或 CRLF。打开的文件首次保存需要重新选定位置以授权写入。磁盘内容变更时，请另存副本。" }] },
    { type: "heading", level: 2, content: [{ type: "text", text: "键盘快捷键" }] },
    ...keys.map(([key, label]) => ({
      type: "paragraph" as const, content: [
        { type: "keyboard" as const, text: keymap.label(key) },
        { type: "text" as const, text: "   " + label },
      ],
    })),
  ] };
  return <Scroll testID="editor-guide" style={{ flex: 1 }} contentStyle={{ padding: 28 }}>
    <View style={{ width: "100%", maxWidth: 720, alignSelf: "center" }}>
      <TextView document={guide} styles={styles(15)} />
    </View>
  </Scroll>;
}
