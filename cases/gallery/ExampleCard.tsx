import type { JSX } from "nsh";
import { createContext, Text, View, useI18n, useTheme } from "maomi-ui";
import * as css from "./ExampleCard.css.ts";

// A Gallery search can focus one card. Standalone projects show every card.
export const useExampleFilter = createContext<() => string>(() => "");

export interface ExampleProps {
  footer?: (name: string) => JSX.Element;
}

export function ExampleList(props: { testID: string; children?: JSX.Element }) {
  return <View testID={props.testID} style={css.examples}>{props.children}</View>;
}

export function ExampleCard(props: { title: [string, string]; children?: JSX.Element }) {
  const filter = useExampleFilter();
  const theme = useTheme();
  const i18n = useI18n();
  return (
    <If when={!filter() || filter() === props.title[0]}>
      <View style={css.card(theme)}>
        <Text variant="subtitle" style={css.heading(theme)}>
          {props.title[i18n.locale().startsWith("zh") ? 0 : 1]}
        </Text>
        {props.children}
      </View>
    </If>
  );
}
