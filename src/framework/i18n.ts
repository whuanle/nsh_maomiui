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

const defaultI18n: I18n = {
  locale: () => "zh-CN",
  direction: () => "ltr",
  t: (key, params) => {
    const fallback: Record<string, string> = {
      "app.title": "运维工作台",
      "app.subtitle": "业务运行与系统状态",
      "app.live": "运行正常",
      "nav.primary": "主导航",
      "nav.overview": "概览",
      "nav.orders": "订单",
      "nav.analytics": "分析",
      "nav.settings": "设置",
      "nav.showcase": "组件演练",
      "overview.title": "概览",
      "overview.subtitle": "实时业务数据与系统运行情况",
      "overview.refresh": "刷新概览",
      "overview.revenueChart": "收入趋势",
      "overview.revenueChartHint": "近七日收入表现",
      "overview.last7Days": "近 7 天",
      "overview.vsLastPeriod": "较上一周期",
      "overview.today": "今天",
      "overview.activity": "最近活动",
      "overview.activityStatus": "订单状态已更新",
      "overview.activityPayment": "付款已到账",
      "overview.activityShipment": "已创建发货",
      "kpi.revenue": "收入",
      "kpi.orders": "订单",
      "kpi.conversion": "转化率",
      "kpi.latency": "延迟",
      "common.loading": "加载中…",
      "common.confirm": "确认",
      "common.cancel": "取消",
      "orders.title": "订单",
      "analytics.title": "分析",
      "settings.title": "设置",
      "playground.title": "组件演练场",
      "case.dialogClosed": "对话框已关闭（{reason}）",
      "case.noCloseEvent": "暂无关闭事件",
    };
    let message = fallback[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        message = message.replaceAll(`{${name}}`, String(value));
      }
    }
    return message;
  },
  formatNumber: (value, options) => new Intl.NumberFormat("en-US", options).format(value),
  formatPercent: (value, options) => new Intl.NumberFormat("en-US", { ...options, style: "percent" }).format(value),
  formatDate: (value, options) => new Intl.DateTimeFormat("en-US", options).format(new Date(value)),
  formatRelativeTime: (value, unit) => new Intl.RelativeTimeFormat("en-US").format(value, unit),
  formatList: (values, options) => new Intl.ListFormat("en-US", options).format(values),
};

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
