import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import { cleanup, effect, signal, Text, token, type JSX } from "nsh";
import { Command as BaseCommand, type CommandEntry, type CommandItem, type CommandRef } from "nsh/base";
import { controlledDisplay } from "./field-feedback";
import { useI18n } from "../design/i18n";
import { typography, useTheme } from "../design/theme";
import { componentPalette, type ComponentColor, type ControlSize } from "../design/variants";

export type { CommandEntry, CommandItem, CommandRef } from "nsh/base";

export interface CommandProps extends TailwindProps {
  size?: ControlSize;
  color?: ComponentColor;
  header?: JSX.Element;
  footer?: JSX.Element;
  searchPrefix?: JSX.Element;
  searchSuffix?: JSX.Element;
  separator?: boolean;
  searchBarClass?: string;
  searchClass?: string;
  listClass?: string;
  itemClass?: string;
  groupClass?: string;
  separatorClass?: string;
  items: readonly CommandItem[];
  renderItem?: (entry: CommandEntry) => JSX.Element;
  query?: string | null;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** A visible enabled id. null releases the highlight to NSH. */
  highlight?: string | null;
  onHighlightChange?: (id: string | null) => void;
  onSelect: (id: string) => void;
  onCancel?: () => void;
  searchable?: boolean;
  filterable?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  loading?: boolean;
  empty?: JSX.Element;
  maxHeight?: number;
  accessibilityLabel?: string;
  searchAccessibilityLabel?: string;
  testID?: string;
  commandRef?: (ref: CommandRef) => void;
}

export function Command(source: CommandProps) {
  const props = useComponentStyles("Command", source,
    "searchBarClass", "searchClass", "listClass", "itemClass", "groupClass", "separatorClass");
  const theme = useTheme();
  const rowHeight = () => theme.metrics.row[props.size ?? "medium"];
  const padding = () => theme.metrics.paddingX[props.size ?? "medium"];
  const highlightClass = () => {
    if (!props.color) return "focus:bg-accent focus:text-accent-foreground";
    const palette = componentPalette(props.color, theme.appearance === "highContrast");
    return `focus:bg-[${palette.ink}]! focus:text-[${palette.onSolid}]!`;
  };
  const i18n = useI18n();
  const command = signal<CommandRef>();
  const query = controlledDisplay(() => props.query === undefined ? undefined : props.query ?? "");
  // Native Command has an imperative highlight only. Restore a vetoed move
  // through the same API without notifying the parent again for the echo.
  let actual: string | null = null;
  let restoring: string | undefined;
  let rollback: { frame: number; prior: string | null; expiry?: number } | undefined;
  function clearRollback() {
    if (rollback) {
      cancelAnimationFrame(rollback.frame);
      clearTimeout(rollback.expiry);
    }
    rollback = undefined;
  }
  cleanup(clearRollback);
  function edit(next: string) {
    clearRollback();
    const previous = props.query;
    props.onQueryChange?.(next);
    if (props.query === undefined || (props.query ?? "") === next || props.query !== previous) return;
    // A rejected native edit has to be echoed before the field can reset.
    // Both writes filter the list. Restore the prior id after the second
    // write. If no highlight change starts this frame, the filter kept the
    // same row. Otherwise the native events can span more than one frame.
    const prior = actual;
    query.reconcile(next);
    if (prior !== null && !props.items.some((item) => item.id === prior && !item.disabled)) return;
    const turn = { frame: requestAnimationFrame(() => {
      if (turn === rollback && rollback.expiry === undefined) clearRollback();
    }), prior };
    rollback = turn;
    queueMicrotask(() => {
      if (turn === rollback && prior !== null) command()?.highlight(prior);
    });
  }
  function follow(id: string | null | undefined, ref: CommandRef | undefined) {
    if (id == null || id === actual || !ref) return;
    restoring = id;
    ref.highlight(id);
  }
  effect(() => follow(props.highlight, command()));
  return (
    <BaseCommand
      class={tw(props, "focus-within:border-ring!")}
      ref={(ref) => { command.set(ref); props.commandRef?.(ref); }}
      testID={props.testID} items={props.items.slice()} query={query.displayed()} defaultQuery={props.defaultQuery}
      searchable={props.searchable} filterable={props.filterable} autoFocus={props.autoFocus}
      renderItem={props.renderItem}
      header={props.header} footer={props.footer} searchPrefix={props.searchPrefix} separator={props.separator}
      accessibilityLabel={props.accessibilityLabel ?? i18n.t("command.list")}
      searchAccessibilityLabel={props.searchAccessibilityLabel ?? props.placeholder ?? i18n.t("command.search")}
      placeholder={props.placeholder ?? i18n.t("command.search")} loading={props.loading}
      onQueryChange={({ query: next }) => edit(next)}
      onHighlightChange={({ highlighted }) => {
        if (rollback !== undefined) {
          if (highlighted === rollback.prior) clearRollback();
          else if (rollback.expiry === undefined) {
            // A concurrent item change can prevent a matching echo. Allow
            // the queued native events to drain, then resume normal input.
            rollback.expiry = setTimeout(clearRollback, 250);
          }
          return;
        }
        actual = highlighted;
        const echo = highlighted === restoring;
        restoring = undefined;
        if (!echo) props.onHighlightChange?.(highlighted);
        if (highlighted !== null) follow(props.highlight, command());
      }}
      onSelect={({ id }) => props.onSelect(id)} onCancel={props.onCancel}
      style={{ backgroundColor: token("card"), borderRadius: token("radius"), borderWidth: 1,
        borderColor: token("border"), overflow: "hidden" }}
      searchBarClass={tw(props.searchBarClass)} searchBarStyle={{ flexDirection: "row", alignItems: "center", paddingHorizontal: padding(),
        borderBottomWidth: 1, borderColor: token("border") }}
      searchClass={tw(props.searchClass)} searchStyle={{ flex: 1, height: theme.metrics.row.large, ...typography.body,
        color: token("foreground"), placeholderColor: token("muted-foreground") }}
      searchSuffix={props.searchSuffix ?? (props.loading ? (
        <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("common.loading")}</Text>
      ) : null)}
      listClass={tw(props.listClass)} listStyle={{ minHeight: props.loading ? rowHeight() : 0, maxHeight: props.maxHeight ?? rowHeight() * 7 }}
      itemClass={tw(props.itemClass, highlightClass() + " checked:font-semibold disabled:opacity-50")}
      itemStyle={{ ...typography.body, height: rowHeight(),
        paddingHorizontal: padding(), justifyContent: "center", color: token("foreground") }}
      groupClass={tw(props.groupClass)} groupStyle={{ ...typography.caption, color: token("muted-foreground"),
        paddingHorizontal: padding(), paddingVertical: 4 }}
      separatorClass={tw(props.separatorClass)} separatorStyle={{ height: 1, backgroundColor: token("border") }}
      empty={props.empty ?? (
        <Text style={{ ...typography.body, padding: theme.metrics.panel, color: token("muted-foreground") }}>
          {i18n.t("command.empty")}
        </Text>
      )}
    />
  );
}
