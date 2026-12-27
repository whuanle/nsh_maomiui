import { Scroll, Text, View, type JSX } from "nsh";
import { useLayoutWidth } from "../../framework/ui/layout/layout";
import { Badge, type BadgeTone } from "../../framework/ui/controls/primitives";
import { typography, useTheme } from "../../framework/ui/design/theme";

export { Inspector } from "../../framework/ui/composites/filters";

export function WorkbenchPage(props: { testID: string; children?: JSX.Element }) {
  const theme = useTheme();
  const layout = useLayoutWidth();
  return (
    <Scroll testID={props.testID} onLayout={layout.onLayout}
      style={{ flex: 1, backgroundColor: theme.tokens.canvas }}
      contentStyle={{ flexGrow: 1, gap: 12, padding: layout.width() < 600 ? 12 : theme.metrics.gutter }}>
      {props.children}
    </Scroll>
  );
}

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
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
      <View style={{ flexGrow: 1, flexBasis: 240, gap: 2 }}>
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
  basis?: number;
  label: string;
  value: string;
  caption?: string;
  change?: string;
  tone?: BadgeTone;
}

export function KpiCard(props: KpiCardProps) {
  const theme = useTheme();
  const card = useLayoutWidth();
  const small = () => card.width() < 210;
  return (
    <View testID={props.testID} onLayout={card.onLayout} style={{
      flexBasis: props.basis ?? 180, flexGrow: 1, maxWidth: "100%", gap: 4,
      paddingHorizontal: small() ? 10 : theme.metrics.panel, paddingVertical: theme.metrics.paddingX.medium,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base,
    }}>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
        <Text style={{ flexGrow: 1, ...typography.body, fontWeight: "600", color: theme.tokens.textSecondary }}>{props.label}</Text>
        <If when={!!props.change && (!small() || !props.caption)}>
          <StatusBadge label={props.change ?? ""} tone={props.tone} />
        </If>
      </View>
      <Text testID={`${props.testID}-value`} style={{
        ...(props.caption && !small() ? typography.display : typography.heading), fontWeight: "700", color: theme.tokens.text,
      }}>{props.value}</Text>
      <If when={!!props.caption}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={{ flex: 1, ...typography.caption, color: theme.tokens.textSecondary }}>{props.caption}</Text>
          <If when={small() && !!props.change}>
            <StatusBadge label={props.change ?? ""} tone={props.tone} />
          </If>
        </View>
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
