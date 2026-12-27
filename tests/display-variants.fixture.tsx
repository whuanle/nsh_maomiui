import { mount, signal } from "nsh";
import { Window } from "nsh/desktop";
import {
  Avatar, AvatarGroup, Badge, Button, FeedbackProvider, Icon, Image, Message, Notify, OtpInput, Progress,
  Separator, Slider, Spacer, Text, ThemeProvider, Toggle, ToggleGroup, View, createThemeEnvironment, useFeedback,
} from "../src/framework";

function Panel() {
  const changed = signal(false);
  const count = signal(120);
  const progress = signal(45);
  const { message, notify } = useFeedback();
  return (
    <View class="gap-3 p-4 bg-card">
      <View class="flex-row items-center gap-2">
        <Text variant="title" color="purple" classList={{ "text-[#228811]": changed() }}>Review</Text>
        <Icon glyph="★" tone="purple" size={18} rotation={changed() ? 90 : 0} />
        <Spacer size={20} axis="horizontal" testID="space" />
        <Badge testID="badge" count={count()} color="purple" variant="solid" label="New" />
        <Badge testID="zero" count={0} showZero size="large" variant="dot" color="green" dotClass="rounded-none" labelClass="font-bold" />
        <Badge label="Waiting" color="orange" variant="dashed" />
      </View>
      <Separator orientation="horizontal" variant="dashed" thickness={2} testID="rule" color="purple" />
      <View class="flex-row items-center gap-2">
        <Avatar color="primary" shape="rounded" name="Ada Lovelace" testID="ada" />
        <AvatarGroup color="purple" shape="square" overlap={changed() ? 8 : 0} max={2}
          overflowLabelClass="font-bold" items={[
            { name: "Alice Yu", testID: "alice" }, { name: "Bob Mo", color: "green", testID: "bob" }, { name: "Grace" },
          ]} />
        <Image src={null} alt="No photo" variant="outlined" shape="circle" style={{ width: 64 }} fallbackClass="text-[#773311]" />
      </View>
      <View class="flex-row items-center gap-2">
        <Toggle label="Highlight" color="purple" variant="text" testID="highlight" />
        <ToggleGroup variant="solid" color="purple" allowDeselect={false} defaultValue="a" options={[
          { label: "First", value: "a", testID: "a" },
          { label: "Second", value: "b", testID: "b", color: "green", labelClass: "font-bold" },
        ]} />
      </View>
      <OtpInput testID="otp-variant" length={4} size={changed() ? "large" : "small"}
        variant={changed() ? "filled" : "underlined"} color="purple" />
      <Slider testID="range" size="large" color="purple" showValue defaultValue={[30, 80]} valueClass="font-bold" marks={[0, 50, 100]} />
      <Progress color="purple" size="large" variant="steps" steps={5} value={progress()} showPercent testID="progress-steps" />
      <Progress color="green" variant="line" value={progress()} showPercent formatPercent={p => p + " of 100"} />
      <Message type="success" variant="filled" color="green" content="Ready" labelClass="font-bold" />
      <Notify variant="outlined" color="purple" size="small" title="Update" description="New release" showIcon={false}
        action={{ text: "Next", onClick: () => progress.set(100) }} actionClass="h-8" actionLabelClass="font-bold" />
      <View class="flex-row gap-2">
        <Button label="Change" onPress={() => { changed.set(!changed()); count.set(changed() ? 0 : 120); }} />
        <Button label="Show" onPress={() => {
          message.info({ key: "job", content: "Working", color: "purple", variant: "solid", duration: 0 });
          notify.info({ key: "result", title: "Result", placement: "bottomRight", variant: "filled", color: "cyan",
            class: "bg-[#f1f2f3]", titleClass: "font-bold", duration: 0 });
        }} />
        <Button label="Replace" onPress={() => message.success({ key: "job", content: "Done", variant: "solid", duration: 0 })} />
      </View>
    </View>
  );
}

mount(() => <Window id="main">
  <ThemeProvider value={createThemeEnvironment(() => ({ appearance: "light", density: "standard", motion: "reduced" }))}>
    <FeedbackProvider><Panel /></FeedbackProvider>
  </ThemeProvider>
</Window>);
