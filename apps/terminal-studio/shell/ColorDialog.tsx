import { setColorScheme, token } from "nsh";
import { Button as Press } from "nsh/base";
import { Dialog, Text, View } from "maomi-ui";
import { Terminal, type TerminalRef } from "maomi-ui-terminal";
import { dark, Icon, label, ring, row, Tool } from "./Controls";
import type { Workspace } from "./Workspace";

const presets = [["vivid", "鲜明"], ["soft", "柔和"], ["classic", "经典"]] as const;

// Feed SGR to a separate read-only grid. Never send the preview to a session.
const paint = (code: string | number, text: string) => "\x1b[" + code + "m" + text + "\x1b[0m";
const swatches = (start: number) => Array.from({ length: 8 }, (_, i) => paint(start + i, "     ")).join(" ");
const indexed = [196, 202, 208, 214, 220, 226, 190, 154, 118, 82, 46, 48, 49, 51, 45, 39, 33, 27, 57, 93, 129, 165, 201, 199];
const preview = [
  paint("1;32", "PASS ") + "   " + paint(36, "GET ") + "  /api/health     " + paint(92, "200 OK") + "            18 ms",
  paint("1;33", "WARN ") + "   " + paint(36, "GET ") + "  /api/search     " + paint("38;5;208", "429 Retry") + "        350 ms",
  paint("1;31", "ERROR") + "   " + paint(35, "POST") + "  /api/orders     " + paint(91, "503 Unavailable") + "  " + paint("38;2;222;81;151", "1.2 s"),
  "",
  "标准色    " + swatches(40),
  "高亮色    " + swatches(100),
  "256 色    " + indexed.map((n, i) => paint("48;5;" + n, i ? "  " : " ")).join(""),
  "RGB 真彩  " + Array.from({ length: 47 }, (_, i) =>
    paint("48;2;" + (49 + i * 4) + ";" + (214 - i * 3) + ";" + (255 - i), " ")).join(""),
  "",
  paint(1, "Bold") + "    " + paint(3, "Italic") + "    " + paint(4, "Underline") + "    " + paint(9, "Strike") +
    "    " + paint(7, " 反显 ") + "    默认",
].join("\r\n");

export function ColorDialog(p: { desk: Workspace }) {
  const s = p.desk;
  const close = () => s.colorsOpen.set(false);
  let grid: TerminalRef | undefined;
  return <Dialog testID="terminal-color-dialog" open size="large" animation="none" onCancel={close}>
    <View style={{ gap: 14, padding: 4 }}>
      <View style={{ ...row, gap: 9 }}>
        <Icon name="palette" color={token("primary")} size={21} />
        <Text style={{ flex: 1, fontSize: 17, fontWeight: "600", color: token("foreground") }}>终端配色</Text>
        <Tool id="color-theme" icon={dark() ? "sun" : "moon"} title={dark() ? "切换浅色" : "切换深色"}
          press={() => setColorScheme(dark() ? "light" : "dark")} />
        <Tool id="color-close" icon="close" title="关闭配色" press={close} />
      </View>
      <View style={{ ...row, gap: 8 }}>
        {presets.map(([id, name]) =>
          <Press class={ring} testID={"color-" + id} selected={s.colors.value() === id} onPress={() => s.colors.set(id)}
            style={{ ...row, flex: 1, height: 34, justifyContent: "center", borderRadius: 6, borderWidth: 1,
              backgroundColor: token(s.colors.value() === id ? "accent" : "card"),
              borderColor: token(s.colors.value() === id ? "primary" : "border") }}
            hoverStyle={{ borderColor: token("ring") }}>
            <Text style={{ fontSize: 13, fontWeight: "500", color: token(s.colors.value() === id ? "accent-foreground" : "foreground") }}>
              {name}
            </Text>
          </Press>)}
      </View>
      <View style={{ padding: 14, borderWidth: 1, borderColor: token("border"), backgroundColor: token("background"), borderRadius: 7 }}>
        <Terminal testID="color-preview" accessibilityLabel="控制台输出预览" readOnly palette={s.palette()}
          ref={ref => { grid = ref; }} onResize={() => { grid?.reset(); grid?.write(preview); }}
          fontSize={13} lineHeight={21} style={{ height: 212 }} />
      </View>
      <Text style={label()}>{s.colors.error() ? "配色仅在本次使用时生效，无法保存到本机。" :
        "配色对所有会话即时生效。只调整前 16 色，保留程序指定的其余色值。"}</Text>
    </View>
  </Dialog>;
}
