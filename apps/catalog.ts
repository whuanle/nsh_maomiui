// Used by the desktop catalogue and the build checks. Entries are relative to the repository root.
export const categories = ["全部", "办公协作", "数据与媒体", "设计工具", "开发工具"] as const;
export interface Demo {
  id: string;
  name: string;
  title: string;
  category: Exclude<typeof categories[number], "全部">;
  entry: string;
  module: string;
  issue?: number;
  steps: string[];
  extra?: { label: string; command: string };
}

export const demos = [
  {
    id: "plot", name: "Maomi Insights", title: "能耗分析与设备监控", category: "数据与媒体",
    entry: "apps/plot-studio", module: "maomi-ui-plot", issue: 4,
    steps: ["选择日期与园区，切换用电量和费用。", "点选柱形查看明细，用移峰测算比较电费。", "进入设备监控，注入尖峰，暂停并回看模拟数据。"],
  },
  {
    id: "video", name: "Maomi Player", title: "音视频播放与片段笔记", category: "数据与媒体",
    entry: "apps/video-studio", module: "maomi-ui-video", issue: 5,
    steps: ["点击样片笔记，跳到对应画面。", "输入备注，标记时间点并复制全部笔记。", "拖入本地文件或 M3U 列表。多音轨与 RTSP 需 FFmpeg。"],
    extra: { label: "FFmpeg 模式", command: "node examples/video/launch.mjs run Player.tsx" },
  },
  {
    id: "chat", name: "Maomi Chat", title: "AI 对话与工具审批", category: "办公协作",
    entry: "apps/chat-studio", module: "maomi-ui-chat", issue: 2,
    steps: ["从预设提问开始，查看离线助手的执行过程。", "批准工具操作，核对图表，再撤销变更。", "在模型连接中添加自己的兼容网关。"],
  },
  {
    id: "editor", name: "Maomi Editor", title: "多文档编辑与差异审阅", category: "办公协作",
    entry: "apps/editor-studio", module: "maomi-ui-editor", issue: 3,
    steps: ["打开图文便笺，选中文字调整格式。", "打开 Markdown 并切换分栏预览。", "编辑内容，进入审阅，对比修改前后的文本。"],
  },
  {
    id: "webview", name: "Maomi Browser", title: "网页浏览与阅读收藏", category: "开发工具",
    entry: "apps/webview-studio", module: "maomi-ui-webview", issue: 6,
    steps: ["在内置网页写便签，测试网页和桌面的双向消息。", "输入文档地址并添加收藏，切换标签页。", "选择本地 HTML，以关闭脚本的方式阅读。"],
  },
  {
    id: "terminal", name: "Maomi Terminal", title: "日志检索与分屏终端", category: "开发工具",
    entry: "apps/terminal-studio", module: "maomi-ui-terminal", issue: 7,
    steps: ["载入本地示例日志，在快照中查找关键字。", "并排查看会话，调整字号与配色。", "要输入真实命令，请用下方 PTY 命令启动。需要 Rust 与 Cargo。"],
    extra: { label: "本地 PTY", command: "node apps/terminal-studio/start.mjs" },
  },
  {
    id: "desktop", name: "Maomi Transfer", title: "文件传输与失败恢复", category: "办公协作",
    entry: "apps/desktop-studio", module: "maomi-ui-designs/desktop", issue: 10,
    steps: ["添加示例文件，暂停其中一项。", "模拟断线，恢复后只重试失败项。", "校验本地副本，移除记录后撤销。文件不会上传。"],
  },
  {
    id: "glass", name: "Maomi Glass", title: "专注时钟与玻璃材质", category: "设计工具",
    entry: "apps/glass-studio", module: "maomi-ui-designs/glass", issue: 11,
    steps: ["启动专注计时，切换玻璃预设。", "调节材质，对比不同背景下的文字与边框。", "打开控制中心，观察局部、独立窗和全局样式。"],
  },
  {
    id: "shader", name: "Maomi Prism", title: "着色器与风景创作", category: "设计工具",
    entry: "apps/shader-studio", module: "maomi-ui-shader",
    steps: ["选择一组配色，调整山峦和光线。", "对比着色器与静态预览，缺少 GPU 支持时自动回退。", "导出 SVG，在其他项目中使用。"],
  },
  {
    id: "theme", name: "Maomi Theme Studio", title: "主题预设与样式覆盖", category: "设计工具",
    entry: "apps/theme-studio", module: "maomi-ui", issue: 9,
    steps: ["选择主题预设，编辑主色和圆角。", "给单个组件设置覆盖，实时操作预览。", "保存草稿，导出完整主题或增量配置。"],
  },
  {
    id: "floating", name: "Maomi Floating", title: "桌面宠物与悬浮助手", category: "办公协作",
    entry: "examples/floating", module: "maomi-ui/platform", issue: 1,
    steps: ["拖动桌面宠物，切换到悬浮工具栏。", "展开助手输入草稿，收起后重新打开。", "打开鼠标穿透，从主窗口或托盘恢复交互。"],
  },
  {
    id: "gallery", name: "Maomi UI Gallery", title: "组件演练与示例源码", category: "开发工具",
    entry: "Gallery.tsx", module: "maomi-ui", issue: 8,
    steps: ["搜索 Dialog，打开弹窗并按 Esc 关闭。", "切换主题和密度，试用不同组件变体。", "展开示例代码，复制 TSX 与配套样式。"],
  },
  {
    id: "workbench", name: "Maomi Workbench", title: "基础组件与订单工作台", category: "办公协作",
    entry: "App.tsx", module: "maomi-ui",
    steps: ["打开订单，按客户名称筛选本地数据。", "选择订单，按 Enter 编辑并保存。", "进入设置，调整语言、界面密度和通知偏好。"],
  },
] as const satisfies readonly Demo[];

export type DemoId = typeof demos[number]["id"];

export function matches(demo: Demo, query: string) {
  const text = [demo.id, demo.title, demo.name, demo.category, demo.entry, demo.module, ...demo.steps,
    demo.issue ? "#" + demo.issue : ""].join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(term =>
    /^#\d+$/.test(term) ? term === "#" + demo.issue : text.includes(term));
}
