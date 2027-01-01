import * as css from "./FrameworkExamples.css.ts";
import { resource, signal, type JSX } from "nsh";
import {
  ActionSheet, AdaptiveLayout, ApplicationProvider, AspectRatio, AsyncBoundary, Button, Center, CommandScope,
  Container, DataGrid, DiagnosticsProvider, DragDropProvider, Draggable, DropZone, ErrorBoundary, FocusScope,
  Grid, GridItem, HStack, KeyboardAvoidingView, MasterDetail, OverlayProvider, PullToRefresh, SafeArea,
  Scaffold, ServiceProvider, Stack, TaskCenterView, Text, TextField, UndoProvider, UniformGrid, VStack, View, Wrap,
  createApplication, createDiagnostics, createLocalDataSource, createServiceToken, defineCommand, moveItem,
  useDiagnostics, useDialog, useI18n, useService, useTaskCenter, useUndoManager, type DataGridRef,
} from "maomi-ui";

function useCopy() {
  const i18n = useI18n();
  return (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
}

export function AdaptiveExample() {
  const copy = useCopy();
  const compact = signal(false);
  const detail = signal(false);
  return (
    <Container testID="adaptive-example" maxWidth={720}>
      <Scaffold style={css.scaffold}
        header={<Wrap gap={css.stack.gap}>
          <Button label={compact() ? copy("展开", "Expand") : copy("窄屏预览", "Compact")}
            onPress={() => compact.set(!compact())} />
        </Wrap>}>
        <SafeArea edges={["left", "right"]} class={css.safeArea}>
          <MasterDetail style={{ ...css.masterDetail, width: compact() ? 300 : "100%" }}
            breakpoint={480} masterWidth={200} gap={css.paneSpacing.gap} showDetail={detail()}
            master={<VStack gap={css.stack.gap}>
              <TextField placeholder={copy("备注", "Notes")} />
              <Button appearance="secondary" label={copy("打开详情", "Details")} onPress={() => detail.set(true)} />
            </VStack>}
            detail={<Stack gap={css.stack.gap}>
              <Grid columns={[40, "1fr"]} gap={css.stack.gap}>
                <AspectRatio ratio={1}><Center class={css.center}><Text>42</Text></Center></AspectRatio>
                <GridItem><Text>MO-1042</Text></GridItem>
                <GridItem columnSpan={2}>
                  <UniformGrid columns={2}><Text>12 × 25</Text><Text>300.00</Text></UniformGrid>
                </GridItem>
              </Grid>
              <AdaptiveLayout breakpoint={480} compact={
                <Button label={copy("返回列表", "Back to list")} onPress={() => detail.set(false)} />
              }><Text>{copy("订单明细", "Order details")}</Text></AdaptiveLayout>
            </Stack>} />
        </SafeArea>
      </Scaffold>
    </Container>
  );
}

export function GridExample() {
  const copy = useCopy();
  const rows = [{ id: 42, customer: "Northwind", city: "Oslo" }, { id: 43, customer: "Harbor", city: "Paris" }];
  const data = createLocalDataSource({ rows, key: "id" });
  let grid: DataGridRef;
  return (
    <VStack testID="grid-example" gap={css.stack.gap}>
      <DataGrid dataSource={data} style={css.dataGrid} rowHeader={false} movableColumns resizableColumns
        gridRef={ref => { grid = ref; }}
        columns={[
          { key: "id", title: "ID", fixed: true, width: 72 },
          { key: "customer", title: copy("客户", "Customer"), sortable: true, width: 156 },
          { key: "city", title: copy("城市", "City"), sortable: true },
        ]}
        editable={["customer", "city"]}
        onEdit={async changes => {
          for (const edit of changes) Object.assign(edit.row, { [edit.field]: edit.text });
          await data.reload();
        }} />
      <HStack gap={css.stack.gap}>
        <Button label={copy("编辑", "Edit")} disabled={!data.selectedKeys().length} onPress={() => { grid.edit(); }} />
        <Button label={copy("还原列布局", "Reset columns")} appearance="secondary" onPress={() => grid.resetLayout()} />
      </HStack>
    </VStack>
  );
}

function DraftEditor() {
  const copy = useCopy();
  const history = useUndoManager();
  const dialog = useDialog();
  const draft = signal("MO-1042");
  const clear = defineCommand({
    id: "draft.clear", label: () => copy("清空", "Clear"), canExecute: () => !!draft(),
    async execute() {
      if (!await dialog.confirm({ title: copy("清空草稿？", "Clear draft?"), destructive: true })) return;
      const previous = draft();
      await history.execute({ label: clear.label(), execute: () => draft.set(""), undo: () => draft.set(previous) });
    },
  });
  const undo = defineCommand({ id: "draft.undo", label: () => copy("撤销", "Undo"),
    shortcut: "mod+z", canExecute: history.canUndo, execute: history.undo, when: "notEditing" });
  const redo = defineCommand({ id: "draft.redo", label: () => copy("重做", "Redo"),
    shortcut: "mod+shift+z", canExecute: history.canRedo, execute: history.redo, when: "notEditing" });
  return (
    <CommandScope commands={[clear, undo, redo]} whenFocused>
      <FocusScope testID="actions-example">
        <VStack gap={css.stack.gap}>
          <TextField focusId="draft" value={draft()} onChange={value => { history.clear(); draft.set(value); }} />
          <Wrap gap={css.stack.gap}>
            <Button command={clear} /><Button command={undo} /><Button command={redo} />
          </Wrap>
        </VStack>
      </FocusScope>
    </CommandScope>
  );
}

export function ActionsExample() {
  return (
    <KeyboardAvoidingView>
      <OverlayProvider><UndoProvider><DraftEditor /></UndoProvider></OverlayProvider>
    </KeyboardAvoidingView>
  );
}

export function TouchExample(props: { footer?: (name: string) => JSX.Element } = {}) {
  const copy = useCopy();
  const initial = ["MO-1042", "MO-1043", "MO-1044"];
  const items = signal(initial);
  const open = signal(false);
  const move = () => items.set(moveItem(items(), 0, items().length - 1));
  return (
    <DragDropProvider>
      <VStack testID="touch-example" gap={css.stack.gap}>
        {/* @demo */}
        <PullToRefresh style={css.pullToRefresh} showButton buttonLabel={copy("恢复顺序", "Reset order")}
          onRefresh={() => { items.set(initial); }}>
          <Draggable type="order" value={items()[0]} label={items()[0]} class={css.draggable}>
            <Text>{items()[0]}</Text>
          </Draggable>
          <Text class={css.text}>{items().slice(1).join("   ·   ")}</Text>
          <DropZone id="end" accept="order" label={copy("队尾", "End")} onDrop={move}
            class={css.dropZone} overClass={css.dropZoneOver}>
            <Text>{copy("放到队尾", "Move to end")}</Text>
          </DropZone>
        </PullToRefresh>
        {props.footer?.("Draggable")}
        {/* @demo */}
        <Button class={css.moreActions} label={copy("更多操作", "More actions")} onPress={() => open.set(true)} />
        <ActionSheet title={items()[0]} open={open()} onOpenChange={open.set}
          items={[{ id: "move", label: copy("移到队尾", "Move to end") }]} onSelect={move} />
        {props.footer?.("ActionSheet")}
      </VStack>
    </DragDropProvider>
  );
}

const Report = createServiceToken<string>("report");

function ExportQueue() {
  const copy = useCopy();
  const diagnostics = useDiagnostics();
  const report = useService(Report);
  const center = useTaskCenter({ concurrency: 1 });
  const preview = resource(async () => report + ".csv");
  function run() {
    center.run(report, ({ signal, reportProgress }) => diagnostics.measure("report.export", async () => {
      for (let i = 1; i <= 10; i++) {
        await new Promise<void>(resolve => setTimeout(resolve, 150));
        if (signal.aborted) return;
        reportProgress(i * 10);
      }
    }));
  }
  const duration = () => diagnostics.events().filter(event => event.name === "report.export").at(-1)?.durationMs;
  return (
    <VStack testID="tasks-example" gap={css.stack.gap}>
      <ErrorBoundary>
        <AsyncBoundary resource={preview} render={name => <Text>{name}</Text>} />
        <Button label={copy("模拟导出", "Simulate export")} onPress={run} />
        <TaskCenterView center={center} />
        <If when={duration() != null}><Text>{copy("上次耗时 ", "Last run ") + duration()?.toFixed(0) + " ms"}</Text></If>
      </ErrorBoundary>
    </VStack>
  );
}

export function TasksExample() {
  const diagnostics = createDiagnostics();
  const app = createApplication({
    initial: "/", locale: useI18n().locale(),
    modules: [{ name: "reports", routes: { reports: "/" }, pages: { reports: () => <ExportQueue /> } }],
  });
  return (
    <DiagnosticsProvider value={diagnostics}>
      <ApplicationProvider app={app}>
        <ServiceProvider services={[Report.provide(() => "MO-1042")]}><ExportQueue /></ServiceProvider>
      </ApplicationProvider>
    </DiagnosticsProvider>
  );
}
