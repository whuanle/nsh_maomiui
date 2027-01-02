import { batch, computed, Scroll, signal, Text, token, View } from "nsh";
import { Calendar, Checkbox, DatePicker, Dialog, TextField, useLayoutWidth } from "maomi-ui";
import { GlassButton, GlassSegmented } from "maomi-ui-designs/glass";
import { dayTitle, duration, shiftDay, type Focus, type Task } from "./Focus";
import { Empty, grow, heading, icon, Length, line, muted, row, white, WorkspaceSurface } from "./UI";

export function usePlanner(f: Focus, home: () => void, created: () => void) {
  const date = signal(f.today());
  const query = signal("");
  const filter = signal("all");
  const draft = signal<Task | null>(null);
  const switching = signal<Task | null>(null);
  const deleting = signal(false);
  const create = (day = f.today()) => draft.set({ id: 0, title: "", minutes: 25, date: day, done: false });
  function edit(patch: Partial<Task>) {
    if (draft()) draft.set({ ...draft()!, ...patch });
  }
  function commit() {
    const task = draft();
    if (!task?.title.trim()) return;
    batch(() => {
      f.save(task);
      date.set(task.date);
      if (!task.id) {
        filter.set("all");
        query.set("");
        created();
      }
      draft.set(null);
    });
  }
  function start(task: Task) {
    if (f.active()) {
      if (f.linked()?.id === task.id) home();
      else switching.set(task);
    } else {
      f.start(task);
      home();
    }
  }
  return { f, date, query, filter, draft, switching, deleting, create, edit, commit, start, home };
}
type Planner = ReturnType<typeof usePlanner>;

export function Editor(props: { planner: Planner }) {
  const p = props.planner;
  const f = p.f;
  const draft = p.draft;
  const close = () => { p.deleting.set(false); draft.set(null); };
  const title = () => p.deleting() ? "删除任务？" : draft()?.id ? "编辑任务" : "新建任务";
  return <>
    <Dialog testID="task-editor" class="rounded-3xl! border-white/60!" title={title()} open={!!draft()} onCancel={close}>
      <If when={!p.deleting()}>
        <TextField testID="task-title" class="rounded-xl!" label="任务名称" accessibilityLabel="任务名称" maxLength={100}
          placeholder="例如，整理本周的产品反馈" value={draft()?.title ?? ""} onChange={value => p.edit({ title: value })}
          onSubmit={p.commit} />
        <Text style={{ color: token("foreground"), fontSize: 13 }}>计划日期</Text>
        <DatePicker testID="task-date" triggerClass="rounded-xl!" value={draft()?.date} firstDayOfWeek={1} accessibilityLabel="计划日期"
          onChange={value => { if (typeof value === "string") p.edit({ date: value }); }} />
        <Text style={{ color: token("foreground"), fontSize: 13 }}>单次专注时长</Text>
        <Length prefix="task-duration-" minutes={draft()?.minutes ?? 25} change={minutes => p.edit({ minutes })} />
        <View style={{ ...row, marginTop: 8 }}>
          <If when={!!draft()?.id}>
            <GlassButton testID="task-delete" label="删除" variant="ghost" onPress={() => p.deleting.set(true)} />
          </If>
          <View style={grow} />
          <GlassButton testID="task-cancel" label="取消" onPress={close} />
          <GlassButton testID="task-save" label="保存" variant="primary" disabled={!draft()?.title.trim()} onPress={p.commit} />
        </View>
      </If>
      <If when={p.deleting()}>
        <Text style={{ color: token("foreground"), lineHeight: 21 }}>
          {"将删除「" + draft()?.title + "」。已有专注记录会保留。"}
        </Text>
        <View style={{ ...row, justifyContent: "flex-end" }}>
          <GlassButton testID="keep-task" label="取消" onPress={() => p.deleting.set(false)} />
          <GlassButton testID="delete-confirm" label="确认删除" variant="primary"
            onPress={() => { if (draft()?.id) f.remove(draft()!.id); close(); }} />
        </View>
      </If>
    </Dialog>
    <Dialog testID="switch-focus" open={!!p.switching()} title="切换专注任务？"
      description="当前已专注的时间将计入记录，随后开始新任务。" confirmLabel="结束并切换"
      onCancel={() => p.switching.set(null)} onConfirm={() => {
        const next = p.switching();
        if (!next) return;
        batch(() => { f.finish(); f.start(next); p.switching.set(null); });
        p.home();
      }} />
  </>;
}

function TaskRows(props: { planner: Planner; items: Task[]; scope: string; short?: boolean }) {
  const p = props.planner;
  const f = p.f;
  return <Each of={props.items} key={item => item.id}>{item => {
    const target = (name: string) => props.scope + "-" + name + "-" + item().id;
    const inProgress = () => f.active() && f.linked()?.id === item().id;
    return <View style={{ ...row, paddingVertical: 14, borderBottomWidth: 1, borderColor: line }}>
      <Checkbox testID={target("check")} checked={item().done} accessibilityLabel={"完成任务 " + item().title}
        size="large" indicatorClass="rounded-full!" onChange={done => f.save({ ...item(), done })} />
      <View style={{ ...grow, gap: 5 }}>
        <Text style={{ fontWeight: "600", color: item().done ? "#d3d1e3" : white, fontSize: 15, numberOfLines: 1,
          textDecorationLine: item().done ? "line-through" : "none" }}>{item().title}</Text>
        <Text style={{ ...muted(), numberOfLines: 1 }}>
          {(props.scope === "tasks" ? (item().date === f.today() ? "今天" : item().date) + "   ·   " : "") +
            item().minutes + " 分钟" + (inProgress() ? "   ·   " + f.status() : "")}
        </Text>
      </View>
      <GlassButton tone="dark" testID={target("edit")} variant="ghost" label="编辑任务" accessibilityLabel={"编辑 " + item().title}
        iconOnly size="small" icon={icon("edit", 17)} onPress={() => p.draft.set({ ...item() })} />
      <If when={!item().done || inProgress()}>
        <GlassButton tone="dark" testID={target("start")} label={inProgress() ? "返回专注" : "专注"}
          accessibilityLabel={(inProgress() ? "返回专注 " : "开始专注 ") + item().title} size="small" iconOnly={props.short}
          icon={icon(inProgress() ? "home" : "play", 15)} onPress={() => p.start(item())} />
      </If>
    </View>;
  }}</Each>;
}

const filters = [
  { key: "all", label: "全部", testID: "filter-all" },
  { key: "open", label: "待办", testID: "filter-open" },
  { key: "done", label: "已完成", testID: "filter-done" },
];

export function Tasks(props: { planner: Planner }) {
  const p = props.planner;
  const f = p.f;
  const layout = useLayoutWidth();
  const small = () => layout.width() < 640;
  const results = computed(() => {
    const word = p.query().trim().toLowerCase();
    return f.tasks().filter(t => (p.filter() === "all" || (p.filter() === "done") === t.done)
      && t.title.toLowerCase().includes(word)).sort((a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date));
  });
  const open = () => f.tasks().filter(t => !t.done).length;
  return <View onLayout={layout.onLayout} style={{ flex: 1 }}>
    <WorkspaceSurface focus={f} narrow={small()} testID="task-page">
      <View style={row}>
        <View style={{ ...grow, gap: 5 }}>
          <Text style={{ ...heading, fontSize: 25 }}>任务清单</Text>
          <Text style={muted()}>{"待办 " + open() + "   ·   已完成 " + (f.tasks().length - open())}</Text>
        </View>
        <GlassButton tone="dark" variant="primary" testID="task-new" label="新建任务" icon={icon("add")} onPress={() => p.create()} />
      </View>
      <View style={{ flexDirection: small() ? "column" : "row", gap: 12 }}>
        <GlassSegmented tone="dark" accessibilityLabel="任务状态" value={p.filter()} onValueChange={p.filter.set}
          items={filters} style={{ width: small() ? "100%" : 270 }} />
        <View style={small() ? {} : grow}>
          <TextField testID="task-search" type="search" value={p.query()} onChange={p.query.set}
            size="large" class="rounded-full!" placeholder="搜索任务" accessibilityLabel="搜索任务" />
        </View>
      </View>
      <Scroll testID="task-scroll" style={{ flex: 1 }} contentStyle={{ width: "100%" }}>
        <TaskRows planner={p} scope="tasks" items={results()} short={small()} />
        <If when={!results().length && !!f.tasks().length}>
          <Empty name="search" title="没有匹配的任务" help="试试其他关键词或任务状态。">
            <GlassButton tone="dark" testID="clear-filters" label="清除筛选" onPress={() => { p.query.set(""); p.filter.set("all"); }} />
          </Empty>
        </If>
        <If when={!f.tasks().length}>
          <Empty name="tasks" title="今天想完成什么？" help="给任务选个日期和时长，就能从日程里直接开始专注。">
            <GlassButton tone="dark" testID="first-task" label="添加第一项任务" icon={icon("add")} onPress={() => p.create()} />
          </Empty>
        </If>
      </Scroll>
    </WorkspaceSurface>
  </View>;
}

export function Schedule(props: { planner: Planner }) {
  const p = props.planner;
  const f = p.f;
  const layout = useLayoutWidth();
  const small = () => layout.width() < 710;
  const items = computed(() => f.tasks().filter(item => item.date === p.date()));
  const planned = () => items().reduce((sum, task) => sum + (task.done ? 0 : task.minutes), 0);
  const move = (offset: number) => p.date.set(shiftDay(p.date(), offset));
  return <View onLayout={layout.onLayout} style={{ flex: 1 }}>
    <WorkspaceSurface focus={f} narrow={small()} testID="calendar-page">
      <View style={row}>
        <Text style={{ ...heading, ...grow, fontSize: 25 }}>日程安排</Text>
        <GlassButton tone="dark" testID="calendar-today" label="今天" onPress={() => p.date.set(f.today())} />
        <GlassButton tone="dark" testID="calendar-new" label="新建任务" icon={icon("add")} variant="primary" onPress={() => p.create(p.date())} />
      </View>
      <Scroll testID="agenda-scroll" style={{ flex: 1 }} contentStyle={{ width: "100%" }}>
        <View style={{ flexDirection: small() ? "column" : "row", gap: 24 }}>
          <View style={{ alignSelf: small() ? "center" : "flex-start", gap: 14 }}>
            <Calendar testID="agenda-calendar" value={p.date()} firstDayOfWeek={1} class="rounded-2xl!"
              accessibilityLabel="查看日期" onChange={date => { if (typeof date === "string") p.date.set(date); }} />
            <Text testID="agenda-plan" style={muted()}>{items().length + " 项任务   ·   待办预计 " + planned() + " 分钟"}</Text>
          </View>
          <View style={small() ? {} : grow}>
            <View style={{ ...row, paddingBottom: 14, borderBottomWidth: 1, borderColor: line }}>
              <Text testID="agenda-day" style={{ ...heading, ...grow }}>{dayTitle(p.date())}</Text>
              <GlassButton tone="dark" testID="day-prev" label="前一天" size="small" iconOnly icon={icon("left")} onPress={() => move(-1)} />
              <GlassButton tone="dark" testID="day-next" label="后一天" size="small" iconOnly icon={icon("right")} onPress={() => move(1)} />
            </View>
            <TaskRows planner={p} scope="agenda" items={items()} short />
            <If when={!items().length}>
              <Empty name="calendar" title="当天还没有安排" help="选择日期后，新建任务会安排在当天。" />
            </If>
          </View>
        </View>
      </Scroll>
    </WorkspaceSurface>
  </View>;
}
