import { signal, Text, token, View } from "nsh";
import { Button } from "nsh/base";
import { Loader, LoadingBar, LoadingText, Spin } from "maomi-ui-designs";
import {
  AnimatedSubmit, AvatarStack, BatteryLevel, BurstReaction, CartButton, ChatTyping, CheckTags,
  CompactAccordion, CopyFeedback, Countdown, DecodeText, DiscardTarget, ExpandingSearch, FingerprintScan,
  FlipCalendar, FlipCard, InboxBadge, LockSwitch, NoticeStack, PageStepper, PinDots, PlayToggle, Presence,
  ProfileSkeleton, QuantityStepper, RevealField, RollingNumber, ScrollCue, SegmentedRing, SignalStrength,
  SlideDeck, SlidingTabs, StarRating, StepTrack, StrengthField, SweepClock, ThemeSwitch, TiltSlider,
  TransferProgress, TrendLine, UndoAction, VoicePulse, VolumeSlider, WaveMeter,
  ArticleSkeleton, CardSkeleton, ChatSkeleton, DashboardSkeleton, FormSkeleton, GallerySkeleton,
  ListSkeleton, TableSkeleton, type SkeletonScreenProps,
} from "maomi-ui-designs/desktop";

// The code viewer reads this file as a bundled asset. Keep each exported example self-contained.
export function Orbit(props: { active?: boolean } = {}) {
  return <Loader variant="orbit" size={84} active={props.active}
    color={token("foreground")} />;
}

export function Like() {
  return <BurstReaction variant="heart" label="点赞" count={128} testID="like" />;
}

export function Morph(props: { active?: boolean } = {}) {
  return <Loader variant="morph" size={77} active={props.active}
    color={token("foreground")} speed={0.65} />;
}

export function Typing(props: { active?: boolean } = {}) {
  return <ChatTyping message="你在哪？" active={props.active} />;
}

export function Ring() {
  const value = signal(38);
  return <Button accessibilityLabel="更新进度" onPress={() =>
    value.update(n => n === 100 ? 0 : Math.min(100, n + 20))}>
    <SegmentedRing value={value()} segments={16} label="加载进度" />
  </Button>;
}

export function Hourglass(props: { active?: boolean } = {}) {
  return <Loader variant="hourglass" active={props.active} size={74}
    color={token("foreground")} speed={0.75} />;
}

export function Slider() {
  const level = signal(50);
  return <TiltSlider value={level()} onChange={level.set} label="亮度" testID="tilt" />;
}

export function Notices() {
  const index = signal(0);
  return <NoticeStack value={index()} onChange={index.set}
    messages={["下午三点开会", "收到一条留言", "文件已同步"]} testID="notices" />;
}

export function Pin() {
  const pin = signal("");
  return <PinDots length={4} value={pin()} onChange={pin.set} testID="pin" />;
}

export function Accordion() {
  const open = signal(0);
  return <CompactAccordion value={open()} onChange={open.set} testID="section"
    items={[
      { title: "通用", detail: "语言与地区" },
      { title: "隐私", detail: "管理访问权限" },
      { title: "显示", detail: "亮度与文字大小" },
    ]} />;
}

export function Cart() {
  const count = signal(0);
  return <CartButton count={count()} testID="cart-add"
    onAdd={() => count.update(n => n + 1)} />;
}

export function Skeleton(props: SkeletonScreenProps = {}) {
  return <ProfileSkeleton animation="shimmer" {...props} />;
}

export function Tabs() {
  const tab = signal(0);
  return <SlidingTabs items={["首页", "发现", "收藏"]} testID="tabs"
    value={tab()} onChange={tab.set} />;
}

export function Battery(props: { active?: boolean } = {}) {
  const charge = signal(36);
  return <Button accessibilityLabel="更新电量" testID="charge"
    onPress={() => charge.update(n => (n + 20) % 100)}>
    <BatteryLevel value={charge()} charging active={props.active} />
  </Button>;
}

export function Signal(props: { active?: boolean } = {}) {
  const scanning = signal(true);
  return <Button accessibilityLabel="切换扫描状态"
    onPress={() => scanning.set(!scanning())}>
    <SignalStrength value={55} scanning={scanning()} active={props.active} />
  </Button>;
}

export function Equalizer(props: { active?: boolean } = {}) {
  return <WaveMeter active={props.active} />;
}

export function Clock(props: { active?: boolean } = {}) {
  return <SweepClock active={props.active} />;
}

export function Calendar() {
  const date = signal(Date.now());
  return <FlipCalendar value={date()} onChange={date.set} testID="calendar" />;
}

export function Favorite() {
  return <BurstReaction variant="star" label="收藏" />;
}

export function DayNight() {
  const night = signal(false);
  return <ThemeSwitch value={night()} onChange={night.set} testID="switch" />;
}

export function Lock() {
  const locked = signal(true);
  return <LockSwitch value={locked()} onChange={locked.set} testID="lock" />;
}

export function Password() {
  const text = signal("Maomi8");
  return <RevealField value={text()} onChange={text.set} testID="secret" />;
}

export function Scan(props: { active?: boolean } = {}) {
  const complete = signal(false);
  return <Button accessibilityLabel="切换扫描结果" onPress={() => complete.set(!complete())}>
    <FingerprintScan active={props.active} complete={complete()} />
  </Button>;
}

export function Upload() {
  const progress = signal(32);
  return <Button accessibilityLabel="更新上传进度" onPress={() =>
    progress.update(n => n >= 100 ? 0 : Math.min(100, n + 34))}>
    <TransferProgress direction="upload" label="上传" value={progress()} />
  </Button>;
}

export function Remove() {
  const removed = signal(false);
  return <DiscardTarget value={removed()} onChange={removed.set} testID="remove" />;
}

export function Copy() {
  return <CopyFeedback label="复制链接" value="https://example.org" testID="copy" />;
}

export function Arcs(props: { active?: boolean } = {}) {
  return <Loader variant="arcs" size={72} active={props.active}
    color={token("foreground")} />;
}

export function ScrollHint(props: { active?: boolean } = {}) {
  const page = signal(1);
  return <View style={{ alignItems: "center", gap: 3 }}>
    <ScrollCue active={props.active} onPress={() => page.update(n => n + 1)} />
    <If when={page() > 1}>
      <Text style={{ color: token("foreground"), fontSize: 11 }}>第 {page()} 页</Text>
    </If>
  </View>;
}

export function Card() {
  const flipped = signal(false);
  return <FlipCard value={flipped()} onChange={flipped.set} testID="card"
    front={<View style={{ width: 62, height: 78, padding: 6,
      borderRadius: 9, backgroundColor: token("foreground"), gap: 6 }}>
      <View style={{ height: 42, borderRadius: 5, backgroundColor: token("muted-foreground") }} />
      <View style={{ height: 3, width: 36, backgroundColor: token("card") }} />
      <View style={{ height: 3, width: 22, backgroundColor: token("card") }} />
    </View>}
    back={<View style={{ width: 62, height: 78, borderRadius: 9,
      alignItems: "center", justifyContent: "center", backgroundColor: token("secondary") }}>
      <Text style={{ color: token("foreground"), fontSize: 24 }}>M</Text>
    </View>} />;
}

export function Steps() {
  const current = signal(1);
  return <StepTrack items={["创建", "编辑", "预览", "发布"]} testID="steps"
    value={current()} onChange={current.set} />;
}

export function Decode(props: { active?: boolean } = {}) {
  return <DecodeText text="设计语言" active={props.active} testID="decode" />;
}

export function Voice(props: { active?: boolean } = {}) {
  const enabled = signal(true);
  return <VoicePulse value={enabled()} onChange={enabled.set} active={props.active} />;
}

export function Avatars() {
  return <AvatarStack names={["Amy", "Ken", "Mia"]} total={8} />;
}

export function Tags() {
  const tags = signal(["设计", "动效"]);
  return <CheckTags value={tags()} onChange={tags.set} testID="tag"
    options={["设计", "代码", "动效", "三维"]} />;
}

export function Cube(props: { active?: boolean } = {}) {
  return <Loader variant="cube" active={props.active} size={78}
    color={token("foreground")} speed={0.55} />;
}

export function InfinityPath(props: { active?: boolean } = {}) {
  return <Loader variant="infinity" active={props.active} size={98}
    color={token("foreground")} />;
}

export function Quantity() {
  const quantity = signal(2);
  return <QuantityStepper min={1} max={99} value={quantity()}
    onChange={quantity.set} testID="quantity" />;
}

export function Rating() {
  const stars = signal(3);
  return <StarRating value={stars()} onChange={stars.set} testID="rating" />;
}

export function Download() {
  const value = signal(75);
  return <Button accessibilityLabel="更新下载进度"
    onPress={() => value.update(n => n === 100 ? 0 : n + 25)}>
    <TransferProgress value={value()} label="下载" direction="download" />
  </Button>;
}

export function Submit() {
  return <AnimatedSubmit label="提交" testID="submit"
    run={() => new Promise<void>(resolve => setTimeout(resolve, 1000))} />;
}

export function Search() {
  const query = signal("");
  return <ExpandingSearch value={query()} onChange={query.set} testID="expand" />;
}

export function Volume() {
  const level = signal(62);
  return <VolumeSlider value={level()} onChange={level.set} testID="volume" />;
}

export function Segment() {
  const view = signal(0);
  return <SlidingTabs pill items={["列表", "网格"]}
    value={view()} onChange={view.set} testID="segment" />;
}

export function Pages() {
  const page = signal(2);
  return <PageStepper value={page()} total={12} onChange={page.set} testID="pages" />;
}

export function Play() {
  const playing = signal(false);
  return <PlayToggle value={playing()} onChange={playing.set} testID="play" />;
}

export function Bookmark() {
  return <BurstReaction variant="bookmark" label="稍后阅读" />;
}

export function Inbox() {
  const count = signal(8);
  return <InboxBadge count={count()} testID="inbox"
    onPress={() => count.update(n => n ? n - 1 : 8)} />;
}

export function Online(props: { active?: boolean } = {}) {
  const online = signal(true);
  return <Button accessibilityLabel="切换在线状态" onPress={() => online.set(!online())}>
    <Presence online={online()} active={props.active} label={online() ? "在线" : "离线"} />
  </Button>;
}

export function Undo() {
  const removed = signal(false);
  return <UndoAction value={removed()} onChange={removed.set}
    action="移除记录" undo="撤销移除" testID="undo" />;
}

export function NumberRoll() {
  const value = signal(1280);
  return <Button accessibilityLabel="更新读数" testID="roll"
    onPress={() => value.update(n => n + 127)}>
    <RollingNumber value={value()} />
  </Button>;
}

export function Trend() {
  const data = signal([10, 18, 15, 24, 22, 40, 37, 48]);
  return <Button accessibilityLabel="更新趋势" onPress={() =>
    data.update(v => [...v.slice(1), Math.round(Math.random() * 50)])}>
    <TrendLine label="访问量" values={data()} />
  </Button>;
}

export function Timer(props: { active?: boolean } = {}) {
  const deadline = signal(Date.now() + 60000);
  return <Button accessibilityLabel="重新计时" onPress={() => deadline.set(Date.now() + 60000)}>
    <Countdown until={deadline()} active={props.active} />
  </Button>;
}

export function Carousel() {
  const index = signal(0);
  return <SlideDeck items={["灵感", "设计", "开发"]} testID="deck"
    value={index()} onChange={index.set} />;
}

export function Strength() {
  const value = signal("Demo42");
  const score = () => Math.min(100, value().length * 8);
  return <StrengthField value={value()} onChange={value.set} score={score()}
    description={score() < 40 ? "短" : score() < 80 ? "中" : "长"} label="示例口令" />;
}

export function DotSpin(props: { active?: boolean } = {}) {
  return <Spin size="large" active={props.active} />;
}

export function Spokes(props: { active?: boolean } = {}) {
  return <Loader variant="spokes" size={58} active={props.active}
    color={token("foreground")} speed={1.45} />;
}

export function Sweep(props: { active?: boolean } = {}) {
  return <Loader variant="sweep" size={62} active={props.active}
    color={token("foreground")} />;
}

export function WaveDots(props: { active?: boolean } = {}) {
  return <Loader variant="wave" size={82} active={props.active}
    color={token("foreground")} speed={1.22} />;
}

export function TilePulse(props: { active?: boolean } = {}) {
  return <Loader variant="tiles" size={61} active={props.active}
    color={token("foreground")} />;
}

export function Ripples(props: { active?: boolean } = {}) {
  return <Loader variant="ripple" size={78} active={props.active} speed={.82} />;
}

export function LoadingLabel(props: { active?: boolean } = {}) {
  return <LoadingText text="Loading" size={18} color={token("foreground")}
    active={props.active} />;
}

export function Indeterminate(props: { active?: boolean } = {}) {
  return <View style={{ width: 110, gap: 12, alignItems: "center" }}>
    <Text style={{ fontSize: 12, color: token("muted-foreground") }}>正在同步</Text>
    <LoadingBar label="正在同步" size={5} active={props.active}
      color={token("foreground")} />
  </View>;
}

export function InlineSpin(props: { active?: boolean } = {}) {
  const busy = signal(true);
  return <Button testID="inline-spin" accessibilityLabel={busy() ? "取消加载" : "重新加载"}
    onPress={() => busy.set(!busy())} style={{ height: 37, width: 108, borderRadius: 19,
      backgroundColor: token("secondary"), alignItems: "center", justifyContent: "center" }}>
    <Spin inline spinning={busy()} tip="加载中" size="small" variant="sweep"
      active={props.active} color={token("foreground")} />
    <If when={!busy()}>
      <Text style={{ fontSize: 12, color: token("foreground") }}>重新加载</Text>
    </If>
  </Button>;
}

export function PanelSpin(props: { active?: boolean } = {}) {
  const pending = signal(true);
  return <Button testID="panel-spin" accessibilityLabel={pending() ? "显示图表" : "刷新图表"}
    onPress={() => pending.set(!pending())}
    style={{ backgroundColor: token("muted"), borderRadius: 10 }}>
    <Spin spinning={pending()} delay={240} tip="加载中" size={26}
      active={props.active} testID="chart-spin">
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 5,
        width: 124, height: 78, padding: 12 }}>
        {[18, 32, 21, 41, 28, 46, 37, 54].map(height =>
          <View style={{ height, flex: 1, borderRadius: 2, backgroundColor: token("muted-foreground") }} />)}
      </View>
    </Spin>
  </Button>;
}

export function PercentSpin(props: { active?: boolean } = {}) {
  const progress = signal<number | "auto">(65);
  return <Button testID="percent-spin" accessibilityLabel="切换加载进度"
    onPress={() => progress.update(p => p === "auto" ? 30 : p === 100 ? "auto" : p + 35)}>
    <Spin percent={progress()} size={66} variant="sweep"
      active={props.active} color={token("foreground")} />
  </Button>;
}

export function TableLoading(props: SkeletonScreenProps = {}) {
  return <TableSkeleton rows={4} columns={[3, 2, 2, 1.5]}
    animation="shimmer" {...props} />;
}

export function ListLoading(props: SkeletonScreenProps = {}) {
  return <ListSkeleton rows={3} avatar animation="wave" {...props} />;
}

export function CardLoading(props: SkeletonScreenProps = {}) {
  return <CardSkeleton cover lines={2} animation="pulse" {...props} />;
}

export function ArticleLoading(props: SkeletonScreenProps = {}) {
  return <ArticleSkeleton cover lines={4} animation="shimmer" {...props} />;
}

export function FormLoading(props: SkeletonScreenProps = {}) {
  return <FormSkeleton rows={2} columns={2} animation="wave" {...props} />;
}

export function DashboardLoading(props: SkeletonScreenProps = {}) {
  return <DashboardSkeleton animation="shimmer" {...props} />;
}

export function ChatLoading(props: SkeletonScreenProps = {}) {
  return <ChatSkeleton rows={4} animation="wave" {...props} />;
}

export function GalleryLoading(props: SkeletonScreenProps = {}) {
  return <GallerySkeleton rows={2} columns={3} animation="pulse" {...props} />;
}
