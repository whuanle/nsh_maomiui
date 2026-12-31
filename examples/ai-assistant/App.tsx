import { cleanup, mount, signal, token } from "nsh";
import { Badge, Button, Scroll, Text, View, useLayoutWidth } from "maomi-ui";
import { Area, Line, Plot, PlotAxis } from "maomi-ui-plot";
import { createServiceScope, createTaskCenter } from "maomi-ui/runtime";
import { objectSchema } from "maomi-ui-chat/ai";
import { moaiBi } from "maomi-ui-chat/protocols";
import { ChatPanel, ApprovalCard } from "maomi-ui-chat";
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
const rates = requests.map((n, i) => (100 * failures[i]) / n);
const total = requests.reduce((a, b) => a + b);
const average = (100 * failures.reduce((a, b) => a + b)) / total;
const peak = rates.indexOf(Math.max(...rates));
const identity = { scope: "demo/operations", resource: "API 服务监控", surface: "ops-dashboard-design" };
const toolNames: Record<string, string> = {
  fe_apply_design: "添加错误率趋势",
  fe_undo_design: "撤销上次修改",
  fe_validate_design: "验证仪表盘数据",
};
function Chart(p: { values: number[]; name: string; unit: string }) {
  const max = Math.max(...p.values);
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
      {p.values === rates ? (
        <Plot
          data={rates.map((rate, i) => ({ rate, time: i + 8 }))}
          x="time"
          y="rate"
          style={{ height: 130, marginLeft: 38, marginBottom: 20 }}
          summary={"14 时错误率达到 " + max.toFixed(2) + "%"}
          xScale={{ type: "band" }}
        >
          <PlotAxis
            placement="bottom"
            labelClass="text-muted-foreground text-xs"
            format={(i) => String(i + 8).padStart(2, "0")}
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
              <Text variant="caption" color={n === max ? "primary" : "default"}>
                {n === max ? (n < 10 ? n.toFixed(2) + "%" : String(n)) : ""}
              </Text>
              <View
                style={{
                  width: "85%",
                  borderRadius: 5,
                  height: (92 * n) / max,
                  backgroundColor: token("primary"),
                  opacity: n === max ? 1 : 0.38,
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
function Studio() {
  const approvals = createApprovalQueue();
  const center = createTaskCenter();
  const services = createServiceScope([
    agentService.provide(
      () =>
        createNshRuntime({
          approve: approvals.approve,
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
  const trend = signal(false);
  const undo: boolean[] = [];
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 840;
  const edit = (remove: boolean) => {
    if (remove && !undo.length) return { ok: false, revision: version() };
    if (!remove) undo.push(trend());
    trend.set(remove ? undo.pop()! : true);
    version.update((n) => n + 1);
    return { ok: true, revision: version() };
  };
  const page = engine.bindSurface({
    ...identity,
    revision: () => version(),
    readContext: () => ({ revision: version(), trend: trend() }),
    evidence: (r) => r.call.name === "fe_validate_design" && r.result.revision === version(),
    tools: [
      {
        name: "fe_apply_design",
        description: toolNames.fe_apply_design,
        parameters: objectSchema(),
        effect: "draft",
        confirm: true,
        execute: () => edit(false),
      },
      {
        name: "fe_undo_design",
        description: toolNames.fe_undo_design,
        parameters: objectSchema(),
        effect: "draft",
        confirm: true,
        execute: () => edit(true),
      },
      {
        name: "fe_validate_design",
        description: toolNames.fe_validate_design,
        command: "fe_validate_design()",
        parameters: objectSchema(),
        effect: "read",
        execute: (_, ctx) =>
          background(center, "验证样本", ctx, async (signal, progress) => {
            const revision = version();
            for (let i = 0; i < requests.length; i++) {
              if (signal.aborted) throw Error("cancelled");
              await new Promise<void>((resolve) => setTimeout(resolve, 20));
              progress((i + 1) / requests.length);
            }
            return {
              ok: requests.every((n, i) => n >= failures[i]),
              revision,
              checked: true,
              readyForCompletion: true,
              summary:
                "**草稿 v" +
                revision +
                " 已验证**\n\n12 个时段共 " +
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
  const view = bindChatView(engine, {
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
  cleanup(() => {
    view.dispose();
    for (const url of thumbs.values()) URL.revokeObjectURL(url);
    uploads.clear();
    page.dispose();
    services.dispose();
    center.dispose();
  });
  return (
    <View onLayout={layout.onLayout} class="flex-1 bg-background">
      <View class="flex-row items-center border-b border-border bg-card px-6 py-4 gap-3">
        <View class="rounded-lg bg-primary items-center justify-center" style={{ width: 30, height: 30 }}>
          <Text variant="title" class="font-bold text-primary-foreground">
            M
          </Text>
        </View>
        <Text color="default" variant="title" class="font-semibold">
          Maomi
        </Text>
        <Text variant="subtitle" class="text-muted-foreground">
          /　运行监控
        </Text>
        <View class="flex-1" />
        <Badge label="本地演示" variant="outlined" />
      </View>
      <View class="flex-1 flex-row">
        {!compact() ? (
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
                {["请求总量", "平均错误率", "错误率峰值时段"].map((label, i) => (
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
                <Chart values={rates} name="错误率趋势" unit="%" />
              ) : (
                <View class="rounded-xl border border-border items-center justify-center p-5 gap-2">
                  <Text variant="body" class="text-muted-foreground">
                    可将错误率与请求量按时段对照
                  </Text>
                  <Button
                    testID="add-chart"
                    size="small"
                    label="添加错误率趋势"
                    disabled={view.busy() || view.editing()}
                    onPress={() => view.send("添加错误率趋势图并验证数据")}
                  />
                </View>
              )}
            </View>
          </Scroll>
        ) : null}
        <View class="gap-3 bg-card border-l border-border p-5" style={compact() ? { flex: 1 } : { width: 440 }}>
          <View class="flex-row items-center justify-between">
            <Text color="default" variant="title" class="font-semibold">
              分析助手
            </Text>
            <Text variant="caption" class="text-muted-foreground">
              {view.busy() ? "正在处理" : "草稿 v" + version()}
            </Text>
          </View>
          <ChatPanel
            view={view}
            placeholder="输入问题，/ 命令，@ 引用"
            footerEnd={
              <Button
                testID="open-skills"
                appearance="subtle"
                size="small"
                label="Skills"
                disabled={view.busy() || view.composer().blocked() || view.editing()}
                onPress={() => {
                  const text = (view.draft().trimEnd() ? view.draft().trimEnd() + " " : "") + "$";
                  view.edit(text);
                  void view.composer().suggest(text, text.length);
                }}
              />
            }
            toolLabel={(n) => toolNames[n] ?? n}
            empty={
              <View class="gap-3 py-6">
                <Text color="default" variant="heading" class="font-semibold">
                  检查当前仪表盘
                </Text>
                <Text variant="body" class="text-muted-foreground">
                  选择一个操作。所有修改只作用于本地草稿，提交前会请你确认。
                </Text>
              </View>
            }
            footerStart={
              <View class="flex-row gap-1">
                <Button
                  label="检查数据"
                  testID="validate"
                  size="small"
                  appearance="subtle"
                  disabled={view.busy() || view.composer().blocked() || view.editing()}
                  onPress={() => view.send("检查数据")}
                />
                <Button
                  testID="edit"
                  label={trend() ? "撤销" : "添加趋势"}
                  size="small"
                  appearance="subtle"
                  disabled={view.busy() || view.composer().blocked() || view.editing()}
                  onPress={() => view.send(trend() ? "撤销上次修改" : "添加错误率趋势图")}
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
                    仅修改当前草稿，不发布到线上。
                  </Text>
                </ApprovalCard>
              ) : null
            }
          />
        </View>
      </View>
    </View>
  );
}
mount(() => <Studio />);
