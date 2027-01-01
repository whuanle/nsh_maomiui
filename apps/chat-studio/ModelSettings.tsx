import { cleanup, computed, signal, token } from "nsh";
import { Button, Scroll, Text, TextField, View } from "maomi-ui";
import { Icon, ToolButton } from "./Icons";
import { defaults } from "./generation";
import { GenerationControls } from "./GenerationControls";
import { gatewayAddress } from "./endpoint";
import { connectionError, credentials, fetchModels, makeRemote, probe, type Remote } from "./remotes";
import { offline, type Service } from "./services";
import type { Workspace } from "./workspace";

type Settings = { workspace: Workspace; close: () => void };
function RemoteEditor(p: Settings & { previous?: Remote; back: () => void }) {
  const previous = p.previous;
  const name = signal(previous && previous.label !== previous.model ? previous.label : "");
  const address = signal(previous ? gatewayAddress(previous.endpoint).address : "");
  const model = signal(previous?.model ?? "");
  const key = signal(previous?.key ?? "");
  const generation = signal(previous?.generation ?? defaults);
  const choices = signal<string[]>([]);
  const filter = signal("");
  const matches = computed(() => choices().filter(id => id.toLowerCase().includes(filter().trim().toLowerCase())));
  const pending = signal<"models" | "probe" | null>(null);
  const seconds = signal(0);
  const error = signal("");
  const success = signal("");
  const confirm = signal(false);
  const saving = p.workspace.remotes.saving;
  const plain = () => /^http:\/\//i.test(address().trim());
  const preview = computed(() => {
    try { return gatewayAddress(address()).endpoint; } catch { return ""; }
  });
  let request: AbortController | undefined;
  function reset(clearModels = false) {
    request?.abort();
    request = undefined;
    pending.set(null);
    error.set("");
    success.set("");
    confirm.set(false);
    if (clearModels) { choices.set([]); filter.set(""); }
  }
  cleanup(() => request?.abort());
  function draft() {
    return makeRemote(previous?.id ?? crypto.randomUUID(), name(), address(), model(), key(), generation());
  }
  async function check(action: "models" | "probe") {
    if (saving() || pending()) return;
    const listing = action === "models";
    reset(true);
    let target: ReturnType<typeof credentials> | Remote;
    try { target = listing ? credentials(address(), key()) : draft(); }
    catch (e) { error.set((e as Error).message); return; }
    const controller = new AbortController();
    request = controller;
    seconds.set(0);
    pending.set(action);
    const ticker = setInterval(() => {
      if (request === controller) seconds.update(t => t + 1);
    }, 1000);
    const timeout = setTimeout(() => controller.abort(), listing ? 15000 : 60000);
    try {
      if ("models" in target) {
        const ids = await fetchModels(target, controller.signal);
        if (request !== controller) return;
        if (ids.length === 1) model.set(ids[0]);
        else choices.set(ids);
        success.set(ids.length === 1 ? "已填入模型 ID。" : "找到 " + ids.length + " 个模型，请选择一个。");
      } else {
        const ms = await probe(target, controller.signal);
        if (request === controller) success.set("流式连接成功  ·  首字 " + ms + " ms");
      }
    } catch (e) {
      if (request === controller) error.set(controller.signal.aborted ? "连接超时，请确认服务和模型已启动。" : connectionError(e, listing));
    } finally {
      clearTimeout(timeout);
      clearInterval(ticker);
      if (request === controller) {
        request = undefined;
        pending.set(null);
      }
    }
  }
  async function save(remove = false) {
    if (saving() || pending()) return;
    let next: Remote | undefined;
    try { if (!remove) next = draft(); }
    catch (e) { error.set((e as Error).message); return; }
    try {
      await p.workspace.saveRemote(previous, next);
      if (remove) p.back();
      else p.close();
    } catch { error.set("无法保存到本机，请检查可用空间后重试。"); }
  }
  return (
    <View class="gap-4">
      <View class="flex-row items-center gap-2">
        <Text variant="heading" color="default" class="font-semibold flex-1">{previous ? "编辑远程 AI" : "添加远程 AI"}</Text>
        <Button label="返回列表" testID="cancel-remote" size="small" appearance="subtle" onPress={p.back} disabled={saving()} />
      </View>
      <Text variant="body" class="text-muted-foreground">使用兼容 OpenAI Chat Completions 的服务。连接后可切换对话和 Agent 模式。</Text>
      <View class="rounded-2xl border border-border bg-background gap-4 p-4">
        <TextField label="连接名称" testID="remote-name" value={name()} placeholder="可选，默认使用模型 ID" maxLength={60}
          onChange={name.set} readOnly={saving()} />
        <View class="gap-1">
          <TextField label="服务地址" testID="remote-address" value={address()} type="url" readOnly={saving()}
            placeholder="http://内网 IP:端口/v1" maxLength={1024}
            onChange={value => {
              if (address() !== value) { reset(true); key.set(""); address.set(value); }
            }} />
          <Text variant="caption" class="text-muted-foreground" style={{ numberOfLines: 1 }}>
            {preview() ? "POST  " + preview() : "填写 Base URL 或完整的对话接口地址。更换地址会清空密钥。"}
          </Text>
          {plain() ? <Text variant="caption" style={{ color: token("chart-4") }}>
            HTTP 会明文传输密钥、对话和附件，请仅在可信内网使用。
          </Text> : null}
        </View>
        <TextField label="API Key" type="password" testID="remote-key" value={key()} readOnly={saving()}
          placeholder={previous?.needsKey ? "请重新输入密钥" : "无需认证时留空"} maxLength={4096}
          description="密钥仅供本次运行使用。地址、名称和模型 ID 保存在本机。"
          onChange={value => { reset(true); key.set(value); }} />
        <View class="gap-2">
          <View class="flex-row items-center gap-2">
            <Text variant="body" color="default" class="flex-1 font-semibold">模型 ID</Text>
            <Button label={pending() === "models" ? "正在获取…" : "获取模型"} size="small" appearance="secondary"
              testID="fetch-models" onPress={() => void check("models")} disabled={saving() || !!pending()} />
          </View>
          <TextField value={model()} testID="remote-model" accessibilityLabel="模型 ID" readOnly={saving()} maxLength={256}
            placeholder="输入部署的模型 ID，或从服务获取" onChange={value => { reset(true); model.set(value); }} />
          {choices().length > 6 ? (
            <TextField testID="filter-models" type="search" size="small" placeholder="筛选可用模型"
              value={filter()} onChange={filter.set} />
          ) : null}
          {choices().length && !matches().length ? <Text variant="caption" class="text-muted-foreground">没有匹配的模型</Text> : null}
          {matches().length ? (
            <Scroll style={{ maxHeight: 144 }}>
              {matches().map((id, index) => (
                <View role="button" accessibilityLabel={id} focusable testID={"pick-model-" + index}
                  class="flex-row items-center rounded-lg px-3 py-2 gap-2" style={{ cursor: "pointer" }}
                  hoverStyle={{ backgroundColor: token("accent") }}
                  onPress={() => { reset(true); model.set(id); }}>
                  <Text variant="body" color="default" class="flex-1">{id}</Text>
                  {id === model() ? <Icon name="check" color={token("primary")} /> : null}
                </View>
              ))}
            </Scroll>
          ) : null}
        </View>
        <GenerationControls value={generation()} locked={saving()} onChange={value => { reset(); generation.set(value); }} />
      </View>
      {error() ? <Text testID="remote-error" variant="body" color="danger">{error()}</Text> :
        success() ? <Text testID="remote-success" variant="body" color="primary">{success()}</Text> :
          <Text variant="caption" class="text-muted-foreground">测试将单独发送「请只回复 OK。」并检查流式输出，不发送聊天记录或附件。</Text>}
      <View class="flex-row items-center gap-2">
        {pending() ? <Button label="取消请求" testID="cancel-probe" appearance="secondary" onPress={() => reset()} /> :
          <Button label="测试连接" testID="probe" appearance="secondary" onPress={() => void check("probe")} disabled={saving()} />}
        <Text class="flex-1" color="primary" variant="caption">{pending() ? "等待中 " + seconds() + " s" : ""}</Text>
        <Button label="保存并使用" testID="save-remote" color="primary" disabled={!!pending() || saving()} onPress={() => void save()} />
      </View>
      {previous ? (
        <View class="border-t border-border pt-3 gap-2">
          <Text variant="caption" class="text-muted-foreground">修改或删除连接会停止相关任务。原对话在本次运行中仍可查看。</Text>
          <View class="flex-row items-center gap-2">
            <Button appearance="subtle" size="small" color="danger" testID="delete-remote" disabled={saving() || !!pending()}
              label={confirm() ? "确认删除连接" : "删除连接"} onPress={() => confirm() ? void save(true) : confirm.set(true)} />
            {confirm() ? <Button appearance="secondary" size="small" label="取消" onPress={() => confirm.set(false)} /> : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function Connections(p: Settings & { services: Service[] }) {
  const remotes = p.workspace.remotes;
  const editing = signal<Remote | "new" | undefined>();
  function row(service: Service, id: string, remote?: Remote) {
    const locked = !!remote?.needsKey && !remote.key;
    const selected = () => p.workspace.source(p.workspace.current().service) === service;
    return (
      <View class="flex-row items-center gap-1 rounded-xl p-1" style={{ backgroundColor: selected() ? token("accent") : token("background") }}>
        <View role="button" testID={"use-" + id} focusable accessibilityLabel={service.label}
          class="flex-row items-center flex-1 gap-3 p-3 rounded-xl" style={{ cursor: "pointer" }}
          hoverStyle={{ backgroundColor: token("accent") }}
          onPress={() => {
            if (locked) { editing.set(remote); return; }
            p.workspace.change(service);
            p.close();
          }}>
          <Icon name={service.kind === "offline" ? "file" : "plug"} color={token("primary")} />
          <View class="gap-1 flex-1">
            <Text variant="body" color="default" class="font-semibold" style={{ numberOfLines: 1 }}>{service.label}</Text>
            <Text variant="caption" class="text-muted-foreground" style={{ numberOfLines: 2 }}>
              {service.kind === "apple" ? "Apple Intelligence · 设备端推理，支持对话与监控工具" :
                service.kind === "gateway" ? (locked ? "需要密钥  ·  " : "") + new URL(service.endpoint).host + "  ·  " + service.model :
                  "固定回复和本地工具，无需联网"}
            </Text>
          </View>
          {selected() ? <Icon name="check" color={token("primary")} /> : null}
        </View>
        {remote ? <Button testID={"edit-" + id} appearance="subtle" size="small" label="编辑" onPress={() => editing.set(remote)} /> : null}
      </View>
    );
  }
  return (
    <Scroll testID="remote-scroll" style={{ flex: 1 }}>
      <View class="gap-4 p-5" style={{ width: "100%", maxWidth: 670, alignSelf: "center" }}>
        {editing() ? <RemoteEditor workspace={p.workspace} close={p.close} previous={editing() === "new" ? undefined : editing() as Remote}
          back={() => editing.set(undefined)} /> : (
          <View class="gap-4">
            <View class="flex-row items-center gap-2">
              <Text variant="heading" color="default" class="flex-1 font-semibold">选择模型</Text>
              <Button testID="add-remote" label="添加远程 AI" color="primary" size="small"
                iconStart={<Icon name="plus" size={15} color={token("primary-foreground")} />}
                disabled={remotes.loading() || !!remotes.failure()} onPress={() => editing.set("new")} />
            </View>
            <View class="gap-2">
              {[offline, ...p.services].map(s => row(s, s.kind))}
            </View>
            <Text color="default" variant="body" class="font-semibold pt-3">远程 AI</Text>
            {remotes.failure() ? <Text variant="body" color="danger">{remotes.failure()}</Text> :
              remotes.items().length ? <View class="gap-2">{remotes.items().map((s, i) => row(s, "remote-" + i, s))}</View> :
                <View class="border border-border rounded-xl p-4 gap-1">
                  <Text variant="body" color="default">{remotes.loading() ? "正在读取连接…" : "接入你部署的模型"}</Text>
                  <Text variant="caption" class="text-muted-foreground">点击「添加远程 AI」，填写服务地址，获取模型并测试流式回答。</Text>
                </View>}
            <Text variant="caption" class="text-muted-foreground">每个连接的对话相互独立。远程服务会收到发送的内容、附件以及 Agent 使用的工具结果。</Text>
          </View>
        )}
      </View>
    </Scroll>
  );
}
