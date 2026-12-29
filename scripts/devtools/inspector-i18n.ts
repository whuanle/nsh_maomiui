import { createI18n, useI18n } from "./framework/ui/design/i18n";
import { devToolsOptions } from "./framework/shell/devtools";

// Keep the two texts together so a new action cannot ship in just one language.
const messages = {
  enable: ["启用开发者工具", "Enable DevTools"],
  inspector: ["组件检查器", "Component inspector"],
  language: ["语言", "Language"],
  followApp: ["跟随应用", "Follow app"],
  zh: ["中文", "中文"],
  en: ["English", "English"],
  disabled: ["已禁用", "Disabled"],
  selected: ["已选中", "Selected"],
  invalidKey: ["请检查按键名称，避免重复或系统保留键", "Use valid, distinct shortcuts that are not reserved by the system."],
  hideCode: ["隐藏源码", "Hide source"],
  viewCode: ["查看源码", "View source"],
  hideCodeHelp: ["隐藏 TSX 源码栏", "Hide the TSX source pane"],
  viewCodeHelp: ["查看所选组件的 TSX 源码", "View TSX for the selected component"],
  dock: ["停靠主窗", "Dock"],
  detach: ["独立窗口", "Undock"],
  dockHelp: ["将检查器停靠到主窗口", "Dock the inspector in the main window"],
  detachHelp: ["在独立窗口中打开检查器", "Open the inspector in a separate window"],
  settings: ["设置", "Settings"],
  hideSettings: ["收起设置", "Hide settings"],
  showSettings: ["查看构建模式，设置调试快捷键", "View build mode, language and shortcuts"],
  close: ["关闭", "Close"],
  closeHelp: ["关闭检查器", "Close inspector"],
  devBuild: ["开发构建", "Development"],
  releaseBuild: ["发布构建", "Release"],
  mode: ["{build}  ·  检查器已启用  ·  留空取消绑定", "{build}  ·  Inspector on  ·  Clear a shortcut to unbind"],
  toggle: ["开关", "Toggle"],
  pick: ["拾取", "Pick"],
  toggleShortcut: ["面板快捷键", "Toggle inspector shortcut"],
  pickShortcut: ["拾取快捷键", "Pick element shortcut"],
  disable: ["禁用工具", "Disable tools"],
  reset: ["恢复默认", "Reset shortcuts"],
  apply: ["应用", "Apply"],
  cancelPick: ["取消拾取", "Cancel picking"],
  pickElement: ["拾取元素", "Pick element"],
  pickHelp: ["在主窗口拾取元素", "Pick an element in the main window"],
  locate: ["定位选中", "Reveal selection"],
  locateHelp: ["清除搜索，定位到当前选中的组件", "Clear search and reveal the selected component"],
  search: ["搜索组件树", "Search component tree"],
  searchHint: ["搜索组件、ID、角色或名称", "Component, ID, role or name"],
  clear: ["清空", "Clear"],
  clearHelp: ["清空搜索内容", "Clear search"],
  tree: ["实时组件树", "Live component tree"],
  match: ["{count} 个匹配", "{count} match"],
  matches: ["{count} 个匹配", "{count} matches"],
  compact: ["精简树", "Compact tree"],
  full: ["完整树", "Full tree"],
  showFull: ["显示完整树，包含未命名的布局层", "Show the full tree, including unnamed layout views"],
  showCompact: ["精简组件树，隐藏未命名的布局层", "Hide unnamed layout views"],
  expandAll: ["全部展开", "Expand all"],
  expandHelp: ["展开所有组件层级", "Expand all levels"],
  collapseAll: ["折叠", "Collapse all"],
  collapseHelp: ["折叠所有组件，只保留根节点", "Collapse the tree to its root"],
  noMatches: ["没有匹配的组件", "No matching components"],
  loading: ["正在读取主窗口…", "Reading main window…"],
  collapse: ["折叠 {name}", "Collapse {name}"],
  expand: ["展开 {name}", "Expand {name}"],
  hideDetails: ["收起元素详情", "Collapse details"],
  showDetails: ["展开元素详情", "Expand details"],
  hideDetailsHelp: ["收起详情，为组件树腾出空间", "Collapse details to give the tree more space"],
  selectElement: ["请选择一个元素", "Select an element"],
  copied: ["已复制", "Copied"],
  copySelector: ["复制选择器", "Copy selector"],
  copyPosition: ["复制位置", "Copy location"],
  copySelectorHelp: ["复制元素的 ID 选择器", "Copy the element’s ID selector"],
  copyPositionHelp: ["复制源码路径和行号", "Copy the source path and line number"],
  id: ["组件 ID", "ID"],
  unset: ["未设置", "Not set"],
  semantics: ["语义", "Semantics"],
  component: ["组件", "Component"],
  row: ["业务行", "Data row"],
  width: ["宽", "W"],
  height: ["高", "H"],
  layout: ["布局", "Layout"],
  bounds: ["可测子项的合并范围（pt）", "Combined bounds of measured children (pt)"],
  source: ["源码", "Source"],
  styles: ["声明样式", "Declared styles"],
  noKey: ["快捷键已关闭", "No shortcut"],
  nodeSource: ["节点源码", "Source"],
  caller: ["业务调用", "Call site"],
  wrapOff: ["关闭自动换行", "Turn off word wrap"],
  wrapOn: ["开启自动换行", "Turn on word wrap"],
  revealSource: ["重新定位到选中代码", "Reveal highlighted code"],
  copyCode: ["复制高亮代码", "Copy highlighted code"],
  closeSource: ["关闭源码栏", "Close source pane"],
  editor: ["只读 TSX 源码 {path}", "Read-only TSX source for {path}"],
  template: ["行分组 · 单元格模板", "Row group · Cell template"],
  range: ["第 {start} – {end} 行    ·    只读", "Lines {start}–{end}    ·    Read-only"],
  line: ["第 {start} 行    ·    只读", "Line {start}    ·    Read-only"],
  noSource: ["请选择有源码位置的组件", "Select a component with a source location"],
} satisfies Record<string, [string, string]>;

export type InspectorKey = keyof typeof messages;
export function inspectorLocale(tag: string) {
  return /^zh(?:[-_]|$)/i.test(tag) ? "zh-CN" : "en-US";
}

function dictionary(locale: "zh-CN" | "en-US", index: 0 | 1) {
  return createI18n({ locale, messages: Object.fromEntries(
    Object.entries(messages).map(([key, pair]) => [key, pair[index]]),
  ) });
}
const dictionaries = { "zh-CN": dictionary("zh-CN", 0), "en-US": dictionary("en-US", 1) };

export function inspectorText(appLocale: () => string) {
  return (key: InspectorKey, params?: Record<string, unknown>) => {
    const choice = devToolsOptions().locale;
    const locale = inspectorLocale(!choice || choice === "auto" ? appLocale() : choice);
    return dictionaries[locale].t(key, params);
  };
}

export function useInspectorText() {
  const app = useI18n();
  return inspectorText(() => app.locale());
}
