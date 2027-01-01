import { signal } from "nsh";
import { objectSchema, type Dict, type Surface } from "maomi-ui-chat/ai";

// Same fixed snapshots as the Gallery. The weekly series is daily, not an
// extrapolation of the twelve hourly buckets.
const requests = [682, 745, 840, 912, 702, 1021, 1260, 1120, 954, 1245, 936, 806];
const errors = [3, 4, 5, 12, 6, 8, 34, 10, 9, 3, 6, 5];
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
export const total = sum(requests);
export const average = (100 * sum(errors) / total).toFixed(2) + "%";
export const csv = "hour,requests,errors\n" + requests.map((n, i) => [8 + i, n, errors[i]].join(",")).join("\n");
export const samples = {
  "12h": requests.map((n, i) => ({ label: (8 + i) + ":00", rate: +(100 * errors[i] / n).toFixed(2) })),
  "7d": [0.41, 0.52, 0.48, 1.61, 0.74, 0.88, 0.94].map((rate, i) => ({ label: "12/" + (25 + i), rate })),
};
export type Range = keyof typeof samples;
export const period = (range: Range) => range === "7d" ? "最近七天" : "最近 12 小时";
export const peak = (range: Range) => samples[range].reduce((a, b) => a.rate >= b.rate ? a : b);
export const toolNames: Record<string, string> = {
  read_metrics: "读取错误率样本", add_trend: "添加错误率趋势图", undo_change: "撤销上次修改",
};
const parameters = objectSchema({ window: { type: "string", enum: ["12h", "7d"] } });
const rangeOf = (args: Dict) => args.window === "7d" ? "7d" : "12h";
export const identity = { scope: "demo/chat", surface: "dashboard", resource: "API 服务监控" };

export function createDashboard() {
  const version = signal(1);
  const trend = signal<Range | null>(null);
  const undo: (Range | null)[] = [];
  function edit(next: Range | null): Dict {
    if (!next && !undo.length) return { ok: false, error: "nothing_to_undo", revision: version() };
    const previous = trend();
    if (next && next !== previous) undo.push(previous);
    trend.set(next ?? undo.pop() ?? null);
    if (previous !== trend()) version.update(n => n + 1);
    return {
      ok: true, revision: version(), trend: trend(), window: trend() ?? previous ?? "12h",
      summary: !next ? "已撤销上次修改。" : previous === next ? "已存在相同范围的趋势图，保留原草稿。" :
        "已添加" + period(next) + "错误率趋势图。",
    };
  }
  const surface: Surface = {
    ...identity, revision: version,
    tools: [
      {
        name: "read_metrics", effect: "read", parameters,
        description: "查询仪表盘错误率。默认 12h，最近七天为 7d。返回实际草稿版本和图表状态。",
        execute(args) {
          const window = rangeOf(args);
          const high = peak(window);
          const exceeded = samples[window].filter(s => s.rate > 1).map(s => s.label + " " + s.rate.toFixed(2) + "%");
          const summary = (window === "7d" ? "最近七天（12 月 25–31 日）" :
            "最近 12 小时共 " + total + " 次请求，平均错误率为 " + average + "。") +
            high.label + " 错误率最高，为 " + high.rate.toFixed(2) + "%，超过 1% 阈值。";
          return { ok: true, revision: version(), trend: trend(), window, summary, threshold: "1%", exceeded, samples: samples[window] };
        },
      },
      {
        name: "add_trend", effect: "draft", confirm: true, parameters,
        description: "在本地仪表盘添加或替换错误率趋势图。只在明确要求修改时使用。",
        execute: args => edit(rangeOf(args)),
      },
      {
        name: "undo_change", effect: "draft", confirm: true, parameters: objectSchema(),
        description: "撤销上次仪表盘修改。只在明确要求撤销时使用。", execute: () => edit(null),
      },
    ],
  };
  return { surface, version, trend };
}
export type Dashboard = ReturnType<typeof createDashboard>;
