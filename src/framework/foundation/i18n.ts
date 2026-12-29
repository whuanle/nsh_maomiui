export type MessageKey = string;

export interface I18n {
  locale(): string;
  direction(): "ltr" | "rtl";
  t(key: MessageKey, params?: Record<string, unknown>): string;
  formatNumber(value: number, options?: Intl.NumberFormatOptions): string;
  formatPercent(value: number, options?: Intl.NumberFormatOptions): string;
  formatDate(value: Date | string | number, options?: Intl.DateTimeFormatOptions): string;
  formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit): string;
  formatList(values: readonly string[], options?: Intl.ListFormatOptions): string;
}

export interface I18nResourceSnapshot {
  locale: string;
  fallbackLocale: string;
  namespace: string;
}

/**
 * Translation loading belongs in NSH `resource()`:
 * locale changes invalidate and cancel the previous request; component teardown
 * must cancel pending work. Provider render never starts resource loading.
 */
export interface I18nResourceLoader {
  load(snapshot: I18nResourceSnapshot): Promise<Record<string, string>>;
}

export interface I18nOptions {
  locale: string;
  direction?: "ltr" | "rtl";
  messages?: Readonly<Record<string, string>>;
  fallbackMessages?: Readonly<Record<string, string>>;
}

// The compiler checks that both catalogs cover the same framework messages.
const zh = {
  "common.loading": "加载中…", "common.confirm": "确认", "common.cancel": "取消",
  "common.retry": "重试", "common.loadFailed": "加载失败，请重试。", "common.renderFailed": "此区域暂时无法显示。",
  "task.queued": "等待中", "task.running": "执行中", "task.cancelling": "正在取消", "task.cancelled": "已取消",
  "task.completed": "已完成", "task.failed": "执行失败", "task.dismiss": "移除记录", "task.empty": "暂无任务",
  "common.refresh": "刷新", "common.refreshFailed": "刷新失败，请重试。", "sheet.resize": "调整面板高度",
  "common.clear": "清空选择", "common.choose": "请选择",
  "grid.ascending": "按{column}升序排列", "grid.descending": "按{column}降序排列", "grid.unsort": "取消按{column}排序",
  "form.field": "此项", "form.required": "{label}不能为空", "form.invalid": "{label}格式不正确",
  "form.email": "请输入有效的电子邮箱", "form.url": "请输入有效的 HTTP 或 HTTPS 网址",
  "form.min": "{label}不能小于 {limit}", "form.max": "{label}不能大于 {limit}", "form.equal": "{label}必须等于 {limit}",
  "form.short": "{label}长度不能少于 {limit}", "form.long": "{label}长度不能超过 {limit}", "form.length": "{label}长度应为 {limit}",
  "file.choose": "选择文件", "file.remove": "移除", "file.removeName": "移除 {name}",
  "file.upload": "开始上传", "file.uploaded": "上传成功", "file.retry": "重试上传",
  "file.pickError": "无法打开文件选择器，请检查应用权限。", "file.uploadError": "上传失败，请重试。",
  "file.tooLarge": "{name} 超过大小限制", "file.type": "{name} 的文件类型不支持",
  "file.limit": "最多选择 {count} 个文件",
  "file.kind.pdf": "PDF 文档", "file.kind.word": "文档", "file.kind.spreadsheet": "电子表格",
  "file.kind.presentation": "演示文稿", "file.kind.archive": "压缩包", "file.kind.video": "视频",
  "file.kind.audio": "音频", "file.kind.code": "代码", "file.kind.text": "文本",
  "file.kind.image": "图片", "file.kind.font": "字体", "file.kind.file": "文件",
  "file.drag": "拖放文件到这里，或点击选择", "file.drop": "松开以添加文件",
  "file.paste": "在此粘贴截图或文件", "file.noFiles": "未收到文件，请点击选择文件。",
  "file.reject": "未添加 {name}", "file.readError": "无法处理文件，请重试。",
  "file.compressError": "无法压缩 {name}，请检查图片和压缩设置。",
  "file.preview": "预览", "file.previewName": "预览 {name}", "file.cancel": "取消上传",
  "file.cancelled": "已取消上传", "file.uploading": "正在上传",
  "window.minimize": "最小化", "window.maximize": "最大化", "window.restore": "还原", "window.close": "关闭",
  "command.search": "搜索命令", "command.list": "命令列表", "command.empty": "没有匹配的命令",
  "avatar.more": "另有 {count} 人", "image.error": "图片不可用", "plot.empty": "暂无图表数据",
  "date.choose": "选择日期", "date.clear": "清空日期", "date.previous": "上一页", "date.next": "下一页",
  "table.empty": "暂无数据", "pagination.label": "分页", "pagination.size": "每页条数",
  "pagination.previous": "上一页", "pagination.next": "下一页",
  "select.search": "搜索选项", "select.empty": "没有匹配的选项",
};

const en = {
  "common.loading": "Loading…", "common.confirm": "Confirm", "common.cancel": "Cancel",
  "common.retry": "Retry", "common.loadFailed": "Loading failed. Try again.", "common.renderFailed": "This section is unavailable.",
  "task.queued": "Queued", "task.running": "Running", "task.cancelling": "Cancelling", "task.cancelled": "Cancelled",
  "task.completed": "Completed", "task.failed": "Failed", "task.dismiss": "Dismiss", "task.empty": "No tasks",
  "common.refresh": "Refresh", "common.refreshFailed": "Refresh failed. Try again.", "sheet.resize": "Resize panel",
  "common.clear": "Clear selection", "common.choose": "Choose",
  "grid.ascending": "Sort by {column} ascending", "grid.descending": "Sort by {column} descending", "grid.unsort": "Clear sort by {column}",
  "form.field": "This field", "form.required": "{label} is required", "form.invalid": "{label} is invalid",
  "form.email": "Enter a valid email address", "form.url": "Enter a valid HTTP or HTTPS URL",
  "form.min": "{label} must be at least {limit}", "form.max": "{label} must be at most {limit}", "form.equal": "{label} must equal {limit}",
  "form.short": "{label} must have at least {limit} characters or items", "form.long": "{label} must have at most {limit} characters or items",
  "form.length": "{label} must have exactly {limit} characters or items",
  "file.choose": "Choose files", "file.remove": "Remove", "file.removeName": "Remove {name}",
  "file.upload": "Upload", "file.uploaded": "Uploaded", "file.retry": "Retry upload",
  "file.pickError": "Cannot open the file picker. Check app permissions.", "file.uploadError": "Upload failed. Try again.",
  "file.tooLarge": "{name} exceeds the size limit", "file.type": "Unsupported file type for {name}",
  "file.limit": "Choose up to {count} files",
  "file.kind.pdf": "PDF document", "file.kind.word": "Document", "file.kind.spreadsheet": "Spreadsheet",
  "file.kind.presentation": "Presentation", "file.kind.archive": "Archive", "file.kind.video": "Video",
  "file.kind.audio": "Audio", "file.kind.code": "Code", "file.kind.text": "Text",
  "file.kind.image": "Image", "file.kind.font": "Font", "file.kind.file": "File",
  "file.drag": "Drop files here or choose files", "file.drop": "Release to add files",
  "file.paste": "Paste a screenshot or file here", "file.noFiles": "No files received. Use the file picker.",
  "file.reject": "{name} was not added", "file.readError": "Could not process files. Try again.",
  "file.compressError": "Could not compress {name}. Check the image and compression settings.",
  "file.preview": "Preview", "file.previewName": "Preview {name}", "file.cancel": "Cancel upload",
  "file.cancelled": "Upload cancelled", "file.uploading": "Uploading",
  "window.minimize": "Minimize", "window.maximize": "Maximize", "window.restore": "Restore", "window.close": "Close",
  "command.search": "Search commands", "command.list": "Commands", "command.empty": "No matching commands",
  "avatar.more": "{count} more", "image.error": "Image unavailable", "plot.empty": "No chart data",
  "date.choose": "Choose a date", "date.clear": "Clear date", "date.previous": "Previous", "date.next": "Next",
  "table.empty": "No data", "pagination.label": "Pagination", "pagination.size": "Page size",
  "pagination.previous": "Previous page", "pagination.next": "Next page",
  "select.search": "Search options", "select.empty": "No matching options",
} satisfies Record<keyof typeof zh, string>;

export type FrameworkMessageKey = keyof typeof zh;
export const frameworkMessages = { zh, en } as const;

/** A portable, partial translation catalog. It can also contain application messages. */
export interface LocalePack {
  readonly locale: string;
  readonly direction?: "ltr" | "rtl";
  readonly messages: Readonly<Record<string, string>>;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function placeholders(text: string) {
  return [...new Set(text.match(/\{[^{}]+\}/g) ?? [])].sort().join(" ");
}

/** Parse and validate the entire file before exposing any translations to a running app. */
export function parseLocalePack(input: unknown): LocalePack {
  const pack: unknown = typeof input === "string" ? JSON.parse(input.replace(/^\uFEFF/, "")) : input;
  if (!record(pack) || !record(pack.messages)) throw new TypeError("Expected a locale pack with a messages object");
  const { locale, direction, messages } = pack;
  if (typeof locale !== "string" || !/^[a-z]{2,8}(-[a-z0-9]{1,8})*$/i.test(locale)) {
    throw new RangeError("Invalid locale");
  }
  // Some hosts do not implement getCanonicalLocales. Preserve the spelling used by module.locales.
  Intl.getCanonicalLocales?.(locale);
  if (direction !== undefined && direction !== "ltr" && direction !== "rtl") throw new TypeError("Invalid direction");
  const copy: Record<string, string> = Object.create(null);
  for (const [key, value] of Object.entries(messages)) {
    if (!key.trim() || typeof value !== "string" || !value.trim()) throw new TypeError("Invalid translation: " + key);
    if (Object.hasOwn(en, key)) {
      const expected = placeholders(en[key as FrameworkMessageKey]);
      if (placeholders(value) !== expected) throw new TypeError("Invalid placeholders: " + key + " (" + expected + ")");
    }
    copy[key] = value;
  }
  return { locale, direction, messages: copy };
}

function isChineseLocale(locale: string) {
  return locale.toLowerCase().split("-")[0] === "zh";
}

/** Keep a stable context while the active dictionary changes. */
export function bindI18n(current: () => I18n): I18n {
  return {
    locale: () => current().locale(),
    direction: () => current().direction(),
    t: (key, params) => current().t(key, params),
    formatNumber: (n, options) => current().formatNumber(n, options),
    formatPercent: (n, options) => current().formatPercent(n, options),
    formatDate: (date, options) => current().formatDate(date, options),
    formatRelativeTime: (n, unit) => current().formatRelativeTime(n, unit),
    formatList: (values, options) => current().formatList(values, options),
  };
}

export function createI18n(options: I18nOptions): I18n {
  const locale = options.locale;
  const messages: Record<string, string> = {
    ...frameworkMessages[isChineseLocale(locale) ? "zh" : "en"],
    ...options.fallbackMessages,
    ...options.messages,
  };
  return {
    locale: () => locale,
    direction: () => options.direction ?? "ltr",
    t: (key, params) => {
      const text = Object.prototype.hasOwnProperty.call(messages, key) ? messages[key] : key;
      if (!params) return text;
      return text.replace(/\{([^{}]+)\}/g, (placeholder, name) =>
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : placeholder);
    },
    formatNumber: (value, options) => new Intl.NumberFormat(locale, options).format(value),
    formatPercent: (value, options) => new Intl.NumberFormat(locale, { ...options, style: "percent" }).format(value),
    formatDate: (value, options) => new Intl.DateTimeFormat(locale, options).format(new Date(value)),
    formatRelativeTime: (value, unit) => new Intl.RelativeTimeFormat(locale).format(value, unit),
    formatList: (values, options) => new Intl.ListFormat(locale, options).format(values),
  };
}

/** Weekdays start at Sunday (0), months at January (1). */
export function formatCalendarPart(i18n: I18n, kind: "weekday" | "month", value: number) {
  if (isChineseLocale(i18n.locale())) return kind === "weekday" ? "日一二三四五六"[value] : `${value}月`;
  // January 4, 2026 is a Sunday.
  return kind === "weekday"
    ? i18n.formatDate(Date.UTC(2026, 0, 4 + value), { weekday: "short", timeZone: "UTC" })
    : i18n.formatDate(Date.UTC(2026, value - 1, 1), { month: "short", timeZone: "UTC" });
}

/** A short UTC calendar date. Some NSH hosts provide only English Intl date patterns. */
export function formatCalendarDate(i18n: I18n, date: Date): string {
  if (isChineseLocale(i18n.locale())) {
    return `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
  }
  return i18n.formatDate(date, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}
