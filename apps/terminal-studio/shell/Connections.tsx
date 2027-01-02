import { computed, platform, signal, token } from "nsh";
import { Button as Press, Input } from "nsh/base";
import { Button, Dialog, Scroll, Text, Tooltip, View } from "maomi-ui";
import { Icon, label, muted, ring, row, Tool } from "./Controls";
import { endpoint, issue, normalize, type Profile } from "./Profiles";
import { shell, type Workspace } from "./Workspace";

export function QuickConnect(p: { desk: Workspace; compact: boolean }) {
  const s = p.desk;
  const focused = signal(false);
  return <View style={{ ...row, flex: 1, minWidth: 0, gap: 9, paddingLeft: 11, paddingRight: 4, height: 32,
    backgroundColor: token("background"), borderWidth: 1, borderRadius: 7, borderColor: token(focused() ? "ring" : "border") }}>
    <Icon name="bolt" color={muted()} size={15} />
    <Input testID="ssh-address" accessibilityLabel="快速连接 SSH" placeholder={p.compact ? "user@host:port" : "快速连接 SSH    user@host:port"}
      autoComplete="off" autoCorrect={false} autoCapitalize="none" selectTextOnFocus
      value={s.address()} onFocus={() => focused.set(true)} onBlur={() => focused.set(false)}
      onChange={e => { s.address.set(e.value); s.message.set(""); }} onSubmit={s.quick}
      style={{ flex: 1, minWidth: 0, height: 28, color: token("foreground"), placeholderColor: muted(), fontSize: 13 }} />
    <Tool small id="ssh-go" title="连接 SSH" icon="arrow" press={s.quick} />
  </View>;
}

export function ConnectionEditor(p: { desk: Workspace; initial: Profile; editing: boolean }) {
  const s = p.desk;
  const draft = signal(p.initial);
  const checked = signal(false);
  const error = () => checked() ? issue(normalize(draft())) : "";
  function commit(save: boolean, connect: boolean) {
    checked.set(true);
    const value = normalize(draft());
    if (issue(value) || (save && !s.editable())) return;
    if (save) s.save(value);
    else s.editor.set(undefined);
    if (connect) s.add(value);
    else s.current()?.pane.focus();
  }
  function field(key: keyof Profile, title: string, placeholder: string, width?: number) {
    const focused = signal(false);
    return <View style={{ gap: 6, flex: width ? undefined : 1, width, minWidth: 0 }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{title}</Text>
      <Input testID={"ssh-" + key} accessibilityLabel={title} value={draft()[key]} autoFocus={key === "host"}
        placeholder={placeholder} autoCorrect={false} autoCapitalize="none" autoComplete="off"
        onChange={e => draft.update(old => ({ ...old, [key]: e.value }))}
        style={{ height: 35, paddingHorizontal: 10, borderWidth: 1, borderRadius: 6, backgroundColor: token("background"),
          borderColor: token(focused() ? "ring" : "input"), color: token("foreground"), placeholderColor: muted(), fontSize: 13 }}
        onFocus={() => focused.set(true)} onBlur={() => focused.set(false)} />
    </View>;
  }
  function cancel() { s.editor.set(undefined); s.current()?.pane.focus(); }
  return <Dialog testID="ssh-editor" open animation="none" size="large" onCancel={cancel}>
    <View style={{ gap: 15, padding: 5 }}>
      <View style={{ ...row, gap: 9 }}>
        <Icon name="server" color={token("primary")} size={21} />
        <Text style={{ flex: 1, fontSize: 17, color: token("foreground"), fontWeight: "600" }}>
          {p.editing ? "编辑 SSH 收藏" : "新建 SSH 会话"}
        </Text>
        <Tool id="ssh-cancel" title="取消" icon="close" press={cancel} />
      </View>
      <View style={{ ...row, gap: 12 }}>
        {field("host", "主机", "域名、IP 或 SSH 配置别名")}
        {field("port", "端口", "默认 22", 105)}
      </View>
      <View style={{ ...row, gap: 12 }}>
        {field("user", "用户名", "默认使用 SSH 配置")}
        {field("name", "会话名称", "默认使用连接地址")}
      </View>
      <View style={row}>{field("identity", "私钥路径（可选）", platform.os === "windows" ? "私钥的完整路径" : "~/.ssh/id_ed25519")}</View>
      <View style={{ ...row, gap: 9, padding: 11, backgroundColor: token("card"), borderRadius: 7 }}>
        <Icon name="key" color={muted()} />
        <Text style={{ flex: 1, lineHeight: 19, fontSize: 12, color: muted() }}>
          首次连接请在终端核对主机指纹。密码和密钥口令直接在终端输入，不会保存在收藏中。
        </Text>
      </View>
      <If when={error()}><Text role="alert" testID="ssh-error" style={{ color: token("destructive"), fontSize: 13 }}>{error()}</Text></If>
      <View style={{ ...row, gap: 9 }}>
        <If when={p.editing}>
          <Button testID="ssh-delete" size="small" label="删除收藏" appearance="subtle" color="danger"
            onPress={() => s.forget(p.initial)} disabled={!s.editable()} />
        </If>
        <View style={{ flex: 1 }} />
        <Button testID="ssh-save" appearance="secondary" label={p.editing ? "保存修改" : "收藏"}
          disabled={!s.editable()} onPress={() => commit(true, false)} />
        <Button testID="ssh-save-connect" appearance="secondary" label={p.editing ? "保存并连接" : "收藏并连接"}
          disabled={!s.editable()} onPress={() => commit(true, true)} />
        <Button testID="ssh-connect" label="连接" onPress={() => commit(false, true)} />
      </View>
    </View>
  </Dialog>;
}

const snippets = platform.os === "windows" ? [
  ["当前目录", "cd"], ["系统版本", "ver"], ["终端尺寸", "mode con"],
  ["ANSI 色彩", "powershell -NoProfile -Command \"Write-Host PASS -ForegroundColor Green; Write-Host WARN -ForegroundColor Yellow; Write-Host ERROR -ForegroundColor Red\""],
  ["中文输出", "echo 你好，Maomi"],
] : [
  ["当前目录", "pwd"], ["系统信息", "uname -a"], ["终端尺寸", "stty size"],
  ["ANSI 色彩", "printf '\\033[32mPASS  \\033[33mWARN  \\033[1;31mERROR\\033[0m  默认\\n\\033[38;5;208m256 色  \\033[38;2;222;81;151mRGB 真彩\\033[0m\\n'"],
];

export function Connections(p: { desk: Workspace; hide: () => void }) {
  const s = p.desk;
  const filter = signal("");
  const saved = computed(() => s.profiles.value().filter(profile =>
    (profile.name + " " + endpoint(profile)).toLowerCase().includes(filter().trim().toLowerCase())));
  function stage(command: string) {
    const tab = s.current();
    if (!tab || !tab.pane.active() || tab.draft()) return;
    tab.commands.set(true);
    tab.draft.set(command);
    p.hide();
  }
  return <View style={{ flex: 1, backgroundColor: token("card"), borderRightWidth: 1, borderColor: token("border") }}>
    <View style={{ ...row, paddingHorizontal: 15, height: 43, gap: 8 }}>
      <Text style={{ color: token("foreground"), fontWeight: "600", fontSize: 14, flex: 1 }}>会话管理器</Text>
      <Tool id="local-new" small icon="plus" title="新建本地终端" press={() => { s.add(); p.hide(); }} />
    </View>
    <Scroll style={{ flex: 1 }} contentStyle={{ paddingHorizontal: 10, paddingBottom: 12, gap: 4 }}>
      <Each of={s.tabs()} key={tab => tab.id}>{tab =>
        <Press class={ring} testID={"session-" + tab().id} onPress={() => { s.select(tab()); p.hide(); }}
          tooltip={<Tooltip label={tab().profile ? endpoint(tab().profile!) : "本地终端"} />}
          style={{ ...row, paddingHorizontal: 10, height: 48, gap: 10, borderRadius: 7,
            backgroundColor: tab().selected() ? token("accent") : "transparent" }} hoverStyle={{ backgroundColor: token("secondary") }}>
          <Icon name={tab().profile ? "server" : "local"} size={19} color={tab().selected() ? token("primary") : muted()} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={{ fontSize: 13, fontWeight: "500", color: token(tab().selected() ? "accent-foreground" : "foreground"), numberOfLines: 1 }}>{tab().title}</Text>
            <Text style={label()}>{tab().profile ? endpoint(tab().profile!) : shell + "  ·  " + tab().status()}</Text>
          </View>
          <If when={tab().unread()}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: token("primary") }} /></If>
        </Press>
      }</Each>
      <View style={{ ...row, gap: 7, marginTop: 13, paddingHorizontal: 6, borderTopWidth: 1, borderColor: token("border"), paddingTop: 13 }}>
        <Icon name="save" size={15} color={muted()} />
        <Text style={{ ...label(), flex: 1, fontWeight: "600" }}>SSH 收藏</Text>
        <Tool id="ssh-new-bookmark" small icon="plus" title="添加 SSH 收藏" press={() => s.edit()} />
      </View>
      <If when={s.profiles.value().length > 0}>
        <View style={{ ...row, gap: 8, backgroundColor: token("background"), borderRadius: 6, paddingHorizontal: 9, marginVertical: 5 }}>
          <Icon name="find" size={14} color={muted()} />
          <Input testID="ssh-filter" accessibilityLabel="筛选收藏" placeholder="搜索名称或主机" value={filter()}
            autoCorrect={false} autoComplete="off" onChange={e => filter.set(e.value)}
            style={{ flex: 1, height: 30, fontSize: 12, color: token("foreground"), placeholderColor: muted() }} />
        </View>
        <Each of={saved()} key={profile => profile}>{(profile, index) =>
          <View style={{ ...row, borderRadius: 5, paddingRight: 3 }} hoverStyle={{ backgroundColor: token("secondary") }}>
            <Press class={ring} testID={"ssh-open-" + index()} tooltip={<Tooltip label={"连接 " + endpoint(profile())} />}
              style={{ ...row, flex: 1, minWidth: 0, gap: 9, padding: 8 }} onPress={() => { s.add(profile()); p.hide(); }}>
              <Icon name="server" color={muted()} size={16} />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={{ fontSize: 13, numberOfLines: 1, color: token("foreground") }}>{profile().name || endpoint(profile())}</Text>
                <If when={profile().name}><Text style={label()}>{endpoint(profile())}</Text></If>
              </View>
            </Press>
            <Tool id={"ssh-edit-" + index()} title="编辑收藏" icon="edit" small press={() => s.edit(profile())} />
          </View>
        }</Each>
        <If when={!saved().length}><Text style={{ ...label(), padding: 8 }}>没有匹配的会话</Text></If>
      </If>
      <If when={!s.profiles.value().length}>
        <Press testID="ssh-add" class={ring} onPress={() => s.edit()} style={{ ...row, gap: 8, marginTop: 5, height: 35,
          justifyContent: "center", borderWidth: 1, borderColor: token("border"), borderRadius: 6 }} hoverStyle={{ backgroundColor: token("secondary") }}>
          <Icon name="plus" color={muted()} size={15} />
          <Text style={{ fontSize: 13, color: muted() }}>添加 SSH 连接</Text>
        </Press>
      </If>
      <If when={!!s.profiles.error()}><Text role="alert" style={{ color: token("destructive"), fontSize: 12 }}>无法读写收藏，请检查本机存储。</Text></If>
    </Scroll>
    <View style={{ borderTopWidth: 1, borderColor: token("border"), padding: 12, gap: 4 }}>
      <View style={{ ...row, gap: 7, paddingHorizontal: 5, paddingVertical: 6 }}>
        <Icon name="bolt" color={muted()} size={15} />
        <Text style={{ ...label(), fontWeight: "600" }}>快捷命令</Text>
      </View>
      {snippets.map(([name, command], i) =>
        <Press testID={"snippet-" + i} class={ring}
          tooltip={<Tooltip label={command.length > 64 ? "填入「" + name + "」示例，确认后发送" : "填入命令栏   " + command} />}
          disabled={!s.current()?.pane.active() || !!s.current()?.draft() || s.current()?.pane.snapshot() !== undefined || s.current()?.pane.paused()}
          style={{ ...row, paddingHorizontal: 7, height: 30, borderRadius: 5, gap: 10 }}
          disabledStyle={{ opacity: 0.45 }} hoverStyle={{ backgroundColor: token("secondary") }} onPress={() => stage(command)}>
          <Text style={{ color: token("foreground"), flex: 1, fontSize: 13 }}>{name}</Text>
          <Text style={{ ...label(), fontSize: 11 }}>{command.split(" ")[0]}</Text>
        </Press>)}
    </View>
  </View>;
}
