import { signal, Text, token, View } from "nsh";
import { Slider, Progress, Switch } from "../../src/framework";

export function SliderDemo() {
  const step = signal(4);
  const locked = signal(false);
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: token("foreground"), fontWeight: "600" }}>上传步骤</Text>
        <Text style={{ color: token("primary"), fontWeight: "600" }}>{step() + " / 10"}</Text>
      </View>
      <Slider accessibilityLabel="上传步骤" min={0} max={10} step={1}
        value={step()} disabled={locked()} marks={[0, 2, 4, 6, 8, 10]}
        onChange={(value) => { if (typeof value === "number") step.set(value); }} />
      <Progress label={step() === 10 ? "已完成" : "上传进度"} value={step()} max={10} />
      <Switch label="禁用滑块" checked={locked()} onChange={locked.set} />
    </View>
  );
}
