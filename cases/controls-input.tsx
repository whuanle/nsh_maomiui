import { signal, Text, token, View, type JSX } from "nsh";
import {
  Button, Calendar, DatePicker, OtpInput, Progress, Slider, TextArea, TimeField, Toggle, ToggleGroup,
  useI18n, useTheme, typography, type CalendarValue,
} from "maomi-ui";

function exampleState() {
  const theme = useTheme();
  const i18n = useI18n();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const locked = signal(false);
  const reject = signal(false);
  const invalid = signal(false);
  const request = signal("");
  const accept = (next: string) => {
    request.set(next);
    return !reject();
  };
  const actions = (reset: () => void, id: string) => (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      <Button appearance="secondary" testID={id + "-reset"} label={copy("清空", "Clear")} onPress={reset} />
      <Toggle testID={id + "-reject"} label={copy("拒绝修改", "Reject changes")} pressed={reject()} onPressedChange={reject.set} />
      <Toggle testID={id + "-lock"} label={copy("禁用", "Disable")} pressed={locked()} onPressedChange={locked.set} />
      <Toggle testID={id + "-errors"} label={copy("显示错误", "Show errors")} pressed={invalid()} onPressedChange={invalid.set} />
    </View>
  );
  const summary = () => ({ ...typography.body, color: token("foreground") });
  const panel = () => ({
    padding: theme.metrics.panel, gap: 10, borderWidth: 1, borderColor: token("border"),
    backgroundColor: token("card"), borderRadius: 8,
  });
  return { copy, locked, invalid, accept, request, actions, summary, panel };
}

type DemoProps = { footer?: (name: string) => JSX.Element };

export function InputControlsExample(props: DemoProps = {}) {
  const { copy, locked, invalid, accept, request, actions, summary, panel } = exampleState();
  const bold = signal(false);
  const alignment = signal<string | null>("left");
  const marks = signal<string[]>([]);
  const note = signal<string | null>(null);
  const saved = signal("");
  const code = signal<string | null>(null);
  const completed = signal(0);
  const submits = signal(0);
  const level = signal(2);
  const committed = signal(2);
  const pending = signal(false);
  const reset = () => {
    bold.set(false);
    alignment.set(null);
    marks.set([]);
    note.set(null);
    code.set(null);
    saved.set("");
    level.set(0);
    committed.set(0);
    pending.set(false);
    request.set("");
  };
  return (
    <View testID="input-example" style={panel()}>
      {/* @demo */}
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        <Toggle label={copy("加粗", "Bold")} pressed={bold()} disabled={locked()} testID="bold"
          onPressedChange={(next) => { if (accept(String(next))) bold.set(next); }} />
        <ToggleGroup testID="align" accessibilityLabel={copy("对齐", "Alignment")} disabled={locked()}
          value={alignment()} defaultValue="left" onValueChange={(next) => { if (accept(String(next))) alignment.set(next); }}
          options={[
            { value: "left", label: copy("居左", "Left"), testID: "align-left" },
            { value: "center", label: copy("居中", "Center"), testID: "align-center", disabled: true },
            { value: "right", label: copy("居右", "Right"), testID: "align-right" },
          ]} />
        <ToggleGroup multiple testID="marks" accessibilityLabel={copy("格式", "Marks")} disabled={locked()}
          value={marks()} onValueChange={(next) => { if (accept(next.join(", "))) marks.set(next); }}
          options={[
            { value: "italic", label: copy("斜体", "Italic"), testID: "italic" },
            { value: "underline", label: copy("下划线", "Underline"), testID: "underline" },
          ]} />
      </View>
      {props.footer?.("ToggleGroup")}
      {/* @demo */}
      <TextArea testID="note" value={note()} rows={3} maxLength={32} disabled={locked()}
        label={copy("备注", "Note")} placeholder={copy("Enter 保存，Shift+Enter 换行", "Enter saves, Shift+Enter inserts a line")}
        errorMessage={invalid() ? copy("请检查备注", "Check the note") : undefined}
        onChange={(next) => { if (accept(next)) note.set(next); }} submitBehavior="submit" onSubmit={saved.set} />
      <Text style={summary()}>{copy("已保存", "Saved") + " · " + (saved() || "—")}</Text>
      {props.footer?.("TextArea")}
      {/* @demo */}
      <OtpInput length={4} groups={2} autoSubmit value={code()} testID="otp" disabled={locked()}
        accessibilityLabel={copy("四位验证码", "Four digit code")}
        errorMessage={invalid() ? copy("验证码无效", "Invalid code") : undefined}
        onChange={(next) => { if (accept(String(next.length))) code.set(next); }}
        onComplete={() => completed.update((n) => n + 1)} onSubmit={() => submits.update((n) => n + 1)} />
      <Text style={summary()}>{copy("验证码位数 / 完成 / 提交", "Digits / Completed / Submitted") + ` · ${code()?.length ?? 0} / ${completed()} / ${submits()}`}</Text>
      {props.footer?.("OtpInput")}
      {/* @demo */}
      <Slider testID="level" accessibilityLabel={copy("步骤", "Step")} min={0} max={8} step={1} marks={[0, 2, 4, 6, 8]}
        disabled={locked()} value={level()} errorMessage={invalid() ? copy("请调整步骤", "Adjust the step") : undefined}
        onChange={(next) => { if (typeof next === "number" && accept(String(next))) level.set(next); }}
        onChangeEnd={(next) => { if (typeof next === "number") committed.set(next); }} />
      <Progress testID="progress" label={copy("进度", "Progress")} value={level()} max={8} indeterminate={pending()}
        status={invalid() ? "failed" : level() === 8 ? "completed" : "running"} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Toggle label={copy("准备中", "Preparing")} testID="pending" pressed={pending()} onPressedChange={pending.set} />
        <Text style={summary()}>{copy("已确认步骤", "Committed step") + " · " + committed()}</Text>
      </View>
      {props.footer?.("Slider")}
      {actions(reset, "input")}
      <Text style={summary()}>{copy("最近请求", "Requested") + " · " + (request() || "—")}</Text>
    </View>
  );
}

export function DateControlsExample(props: DemoProps = {}) {
  const { copy, locked, invalid, accept, request, actions, summary, panel } = exampleState();
  const time = signal<string | null>("09:30");
  const date = signal<CalendarValue>("2026-11-16");
  const range = signal<CalendarValue>(["2026-12-07", "2026-12-10"]);
  const open = signal(false);
  const reset = () => {
    time.set(null);
    date.set(null);
    range.set(null);
    open.set(false);
    request.set("");
  };
  const unavailable = (day: string) => day === "2026-12-16";
  return (
    <View testID="date-example" style={panel()}>
      {/* @demo */}
      <Text style={summary()}>{copy("工作时间", "Office hours") + " · " + (time() ?? "08:00")}</Text>
      <TimeField testID="time" accessibilityLabel={copy("开始时间", "Start time")} min="08:00" max="18:00"
        value={time()} disabled={locked()} errorMessage={invalid() ? copy("时间冲突", "Time conflict") : undefined}
        onChange={(next) => { if (accept(next)) time.set(next); }} />
      {props.footer?.("TimeField")}
      {/* @demo */}
      <DatePicker testID="date" accessibilityLabel={copy("交付日", "Due date")} value={date()} cleanable
        open={open()} onOpenChange={open.set} disabled={locked()} min="2026-11-10" max="2026-11-25"
        errorMessage={invalid() ? copy("请修改交付日", "Change the due date") : undefined}
        onChange={(next) => { if (accept(String(next))) date.set(next); }} />
      {props.footer?.("DatePicker")}
      {/* @demo */}
      <Text style={summary()}>{copy("日期范围", "Range") + " · " + (Array.isArray(range()) ? String(range()) : "—")}</Text>
      <Calendar testID="calendar" accessibilityLabel={copy("预订范围", "Reservation dates")} selectRange firstDayOfWeek={1}
        value={range()} disabled={locked()} disabledDate={unavailable} min="2026-12-04" max="2026-12-28"
        errorMessage={invalid() ? copy("请更改预订范围", "Change the reservation dates") : undefined}
        onChangeStart={(next) => accept(String(next))} onChange={(next) => { if (accept(String(next))) range.set(next); }} />
      {props.footer?.("Calendar")}
      {actions(reset, "dates")}
      <Text style={summary()}>{copy("日期请求", "Date requested") + " · " + (request() || "—")}</Text>
    </View>
  );
}
