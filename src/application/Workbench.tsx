import { Text, View, type JSX } from "nsh";
import { Badge, type BadgeTone } from "../framework/primitives";
import { typography, useTheme } from "../framework/theme";

export { Inspector } from "../framework/filters";

export function CommandBar(props: { label: string; children?: JSX.Element }) {
  return (
    <View role="toolbar" accessibilityLabel={props.label}
      style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
      {props.children}
    </View>
  );
}

export function PageHeader(props: { title: string; subtitle?: string; children?: JSX.Element }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text role="header" style={{ ...typography.heading, fontWeight: "700", color: theme.tokens.text }}>{props.title}</Text>
        <If when={!!props.subtitle}>
          <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{props.subtitle}</Text>
        </If>
      </View>
      {props.children}
    </View>
  );
}

export function StatusBadge(props: { label: string; tone?: BadgeTone }) {
  return (
    <View style={{ alignItems: "flex-start" }}>
      <Badge label={props.label} tone={props.tone ?? "accent"} />
    </View>
  );
}

export interface KpiCardProps {
  testID: string;
  label: string;
  value: string;
  caption?: string;
  change?: string;
  tone?: BadgeTone;
}

export function KpiCard(props: KpiCardProps) {
  const theme = useTheme();
  return (
    <View testID={props.testID} style={{
      minWidth: 180, flex: 1, gap: 4, paddingHorizontal: theme.metrics.panel, paddingVertical: theme.metrics.paddingX.medium,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base,
    }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, ...typography.body, fontWeight: "600", color: theme.tokens.textSecondary }}>{props.label}</Text>
        <If when={!!props.change}>
          <StatusBadge label={props.change ?? ""} tone={props.tone} />
        </If>
      </View>
      <Text testID={`${props.testID}-value`} style={{
        ...(props.caption ? typography.display : typography.heading), fontWeight: "700", color: theme.tokens.text,
      }}>{props.value}</Text>
      <If when={!!props.caption}>
        <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{props.caption}</Text>
      </If>
    </View>
  );
}

export function TablePanel(props: { children?: JSX.Element }) {
  const theme = useTheme();
  return (
    <View style={{
      paddingHorizontal: theme.metrics.paddingX.medium, paddingVertical: 8, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border,
    }}>
      {props.children}
    </View>
  );
}
