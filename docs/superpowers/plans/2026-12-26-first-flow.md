# 首轮交互回归与修复 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让应用根入口的翻译、切换语言保留草稿、设置保存按钮和演练页对话框通过可重复的交互测试。

**Architecture:** 保留 NSH 原生控件与 Signal 数据流。延迟读取 Provider 子树，在调用翻译函数时读取当前语言，在 Button 渲染和事件处理中读取最新禁用状态。演练页通过已有 Dialog 暴露键盘与取消操作。

**Tech Stack:** NSH 0.8.1 (98b97b1)、TSX、nsh/test、PowerShell、Git。

---

本计划对应[交付路线 A](../../25-delivery-roadmap.md)。下列任务的勾选状态以仓库集成为准。附录是临时副本试跑过的完整代码差异，不会自动改变仓库源码。

## 试跑结果

| 2026-12-26 实测 | 结果 |
| --- | --- |
| 原仓库 `754f74a` | 原配置 `nsh check` 通过，Headless 9/9 |
| 原代码只增加 4 项新测试 | Headless 0/4，失败原因见任务 2 |
| 扩大类型检查范围 | 暴露 `cases/overlay-window-case.tsx:80` 的 TS2304 |
| 临时副本修复后，100k 表格一次滚动 28,000 再返回 | Headless 13/13，Windows 12/13，表格超出 30 秒限制 |
| 临时副本使用附录版本，100k 表格一次滚动 1,120 再返回 | 扩大范围后类型检查通过，Headless 13/13，Windows 13/13 |

Windows 宿主报告 `Tokens is not supported on this platform and is ignored`。以上测试没有检查主题实际渲染、读屏或长距离滚动性能。设置仍使用示例保存函数。语言测试覆盖演练页、应用标题和随后进入的设置页，尚需排查已缓存的列标题和菜单项。

## 任务 1 · 让类型检查覆盖所有入口

- [ ] 在仓库根目录确认 `git status --short` 与 `nsh --version`，以下命令在同一个 PowerShell 会话执行。先验证附录匹配当前代码。若遇到冲突，按附录逐段合并并保留现有改动。

```powershell
$plan = 'docs/superpowers/plans/2026-12-26-first-flow.md'
git apply --check $plan
```

- [ ] 只修改 `tsconfig.json`，执行 `git apply --include=tsconfig.json $plan` 后运行 `nsh check`。基线应出现找不到 OpenChangeReason 的错误。
- [ ] 执行 `git apply --include=cases/overlay-window-case.tsx $plan`。使用 Dialog 事件上下文推导类型。再执行 `nsh check`，预期退出码 0。
- [ ] 用 `git diff -- tsconfig.json cases/overlay-window-case.tsx` 复核，单独记录这组修改。

## 任务 2 · 先让现存缺陷变成失败测试

- [ ] 执行 `git apply --include=tests/first-flow.test.tsx $plan` 创建测试。执行 `nsh test tests/first-flow.test.tsx` 应重现四项失败。
- [ ] 确认失败分别来自界面缺少中文按钮、保存按钮被禁用、未找到 dialog、语言菜单找不到 English。若出现构建错误，先修复构建，不能计作上述复现。

## 任务 3 · 语言上下文与回归断言

- [ ] 用下列命令引入 `src/framework/i18n.ts` 的延迟 children、`src/application/ApplicationI18n.tsx` 的动态语言读取，并修正 `tests/regression-entry.test.tsx` 对翻译键的反向断言及误导性的用例名称。

```powershell
git apply --include=src/framework/i18n.ts --include=src/application/ApplicationI18n.tsx --include=tests/regression-entry.test.tsx $plan
nsh test tests/first-flow.test.tsx --filter "root resolves"
nsh test tests/first-flow.test.tsx --filter "locale updates"
nsh test tests/regression-entry.test.tsx
```

- [ ] 预期依次为 1、1、5 项通过，输入值保持 draft-42。检查数据案例标题实际显示“数据表面”，不可回退到只检查组件挂载。

## 任务 4 · 按钮状态与弹窗

- [ ] 执行 `git apply --include=src/framework/controls.tsx $plan`。运行 `nsh test tests/first-flow.test.tsx --filter "settings enables"`，预期可保存一次，保存后再次操作报告禁用。
- [ ] 执行 `git apply --include=src/pages/Showcase.tsx $plan`。运行 `nsh test tests/first-flow.test.tsx`，预期 4/4。对话框必须能连续两次打开，分别通过 Escape 和取消按钮关闭。
- [ ] 运行 `nsh test tests/first-flow.test.tsx --target windows`，预期 4/4。复核任务 2–4 的六个文件，再作为一组提交。

## 任务 5 · 区分滚动正确性与大跨度压力

- [ ] 执行 `git apply --include=bench/data-table/scroll.test.tsx $plan`。回归用例验证滚动前第一行可见、滚动后范围起点增大且对应数据行出现、回到顶部重新显示第一行。
- [ ] 运行下列全量检查，预期类型检查退出码 0，两组各 13/13。检查差异后单独记录基准测试修改。

```powershell
nsh check
nsh test
nsh test --target windows
git diff --check
```

- [ ] 另跑长距离复现。下列命令临时创建独立测试文件，保留日常测试。记录是否超时、耗时与最后的可见区。失败时保留为路线 F 的待定位问题，不得用短距离结果代替。

```powershell
$source = 'bench/data-table/scroll.test.tsx'
$probe = "bench/data-table/scroll-$([guid]::NewGuid().ToString('N')).test.tsx"
try {
  (Get-Content -Raw -Encoding utf8 $source).Replace('1120', '28000') |
    Set-Content -Encoding utf8 -LiteralPath $probe
  nsh test $probe
  nsh test $probe --target windows
} finally {
  if (Test-Path -LiteralPath $probe) { Remove-Item -LiteralPath $probe }
}
```

- [ ] 在 `docs/24-verification-report.md` 追加实际集成提交、工具链、两组测试结果、Tokens 警告及大跨度复现记录。保留历史结果，进入 B 前先建立颜色与密度的失败用例。

## 附录 · 可分步应用的差异

从干净基线一次性验证也可执行 `git apply --check $plan` 和 `git apply $plan`，然后执行任务 5 的检查。一次性应用和逐步应用二选一。

```diff
diff --git a/bench/data-table/scroll.test.tsx b/bench/data-table/scroll.test.tsx
index 6d33291..995983f 100644
--- a/bench/data-table/scroll.test.tsx
+++ b/bench/data-table/scroll.test.tsx
@@ -3,8 +3,16 @@ import { expect, open, test } from "nsh/test";
 test("DataTable scroll bench exposes a stable visible window", async () => {
   const app = await open("./scroll.fixture.tsx", { platform: "windows", width: 1280, height: 800 });
   await app.waitFor("id:bench-table");
-  await app.scroll("id:bench-table", 28000);
-  await app.waitUntil(() => app.texts().join(" ").includes("of 100000"));
-  expect(app.texts().join(" ")).toContain("of 100000");
+  const firstRow = () => {
+    const label = app.texts().find(text => /^Rows [0-9]+-[0-9]+ of 100000$/.test(text));
+    return Number(label?.split(" ")[1].split("-")[0] ?? -1);
+  };
+  await app.waitUntil(() => firstRow() === 0 && app.shows("text:/^Row 1$/"));
+  await app.scroll("id:bench-table", 1120);
+  await app.waitUntil(() => firstRow() > 0);
+  const start = firstRow();
+  expect(app.shows(`text:/^Row ${start + 1}$/`)).toBe(true);
+  expect(app.shows("text:/^Row 1$/")).toBe(false);
+  await app.scroll("id:bench-table", -1120);
+  await app.waitUntil(() => firstRow() === 0 && app.shows("text:/^Row 1$/"));
 });
-
diff --git a/cases/overlay-window-case.tsx b/cases/overlay-window-case.tsx
index ef683a8..a3e3446 100644
--- a/cases/overlay-window-case.tsx
+++ b/cases/overlay-window-case.tsx
@@ -77,7 +77,7 @@ export function OverlayWindowCase() {
       <Dialog
         open={confirmOpen()}
         accessibilityLabel={i18n.t("case.confirmTitle")}
-        onOpenChange={({ open, reason }: { open: boolean; reason: OpenChangeReason }) => {
+        onOpenChange={({ open, reason }) => {
           confirmOpen.set(open);
           closeLog.set(open ? i18n.t("case.dialogOpened") : i18n.t("case.dialogClosed", { reason }));
         }}
diff --git a/src/application/ApplicationI18n.tsx b/src/application/ApplicationI18n.tsx
index a21d3be..c7c0360 100644
--- a/src/application/ApplicationI18n.tsx
+++ b/src/application/ApplicationI18n.tsx
@@ -301,5 +301,20 @@ export function createApplicationI18n(locale: ApplicationLocale): I18n {
 }

 export function ApplicationI18nProvider(props: { locale: ApplicationLocale; children?: JSX.Element }) {
-  return I18nProvider({ value: createApplicationI18n(props.locale), children: props.children });
+  const locales = {
+    "zh-CN": createApplicationI18n("zh-CN"),
+    "en-US": createApplicationI18n("en-US"),
+  };
+  const current = () => locales[props.locale];
+  const value: I18n = {
+    locale: () => current().locale(),
+    direction: () => current().direction(),
+    t: (key, params) => current().t(key, params),
+    formatNumber: (n, options) => current().formatNumber(n, options),
+    formatPercent: (n, options) => current().formatPercent(n, options),
+    formatDate: (date, options) => current().formatDate(date, options),
+    formatRelativeTime: (n, unit) => current().formatRelativeTime(n, unit),
+    formatList: (values, options) => current().formatList(values, options),
+  };
+  return <I18nProvider value={value}>{props.children}</I18nProvider>;
 }
diff --git a/src/framework/controls.tsx b/src/framework/controls.tsx
index 806d348..39fd95c 100644
--- a/src/framework/controls.tsx
+++ b/src/framework/controls.tsx
@@ -38,7 +38,7 @@ export function Button(props: ButtonProps) {
   const height = props.size === "small" ? 28 : props.size === "large" ? 40 : 32;
   const pad = props.size === "small" ? 10 : props.size === "large" ? 16 : 12;
   const appearance = props.appearance ?? "primary";
-  const disabled = props.disabled || props.loading;
+  const disabled = () => props.disabled || props.loading;
   const restStyle: ViewStyle = {
     height,
     paddingHorizontal: pad,
@@ -63,20 +63,20 @@ export function Button(props: ButtonProps) {

   return (
     <BaseButton
-      disabled={disabled}
+      disabled={disabled()}
       busy={props.loading}
       selected={props.selected}
       expanded={props.expanded}
       hasPopup={props.hasPopup}
       onPress={() => {
-        if (!disabled) props.onPress?.();
+        if (!disabled()) props.onPress?.();
       }}
       testID={props.testID}
       accessibilityLabel={props.accessibilityLabel ?? props.label}
       accessibilityHint={props.loading ? "Operation in progress" : undefined}
       style={[restStyle, fill]}
-      hoverStyle={disabled ? undefined : appearance === "subtle" ? { backgroundColor: token("accent") } : { opacity: 0.92 }}
-      activeStyle={disabled ? undefined : { opacity: 0.84, transform: [{ scale: 0.98 }] }}
+      hoverStyle={disabled() ? undefined : appearance === "subtle" ? { backgroundColor: token("accent") } : { opacity: 0.92 }}
+      activeStyle={disabled() ? undefined : { opacity: 0.84, transform: [{ scale: 0.98 }] }}
       focusVisibleStyle={{ borderColor: token("ring"), outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
       disabledStyle={{ opacity: 0.5 }}
     >
diff --git a/src/framework/i18n.ts b/src/framework/i18n.ts
index 05c6ccb..e3c9d11 100644
--- a/src/framework/i18n.ts
+++ b/src/framework/i18n.ts
@@ -88,7 +88,7 @@ export function I18nProvider(props: {
   value: I18n;
   children?: JSX.Element;
 }) {
-  return I18nContext.Provider({ value: props.value, children: props.children });
+  return I18nContext.Provider({ value: props.value, get children() { return props.children; } });
 }

 export function useI18n(): I18n {
diff --git a/src/pages/Showcase.tsx b/src/pages/Showcase.tsx
index 5a77487..ef91e45 100644
--- a/src/pages/Showcase.tsx
+++ b/src/pages/Showcase.tsx
@@ -1,4 +1,5 @@
 import { signal, Text, token, View } from "nsh";
+import { Dialog } from "../framework/composites";
 import { useI18n } from "../framework/i18n";
 import { Button, Checkbox, Radio, Select, Switch, TextField } from "../framework/controls";
 import type { createAppStore } from "../stores/appStore";
@@ -9,6 +10,7 @@ export interface ShowcasePageProps {

 export function ShowcasePage(props: ShowcasePageProps = {}) {
   const i18n = useI18n();
+  const dialogOpen = signal(false);
   const checked = signal(false);
   const switched = signal(true);
   const radioValue = signal("standard");
@@ -83,7 +85,13 @@ export function ShowcasePage(props: ShowcasePageProps = {}) {
         <View testID="playground-composites" style={{ minWidth: 240, flex: 1, gap: 8, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
           <Text style={{ fontSize: 13, fontWeight: "600" }}>{i18n.t("playground.composites")}</Text>
           <Text>{i18n.t("playground.compositeSample")}</Text>
-          <Button label={i18n.t("playground.openDialog")} appearance="secondary" testID="playground-dialog-entry" />
+          <Button label={i18n.t("playground.openDialog")} appearance="secondary"
+            testID="playground-dialog-entry" onPress={() => dialogOpen.set(true)} />
+          <Dialog open={dialogOpen()} role="dialog" title={i18n.t("playground.composites")}
+            onOpenChange={(open) => dialogOpen.set(open)}>
+            <Button label={i18n.t("common.cancel")} testID="playground-dialog-close"
+              onPress={() => dialogOpen.set(false)} />
+          </Dialog>
         </View>
       </View>
     </View>
diff --git a/tests/first-flow.test.tsx b/tests/first-flow.test.tsx
new file mode 100644
index 0000000..21769eb
--- /dev/null
+++ b/tests/first-flow.test.tsx
@@ -0,0 +1,46 @@
+import { expect, open, test } from "nsh/test";
+
+test("root resolves application messages after navigation", async () => {
+  const app = await open("../App.tsx", { width: 1280, height: 800 });
+  await app.press("id:nav-showcase");
+  expect(app.shows("打开对话框")).toBe(true);
+  expect(app.shows("playground.description")).toBe(false);
+  await app.press("id:nav-orders");
+  expect(app.shows("订单详情")).toBe(true);
+});
+
+test("settings enables save on edit and disables it after saving", async () => {
+  const app = await open("../App.tsx", { width: 1280, height: 800 });
+  await app.press("id:nav-settings");
+  await app.press("id:settings-notifications");
+  await app.press("id:settings-save");
+  await app.waitFor("设置已保存");
+  await expect(app.press("id:settings-save")).rejects.toMatchObject({
+    code: "ERR_NSH_TEST_DISABLED",
+  });
+});
+
+test("showcase opens a dialog and Escape dismisses it", async () => {
+  const app = await open("../App.tsx", { width: 1280, height: 800 });
+  await app.press("id:nav-showcase");
+  await app.press("id:playground-dialog-entry");
+  expect(app.shows("role:dialog")).toBe(true);
+  await app.keyboard.press("escape");
+  await app.waitUntil(() => !app.shows("role:dialog"));
+  await app.press("id:playground-dialog-entry");
+  await app.press("id:playground-dialog-close");
+  await app.waitUntil(() => !app.shows("role:dialog"));
+});
+
+test("locale updates the current page without losing input", async () => {
+  const app = await open("../App.tsx", { width: 1280, height: 800 });
+  await app.press("id:nav-showcase");
+  await app.type("id:playground-input", "draft-42");
+  await app.press("id:playground-locale");
+  await app.press("English");
+  await app.waitFor("Component Playground");
+  expect(app.shows("Operations workspace")).toBe(true);
+  expect(app.value("id:playground-input")).toBe("draft-42");
+  await app.press("id:nav-settings");
+  expect(app.shows("Notifications")).toBe(true);
+});
diff --git a/tests/regression-entry.test.tsx b/tests/regression-entry.test.tsx
index be66912..3a61fac 100644
--- a/tests/regression-entry.test.tsx
+++ b/tests/regression-entry.test.tsx
@@ -12,10 +12,11 @@ test("C5 data surfaces render official native components", async () => {
   const app = await open("../cases/data-surfaces-case.tsx", { platform: "windows", width: 1280, height: 800 });
   await app.waitFor("id:orders-table");
   await app.waitFor("id:recent-orders");
-  expect(app.shows("case.dataSurfaces")).toBe(true);
+  expect(app.shows("数据表面")).toBe(true);
+  expect(app.shows("case.dataSurfaces")).toBe(false);
 });

-test("C6 application shell changes routes without remounting the environment", async () => {
+test("C6 application shell navigates to Orders", async () => {
   const app = await open("../cases/application-shell-case.tsx", { platform: "windows", width: 1200, height: 800 });
   await app.press("id:nav-orders");
   await app.waitFor("text:/^订单$/");
@@ -30,7 +31,7 @@ test("C7 Analytics page exposes computed KPIs and native plot", async () => {
   expect(app.shows("分析")).toBe(true);
 });

-test("C7 Orders selection separates activation and opens an editor window", async () => {
+test("C7 Orders renders the fixture order in the table", async () => {
   const app = await open("../cases/application-c6-c8-case.tsx", { platform: "windows", width: 1280, height: 800 });
   await app.press("id:nav-orders");
   await app.waitFor("id:orders-data-table");
diff --git a/tsconfig.json b/tsconfig.json
index cc568a5..1d3f2b5 100644
--- a/tsconfig.json
+++ b/tsconfig.json
@@ -1,22 +1,14 @@
 {
   "extends": "./.nsh/tsconfig.json",
   "include": [
-    "src/App.tsx",
-    "src/App.test.tsx",
-    "src/framework/theme.ts",
-    "src/framework/context.ts",
-    "src/framework/i18n.ts",
-    "src/framework/primitives.tsx",
-    "src/framework/controls.tsx",
-    "src/framework/composites.tsx"
-    ,"src/framework/index.ts"
-    ,"src/application/AppShell.tsx"
-    ,"src/application/ApplicationI18n.tsx"
-    ,"src/application/OrderEditorWindow.tsx"
-    ,"src/pages/Overview.tsx"
-    ,"src/pages/Orders.tsx"
-    ,"src/pages/Analytics.tsx"
-    ,"src/pages/Settings.tsx"
-    ,"src/pages/Showcase.tsx"
+    "App.tsx",
+    "src/**/*.ts",
+    "src/**/*.tsx",
+    "cases/**/*.ts",
+    "cases/**/*.tsx",
+    "tests/**/*.ts",
+    "tests/**/*.tsx",
+    "bench/**/*.ts",
+    "bench/**/*.tsx"
   ]
 }
```
