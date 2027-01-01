import { signal, Text, token, View } from "nsh";
import { Button, Checkbox, DragDropProvider, Draggable, DropZone, FileUpload, Progress } from "maomi-ui";
import { TransferItem, type TransferEntry } from "maomi-ui-designs/desktop";
import { Icon } from "./Icons";
import { capacity, maxSize, samples, settled, size, type Transfers } from "./Transfers";

const row = { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" } as const;
const note = () => ({ fontSize: 13, lineHeight: 19, color: token("muted-foreground") });
const title = () => ({ color: token("foreground"), fontWeight: "600", fontSize: 16, flexGrow: 1 } as const);

function FileBadge(props: { name: string; complete?: boolean }) {
  const color = () => token(props.complete ? "primary" : props.name.endsWith(".csv") ? "chart-1"
    : props.name.endsWith(".bin") ? "chart-3" : "chart-4");
  return <View style={{ width: 36, height: 40, borderRadius: 9, justifyContent: "center", alignItems: "center",
    backgroundColor: color().slice(0, 7) + "18" }}>
    <Icon name={props.complete ? "check" : "file"} color={color()} size={21} />
  </View>;
}

function QueueRow(props: { model: Transfers; item: TransferEntry; index: number }) {
  const { model: q, item } = props;
  const id = item.id;
  const key = "transfer-" + id;
  return <DropZone id={key} label={"移动至 " + item.name} testID={key + "-target"}
    accept="record" overClass="bg-accent rounded-md" onDrop={({ value }) => q.move(Number(value), id)}>
    <View style={{ ...row, paddingVertical: 16, borderTopWidth: 1, borderColor: token("border") }}>
      <Draggable type="record" value={id} testID={key + "-handle"} label={"拖动排序 " + item.name}>
        <Text style={{ ...note(), padding: 5 }}>{"⠿ " + (props.index + 1)}</Text>
      </Draggable>
      <Checkbox testID={key + "-check"} accessibilityLabel={"选择 " + item.name} disabled={!settled(item)}
        checked={q.checked().includes(id)}
        onChange={yes => q.checked.update(ids => yes ? [...ids, id] : ids.filter(other => other !== id))} />
      <View style={{ flex: 1, minWidth: 160 }}>
        <TransferItem testID={key} name={item.name} total={item.total} status={item.status()} completed={item.bytes()}
          icon={<FileBadge name={item.name} complete={item.status() === "completed"} />}
          labels={{ completed: "校验通过" }} bytesPerSecond={item.speed()} onPause={item.pause}
          onResume={item.resume} onCancel={item.cancel} onRetry={q.connected() ? () => q.retry(item) : undefined}
          error={String(item.error()) === "Error: offline" ? "模拟连接中断。恢复连接后可重试。" : "无法校验，请检查本机存储。"}
          actions={item.status() === "completed" ?
            <Button label="另存副本" testID={key + "-save"} size="small" appearance="secondary"
              accessibilityLabel={"另存副本 " + item.name} disabled={q.saving() !== null}
              loading={q.saving() === id} onPress={() => void q.save(item)} /> : undefined} />
      </View>
    </View>
  </DropZone>;
}

export function Queue(props: { model: Transfers }) {
  const q = props.model;
  const { entries, summary, connected, slots } = q;
  const collapsed = signal(false);
  const all = () => q.selectable().length && q.checked().length === q.selectable().length;
  const canAdd = () => connected() && slots() > 0;
  return <View style={{ width: "100%", gap: 16 }}>
    <View style={row}>
      <Text style={{ ...title(), fontSize: 23 }}>本机传输</Text>
      <Button testID="transfer-network" appearance="secondary" label={connected() ? "模拟断线" : "恢复连接"}
        onPress={() => connected.set(!connected())} />
      <If when={summary().failed > 0}>
        <Button testID="transfer-retry" label={"重试失败项 (" + summary().failed + ")"} disabled={!connected()}
          onPress={() => q.retry()} />
      </If>
      <Button testID="transfer-samples" label="加入三份样本" disabled={!canAdd() || slots() < samples.length}
        onPress={q.addSamples} />
    </View>
    <Text style={note()}>文件分块写入本机临时存储，读回核对后可另存副本。仅使用测试文件，每份最多 1 MiB。</Text>
    <If when={!connected()}>
      <Text role="alert" style={{ ...note(), color: token("destructive") }}>已模拟断线。运行中的任务会失败，暂停项可在恢复后继续。</Text>
    </If>
    <FileUpload testID="transfer-picker" drag multiple value={[]} showList={false}
      label={slots() ? "选择文件" : "队列已满"} disabled={!canAdd()}
      maxFiles={slots()} maxSize={maxSize} beforeUpload={file => file.size > 0}
      resolveFiles={q.resolveFiles} onChange={q.add} />
    <If when={entries().length > 0}>
      <View style={row}>
        <Text testID="transfer-summary" style={title()}>{"校验通过 " + summary().completed + " / " + entries().length}</Text>
        <Text style={note()}>{"传输中 " + summary().running + "     排队 " + summary().queued +
          "     暂停 " + summary().paused + "     失败 " + summary().failed + "     取消 " + summary().cancelled}</Text>
        <Button size="small" variant="text" testID="transfer-collapse" expanded={!collapsed()}
          label={collapsed() ? "展开队列" : "收起队列"} onPress={() => collapsed.set(!collapsed())} />
      </View>
      <Progress size="small" value={q.percent()} status={summary().failed ? "failed" : "idle"} />
    </If>
    <If when={q.undoCount() > 0}>
      <View style={row}>
        <Text style={note()}>{"已移除 " + q.undoCount() + " 项记录" + (slots() < q.undoCount() ? "，剩余位置不足" : "")}</Text>
        <Button label="撤销移除" size="small" testID="transfer-undo" disabled={slots() < q.undoCount()}
          appearance="secondary" onPress={() => { q.undo(); collapsed.set(false); }} />
      </View>
    </If>
    <If when={entries().length === 0}>
      <View style={{ gap: 13 }}>
        <Text style={title()}>试用样本</Text>
        {samples.map((sample, index) =>
          <View style={{ ...row, paddingVertical: 12, borderTopWidth: 1, borderColor: token("border") }}>
            <FileBadge name={sample.name} />
            <Text style={{ color: token("foreground"), flex: 1, fontSize: 14, fontWeight: "500" }}>{sample.name}</Text>
            <Text style={note()}>{size(sample.size)}</Text>
            <Button testID={"transfer-sample-" + index} size="small" appearance="secondary" label="加入队列"
              accessibilityLabel={"加入队列 " + sample.name} disabled={!canAdd()}
              onPress={() => q.add([sample])} />
          </View>)}
      </View>
    </If>
    <If when={!collapsed() && entries().length > 0}>
      <DragDropProvider>
        <View style={row}>
          <Text style={{ ...note(), flexGrow: 1 }}>拖动序号调整顺序</Text>
          <If when={q.selectable().length > 0}>
            <Button testID="transfer-select" size="small" appearance="subtle" label={all() ? "取消全选" : "全选已结束项"}
              onPress={() => q.checked.set(all() ? [] : q.selectable())} />
            <DropZone id="remove" accept="record" label="移除已结束项" overClass="bg-accent rounded-md"
              canDrop={({ value }) => q.selectable().includes(Number(value))}
              onDrop={({ value }) => q.remove([Number(value)])}>
              <Button testID="transfer-remove" size="small" appearance="secondary" label="移除记录"
                disabled={!q.checked().length || q.saving() !== null} onPress={() => q.remove(q.checked())} />
            </DropZone>
          </If>
        </View>
        <Each of={entries()} key={(item: TransferEntry) => item.id}>{(entry, index) =>
          <QueueRow model={q} item={entry()} index={index()} />
        }</Each>
      </DragDropProvider>
    </If>
    <Text style={note()}>{"本次队列 " + entries().length + " / " + capacity + "    ·    退出后清空。需要保留的副本请及时另存。"}</Text>
  </View>;
}
