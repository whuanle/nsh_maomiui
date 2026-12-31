# 复合组件与风格定制

在仓库运行 `nsh run cases/widgets-case.tsx`，先点赞、收藏，再切换 Maomi、极光和纸墨。按钮的外形、图标、反馈动画、滑块和进度环会变化，操作状态保留。完整示例见 [cases/widgets.tsx](../cases/widgets.tsx)。

独立应用按[离线安装说明](packaging.md#视觉扩展本地预览)解压主包和 `maomi-ui-designs`。这两个包即可运行本页示例。

## 直接使用

```tsx
import { View } from "nsh";
import { LikeButton, FavoriteButton, CopyButton, Loader, ProgressRing, TypingIndicator } from "maomi-ui-designs";

export function Feedback() {
  return (
    <View style={{ gap: 12 }}>
      <LikeButton count={128} />
      <FavoriteButton />
      <CopyButton value="https://docs.whuanle.cn" />
      <Loader variant="infinity" />
      <ProgressRing value={68} segments={24} />
      <TypingIndicator />
    </View>
  );
}
```

| 导入路径 | 用途 |
| --- | --- |
| `maomi-ui-designs` | 通用交互组件、指示器、过渡、`DesignProvider` 和 `useDesign`。只复用交互逻辑时直接导入 `useLike`、`useCopy` |
| `maomi-ui-designs/aurora` | 极光预设 `aurora` |
| `maomi-ui-designs/paper` | 纸墨预设 `paper` |
| `maomi-ui-designs/glass` | 玻璃系列专属组件 `GlassSurface` 和 `GlassDock` |

六种加载动画共用 `Loader`，通过 `variant` 选择 `orbit`、`arcs`、`infinity`、`cube`、`hourglass` 或 `morph`。加载和输入指示器可用 `active={false}` 停止循环。页面不活跃、应用进入后台或启用减少动态效果时也会停止。进度环使用 0 到 100 的百分比，`segments={1}` 绘制连续圆环。

## 局部风格

```tsx
import { View } from "nsh";
import { LikeButton, Loader, DesignProvider, type DesignPreset } from "maomi-ui-designs";
import { paper } from "maomi-ui-designs/paper";

const editorial: DesignPreset = {
  ...paper,
  reaction: "none",
  loader: "hourglass",
  components: {
    ...paper.components,
    ...LikeButton.styles(() => ({ labelClass: "font-bold" })),
  },
};

export function Article() {
  return (
    <View>
      <LikeButton count={5} />
      <DesignProvider design={editorial}>
        <LikeButton count={20} />
        <Loader />
      </DesignProvider>
    </View>
  );
}
```

上方按钮继承应用原有样式，下方按钮使用纸墨风格并关闭点赞动效。组件实例的 `effect`、`variant` 等显式参数优先于局部默认值。传入 `reactionIcon(kind, selected)` 可以更换点赞和收藏的图形。高对比度模式会跳过局部设计配置。

`components` 交给核心 `ThemeProvider` 逐层合并，因此里面的 `Button` 规则也会影响同一范围的普通按钮。只需修改点赞按钮时使用 `LikeButton.styles(...)`。背景色、卡片色和圆角由布局通过 `useDesign()` 读取，Provider 不创建额外布局节点。

## 完全自定义组件

品牌组件库可以只依赖核心的[主题与控件体系](04-ui-system.md)，通过 `ThemeProvider` 的 `components` 和 `templates` 定制外观和内容。模板在挂载时确定，运行中切换风格可更新样式和图标。需要已有交互行为时，可以在品牌包中从包根导入行为函数，自行安排内容和布局。

```tsx
import { Button } from "maomi-ui";
import { useLike, type LikeOptions } from "maomi-ui-designs";

export function Vote(props: LikeOptions) {
  const vote = useLike(props);
  return (
    <Button disabled={vote.busy()} selected={vote.liked()} onPress={vote.toggle}
      label={vote.failed() ? "重试" : (vote.liked() ? "已支持 " : "支持 ") + vote.count()} />
  );
}
```

- 不传 `liked` 时，`defaultLiked` 和 `count` 描述初始状态。等待 `onChange` 成功后组件才更新状态，提交期间忽略重复操作，失败保留原值。由业务方控制时，同时传入 `liked` 和最新总数 `count`，在业务回调中更新它们。收藏按钮对应 `selected` 和 `defaultSelected`。
- `useCopy` 复用当前平台服务。只有确认写入才触发 `onCopied`。平台只接受请求时显示 `requested`，失败显示 `failed`。等待期间内容变化后，旧请求不再更新新内容的状态。可通过 `labels` 覆盖按钮文案，`resetAfter` 以毫秒为单位。

设计集的命名、依赖规则和验证步骤见 [ADR-008](adr/008-design-extensions.md)。
