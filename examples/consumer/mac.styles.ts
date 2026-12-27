import type { ComponentStyles } from "maomi-ui";

export const macStyles = {
  WindowTitleBar: { class: "bg-secondary border-b border-border", titleClass: "text-sm font-semibold" },
  Button: props => {
    if (props.disabled || props.loading || props.color || props.variant ||
        (props.appearance && props.appearance !== "primary")) return { class: "rounded-lg" };
    return {
      class: "h-9 rounded-lg border-0 bg-[#007aff] hover:bg-[#0066d6] active:bg-[#005bbf]",
      labelClass: "text-white font-semibold",
    };
  },
  TextField: { class: "rounded-lg bg-card border-border focus:border-[#007aff]" },
  Dialog: { class: "rounded-2xl bg-card p-5", titleClass: "font-semibold" },
} satisfies ComponentStyles;
