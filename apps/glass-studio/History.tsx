import { computed, Scroll, signal, Text, View } from "nsh";
import { useLayoutWidth } from "maomi-ui";
import { GlassButton, GlassSegmented } from "maomi-ui-designs/glass";
import { dayTitle, duration, localDay, shiftDay, timestamp, type Focus } from "./Focus";
import { Empty, grow, heading, icon, line, muted, row, white, WorkspaceSurface } from "./UI";

export function History(props: { focus: Focus; home(): void }) {
  const f = props.focus;
  const layout = useLayoutWidth();
  const small = () => layout.width() < 640;
  const week = signal(0);
  const selected = signal(6);
  const totals = computed(() => {
    const sums = new Map<string, number>();
    for (const entry of f.history()) {
      const date = localDay(entry.ended);
      sums.set(date, (sums.get(date) ?? 0) + entry.seconds);
    }
    return sums;
  });
  const days = computed(() => Array.from({ length: 7 }, (_, i) => {
    const date = shiftDay(f.today(), i - 6 - week() * 7);
    return { date, seconds: totals().get(date) ?? 0 };
  }));
  const bars = computed(() => days().map((day, i) => ({
    key: String(i), label: dayTitle(day.date) + " " + duration(day.seconds), testID: "history-day-" + i,
  })));
  const max = () => Math.max(1, ...days().map(item => item.seconds));
  const current = () => days()[selected()];
  const rows = computed(() => f.history().filter(s => localDay(s.ended) === current().date));
  const sum = () => days().reduce((n, d) => n + d.seconds, 0);
  const earliest = () => f.history().length ? localDay(f.history()[f.history().length - 1].ended) : f.today();
  return <View onLayout={layout.onLayout} style={{ flex: 1 }}>
    <WorkspaceSurface focus={f} narrow={small()} testID="history-page">
      <View style={row}>
        <Text style={{ ...heading, fontSize: 25, ...grow }}>专注记录</Text>
        <GlassButton tone="dark" testID="history-home" label="返回专注" icon={icon("home")} onPress={props.home} />
      </View>
      <Scroll style={{ flex: 1 }} contentStyle={{ width: "100%", gap: 18 }}>
        <View style={{ ...row, paddingTop: 4 }}>
          <View style={{ ...grow, gap: 6 }}>
            <Text style={muted()}>{week() ? days()[0].date + " 至 " + days()[6].date : "近 7 天专注时长"}</Text>
            <Text testID="week-total" style={{ ...heading, fontSize: 24 }}>{duration(sum())}</Text>
          </View>
          <GlassButton tone="dark" label="上周" iconOnly icon={icon("left")} testID="history-prev"
            disabled={earliest() >= days()[0].date} onPress={() => week.set(week() + 1)} />
          <GlassButton tone="dark" label="下周" iconOnly icon={icon("right")} testID="history-next"
            disabled={!week()} onPress={() => week.set(week() - 1)} />
        </View>
        <GlassSegmented tone="dark" accessibilityLabel="按日期查看记录" itemHeight={132}
          items={bars()} value={String(selected())} onValueChange={key => selected.set(Number(key))}
          renderItem={(key, active, color) => {
            const day = () => days()[Number(key)];
            return <View style={{ alignItems: "center", gap: 8 }}>
              <View style={{ height: 86, width: 18, borderRadius: 9, justifyContent: "flex-end",
                backgroundColor: active ? "#27163314" : "#ffffff1e" }}>
                <View style={{ height: day().seconds ? Math.max(4, day().seconds / max() * 86) : 0,
                  backgroundColor: active ? "#514786" : "#d0c7fe", borderRadius: 9 }} />
              </View>
              <Text style={{ fontSize: small() ? 11 : 13, fontWeight: active ? "700" : "400", color }}>
                {day().date === f.today() ? "今天" : day().date.slice(5).replace("-", "/")}
              </Text>
            </View>;
          }} />
        <View style={{ ...row, paddingTop: 10 }}>
          <Text style={{ ...heading, ...grow }}>{dayTitle(current().date)}</Text>
          <Text testID="day-total" style={muted()}>{rows().length + " 次   ·   " + duration(current().seconds)}</Text>
        </View>
        <If when={!rows().length}>
          <Empty name="history" title="当天没有专注记录" help="倒计时结束或点击「结束并记录」后，实际专注时长会显示在这里。" />
        </If>
        <Each of={rows()}>{entry => <View style={{ ...row, borderTopWidth: 1, borderColor: line, paddingTop: 14 }}>
          {icon("check")(white)}
          <Text style={{ ...grow, fontSize: 15, fontWeight: "500", color: white, numberOfLines: 1 }}>{entry().title}</Text>
          <Text style={muted()}>{timestamp(entry().ended) + " 结束"}</Text>
          <Text style={heading}>{duration(entry().seconds)}</Text>
        </View>}</Each>
      </Scroll>
    </WorkspaceSurface>
  </View>;
}
