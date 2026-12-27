import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import { Text, View, type JSX } from "nsh";
import { Button, TextField } from "../controls/controls";
import { type FieldAppearance } from "../controls/field-feedback";
import { fieldVariantStyle, type ComponentColor, type ControlSize } from "../design/variants";
import { typography, useTheme } from "../design/theme";

export interface SearchBoxProps extends TailwindProps, FieldAppearance {
  inputClass?: string;
  labelClass?: string;
  clearButtonClass?: string;
  clearLabelClass?: string;
  onClear?: () => void;
  maxLength?: number;
  query: string;
  onQueryChange: (query: string) => void;
  onSubmit?: (query: string) => void;
  label: string;
  clearLabel: string;
  placeholder?: string;
  disabled?: boolean;
  testID?: string;
}

export function SearchBox(source: SearchBoxProps) {
  const props = useComponentStyles("SearchBox", source,
    "inputClass", "labelClass", "clearButtonClass", "clearLabelClass");
  return (
    <View class={tw(props)} style={{ flexDirection: "row", maxWidth: "100%", alignItems: "flex-end", gap: 4 }}>
      <View style={{ width: 220, minWidth: 0, flexShrink: 1 }}>
        <TextField class={props.inputClass} labelClass={props.labelClass} type="search" value={props.query} onChange={props.onQueryChange} onSubmit={props.onSubmit}
          size={props.size} variant={props.variant} color={props.color} maxLength={props.maxLength}
          label={props.label} placeholder={props.placeholder} disabled={props.disabled} testID={props.testID} />
      </View>
      <Button class={props.clearButtonClass} labelClass={props.clearLabelClass} label={props.clearLabel} appearance="subtle"
        color={props.color} size={props.size} disabled={props.disabled || !props.query}
        testID={props.testID ? `${props.testID}-clear` : undefined} onPress={() => {
          props.onQueryChange("");
          props.onClear?.();
        }} />
    </View>
  );
}

export interface FilterBarProps extends TailwindProps {
  resetButtonClass?: string;
  resetLabelClass?: string;
  orientation?: "horizontal" | "vertical";
  color?: ComponentColor;
  size?: ControlSize;
  children?: JSX.Element;
  resetLabel: string;
  onReset: () => void;
  resetDisabled?: boolean;
  resetTestID?: string;
  actions?: JSX.Element;
}

export function FilterBar(source: FilterBarProps) {
  const props = useComponentStyles("FilterBar", source, "resetButtonClass", "resetLabelClass");
  const vertical = () => props.orientation === "vertical";
  return (
    <View class={tw(props)} style={{ flexDirection: vertical() ? "column" : "row", alignItems: vertical() ? "stretch" : "flex-end", flexWrap: vertical() ? "nowrap" : "wrap", gap: 8 }}>
      {props.children}
      <Button class={props.resetButtonClass} labelClass={props.resetLabelClass} size={props.size} color={props.color}
        label={props.resetLabel} appearance="secondary" disabled={props.resetDisabled}
        onPress={props.onReset} testID={props.resetTestID} />
      {props.actions}
    </View>
  );
}

export interface InspectorProps extends TailwindProps, Pick<FieldAppearance, "color" | "variant"> {
  titleClass?: string;
  actionsClass?: string;
  actions?: JSX.Element;
  title: string;
  children?: JSX.Element;
  width?: number | "100%";
  testID?: string;
}

export function Inspector(source: InspectorProps) {
  const props = useComponentStyles("Inspector", source, "titleClass", "actionsClass");
  const theme = useTheme();
  return (
    <View testID={props.testID} class={tw(props)} style={{
      width: props.width ?? 260, maxWidth: "100%", gap: 8, padding: theme.metrics.panel, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border,
      ...fieldVariantStyle(props.variant, props.color, theme.appearance === "highContrast"),
    }}>
      <Text class={tw(props.titleClass)} style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{props.title}</Text>
      {props.children}
      {props.actions ? <View class={tw(props.actionsClass)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{props.actions}</View> : null}
    </View>
  );
}
