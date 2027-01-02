import { Text, View, type JSX } from "nsh";
import { Tab, Tabs } from "nsh/base";
import { useLayoutMotion } from "maomi-ui";
import { GlassSurface, useGlass, type GlassSurfaceProps } from "./surface";

export interface GlassDockItem<T extends string = string> {
  key: T;
  label: string;
  icon: (color: string, selected: boolean) => JSX.Element;
  disabled?: boolean;
  testID?: string;
}

export interface GlassDockProps<T extends string = string> extends Pick<GlassSurfaceProps,
  "tone" | "settings" | "material" | "renderBackdrop" | "blur" | "fillOpacity" | "class" | "classList" | "style" | "accessibilityLabel" | "testID"> {
  items: readonly GlassDockItem<T>[];
  value: T;
  onValueChange: (key: T) => void;
  labelVisibility?: "selected" | "always" | "never";
}

/** Controlled tabs with one glass backdrop shared by every item. */
export function GlassDock<T extends string>(props: GlassDockProps<T>) {
  const glass = useGlass(props);
  const layout = useLayoutMotion();
  return (
    <GlassSurface class={props.class} classList={props.classList} material={props.material}
      interactive renderBackdrop={props.renderBackdrop} settings={props.settings} tone={props.tone} fillOpacity={props.fillOpacity} blur={props.blur}
      style={[{ padding: 5, borderRadius: 32 }, props.style]}>
      <Tabs testID={props.testID} orientation="horizontal" accessibilityLabel={props.accessibilityLabel}
        indicatorStyle={{ top: 0, bottom: 0, borderRadius: 24, backgroundColor: glass().ink }}
        style={{ flexDirection: "row", gap: 4 }}>
        <Each of={props.items} key={(item: GlassDockItem<T>) => item.key}>{item => {
          const selected = () => item().key === props.value;
          const showLabel = () => props.labelVisibility === "always" || (props.labelVisibility !== "never" && selected());
          const color = () => selected() ? glass().selectedInk : glass().ink;
          return (
            <Tab selected={selected()} disabled={item().disabled} testID={item().testID}
              accessibilityLabel={item().label} class="focus-visible:outline-2! focus-visible:outline-ring! disabled:opacity-50! active:opacity-75!"
              onPress={() => {
                if (!item().disabled && !selected()) layout(() => props.onValueChange(item().key));
              }}
              style={{ flex: showLabel() && props.labelVisibility !== "always" ? 2 : 1, minWidth: 0,
                height: 44, borderRadius: 24, flexDirection: "row", gap: 6, justifyContent: "center",
                alignItems: "center", backgroundColor: "transparent" }}>
              <View accessibilityElementsHidden>{item().icon(color(), selected())}</View>
              <If when={showLabel()}>
                <Text style={{ color: color(), fontWeight: "600", fontSize: 13, flexShrink: 1, numberOfLines: 1 }}>
                  {item().label}
                </Text>
              </If>
            </Tab>
          );
        }}</Each>
      </Tabs>
    </GlassSurface>
  );
}
