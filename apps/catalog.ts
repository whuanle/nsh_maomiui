export const categories = ["全部", "办公协作", "数据与媒体", "设计工具", "实用工具"] as const;
interface Listing {
  id: string;
  name: string;
  title: string;
  category: Exclude<typeof categories[number], "全部">;
  steps: readonly string[];
}

export const demos = [
  {
    id: "plot", name: "Maomi Insights", title: "能耗分析与设备监控", category: "数据与媒体",
    steps: ["选择日期与园区，切换用电量和费用。", "点选柱形查看明细，用移峰测算比较电费。", "在设备监控中点「注入尖峰」，再定位异常。"],
  },
  {
    id: "video", name: "Maomi Player", title: "音视频播放与片段笔记", category: "数据与媒体",
    steps: ["点击样片笔记，跳到对应画面。", "输入备注，标记时间点并复制全部笔记。", "拖入本地文件或 M3U 列表，切换播放内容。"],
  },
  {
    id: "chat", name: "Maomi Chat", title: "AI 对话与工具审批", category: "办公协作",
    steps: ["从预设提问开始，查看离线助手的执行过程。", "批准工具操作，核对图表，再撤销变更。", "点「连接模型」，添加自己的模型服务。"],
  },
  {
    id: "editor", name: "Maomi Editor", title: "多文档编辑与差异审阅", category: "办公协作",
    steps: ["打开图文便笺，选中文字调整格式。", "打开 Markdown 并切换分栏预览。", "编辑内容，进入审阅，对比修改前后的文本。"],
  },
  {
    id: "webview", name: "Maomi Browser", title: "多标签浏览器", category: "实用工具",
    steps: ["在地址栏输入网址或用必应搜索。", "切换垂直标签页，查看历史记录并收藏网页。", "打开本地 HTML，保存阅读便签。"],
  },
  {
    id: "terminal", name: "Maomi Terminal", title: "日志检索与分屏回放", category: "实用工具",
    steps: ["载入日志，在快照中查找关键字。", "并排回放，点「仅告警」筛选警告和错误。", "点「本地终端与 SSH」查看独立工具的启动方式。"],
  },
  {
    id: "desktop", name: "Maomi Transfer", title: "文件传输与失败恢复", category: "办公协作",
    steps: ["添加示例文件，暂停其中一项。", "模拟断线，恢复后只重试失败项。", "校验本地副本，移除记录后撤销。文件不会上传。"],
  },
  {
    id: "glass", name: "Maomi Glass", title: "专注时钟与玻璃材质", category: "设计工具",
    steps: ["启动专注计时，切换玻璃预设。", "调节材质，对比不同背景下的文字与边框。", "在控制中心点「全局启用」，将材质应用到桌面。"],
  },
  {
    id: "shader", name: "Maomi Prism", title: "山湖壁纸创作", category: "设计工具",
    steps: ["选择一组配色，调整山峦和光线。", "打开星光和帆船，看看画面变化。", "导出 SVG 壁纸。"],
  },
  {
    id: "theme", name: "Maomi Theme Studio", title: "主题预设与样式覆盖", category: "设计工具",
    steps: ["选择主题预设，编辑主色和圆角。", "单独调整一个组件的样式，看看预览效果。", "保存草稿，导出完整主题或增量配置。"],
  },
  {
    id: "floating", name: "Maomi Floating", title: "桌面宠物与悬浮助手", category: "办公协作",
    steps: ["拖动桌面宠物，切换到悬浮工具栏。", "展开助手输入草稿，收起后重新打开。", "打开鼠标穿透，从主窗口或托盘恢复交互。"],
  },
  {
    id: "gallery", name: "Maomi UI Gallery", title: "交互组件预览", category: "实用工具",
    steps: ["搜索 Dialog，打开弹窗并按 Esc 关闭。", "切换主题和密度，试用不同组件变体。", "在「图表组件」或「绘图与图元」里查看示例和代码。"],
  },
  {
    id: "workbench", name: "Maomi Workbench", title: "订单管理与工作台设置", category: "办公协作",
    steps: ["打开订单，按客户名称筛选本地数据。", "选择订单，按 Enter 编辑并保存。", "进入设置，调整语言、界面密度和通知偏好。"],
  },
] as const satisfies readonly Listing[];

export type Demo = typeof demos[number];
export type DemoId = Demo["id"];

export function matches(demo: Demo, query: string) {
  const text = [demo.title, demo.name, demo.category, ...demo.steps].join(" ").toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(term => text.includes(term));
}
