import type { JSX } from "nsh";
import { Text, View, useI18n, useTheme } from "maomi-ui";
import * as css from "./ExampleCard.css.ts";

export interface ExampleProps {
  footer?: (name: string) => JSX.Element;
}

export function ExampleList(props: { testID: string; children?: JSX.Element }) {
  return <View testID={props.testID} style={css.examples}>{props.children}</View>;
}

export function ExampleCard(props: { title: [string, string]; children?: JSX.Element }) {
  const theme = useTheme();
  const i18n = useI18n();
  return (
    <View style={css.card(theme)}>
      <Text variant="subtitle" style={css.heading(theme)}>
        {props.title[i18n.locale().startsWith("zh") ? 0 : 1]}
      </Text>
      {props.children}
    </View>
  );
}
