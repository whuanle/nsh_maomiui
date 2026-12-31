import { mount, signal, Text, View } from "nsh";
import { Button, Dialog, TextField, typography, useTheme } from "maomi-ui";
import { WindowAdapter } from "maomi-ui/platform";
import { ProjectTheme } from "../../cases/project-theme";
import { importProject, newProject } from "../../cases/theme-project";
import changes from "./maomi.patch.json";
import document from "./maomi.json";

// The base matches the preset that was edited. This token belongs to the receiving app.
const base = newProject("macos");
base.theme.cssVars.light.company = "#204060";
const patch = importProject(JSON.stringify(changes), base, "merge");
const full = importProject(JSON.stringify(document), base, "replace");
const merged = signal(true);
const project = () => merged() ? patch : full;
const dark = signal(false);

function Preview() {
  const theme = useTheme();
  const open = signal(false);
  const title = signal("海边的早晨");
  return <View style={{ flex: 1, backgroundColor: theme.tokens.canvas, justifyContent: "center", padding: 32, gap: 18 }}>
    <Text style={{ ...typography.title, color: theme.tokens.text }}>主题接入示例</Text>
    <Text testID="summary" style={{ color: theme.tokens.textSecondary }}>
      {(merged() ? "增量合并" : "完整替换") + "  ·  进场 " + theme.transitions.enter + " ms  ·  company "
        + (project().theme.cssVars.light.company ?? "未定义")}
    </Text>
    <TextField label="项目名称" value={title()} onChange={title.set} />
    <Button testID="preview" label="预览弹窗" disabled={!title().trim()} onPress={() => open.set(true)} />
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      <Button testID="mode" label={dark() ? "使用浅色" : "使用深色"} onPress={() => dark.set(!dark())} />
      <Button testID="source" label={merged() ? "载入完整主题" : "合并增量配置"} onPress={() => merged.set(!merged())} />
    </View>
    <Dialog title={title()} description="普通按钮沿用全局圆角，这个弹窗单独启用了玻璃背景。"
      testID="project" open={open()} onOpenChange={open.set} onCancel={() => open.set(false)} />
  </View>;
}

mount(() => <WindowAdapter id="main" title="Maomi Theme Preview" defaultSize={{ width: 560, height: 470 }}>
  <ProjectTheme project={project()} mode={dark() ? "dark" : "light"}><Preview /></ProjectTheme>
</WindowAdapter>);
