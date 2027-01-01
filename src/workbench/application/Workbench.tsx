import * as css from "./Workbench.css.ts";
import { Scroll, Text, View, type JSX } from "nsh";
import { useLayoutWidth, Badge, type BadgeTone, typography, useTheme } from "maomi-ui";

export { Inspector } from "maomi-ui";

export function WorkbenchPage(props: { testID: string; children?: JSX.Element }) {
  const theme = useTheme();
  const layout = useLayoutWidth();
  return (
    <Scroll testID={props.testID} onLayout={layout.onLayout}
      style={css.scroll(theme)}
      contentStyle={{ ...css.scrollContent, padding: layout.width() < 600 ? 12 : theme.metrics.gutter }}>
      {props.children}
    </Scroll>
  );
}

export function CommandBar(props: { label: string; children?: JSX.Element }) {
  return (
    <View role="toolbar" accessibilityLabel={props.label}
      style={css.actions}>
      {props.children}
    </View>
  );
}

export function PageHeader(props: { title: string; subtitle?: string; children?: JSX.Element }) {
  const theme = useTheme();
  return (
    <View style={css.header}>
      <View style={css.heading}>
        <Text role="header" style={css.title(theme)}>{props.title}</Text>
        <If when={!!props.subtitle}>
          <Text style={css.muted(theme)}>{props.subtitle}</Text>
        </If>
      </View>
      {props.children}
    </View>
  );
}

export function StatusBadge(props: { label: string; tone?: BadgeTone }) {
  return (
    <View style={css.itemsFlexStart}>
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
    <View testID={props.testID} onLayout={card.onLayout}
      style={{ ...css.kpi(theme), flexBasis: props.basis ?? 180, paddingHorizontal: small() ? 10 : theme.metrics.panel }}>
      <View style={css.kpiHeader}>
        <Text style={css.kpiTitle(theme)}>{props.label}</Text>
        <If when={!!props.change && (!small() || !props.caption)}>
          <StatusBadge label={props.change ?? ""} tone={props.tone} />
        </If>
      </View>
      <Text testID={`${props.testID}-value`} style={{ ...(props.caption && !small() ? typography.display : typography.heading), ...css.kpiValue(theme) }}>{props.value}</Text>
      <If when={!!props.caption}>
        <View style={css.row}>
          <Text style={css.kpiCaption(theme)}>{props.caption}</Text>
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
    <View style={css.tablePanel(theme)}>
      {props.children}
    </View>
  );
}
