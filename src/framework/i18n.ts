import type { JSX } from "nsh";
import { context } from "nsh";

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

// Only framework actions have defaults. Business vocabulary belongs to the consumer.
const actions = {
  zh: { "common.loading": "加载中…", "common.confirm": "确认", "common.cancel": "取消",
    "window.minimize": "最小化", "window.maximize": "最大化", "window.restore": "还原", "window.close": "关闭",
    "command.search": "搜索命令", "command.list": "命令列表", "command.empty": "没有匹配的命令",
    "avatar.more": "另有 {count} 人", "image.error": "图片不可用", "plot.empty": "暂无图表数据",
    "date.choose": "选择日期", "date.clear": "清空日期", "date.previous": "上一页", "date.next": "下一页" },
  en: { "common.loading": "Loading…", "common.confirm": "Confirm", "common.cancel": "Cancel",
    "window.minimize": "Minimize", "window.maximize": "Maximize", "window.restore": "Restore", "window.close": "Close",
    "command.search": "Search commands", "command.list": "Commands", "command.empty": "No matching commands",
    "avatar.more": "{count} more", "image.error": "Image unavailable", "plot.empty": "No chart data",
    "date.choose": "Choose a date", "date.clear": "Clear date", "date.previous": "Previous", "date.next": "Next" },
};

export function createI18n(options: I18nOptions): I18n {
  const locale = options.locale;
  const messages: Record<string, string> = {
    ...(locale.toLowerCase().split("-")[0] === "zh" ? actions.zh : actions.en),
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

const defaultI18n = createI18n({ locale: "zh-CN" });

export const I18nContext = context<I18n>(defaultI18n);

export function I18nProvider(props: {
  value: I18n;
  children?: JSX.Element;
}) {
  return I18nContext.Provider({ value: props.value, get children() { return props.children; } });
}

export function useI18n(): I18n {
  return I18nContext();
}

/** A short UTC calendar date. Some NSH hosts provide only English Intl date patterns. */
export function formatCalendarDate(i18n: I18n, date: Date): string {
  if (i18n.locale() === "zh-CN") {
    return `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
  }
  return i18n.formatDate(date, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}
