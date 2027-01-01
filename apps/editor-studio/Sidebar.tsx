import { colorScheme, keymap, Scroll, setColorScheme, signal, Text, token, View } from "nsh";
import { Button as Row } from "nsh/base";
import { Button, Menu, Svg } from "maomi-ui";
import { type Documents, type Extension } from "./Documents";
import { samples } from "./Samples";
import { SymbolIcon } from "./Tools";
import icon from "./icon.svg";

const ring = "focus-visible:outline-2! focus-visible:outline-ring!";
const row = { flexDirection: "row", alignItems: "center" } as const;
const caption = () => ({ fontSize: 12, fontWeight: "500", color: token("muted-foreground"), paddingHorizontal: 12 } as const);

export function FileActions(props: { model: Documents; dismiss: () => void }) {
  const model = props.model;
  const menu = signal(false);
  return <View style={{ ...row, gap: 8 }}>
    <Menu open={menu()} onOpenChange={menu.set} disabled={model.blocked()} align="start"
      trigger={<Button testID="editor-create" label="新建" iconStart={<SymbolIcon name="new" color={token("primary-foreground")} />}
        iconEnd={<SymbolIcon name="down" size={13} color={token("primary-foreground")} />} />}
      items={[
        { id: "maomi", testID: "studio-rich", label: "图文笔记  .maomi" },
        { id: "ts", testID: "studio-new", label: "代码  .ts", shortcut: keymap.label("mod+n") },
        { id: "md", testID: "studio-markdown", label: "Markdown  .md" },
        { id: "html", testID: "studio-html", label: "HTML  .html" },
        { id: "txt", testID: "studio-text", label: "纯文本  .txt" },
      ]}
      onSelect={id => { menu.set(false); props.dismiss(); void model.create(id as Extension); }} />
    <Button testID="studio-open" label="打开" appearance="secondary" accessibilityLabel="打开文件"
      iconStart={<SymbolIcon name="open" />} disabled={model.blocked()} onPress={() => { props.dismiss(); void model.open(); }} />
  </View>;
}

export function Sidebar(props: { model: Documents; guide: boolean; toggleGuide: () => void; dismiss: () => void }) {
  const model = props.model;
  const personal = () => model.documents().filter(item => !item.sample());
  const current = () => props.guide ? null : model.current();
  const theme = () => colorScheme() === "dark";
  const indicator = () => <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: token("primary") }} />;
  return <View testID="editor-sidebar" style={{ flex: 1, backgroundColor: token("background") }}>
    <View style={{ paddingHorizontal: 19, paddingVertical: 20, gap: 20 }}>
      <View style={{ ...row, gap: 10 }}>
        <Svg src={icon} alt="" fadeDuration={0} style={{ width: 32, height: 32 }} />
        <Text style={{ fontSize: 18, fontWeight: "700", color: token("foreground") }}>Maomi Editor</Text>
      </View>
      <FileActions model={model} dismiss={props.dismiss} />
    </View>
    <Scroll style={{ flex: 1 }} contentStyle={{ gap: 5, paddingHorizontal: 10, paddingBottom: 20 }}>
      <Text style={{ ...caption(), paddingVertical: 6 }}>组件示例</Text>
      {samples.map(sample => {
        const active = () => current()?.sample()?.id === sample.id;
        const ink = () => token(active() ? "primary" : "foreground");
        return <Row class={ring} testID={"example-" + sample.id} accessibilityLabel={sample.title + " " + sample.component}
          selected={active()} disabled={model.blocked()} onPress={() => { props.dismiss(); void model.sample(sample); }}
          style={{ ...row, borderRadius: 9, gap: 12, paddingHorizontal: 13, height: 55 }}
          hoverStyle={{ backgroundColor: token("secondary") }} selectedStyle={{ backgroundColor: token("accent") }}>
          <SymbolIcon name={sample.icon} size={19} color={active() ? ink() : token("muted-foreground")} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: ink(), fontSize: 14, fontWeight: active() ? "600" : "500" }}>{sample.title}</Text>
            <Text style={{ color: active() ? ink() : token("muted-foreground"), fontSize: 12 }}>{sample.component}</Text>
          </View>
          <If when={model.documents().some(item => item.sample()?.id === sample.id && item.dirty())}>{indicator()}</If>
        </Row>;
      })}
      <View style={{ marginVertical: 10, marginHorizontal: 10, height: 1, backgroundColor: token("border") }} />
      <Text style={{ ...caption(), paddingVertical: 6 }}>{"我的文档" + (personal().length ? "   " + personal().length : "")}</Text>
      <If when={!personal().length}>
        <Text style={{ ...caption(), lineHeight: 20, fontWeight: "400" }}>新建或打开的文件会显示在这里</Text>
      </If>
      <Each of={personal()}>{item =>
        <Row class={ring} testID={"document-" + item().name()} accessibilityLabel={item().doc.path() ?? item().name()}
          selected={current() === item()} disabled={model.blocked()} onPress={() => { props.dismiss(); model.select(item()); }}
          style={{ ...row, paddingHorizontal: 12, gap: 9, height: 38, borderRadius: 7 }}
          hoverStyle={{ backgroundColor: token("secondary") }} selectedStyle={{ backgroundColor: token("accent") }}>
          <SymbolIcon name={item().rich ? "note" : "file"} color={token("muted-foreground")} size={16} />
          <Text style={{ flex: 1, color: token("foreground"), fontSize: 13, numberOfLines: 1, textOverflow: "ellipsis-middle" }}>
            {item().name()}
          </Text>
          <If when={item().dirty()}>{indicator()}</If>
        </Row>
      }</Each>
    </Scroll>
    <View style={{ ...row, justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12,
      borderTopWidth: 1, borderColor: token("border") }}>
      <Button testID="editor-guide-toggle" appearance="subtle" size="small" label="使用指南" disabled={model.blocked()}
        iconStart={<SymbolIcon name="book" />} onPress={props.toggleGuide} />
      <Button testID="editor-theme" appearance="subtle" size="small" label={theme() ? "浅色" : "深色"}
        iconStart={<SymbolIcon name={theme() ? "sun" : "moon"} size={16} />}
        onPress={() => setColorScheme(theme() ? "light" : "dark")} />
    </View>
  </View>;
}
