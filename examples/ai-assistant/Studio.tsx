import { cleanup, signal, token } from "nsh";
import { Badge, Button, Scroll, Text, View, useLayoutWidth } from "maomi-ui";
import { canMount, FloatingHandle, FloatingWindow } from "maomi-ui/platform";
import { Area, Line, Plot, PlotAxis } from "maomi-ui-plot";
import { createServiceScope, createTaskCenter } from "maomi-ui/runtime";
import { memoryStore, objectSchema, type Profile } from "maomi-ui-chat/ai";
import { measureProfile, moaiBi, type ModelTiming } from "maomi-ui-chat/protocols";
import { ChatPanel, ApprovalCard, zh } from "maomi-ui-chat";
import {
  agentService,
  background,
  bindChatView,
  createApprovalQueue,
  createNshRuntime,
} from "maomi-ui-chat/runtime";
import { simulate } from "./fixture";

const requests = [682, 745, 840, 912, 702, 1021, 1260, 1120, 954, 1245, 936, 806];
const failures = [3, 4, 5, 12, 6, 8, 34, 10, 9, 3, 6, 5];
const weekly = [0.41, 0.52, 0.48, 1.61, 0.74, 0.88, 0.94];
const ranges = objectSchema({ window: { type: "string", enum: ["12h", "7d"] } }, []);
type Range = "12h" | "7d";
const rates = requests.map((n, i) => (100 * failures[i]) / n);
const total = requests.reduce((a, b) => a + b);
const average = (100 * failures.reduce((a, b) => a + b)) / total;
const peak = rates.indexOf(Math.max(...rates));
const identity = { scope: "demo/operations", resource: "API 服务监控", surface: "ops-dashboard-design" };
const labels = {
  ...zh, errors: {
    ...zh.errors,
    model_unavailable: "系统模型不可用，请检查 Apple Intelligence 设置或切换离线模式。",
    dashboard_unchanged: "草稿没有可撤销的更改。",
  },
};
const toolNames: Record<string, string> = {
  fe_apply_design: "添加错误率趋势",
  fe_undo_design: "撤销上次修改",
  fe_validate_design: "验证仪表盘数据",
};
function Chart(p: { values: number[]; name: string; unit: string }) {
  const max = () => Math.max(...p.values);
  const daily = () => p.values === weekly;
  return (
    <View class="gap-3 rounded-xl border border-border bg-card p-5">
      <View class="flex-row items-center justify-between">
        <Text color="default" variant="subtitle" class="font-semibold">
          {p.name}
        </Text>
        <Text variant="caption" class="text-muted-foreground">
          {p.unit}
        </Text>
      </View>
      {p.unit === "%" ? (
        <Plot
          data={p.values.map((rate, i) => ({ rate, time: i + (daily() ? 25 : 8) }))}
          x="time"
          y="rate"
          style={{ height: 130, marginLeft: 38, marginBottom: 20 }}
          summary={(daily() ? "12 月 28 日" : "14 时") + "错误率达到 " + max().toFixed(2) + "%"}
          xScale={{ type: "band" }}
        >
          <PlotAxis
            placement="bottom"
            labelClass="text-muted-foreground text-xs"
            format={(i) => daily() ? "12/" + (i + 25) : String(i + 8).padStart(2, "0")}
          />
          <PlotAxis
            placement="left"
            ticks={4}
            labelClass="text-muted-foreground text-xs"
            format={(v) => v.toFixed(1) + "%"}
          />
          <Area curve="linear" backgroundClass="bg-linear-to-b from-chart-2/35 to-transparent" />
          <Line curve="linear" class="stroke-chart-2" />
        </Plot>
      ) : (
        <View class="flex-row items-end gap-2" style={{ height: 124 }}>
          {p.values.map((n, i) => (
            <View class="flex-1 gap-1 items-center">
              <Text variant="caption" color={n === max() ? "primary" : "default"}>
                {n === max() ? (n < 10 ? n.toFixed(2) + "%" : String(n)) : ""}
              </Text>
              <View
                style={{
                  width: "85%",
                  borderRadius: 5,
                  height: (92 * n) / max(),
                  backgroundColor: token("primary"),
                  opacity: n === max() ? 1 : 0.38,
                }}
              />
              <Text variant="caption" class="text-muted-foreground">
                {String(i + 8).padStart(2, "0")}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
export function Studio(props: { live?: Profile; serviceName?: string; floating?: boolean } = {}) {
  const useLive = signal(false);
  const help = signal(false);
  const dashboard = signal(false);
  const metrics = signal<ModelTiming | null>(null);
  const planMs = signal(0);
  const toolMs = signal<number | null>(null);
  const approvals = createApprovalQueue();
  const center = createTaskCenter();
  const services = createServiceScope([
    agentService.provide(
      () =>
        createNshRuntime({
          approve: approvals.approve,
          ...(props.live ? { store: memoryStore(), timeoutMs: 120000 } : {}),
          historyLimit: 2,
          async compactHistory(turns) {
            await new Promise<void>((resolve) => setTimeout(resolve, 500));
            return (
              "仪表盘历史操作（以当前草稿为准）\n" +
              turns
                .map(
                  (t) =>
                    t.prompt.slice(-64) +
                    " · " +
                    (t.answer.split("\n").find((line) => line.startsWith("**")) ?? t.answer.slice(0, 32))
                )
                .join("\n")
                .slice(-240)
            );
          },
        }),
      "singleton",
      (e) => e.dispose()
    ),
  ]);
  const engine = services.get(agentService);
  const version = signal(1);
  const trend = signal<Range | null>(null);
  const undo: (Range | null)[] = [];
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 880;
  const edit = (range: Range | null) => {
    if (!range && !undo.length) return { ok: false, revision: version(), window: "12h" };
    const previous = trend();
    if (range && previous !== range) undo.push(previous);
    trend.set(range ?? undo.pop() ?? null);
    if (previous !== trend()) version.update(n => n + 1);
    return { ok: true, revision: version(), window: trend() ?? previous ?? "12h" };
  };
  const page = engine.bindSurface({
    ...identity,
    revision: () => version(),
    readContext: () => ({ revision: version(), trend: trend() }),
    evidence: (r) => r.call.name === "fe_validate_design" && r.result.revision === version(),
    tools: [
      {
        name: "fe_apply_design",
        description: toolNames.fe_apply_design + " · 12h 或 7d",
        parameters: ranges,
        effect: "draft",
        confirm: true,
        execute: args => edit(args.window === "7d" ? "7d" : "12h"),
      },
      {
        name: "fe_undo_design",
        description: toolNames.fe_undo_design,
        parameters: objectSchema(),
        effect: "draft",
        confirm: true,
        execute: () => edit(null),
      },
      {
        name: "fe_validate_design",
        description: toolNames.fe_validate_design,
        command: "fe_validate_design()",
        parameters: ranges,
        effect: "read",
        execute: (args, ctx) =>
          background(center, "验证样本", ctx, async (signal, progress) => {
            const revision = version();
            const start = performance.now();
            if (args.window === "7d") {
              const max = Math.max(...weekly);
              const summary = "最近七天（12 月 25–31 日）错误率 " + weekly.join("%、") + "%。12 月 " +
                (25 + weekly.indexOf(max)) + " 日最高，为 " + max.toFixed(2) + "%，超过 1% 阈值。";
              toolMs.set(Math.round(performance.now() - start));
              return {
                ok: weekly.every(v => 0 <= v && v <= 100), revision, checked: true, readyForCompletion: true, summary,
                peak: max.toFixed(2) + "%", period: "最近七天",
              };
            }
            for (let i = 0; i < requests.length; i++) {
              if (signal.aborted) throw Error("cancelled");
              if (!useLive()) await new Promise<void>((resolve) => setTimeout(resolve, 20));
              progress((i + 1) / requests.length);
            }
            toolMs.set(Math.round(performance.now() - start));
            return {
              ok: requests.every((n, i) => n >= failures[i]),
              revision,
              checked: true,
              readyForCompletion: true,
              peak: rates[peak].toFixed(2) + "%",
              period: "最近 12 小时",
              summary:
                "**草稿 v" +
                revision +
                " 已验证**\n\n最近 12 小时共 " +
                total +
                " 次请求，平均错误率 " +
                average.toFixed(2) +
                "%。" +
                (peak + 8) +
                " 时达到峰值 **" +
                rates[peak].toFixed(2) +
                "%**。",
            };
          }),
      },
    ],
  });
  // Offline demo storage. A real app can use multipartUpload() and an authenticated thumbnail service.
  const sample = new File(
    ["hour,requests,errors\n" + requests.map((n, i) => [8 + i, n, failures[i]].join(",")).join("\n")],
    "请求样本.csv",
    { type: "text/csv" }
  );
  const uploads = new Map<string, File>([["sample", sample]]);
  const thumbs = new Map<string, string>();
  const offline = bindChatView(engine, {
    composer: {
      items: [
        { kind: "command", id: "validate", label: "检查数据", hint: "校验当前草稿" },
        { kind: "command", id: "trend", label: "添加趋势", hint: "需要确认" },
        { kind: "skill", id: "diagnose", label: "异常诊断", hint: "分析错误率峰值", keywords: ["error"] },
        { kind: "mention", id: "dashboard", label: "当前仪表盘", hint: "API 服务监控" },
        { kind: "mention", id: "errors", label: "错误率", hint: "最近 12 小时" },
      ],
      files: {
        maxFiles: 5,
        maxBytes: 8 * 1024 * 1024,
        candidates: () => [{ id: "sample", name: sample.name, mime: sample.type, size: sample.size }],
        thumbnail: (file) => thumbs.get(file.id),
        async upload(file, { signal, progress, thumbnail }) {
          progress(20);
          await new Promise<void>((resolve) => setTimeout(resolve, 280));
          signal.throwIfAborted();
          const id = crypto.randomUUID();
          uploads.set(id, file);
          if (thumbnail) thumbs.set(id, URL.createObjectURL(thumbnail));
          return { id };
        },
      },
    },
    ...identity,
    target: page.id,
    threadId: "demo-dashboard",
    profile: moaiBi({ surface: identity.surface, transport: simulate }),
  });
  const live = props.live && bindChatView(engine, {
    ...identity, target: page.id, threadId: "demo-local-model",
    profile: measureProfile(props.live, sample => {
      if (sample.round === 1) planMs.set(Math.round(sample.elapsedMs));
      metrics.set(sample);
    }, () => performance.now()),
  });
  const view = () => useLive() && live ? live : offline;
  cleanup(() => {
    live?.stop();
    live?.dispose();
    offline.stop();
    offline.dispose();
    for (const url of thumbs.values()) URL.revokeObjectURL(url);
    uploads.clear();
    page.dispose();
    services.dispose();
    center.dispose();
  });
  // Keep the runtime, draft and approval queue in this owner. Only the panel
  // moves between windows, with exactly one composer mounted for its thread.
  const canFloat = !!props.floating && canMount("Window");
  const detached = signal(false);
  const expanded = signal(false);
  function dock() {
    expanded.set(false);
    detached.set(false);
    dashboard.set(false);
  }
  function summary() {
    if (approvals.pending().length) return "等待确认";
    if (view().busy()) return "正在生成";
    const status = view().rows().at(-1)?.task().status;
    if (status === "completed") return "回答就绪";
    if (status === "cancelled") return "已停止";
    if (status) return "查看结果";
    return view().draft() ? "草稿已保留" : "可以提问";
  }
  function Conversation(panel: { detached?: boolean }) {
    return (
      <View class="flex-1 gap-2">
        <View class="flex-row items-center gap-2">
          <Text color="default" variant="title" class="font-semibold">
            {useLive() ? "设备端助手" : "分析助手"}
          </Text>
          <View class="flex-1" />
          <Text variant="caption" class="text-muted-foreground">
            {view().busy() ? "正在处理" : "草稿 v" + version()}
          </Text>
          <If when={canFloat}>
            <Button testID={panel.detached ? "chat-fold" : "chat-float"} size="small" appearance="secondary"
              label={panel.detached ? "收起" : "悬浮"}
              onPress={() => panel.detached ? expanded.set(false) : detached.set(true)} />
          </If>
          <If when={panel.detached}>
            <Button testID="chat-dock" size="small" appearance="subtle" label="移回主窗" onPress={dock} />
          </If>
        </View>
        <If when={useLive() && metrics()?.outcome === "ok" && metrics()?.firstTextMs !== undefined && !view().busy()}>
          <Text testID="chat-timing" variant="caption" class="text-muted-foreground">
            {"选工具 " + planMs() + " ms · 核验 " + (toolMs() || "<1") + " ms · 回答首字 " +
              Math.round(metrics()?.firstTextMs ?? 0) + " ms · " + metrics()?.chunks + " 段"}
          </Text>
        </If>
        <ChatPanel
          labels={labels}
          view={view()}
          placeholder={useLive() ? "输入监控问题，仅使用测试数据" : "输入问题，/ 命令，@ 引用"}
          footerEnd={
            !useLive() && !panel.detached && layout.width() >= 420 ? <Button
              testID="open-skills"
              appearance="subtle"
              size="small"
              label="Skills"
              disabled={view().busy() || view().composer().blocked() || view().editing()}
              onPress={() => {
                const text = (view().draft().trimEnd() ? view().draft().trimEnd() + " " : "") + "$";
                view().edit(text);
                void view().composer().suggest(text, text.length);
              }}
            /> : null
          }
          toolLabel={(n) => toolNames[n] ?? n}
          empty={
            <View class="gap-3 py-6">
              <Text color="default" variant="heading" class="font-semibold">
                检查当前仪表盘
              </Text>
              <Text variant="body" class="text-muted-foreground">
                {useLive() ? "仅在本机推理。可以问“哪些指标异常？”，再追问“最近七天呢？”。修改草稿前需授权。" : "选择一个操作。所有修改只作用于本地草稿，提交前会请你确认。"}
              </Text>
            </View>
          }
          footerStart={
            <View class="flex-row gap-1">
              <Button
                label={useLive() ? "异常指标" : "检查数据"}
                testID="validate"
                size="small"
                appearance="subtle"
                disabled={view().busy() || view().composer().blocked() || view().editing()}
                onPress={() => view().send(useLive() ? "哪些指标异常？" : "检查数据")}
              />
              <If when={useLive()}>
                <Button testID="week" label="七天" size="small" appearance="subtle"
                  disabled={view().busy() || view().editing()} onPress={() => view().send("最近七天呢？")} />
              </If>
              <Button
                testID="edit"
                label={trend() ? "撤销" : "添加趋势"}
                size="small"
                appearance="subtle"
                disabled={view().busy() || view().composer().blocked() || view().editing()}
                onPress={() => view().send(trend() ? "撤销上次修改" : useLive() ? "在当前仪表盘添加最近七天的错误率趋势图" : "添加错误率趋势图")}
              />
            </View>
          }
          approval={
            approvals.pending().length ? (
              <ApprovalCard
                request={approvals.pending()[0]}
                title={toolNames[approvals.pending()[0].call.name] + "？"}
                onDecision={approvals.decide}
              >
                <Text color="default" variant="body">
                  {(approvals.pending()[0]?.call.args.window === "7d" ? "范围为最近七天。" : "") + "仅修改当前草稿，不发布到线上。"}
                </Text>
              </ApprovalCard>
            ) : null
          }
        />
      </View>
    );
  }
  return (
    <View onLayout={layout.onLayout} class="flex-1 bg-background">
      <View class="flex-row items-center border-b border-border bg-card px-4 py-3 gap-2">
        <View class="rounded-lg bg-primary items-center justify-center" style={{ width: 30, height: 30 }}>
          <Text variant="title" class="font-bold text-primary-foreground">
            M
          </Text>
        </View>
        <If when={compact()}>
          <Button label={dashboard() ? "返回对话" : "仪表盘"} testID="chat-dashboard" appearance="subtle" size="small"
            onPress={() => dashboard.set(!dashboard())} />
        </If>
        <If when={!compact()}>
          <Text variant="subtitle" class="text-muted-foreground">Maomi　/　运行监控</Text>
        </If>
        <View class="flex-1" />
        <Badge label={useLive() ? props.serviceName ?? "系统模型" : "离线样本"} variant="outlined" />
        <Button testID="chat-service" size="small" appearance="secondary"
          disabled={view().busy() || view().editing()}
          label={!live ? "模型接入" : useLive() ? "切换离线" : "启用模型"}
          onPress={() => live ? useLive.set(!useLive()) : help.set(!help())} />
      </View>
      <If when={help()}>
        <View class="gap-1 bg-secondary px-4 py-3">
          <Text color="default" variant="body">macOS 系统模型 · 仅使用测试数据</Text>
          <Text variant="caption" class="text-muted-foreground">
            {"在仓库运行 node examples/ai-assistant/run-foundation.mjs，启动后点“启用模型”。需可用的 Apple Intelligence 和 Swift。"}
          </Text>
        </View>
      </If>
      <View class="flex-1 flex-row">
        {!compact() || dashboard() ? (
          <Scroll style={{ flex: 1 }}>
            <View class="gap-4 p-6">
              <View class="flex-row items-center justify-between">
                <Text color="default" variant="heading" class="font-semibold">
                  {identity.resource}
                </Text>
                <Badge label={"草稿 v" + version()} color="primary" variant="filled" />
              </View>
              <Text variant="body" class="text-muted-foreground">
                最近 12 小时　 /　 每小时采样　 /　 示例数据
              </Text>
              <View class="flex-row gap-3">
                {["请求总量", "平均错误率", compact() ? "峰值时段" : "错误率峰值时段"].map((label, i) => (
                  <View class="flex-1 bg-card border border-border rounded-xl p-4 gap-2">
                    <Text variant="body" class="text-muted-foreground">
                      {label}
                    </Text>
                    <Text color="default" variant="heading" class="font-semibold">
                      {
                        [
                          String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ","),
                          average.toFixed(2) + "%",
                          peak + 8 + ":00",
                        ][i]
                      }
                    </Text>
                  </View>
                ))}
              </View>
              <Chart values={requests} name="请求量" unit="次 / 小时" />
              {trend() ? (
                <Chart values={trend() === "7d" ? weekly : rates} name={trend() === "7d" ? "最近七天错误率趋势" : "错误率趋势"} unit="%" />
              ) : (
                <View class="rounded-xl border border-border items-center justify-center p-5 gap-2">
                  <Text variant="body" class="text-muted-foreground">
                    可将错误率与请求量按时段对照
                  </Text>
                  <Button
                    testID="add-chart"
                    size="small"
                    label="添加错误率趋势"
                    disabled={view().busy() || view().editing()}
                    onPress={() => { dashboard.set(false); view().send("添加错误率趋势图并验证数据"); }}
                  />
                </View>
              )}
            </View>
          </Scroll>
        ) : null}
        <View class="gap-2 bg-card border-l border-border p-4"
          style={compact() ? dashboard() ? { display: "none" } : { flex: 1 } : { width: 458 }}>
          {detached() ? (
            <View class="flex-1 items-start justify-center gap-3 px-4">
              <Badge label={expanded() ? "悬浮窗已展开" : "悬浮窗已收起"} variant="outlined" />
              <Text variant="heading" color="default" testID="chat-float-state">{summary()}</Text>
              <Text class="text-muted-foreground" variant="body">
                收起后会继续生成。请展开对话确认修改，或移回这里继续。
              </Text>
              <View class="flex-row gap-2">
                <Button testID="chat-toggle-float" label={expanded() ? "收起对话" : "展开对话"}
                  onPress={() => expanded.set(!expanded())} />
                <Button testID="chat-restore" appearance="secondary" label="移回主窗" onPress={dock} />
              </View>
            </View>
          ) : <Conversation />}
        </View>
      </View>
      <If when={canFloat}>
        <FloatingWindow id="maomi-chat" title="Maomi 助手" open={detached()} expanded={expanded()}
          snap defaultSize={{ width: 92, height: 68 }} panelSize={{ width: 450, height: 660 }}
          onOpenChange={event => { if (!event.open) dock(); }}
          panel={
            <View class="flex-1 p-4 rounded-xl border border-border bg-card">
              <Conversation detached />
            </View>
          }>
          <FloatingHandle label="打开 Maomi 对话" testID="chat-bubble" onPress={() => expanded.set(true)}
            style={{ flex: 1, backgroundColor: token("primary"), borderRadius: 22, alignItems: "center", justifyContent: "center" }}>
            <Text variant="subtitle" class="font-semibold text-primary-foreground">Maomi</Text>
            <Text variant="caption" class="text-primary-foreground">{summary()}</Text>
          </FloatingHandle>
        </FloatingWindow>
      </If>
    </View>
  );
}
