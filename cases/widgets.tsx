import { computed, signal, Text, token, View, type JSX } from "nsh";
import { Slider, ToggleGroup, useI18n, useTheme } from "maomi-ui";
import {
  CopyButton, FavoriteButton, LikeButton, Loader, ProgressRing, TypingIndicator, DesignProvider,
  type LoaderVariant, type DesignPreset,
} from "maomi-ui-designs";

import { aurora } from "maomi-ui-designs/aurora";
import { paper } from "maomi-ui-designs/paper";

const variants: [LoaderVariant, string][] = [
  ["orbit", "轨道"], ["arcs", "双弧"], ["infinity", "无限"],
  ["hourglass", "沙漏"], ["cube", "立方体"], ["morph", "形变"],
];

type Skin = "maomi" | "aurora" | "paper";

export function WidgetsExample(props: { footer?: (name: string) => JSX.Element } = {}) {
  const i18n = useI18n();
  const theme = useTheme();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const choice = signal<Skin>("maomi");
  const skin = () => theme.appearance === "highContrast" ? "maomi" : choice();
  const design = computed<DesignPreset>(() => skin() === "aurora" ? aurora : skin() === "paper" ? paper : {});
  const surface = () => design().surface ?? token("card");
  const tile = () => design().tile ?? token("secondary");
  const ink = () => design().ink ?? token("foreground");
  const radius = () => design().radius ?? 10;
  const level = signal(68);
  const liked = signal(false);
  const title = () => ({ fontSize: 15, fontWeight: "600" as const, color: ink() });
  return (
    <View testID="widgets-example" style={{ gap: 14 }}>
      <ToggleGroup value={skin()} disabled={theme.appearance === "highContrast"} allowDeselect={false}
        onValueChange={v => { if (v) choice.set(v); }}
        options={[
          { value: "maomi", label: "Maomi", testID: "skin-maomi" },
          { value: "aurora", label: copy("极光", "Aurora"), testID: "skin-aurora" },
          { value: "paper", label: copy("纸墨", "Paper"), testID: "skin-paper" },
        ]} />
      <DesignProvider design={design()}>
        <View testID="widgets-surface" style={{ gap: 16, padding: 16, backgroundColor: surface(), borderRadius: radius() }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={title()}>{copy("交互反馈", "Actions")}</Text>
            <Text style={{ color: ink(), fontSize: 11, letterSpacing: 2 }}>{skin().toUpperCase()}</Text>
          </View>
          {/* @demo */}
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <LikeButton testID="widgets-like" liked={liked()} onChange={liked.set} count={liked() ? 129 : 128} />
            <FavoriteButton testID="widgets-star" />
            <CopyButton testID="widgets-copy" value="https://docs.whuanle.cn" />
          </View>
          {props.footer?.("LikeButton")}
          <Text style={title()}>{copy("加载动画", "Loading")}</Text>
          {/* @demo */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {variants.map(([variant, label]) => (
              <View style={{ flexBasis: "30%", flexGrow: 1, gap: 9, height: 104, alignItems: "center",
                justifyContent: "center", borderRadius: radius(), backgroundColor: tile() }}>
                <Loader variant={variant} testID={"loader-" + variant} size={42} />
                <Text style={{ color: ink(), fontSize: 12 }}>{copy(label, variant)}</Text>
              </View>
            ))}
          </View>
          {props.footer?.("Loader")}
          {/* @demo */}
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <ProgressRing testID="widgets-progress" segments={design().segments ?? 24} size={66} value={level()} />
            <View style={{ gap: 5, flexGrow: 1, flexBasis: 110 }}>
              <Text style={title()}>{copy("处理进度", "Progress")}</Text>
              <Slider value={level()} testID="widgets-level" min={0} max={100} step={1}
                accessibilityLabel={copy("进度", "Progress")}
                onChange={value => { if (typeof value === "number") level.set(value); }} />
            </View>
            <View style={{ padding: 12, borderRadius: radius(), backgroundColor: tile() }}>
              <TypingIndicator testID="widgets-typing" />
            </View>
          </View>
          {props.footer?.("ProgressRing")}
        </View>
      </DesignProvider>
    </View>
  );
}
