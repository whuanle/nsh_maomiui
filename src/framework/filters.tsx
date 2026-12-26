import { Text, View, type JSX } from "nsh";
import { Button, TextField } from "./controls";
import { typography, useTheme } from "./theme";

export interface SearchBoxProps {
  query: string;
  onQueryChange: (query: string) => void;
  onSubmit?: (query: string) => void;
  label: string;
  clearLabel: string;
  placeholder?: string;
  disabled?: boolean;
  testID?: string;
}

export function SearchBox(props: SearchBoxProps) {
  return (
    <View style={{ flexDirection: "row", maxWidth: "100%", alignItems: "flex-end", gap: 4 }}>
      <View style={{ width: 220, minWidth: 0, flexShrink: 1 }}>
        <TextField type="search" value={props.query} onChange={props.onQueryChange} onSubmit={props.onSubmit}
          label={props.label} placeholder={props.placeholder} disabled={props.disabled} testID={props.testID} />
      </View>
      <Button label={props.clearLabel} appearance="subtle" disabled={props.disabled || !props.query}
        testID={props.testID ? `${props.testID}-clear` : undefined} onPress={() => props.onQueryChange("")} />
    </View>
  );
}

export interface FilterBarProps {
  children?: JSX.Element;
  resetLabel: string;
  onReset: () => void;
  resetDisabled?: boolean;
  resetTestID?: string;
  actions?: JSX.Element;
}

export function FilterBar(props: FilterBarProps) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", flexWrap: "wrap", gap: 8 }}>
      {props.children}
      <Button label={props.resetLabel} appearance="secondary" disabled={props.resetDisabled}
        onPress={props.onReset} testID={props.resetTestID} />
      {props.actions}
    </View>
  );
}

export interface InspectorProps {
  title: string;
  children?: JSX.Element;
  width?: number | "100%";
  testID?: string;
}

export function Inspector(props: InspectorProps) {
  const theme = useTheme();
  return (
    <View testID={props.testID} style={{
      width: props.width ?? 260, maxWidth: "100%", gap: 8, padding: theme.metrics.panel, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border,
    }}>
      <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{props.title}</Text>
      {props.children}
    </View>
  );
}
