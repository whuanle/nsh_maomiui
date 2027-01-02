# Maomi Transfer

用 NSH 0.11.1 在项目根目录执行 `nsh run apps/desktop-studio`。窗口默认显示 73 个动效示例。编号固定，筛选后仍能按编号找到同一项。

- **查找**　按 ⌘K 或 Ctrl+K 搜索中文名、英文名、关键词或两位编号。分类、搜索和「我的收藏」可以组合使用。
- **试用**　直接操作卡片中的控件。试试点击购物车、拖动滑块、把文件图标移到回收站，或输入四位示例数字。悬停或用键盘聚焦卡片后，右上角可重置当前示例或收藏。收藏保存在本机。
- **复用**　点击卡片名称，查看独立预览、操作说明与可复制的 TSX。Esc 返回。预览里的测试输入不会写进代码，也不会写入本机收藏。
- **动效**　右上角可以暂停或恢复动效、切换深浅外观。应用遵循系统的减少动态效果设置。加载器、扫描线和波形等循环动效在离开可见区域、窗口不活跃或打开详情时停止。

## 用在自己的项目里

使用仓库内的 [maomi-ui](../../src/framework) 和 [maomi-ui-designs](../../src/extensions/designs)。参照 [nsh.json](nsh.json) 设置两个包的本地路径和 [theme.json](theme.json)。新增组件使用本地设计包，已发布的同版本包可能尚未包含它们。

详情中的「复制代码」会复制 `Example.tsx` 的完整内容。把它保存到自己的项目中，在页面里导入并渲染 `<Example />`。下面演示如何把购物车接到应用状态上。

```tsx
import { CartButton } from "maomi-ui-designs/desktop";

export function ProductAction(props: { quantity: number; add: () => void }) {
  return <CartButton count={props.quantity} onAdd={props.add} />;
}
```

父组件在加购成功时更新 `quantity`，飞入和角标回弹随数值变化触发。需要控制播放的预览可以向组件传 `active={false}`。数值组件的 `value` 使用百分数，范围为 0 到 100。日期和截止时间使用毫秒时间戳。

| 实现 | 可以直接导入的组件举例 |
| --- | --- |
| [操作反馈](../../src/extensions/designs/collections/desktop/reactions.tsx) | BurstReaction、CartButton、AnimatedSubmit、CopyFeedback、DiscardTarget |
| [表单输入](../../src/extensions/designs/collections/desktop/fields.tsx) | PinDots、RevealField、TiltSlider、QuantityStepper、StarRating、CheckTags |
| [导航切换](../../src/extensions/designs/collections/desktop/navigation.tsx) | SlidingTabs、CompactAccordion、FlipCalendar、StepTrack、SlideDeck |
| [进度和读数](../../src/extensions/designs/collections/desktop/readings.tsx) | SegmentedRing、TransferProgress、BatteryLevel、WaveMeter、RollingNumber、TrendLine |
| [消息和动态文本](../../src/extensions/designs/collections/desktop/social.tsx) | ChatTyping、NoticeStack、AvatarStack、DecodeText、Countdown |
| [加载动效](../../src/extensions/designs/indicators.tsx) | 从 `maomi-ui-designs` 导入 Loader、LoadingText、LoadingBar |
| [加载提示与遮罩](../../src/extensions/designs/spin.tsx) | 从 `maomi-ui-designs` 导入 Spin |
| [骨架屏](../../src/extensions/designs/collections/desktop/skeletons.tsx) | 从 `maomi-ui-designs/desktop` 导入 TableSkeleton、ListSkeleton、CardSkeleton、ArticleSkeleton 等 |

设备、认证、录音和上传下载都使用示例状态。接入业务时由应用提供实际数据、权限和处理函数。请只输入测试内容。复制链接和复制代码需要应用的剪贴板能力。

## 选择加载状态

「加载动效」中有 26 个示例。搜索 `loading` 可找到全部，搜索 `Spin` 可查看旋转指示器和组合用法。

- **等待响应**　用 `<Spin />` 显示四点旋转。用 `variant` 选择任一 Loader 图形，包括 dots、spokes、sweep、wave、tiles、ripple、orbit、morph、hourglass、arcs、cube 和 infinity。
- **行内提示**　用 `<Spin inline size="small" tip="加载中" />` 将图标和提示并排放置。尺寸支持 small、default、large 或具体数值。只需要动态省略号时用 `<LoadingText text="Loading" />`。
- **进度未知**　用 `<LoadingBar />` 显示沿轨道流动的亮条。需要从等待切到确定进度时，给 Spin 的 `percent` 先传 `"auto"`，拿到进度后传 0 到 100 的数值。
- **区域刷新**　用 Spin 包裹原有内容。下面的示例在等待超过 240 毫秒后才显示遮罩。完成或取消请求时将 `busy` 设为 false 即可，内容一直保持挂载。包含交互控件时，也请把 `busy` 传给它们的 `disabled` 属性，防止键盘重复提交。

```tsx
import { type JSX } from "nsh";
import { Spin } from "maomi-ui-designs";

export function Results(props: { busy: boolean; children: JSX.Element }) {
  return <Spin spinning={props.busy} delay={240} tip="正在刷新">
    {props.children}
  </Spin>;
}
```

`spinning` 控制提示的显示与隐藏。`active={false}` 会暂停动效并保留提示，适用于暂时不可见的列表项。

## 骨架屏

打开「骨架屏」分类，点击示例名称，切换扫光（`shimmer`）、呼吸（`pulse`）或逐行（`wave`）。「复制代码」会保留当前选择。所有骨架屏也可以直接从本地设计包导入。

```tsx
import type { JSX } from "nsh";
import { TableSkeleton } from "maomi-ui-designs/desktop";

export function Orders(props: { pending: boolean; children: JSX.Element }) {
  return <TableSkeleton loading={props.pending} rows={4} columns={[3, 2, 2, 1.5]}
    animation="shimmer" label="正在加载订单">
    {props.children}
  </TableSkeleton>;
}
```

`loading` 默认为 `true`，请求结束后传入 `false`，组件会移除占位并挂载子内容。只想暂停动画时使用 `active={false}`。刷新期间需要保留已挂载内容和输入状态时，可以使用上面的 Spin 遮罩。

| 场景 | 组件 | 常用设置 |
| --- | --- | --- |
| 数据表格 | `TableSkeleton` | `rows` 为表头下方的行数，`columns` 支持列数或相对列宽数组，`header={false}` 可隐藏表头 |
| 头像列表 | `ListSkeleton` | `rows` 调整列表项数，`avatar={false}` 隐藏头像 |
| 封面卡片与图文详情 | `CardSkeleton`、`ArticleSkeleton` | `lines` 调整摘要或正文行数，`cover={false}` 隐藏封面 |
| 编辑表单与图片墙 | `FormSkeleton`、`GallerySkeleton` | `rows` 和 `columns` 调整行列数。未指定列数时，表单会按容器宽度选择一列或两列 |
| 聊天记录 | `ChatSkeleton` | `rows` 控制左右交替的消息数 |
| 个人资料与数据看板 | `ProfileSkeleton`、`DashboardSkeleton` | 使用 `height` 为资料卡或图表预留空间 |

所有场景默认跟随容器宽度，支持数字或百分比 `width`。建议将 `height` 设为真实内容的预计高度，减少加载结束后的布局跳动。`label` 可为屏幕阅读器提供加载说明。

## 维护和验证

在 [Examples.tsx](Examples.tsx) 新增独立的导出函数，使用命名导入。在 [Catalog.ts](Catalog.ts) 末尾登记函数名、组件名、显示名、分类、搜索词和操作说明。[代码面板](Preview.tsx) 读取打包时附带的同一份源码，提取对应函数和导入。

```sh
nsh check apps/desktop-studio
nsh test apps/desktop-studio/skeletons.test.tsx
nsh test apps/desktop-studio/App.tsx < apps/desktop-studio/smoke.steps
nsh test --target macos --headless apps/desktop-studio/App.tsx < apps/desktop-studio/smoke.steps
node bench/desktop/snippets.mjs --transfer
```

最后一条命令从测试剪贴板获取每个示例，核对面板显示内容，在仅依赖两个本地包的新项目中检查、构建并验证每个示例有可见布局。
