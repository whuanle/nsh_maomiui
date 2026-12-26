// Only component families go here. Provider values, helpers and types are not views.
export const showcaseGroups = [
  {
    id: "basics", title: ["基础与状态", "Basics & states"],
    names: ["View", "Text", "Icon", "Spacer", "Separator", "Badge", "Avatar", "Button",
      "Checkbox", "Switch", "Radio", "TextField", "Select", "Tooltip", "Dialog"],
    hint: ["悬停主要操作查看提示，或补全邮箱以清除错误。", "Hover over the primary action or finish the email address to clear its error."],
  },
  {
    id: "form", title: ["表单与选择", "Forms & choices"],
    names: ["Form", "FormField", "RadioGroup", "Combobox", "NumberInput"],
    hint: ["选择配送方式、城市和数量，提交后核对下方摘要。", "Choose delivery, city and quantity, then submit to update the summary."],
  },
  {
    id: "input", title: ["输入与进度", "Input & progress"],
    names: ["Toggle", "ToggleGroup", "TextArea", "OtpInput", "Slider", "Progress"],
    hint: ["移动滑块更新进度，再试试拒绝修改、禁用和错误状态。", "Move the slider to update progress, then try rejecting edits, disabling inputs or showing errors."],
  },
  {
    id: "dates", title: ["日期与时间", "Dates & time"],
    names: ["TimeField", "DatePicker", "Calendar"],
    hint: ["选择交付日，再在月历上选择预订起止日。灰色日期不可用。", "Choose a due date and a reservation range. Dimmed dates are unavailable."],
  },
  {
    id: "navigation", title: ["导航与反馈", "Navigation & feedback"],
    names: ["Tabs", "Toolbar", "Accordion", "Skeleton", "EmptyState"],
    hint: ["切换结果状态，使用工具栏展开或收起说明。", "Switch result states and use the toolbar to expand or collapse the details."],
  },
  {
    id: "bottom", title: ["底部导航", "Bottom navigation"],
    names: ["BottomNavigation"],
    hint: ["切换平台样式，点按图标切换页面，标记已读后查看角标变化。", "Switch styles, choose a tab and mark messages as read to clear badges."],
  },
  {
    id: "interaction", title: ["链接与预览", "Links & preview"],
    names: ["Link", "Collapsible", "HoverCard", "Overlay"],
    hint: ["查看站内路径，展开详情，或用 Esc 关闭浮层。", "Follow a local link, expand the details or dismiss the overlay with Esc."],
  },
  {
    id: "commands", title: ["命令搜索", "Command search"],
    names: ["Command"],
    hint: ["输入 save，方向键移动高亮，Enter 执行命令。", "Type save, move the highlight with arrow keys and press Enter to choose."],
  },
  {
    id: "overlays", title: ["浮层与窗口", "Overlays & windows"],
    names: ["Popover", "Menu", "ContextMenu", "Sheet", "Toast", "ToastStack", "WindowAdapter", "FeedbackProvider", "Message", "Notify"],
    hint: ["点击 Message 查看顶部提示，或点击 Notify 后撤销归档。右键可打开 ContextMenu。", "Try Message, undo an archive from Notify, or right-click ContextMenu."],
  },
  {
    id: "media", title: ["图片与滚动", "Images & scrolling"],
    names: ["AvatarGroup", "Image", "Scroll"],
    hint: ["切换损坏图片查看回退内容，滚动历史记录后回到顶部。", "Try a broken image to see its fallback, then scroll through history and return to the top."],
  },
  {
    id: "layout", title: ["树与分栏", "Tree & panels"],
    names: ["Tree", "List", "Table", "SplitView", "ResizablePanelGroup", "ResizablePanel"],
    hint: ["拖动分隔条，展开树或更新最近订单。此对照案例保留部分中文文案。", "Drag a divider, expand the tree or refresh recent orders. Some comparison controls remain in Chinese."],
  },
  {
    id: "orders", title: ["订单工作台", "Order workspace"],
    names: ["SearchBox", "FilterBar", "DataTable", "Pagination", "Inspector"],
    hint: ["进入订单页，搜索订单并选中一行查看详情，再重置筛选和翻页。", "Open Orders, search and select a row to inspect it, then reset filters and change pages."],
  },
  {
    id: "environment", title: ["环境与上下文", "Environment"],
    names: ["EnvironmentProvider", "ThemeProvider", "I18nProvider", "PlatformProvider"],
    hint: ["使用上方开关与菜单，观察宿主信息、显示模式和数字格式。", "Use the controls above to inspect host details, appearance and number formatting."],
  },
  {
    id: "editing", title: ["文本编辑", "Text editing"],
    names: ["Editor", "TextView", "DiffView"],
    hint: ["输入草稿查看行列和差异，点击原稿链接或切换只读。", "Type a draft to inspect the caret and diff. Follow the original link or enable read-only mode."],
  },
  {
    id: "plot", title: ["数据绘图", "Plotting"],
    names: ["Plot", "PlotAxis", "Bar"],
    hint: ["悬停查看柱形数据，切换加载和空数据状态。", "Hover over a bar, then toggle loading and empty states."],
  },
  {
    id: "platform", title: ["平台 · 画布与窗体", "Platform · Canvas & windows"],
    names: ["PlatformGate", "Canvas", "CustomWindow", "WindowTitleBar"],
    hint: ["启用画布绘制进度，或在桌面打开透明窗体调整边框和背景。", "Draw progress or open a desktop window to adjust its border and background."],
  },
  {
    id: "experimental", title: ["实验 · 选色", "Experimental · Color"],
    names: ["ColorPicker", "ColorSwatch"],
    hint: ["点击色块修改标记色。实验组件的接口可能变更。", "Choose a swatch to change the marker. Experimental APIs may change."],
  },
] as const;

export type ShowcaseGroup = typeof showcaseGroups[number];
export const showcaseIndex = showcaseGroups.flatMap(group =>
  group.names.map(name => ({ name, group }))).sort((a, b) => a.name.localeCompare(b.name));

export function findComponents(query: string) {
  const key = query.trim().toLowerCase();
  if (!key) return [];
  return showcaseIndex.filter(({ name }) => name.toLowerCase().includes(key))
    .sort((a, b) => a.name.length - b.name.length);
}
