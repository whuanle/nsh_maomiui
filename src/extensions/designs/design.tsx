import { computed, type JSX } from "nsh";
import {
  createContext, ThemeProvider, useTheme, type ButtonColor, type ButtonVariant, type ComponentStyles,
} from "maomi-ui";

export type LoaderVariant = "orbit" | "arcs" | "infinity" | "cube" | "hourglass" | "morph"
  | "dots" | "spokes" | "sweep" | "wave" | "tiles" | "ripple";
export type ReactionEffect = "burst" | "bounce" | "none";

export interface DesignPreset {
  /** Core style rules stay local to the provider subtree. */
  components?: ComponentStyles;
  buttonVariant?: ButtonVariant;
  buttonColor?: ButtonColor;
  reaction?: ReactionEffect;
  loader?: LoaderVariant;
  accent?: string;
  ink?: string;
  surface?: string;
  tile?: string;
  radius?: number;
  segments?: number;
  /** Replace just the artwork while retaining native button roles and events. */
  reactionIcon?: (kind: "like" | "favorite", selected: boolean) => JSX.Element;
}

const Design = /* @__PURE__ */ createContext<() => DesignPreset>(() => ({}));

export function useDesign() {
  return Design();
}

export function DesignProvider(props: { design: DesignPreset; children?: JSX.Element }) {
  const parent = useDesign();
  const theme = useTheme();
  const local = computed<DesignPreset>(() => theme.appearance === "highContrast" ? {} : props.design);
  const design = computed(() => ({ ...parent(), ...local() }));
  return (
    <Design.Provider value={design}>
      <ThemeProvider name="maomi-ui-designs" components={local().components}>
        {props.children}
      </ThemeProvider>
    </Design.Provider>
  );
}
