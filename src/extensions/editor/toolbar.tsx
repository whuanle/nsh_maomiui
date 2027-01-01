import { token, View, type JSX } from "nsh";
import { Toolbar, ToolbarSeparator } from "nsh/base";
import { Button, defineStyledComponent, type CommandAction, type TailwindProps } from "maomi-ui";
import { resolveEditorToolbarItems, type EditorToolbarItem, type EditorToolbarLayout } from "./toolbar-layout";

export interface EditorToolbarProps extends TailwindProps {
  items: readonly EditorToolbarItem[];
  /** Optional controlled preferences. With no layout the toolbar never performs storage I/O. */
  layout?: EditorToolbarLayout;
  /** Actions available by ID in a custom layout, hidden in the default layout. */
  extraItems?: readonly CommandAction[];
  accessibilityLabel: string;
  testID?: string;
  itemClass?: string;
  labelClass?: string;
  disabled?: boolean;
  /** Chosen at mount, matching the native toolbar keyboard axis. */
  orientation?: "horizontal" | "vertical";
  start?: JSX.Element;
  end?: JSX.Element;
  /** Reuse renderDefault for any item that does not need a custom control. */
  renderItem?: (command: CommandAction, renderDefault: () => JSX.Element) => JSX.Element;
}

/** A sibling of the editing surface. Changing items never remounts the editor or its undo stack. */
export const EditorToolbar = defineStyledComponent<EditorToolbarProps>("editor.Toolbar", ["itemClass", "labelClass"], props => {
  const vertical = props.orientation === "vertical";
  function render(item: EditorToolbarItem) {
    if (item === "spacer") return <View style={{ flex: 1 }} />;
    if (item === "separator") return <ToolbarSeparator style={{
      width: vertical ? 17 : 1, height: vertical ? 1 : 17,
      marginHorizontal: vertical ? 0 : 3, marginVertical: vertical ? 3 : 0, backgroundColor: token("border"),
    }} />;
    const button = () => <Button command={item} disabled={props.disabled} size="small"
      testID={props.testID && props.testID + "-" + item.id} class={props.itemClass} labelClass={props.labelClass}
      appearance={item.definition.checked?.() ? "secondary" : "subtle"} />;
    return props.renderItem ? props.renderItem(item, button) : button();
  }
  return <Toolbar testID={props.testID} accessibilityLabel={props.accessibilityLabel}
    axis={props.orientation} disabled={props.disabled} class={props.class} classList={props.classList}
    style={{ flexDirection: vertical ? "column" : "row", alignItems: "center", flexWrap: vertical ? "nowrap" : "wrap", gap: 6 }}>
    {props.start}
    <Each of={resolveEditorToolbarItems(props.items, props.layout, props.extraItems)}
      key={(item, index) => typeof item === "string" ? item + index : item}>
      {item => render(item())}
    </Each>
    {props.end}
  </Toolbar>;
});
