import { ErrorBoundary as NativeBoundary, signal, Text, token, View, type JSX, type Resource } from "nsh";
import type { BackgroundTask, TaskCenter } from "../runtime/async-tasks";
import { useComponentStyles } from "./design/component-styles";
import { Button } from "./controls/controls";
import { ErrorHandlerContext } from "../foundation/error-handler";
import { useI18n } from "./design/i18n";
import { Progress } from "./controls/inputs";
import { tw, type TailwindProps } from "./design/tailwind";
import { typography } from "./design/theme";

export { useErrorHandler } from "../foundation/error-handler";

export interface ErrorBoundaryProps extends TailwindProps {
  fallback?: (error: unknown, retry: () => void) => JSX.Element;
  children?: JSX.Element;
}

function Failure(props: { retry: () => void; message: string }) {
  const i18n = useI18n();
  return (
    <View style={{ gap: 8, alignItems: "flex-start" }}>
      <Text role="alert" style={{ ...typography.body, color: token("destructive") }}>{props.message}</Text>
      <Button label={i18n.t("common.retry")} onPress={props.retry} />
    </View>
  );
}

function BoundaryBody(props: ErrorBoundaryProps) {
  const failure = signal<{ error: unknown } | null>(null);
  const capture = (error: unknown) => failure.set({ error });
  function render() {
    const caught = failure();
    if (caught) throw caught.error;
    return props.children;
  }
  return (
    <ErrorHandlerContext.Provider value={capture}>
      <View class={tw(props)}>{render()}</View>
    </ErrorHandlerContext.Provider>
  );
}

/** Reset remounts just the failed subtree. Fallback exceptions propagate to its parent. */
export function ErrorBoundary(source: ErrorBoundaryProps) {
  const props = useComponentStyles("ErrorBoundary", source);
  const i18n = useI18n();
  const fallback = (error: unknown, retry: () => void) => props.fallback
    ? props.fallback(error, retry)
    : <Failure retry={retry} message={i18n.t("common.renderFailed")} />;
  return (
    <NativeBoundary fallback={fallback}>
      <BoundaryBody class={props.class} classList={props.classList}>{props.children}</BoundaryBody>
    </NativeBoundary>
  );
}

export interface AsyncBoundaryProps<T> extends TailwindProps {
  resource: Resource<T>;
  render: (value: T) => JSX.Element;
  loading?: () => JSX.Element;
  fallback?: ErrorBoundaryProps["fallback"];
  /** Keep displaying the last successful result during refetch. */
  keepPrevious?: boolean;
}

export function AsyncBoundary<T>(source: AsyncBoundaryProps<T>) {
  const props = useComponentStyles("AsyncBoundary", source);
  const i18n = useI18n();
  const retry = () => props.resource.refetch();
  const content = () => {
    const state = props.resource.state();
    if (state === "unresolved") return null;
    if (state === "errored") {
      return props.fallback
        ? props.fallback(props.resource.error(), retry)
        : <Failure retry={retry} message={i18n.t("common.loadFailed")} />;
    }
    if (state === "pending" || (state === "refreshing" && !props.keepPrevious)) {
      return props.loading ? props.loading() : <Progress indeterminate label={i18n.t("common.loading")} showPercent={false} />;
    }
    return props.render(props.resource() as T);
  };
  return (
    <View class={tw(props)} accessibilityState={{ busy: props.resource.loading() }}>
      <ErrorBoundary fallback={props.fallback}>{content()}</ErrorBoundary>
    </View>
  );
}

export interface TaskCenterViewProps extends TailwindProps {
  center: TaskCenter;
  itemClass?: string;
  labelClass?: string;
  statusClass?: string;
  empty?: () => JSX.Element;
  renderError?: (error: unknown, task: BackgroundTask) => JSX.Element;
}

export function TaskCenterView(source: TaskCenterViewProps) {
  const props = useComponentStyles("TaskCenterView", source, "itemClass", "labelClass", "statusClass");
  const i18n = useI18n();
  const empty = () => props.empty ? props.empty()
    : <Text style={{ ...typography.body, color: token("muted-foreground") }}>{i18n.t("task.empty")}</Text>;
  function Row(row: { task: BackgroundTask }) {
    const task = row.task;
    const cancellable = () => task.status() === "running" || task.status() === "queued";
    const retryable = () => task.status() === "failed" || task.status() === "cancelled";
    const label = (key: string) => i18n.t(key) + " " + task.label;
    return (
      <View class={tw(props.itemClass)} role="group" accessibilityLabel={task.label}
        style={{ gap: 6, padding: 12, borderRadius: token("radius"), backgroundColor: token("muted") }}>
        <Text class={tw(props.labelClass)} style={{ ...typography.body, color: token("foreground") }}>{task.label}</Text>
        <Text class={tw(props.statusClass)} accessibilityLiveRegion="polite"
          style={{ ...typography.caption, color: token(task.status() === "failed" ? "destructive" : "muted-foreground") }}>
          {i18n.t("task." + task.status())}
        </Text>
        {task.status() === "running" ? <Progress status="running" value={task.progress()}
          indeterminate={task.progress() === undefined} showPercent={task.progress() !== undefined} /> : null}
        {task.status() === "failed" ? props.renderError?.(task.error(), task) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {cancellable() ? <Button label={i18n.t("common.cancel")} accessibilityLabel={label("common.cancel")}
            size="small" variant="outlined" onPress={task.cancel} /> : null}
          {retryable() ? <Button label={i18n.t("common.retry")} accessibilityLabel={label("common.retry")}
            size="small" onPress={task.retry} /> : null}
          {retryable() || task.status() === "completed" ? <Button label={i18n.t("task.dismiss")}
            accessibilityLabel={label("task.dismiss")} variant="text" size="small" onPress={task.dismiss} /> : null}
        </View>
      </View>
    );
  }
  return (
    <View class={tw(props)} style={{ gap: 8 }}>
      {props.center.tasks().length ? null : empty()}
      <Each of={props.center.tasks()}>{task => <Row task={task()} />}</Each>
    </View>
  );
}
