import type { JSX } from "nsh";
import { Text, typography, useTheme, View } from "maomi-ui";

export function Page(props: { title: string; children?: JSX.Element }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, padding: theme.metrics.panel, gap: 12, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderRadius: 8, borderColor: theme.tokens.border }}>
      <Text style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{props.title}</Text>
      {props.children}
    </View>
  );
}
