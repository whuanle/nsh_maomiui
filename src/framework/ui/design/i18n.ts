import { useProviderStyles } from "./component-styles";
import { styledChildren, type TailwindProps } from "./tailwind";
import type { JSX } from "nsh";
import { createContext } from "../../foundation/scope";

import { createI18n, type I18n } from "../../foundation/i18n";
export * from "../../foundation/i18n";

const defaultI18n = createI18n({ locale: "zh-CN" });

export const I18nContext = createContext<I18n>(defaultI18n);

export function I18nProvider(source: TailwindProps & {
  value: I18n;
  children?: JSX.Element;
}) {
  const props = useProviderStyles("I18nProvider", source);
  return I18nContext.Provider({ value: props.value, get children() { return styledChildren(props); } });
}

export function useI18n(): I18n {
  return I18nContext();
}
