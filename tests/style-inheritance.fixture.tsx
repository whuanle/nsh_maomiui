import { mount, signal, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { Button, defineStyledComponent, Dialog, registerStyleComponent, registerStyle, Select,
  Switch, TextField, ThemeProvider, useStyleTrace, useTheme, type TailwindProps, type ThemeAppearance } from "maomi-ui";
import { newProject, switchStyle, updateFamily, updateOverride } from "../cases/theme-project";
import { ProjectTheme } from "../cases/project-theme";

const Group = defineStyledComponent<TailwindProps & { titleClass?: string }>("Example.Group", ["titleClass"], p =>
  <View testID="group" class={"bg-card " + (p.class ?? "")}>
    <Text class={p.titleClass}>Account</Text>
  </View>);
registerStyleComponent(Group, { class: { kind: "box", family: "cards" }, titleClass: { kind: "text" } });
const team = { id: "team", version: 2 };
registerStyle({ ...team, label: "Studio", extends: { id: "macos", version: 1 }, create: () => ({
  components: {
    Button: { class: "rounded-[12px]" },
    ...Group.styles({ class: "rounded-[10px]", titleClass: "font-semibold" }),
  },
  templates: { Dialog: (p, content) => <View testID="team-dialog">
    <Text testID="dialog-classes">{p.class}</Text>{content()}
  </View> },
}) });
const initial = switchStyle(newProject("macos"), team);
const theme = signal(initial);
const mode = signal<ThemeAppearance>("light");
function Form() {
  const trace = useStyleTrace("Button", { label: "Save" });
  const info = useTheme();
  const open = signal(false);
  const field = signal("");
  return <View style={{ gap: 4, padding: 12 }}>
    <Text testID="layers">{trace().filter(s => s.rule?.class).map(s => s.layer).join("/")}</Text>
    <Text testID="base">{info.hasKit("macos") ? "macOS" : "default"}</Text>
    <Group />
    <TextField testID="field" value={field()} onChange={field.set} />
    <TextField testID="invalid" invalid />
    <TextField testID="underline" variant="underlined" />
    <Select testID="select" value="first" items={[{ title: "One", value: "first" }]} onChange={() => {}} />
    <Switch testID="toggle" label="Check" defaultChecked />
    <Button testID="save" label="Save" onPress={() => open.set(true)} />
    <Button testID="danger" appearance="danger" label="Delete" />
    <Button testID="busy" loading label="Busy" />
    <Button testID="own" class="rounded-[4px]" label="Own" />
    <ThemeProvider excludeKits={["team", "family:actions", "project:overrides"]}>
      <Button testID="excluded" label="Excluded" />
    </ThemeProvider>
    <Button testID="families" label="Families" onPress={() => {
      const next = updateFamily(theme(), "fields", { radius: 13, borderColor: "var(--primary)" });
      const buttons = updateFamily(next, "actions", { radius: 17, background: "#778899" });
      theme.set(updateFamily(buttons, "cards", { radius: 15 }));
    }} />
    <Button testID="locals" label="Locals" onPress={() => {
      const button = updateOverride(theme(), "Button", "class", { radius: 19, background: "#775522" });
      const field = updateOverride(button, "TextField", "class", { radius: 3 });
      theme.set(updateOverride(field, Group.styleKey, "class", { radius: 6 }));
    }} />
    <Button testID="clear" label="Clear" onPress={() => theme.set(updateOverride(theme(), "Button"))} />
    <Button testID="square" label="Square" onPress={() => theme.set(switchStyle(theme(), { id: "square", version: 1 }))} />
    <Button testID="contrast" label="Contrast" onPress={() => mode.set(mode() === "light" ? "highContrast" : "light")} />
    <Dialog title="Panel" open={open()} onOpenChange={open.set} testID="dialog" />
  </View>;
}
mount(() => <Window id="main"><ProjectTheme project={theme()} mode={mode()}><Form /></ProjectTheme></Window>);
