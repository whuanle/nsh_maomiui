// Share the public control names with Gallery search, without loading views into
// the catalog. The values are the existing interactive desktop examples.
export const desktopSections = [
  { title: ["操作", "Actions"], examples: {
    ThemeSwitch: "DayNight", BurstReaction: "Like", CartButton: "Cart", AnimatedSubmit: "Submit",
    LockSwitch: "Lock", PlayToggle: "Play", UndoAction: "Undo", CopyFeedback: "Copy", DiscardTarget: "Remove",
  } },
  { title: ["输入", "Fields"], examples: {
    TiltSlider: "Slider", CheckTags: "Tags", QuantityStepper: "Quantity", VolumeSlider: "Volume",
    StarRating: "Rating", PinDots: "Pin", RevealField: "Password", StrengthField: "Strength", ExpandingSearch: "Search",
  } },
  { title: ["导航", "Navigation"], examples: {
    SlidingTabs: "Tabs", StepTrack: "Steps", PageStepper: "Pages", SlideDeck: "Carousel",
    CompactAccordion: "Accordion", ScrollCue: "ScrollHint", FlipCard: "Card", FlipCalendar: "Calendar",
  } },
  { title: ["消息", "Messages"], examples: {
    ChatTyping: "Typing", NoticeStack: "Notices", AvatarStack: "Avatars", InboxBadge: "Inbox",
    Presence: "Online", DecodeText: "Decode", VoicePulse: "Voice",
  } },
  { title: ["状态", "Status"], examples: {
    SegmentedRing: "Ring", TransferProgress: "Upload", BatteryLevel: "Battery", SignalStrength: "Signal",
    FingerprintScan: "Scan",
  } },
  { title: ["数据", "Data"], examples: {
    TrendLine: "Trend", RollingNumber: "NumberRoll", WaveMeter: "Equalizer", Countdown: "Timer", SweepClock: "Clock",
  } },
  { title: ["骨架屏", "Skeletons"], examples: {
    TableSkeleton: "TableLoading", ListSkeleton: "ListLoading", CardSkeleton: "CardLoading",
    ArticleSkeleton: "ArticleLoading", FormSkeleton: "FormLoading", DashboardSkeleton: "DashboardLoading",
    ChatSkeleton: "ChatLoading", GallerySkeleton: "GalleryLoading", ProfileSkeleton: "Skeleton",
  } },
] as const;

export const desktopControlNames = desktopSections.flatMap(section => Object.keys(section.examples));
