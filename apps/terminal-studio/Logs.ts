const build = [
  "INFO   workspace   读取 9 个模块",
  "INFO   resolver    检查依赖     42 ms",
  "READY  cache       命中率       96.2%",
  "INFO   build       desktop/App.tsx",
  "INFO   build       ui/Controls.tsx",
  "WARN   assets      启用默认图标",
  "READY  bundle      desktop.js  312 kB",
  "INFO   test        启动回归测试",
  "READY  test        通过 128 个用例",
  "INFO   snapshot    核对浅色界面",
  "READY  snapshot    控件位置一致",
  "INFO   snapshot    核对深色界面",
  "ERROR  snapshot    角标颜色不匹配",
  "INFO   report      生成 diff.html",
  "INFO   cleanup     清理临时文件",
  "WARN   release     等待人工复核",
  "INFO   queue       接收构建请求",
  "READY  queue       分配空闲节点",
];
const service = [
  "INFO   worker      初始化本地服务",
  "READY  http        等待请求",
  "INFO   request     GET /items    200",
  "INFO   request     GET /orders   200",
  "WARN   cache       订单缓存已过期",
  "INFO   request     GET /summary  200",
  "ERROR  request     GET /orders   503",
  "INFO   worker      退避 1 秒后重试",
  "READY  request     GET /orders   200",
  "READY  cache       写入 20 条订单",
  "INFO   health      GET /health   204",
  "INFO   worker      关闭空闲连接",
  "INFO   request     GET /summary  200",
  "INFO   request     GET /items    200",
  "READY  report      同步统计数据",
  "INFO   worker      清理过期缓存",
  "INFO   worker      开始滚动更新",
  "INFO   worker      迁移活动请求",
];

export function sample(id: string) {
  const rows = id === "1" ? build : service;
  const lines = Array.from({ length: 216 }, (_, i) => {
    const minute = String(20 + Math.floor(i / 60));
    const second = String(i % 60).padStart(2, "0");
    return "09:" + minute + ":" + second + "   " + rows[i % rows.length];
  });
  return { name: id === "1" ? "构建流水线 · 示例" : "应用服务 · 示例", lines, imported: false };
}

export function imported(name: string, data: ArrayBuffer) {
  // Never pass file-supplied escape sequences (including OSC) through to a terminal.
  const text = new TextDecoder("utf-8", { fatal: true }).decode(data)
    .replace(/\r\n?/g, "\n").replace(/\t/g, "    ")
    .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, "");
  if (!text.trim()) throw Error("empty");
  const raw = text.trimEnd().split("\n");
  let clipped = raw.length > 2000;
  const lines = raw.slice(-2000).map(line => {
    if (line.length <= 512) return line;
    clipped = true;
    return line.slice(0, 511) + "…";
  });
  return { name: name + (clipped ? " · 已截取" : ""), lines, imported: true };
}

const warning = /\b(?:WARN(?:ING)?|ERROR|FATAL|FAIL(?:ED)?)\b|错误|警告|失败/i;
const failure = /\b(?:ERROR|FATAL|FAIL(?:ED)?)\b|错误|失败/i;
export function format(line: string, alertsOnly: boolean) {
  const alert = warning.test(line);
  if (alertsOnly && !alert) return "";
  const shade = failure.test(line) ? 31 : alert ? 33 : /\bREADY\b/.test(line) ? 32 : 36;
  const color = "\x1b[" + shade + "m";
  const normal = "\x1b[0m";
  const sample = /^(\d\d:\d\d:\d\d)   (INFO|WARN|ERROR|READY)(.*)$/.exec(line);
  if (sample) return sample[1] + "   " + color + sample[2] + normal + sample[3] + "\r\n";
  return (alert ? color + line + normal : line) + "\r\n";
}
