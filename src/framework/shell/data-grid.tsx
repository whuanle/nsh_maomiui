import { PlatformContext } from "../foundation/platform-context";
import { createClipboard } from "../platform/controls";
import { computed, signal, type JSX } from "nsh";
import type { DataTableColumn, DataTableRef, DataTableSelection } from "nsh/base";
import { DataTable, Dialog, type DataTableProps } from "../ui/composites/composites";
import { TextField } from "../ui/controls/controls";
import { useComponentStyles } from "../ui/design/component-styles";
import type { DataSource, RowKey } from "../runtime/data-source";
import { usePersistentState } from "./persistence";

interface ColumnLayout {
  order: string[];
  widths: Record<string, number>;
}

export interface GridEdit<T> {
  row: T;
  key: RowKey;
  field: string;
  text: string;
}

export interface DataGridRef {
  table: DataTableRef;
  copy(): void;
  edit(): boolean;
  paste(text?: string): Promise<boolean>;
  resetLayout(): void;
}

export interface DataGridProps<T, F = undefined> extends Omit<DataTableProps<T>,
  "rows" | "rowCount" | "dataStart" | "sortKey" | "sortDirection" | "loading" |
  "hasMore" | "onLoadMore" | "onSortChange" | "selection" | "defaultSelection"> {
  dataSource: DataSource<T, F>;
  mode?: "range" | "append" | "page";
  persistKey?: string;
  gridRef?: (grid: DataGridRef) => void;
  editable?: readonly string[];
  onEdit?: (changes: readonly GridEdit<T>[]) => void | Promise<void>;
  renderError?: (error: unknown, retry: () => Promise<boolean>) => JSX.Element;
}

interface CellEditor {
  title: string;
  value: string;
  save(text: string): Promise<boolean>;
}

function EditDialog(props: { editor: CellEditor; close(): void }) {
  const editor = props.editor;
  const draft = signal(editor.value);
  const busy = signal(false);
  const failure = signal("");
  async function save() {
    if (busy()) return;
    busy.set(true);
    failure.set("");
    try {
      if (await editor.save(draft())) props.close();
    } catch (error) {
      failure.set(error instanceof Error ? error.message : String(error));
    } finally {
      busy.set(false);
    }
  }
  return (
    <Dialog open title={editor.title} confirmDisabled={busy()} onConfirm={save}
      onCancel={() => { if (!busy()) props.close(); }}>
      <TextField autoFocus selectTextOnFocus accessibilityLabel={editor.title} value={draft()} disabled={busy()}
        onChange={draft.set} onSubmit={save} errorMessage={failure() || undefined} />
    </Dialog>
  );
}

function validLayout(value: unknown): boolean {
  const layout = value as ColumnLayout;
  return Array.isArray(layout?.order) && layout.order.every(key => typeof key === "string")
    && typeof layout.widths === "object" && !!layout.widths && !Array.isArray(layout.widths)
    && Object.values(layout.widths).every(width => Number.isFinite(width) && width > 0);
}

function arrange(columns: readonly DataTableColumn[], layout: ColumnLayout) {
  const order = new Map(layout.order.map((key, index) => [key, index]));
  return columns.map(column => Object.hasOwn(layout.widths, column.key)
    ? { ...column, width: layout.widths[column.key] } : column)
    .sort((a, b) => (order.get(a.key) ?? Infinity) - (order.get(b.key) ?? Infinity));
}

function visibleColumns(columns: readonly DataTableColumn[]) {
  const side = (item: DataTableColumn) => item.fixed === "right" ? 2 : item.fixed ? 0 : 1;
  return columns.filter(column => !column.hidden).sort((a, b) => side(a) - side(b));
}

function tsvField(text: string) {
  return /[\t\r\n"]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

// Match NSH's copy limit and preserve empty fields for rows outside the loaded page.
const copyRowLimit = 100_000;

export async function gridSelectionText(
  ref: Pick<DataTableRef, "selection" | "dump">, columns: readonly DataTableColumn[], offset: number, total: number,
): Promise<string | undefined> {
  const selection = await ref.selection();
  if (!selection || !total || (!selection.range && selection.row == null && selection.column == null)) return;
  const visible = visibleColumns(columns);
  const start = selection.range?.start ?? selection;
  const end = selection.range?.end ?? selection;
  const left = start.column == null ? 0 : visible.indexOf(columns[start.column]);
  const right = end.column == null ? visible.length - 1 : visible.indexOf(columns[end.column]);
  if (left < 0 || right < 0) return;
  const firstColumn = Math.min(left, right);
  const lastColumn = Math.max(left, right);
  const top = start.row ?? 0;
  const bottom = end.row ?? total - 1;
  const from = Math.min(top, bottom);
  const to = Math.min(Math.max(top, bottom) + 1, from + copyRowLimit, total);
  if (from >= to) return;
  // dump takes absolute, end-exclusive row indices and clips to the supplied data.
  const { rows } = await ref.dump(from, to);
  const firstLoaded = Math.max(offset, from);
  const quote = selection.range && (top !== bottom || left !== right);
  const empty = "\t".repeat(lastColumn - firstColumn);
  const lines: string[] = [];
  for (let index = from; index < to; index++) {
    const row = rows[index - firstLoaded];
    if (!row) {
      lines.push(empty);
      continue;
    }
    const cells = row.slice(firstColumn, lastColumn + 1);
    lines.push((quote ? cells.map(tsvField) : cells).join("\t"));
  }
  return lines.join("\n");
}

export function DataGrid<T, F = undefined>(source: DataGridProps<T, F>) {
  const options = useComponentStyles("DataGrid", source, "classes");
  const clipboard = PlatformContext()?.clipboard ?? createClipboard();
  const data = options.dataSource;
  const initial: ColumnLayout = { order: [], widths: {} };
  const layout = options.persistKey
    ? usePersistentState("maomi.grid." + options.persistKey, initial, { validate: validLayout }) : undefined;
  const sessionLayout = signal(initial);
  const gridColumns = computed(() => arrange(options.columns, layout ? layout.value() : sessionLayout()));
  function updateLayout(change: (state: ColumnLayout) => ColumnLayout) {
    if (layout) layout.update(change);
    else sessionLayout.set(change(sessionLayout()));
  }
  const rangeMode = () => !options.mode || options.mode === "range";
  const first = () => rangeMode() ? data.offset() : 0;
  const selection = signal<DataTableSelection | null>(null);
  const editor = signal<CellEditor | null>(null);
  const selected = computed(() => {
    const key = data.selectedKeys()[0];
    const previous = selection();
    if (key === undefined) return previous?.row == null ? previous : null;
    const index = data.rows().findIndex(row => data.keyOf(row) === key);
    if (index < 0) return null;
    if (previous?.row === first() + index) return previous;
    return { row: first() + index, column: previous?.column };
  });

  function editCell(target: DataTableSelection | null) {
    if (target?.row == null || target.column == null || editor()) return false;
    const column = gridColumns()[target.column];
    const row = data.rows()[target.row - first()];
    if (!column || column.hidden || row == null || !options.onEdit || !options.editable?.includes(column.key)) {
      return false;
    }
    const field = column.key;
    const key = data.keyOf(row);
    editor.set({
      title: column.title || field,
      value: String(row[field as keyof T] ?? ""),
      async save(text) {
        if (!options.onEdit || !options.editable?.includes(field)) return false;
        await options.onEdit([{ key, field, text, row }]);
        return true;
      },
    });
    return true;
  }

  async function copy(ref: DataTableRef) {
    if (clipboard.native) return ref.copy();
    const rows = data.rows();
    const offset = first();
    const columns = gridColumns();
    const text = await gridSelectionText(ref, columns, offset, rangeMode() ? data.total() : rows.length);
    if (text === undefined || rows !== data.rows() || offset !== first() || columns !== gridColumns()) return;
    await clipboard.writeText(text);
  }

  async function paste(text?: string) {
    const start = selected();
    const editable = options.editable;
    const edit = options.onEdit;
    if (start?.row == null || start.column == null || !edit || !editable) return false;
    const rows = data.rows();
    const offset = first();
    const columns = gridColumns();
    const visible = visibleColumns(columns);
    const column = visible.findIndex(item => item.key === columns[start.column!]?.key);
    if (column < 0) return false;
    let value = text;
    if (value === undefined) {
      const result = await clipboard.readText();
      if (!result.ok) return false;
      value = result.value;
    }
    if (rows !== data.rows() || start !== selected() || offset !== first() || columns !== gridColumns()) return false;
    const lines = value.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
    const edits: GridEdit<T>[] = [];
    for (const [y, line] of lines.entries()) {
      const row = rows[start.row - offset + y];
      if (row === undefined) return false;
      for (const [x, cell] of line.split("\t").entries()) {
        const field = visible[column + x]?.key;
        if (!field || !editable.includes(field)) return false;
        edits.push({ row, key: data.keyOf(row), field, text: cell });
      }
    }
    await edit(edits);
    return true;
  }

  function visibleRows(range: { start: number; end: number }) {
    options.onVisibleRowsChange?.(range);
    if (!rangeMode() || !data.total() || range.end <= range.start || data.error()) return;
    if (range.start >= first() && Math.min(range.end, data.total()) <= first() + data.rows().length) return;
    const start = Math.floor(range.start / data.pageSize) * data.pageSize;
    const limit = Math.ceil((range.end - start) / data.pageSize) * data.pageSize;
    void data.loadRange(start, limit);
  }

  function select(next: DataTableSelection | null) {
    const row = next?.row == null ? undefined : data.rows()[next.row - first()];
    selection.set(next);
    data.select(row === undefined ? [] : [data.keyOf(row)]);
    options.onSelectionChange?.(next);
  }

  function connect(ref: DataTableRef) {
    options.tableRef?.(ref);
    options.gridRef?.({ table: ref, copy: () => { void copy(ref).catch(() => {}); }, paste, edit: () => editCell(selected()),
      resetLayout: () => { if (layout) void layout.reset(); else sessionLayout.set(initial); } });
  }

  if (!data.loading() && !data.error() && !data.rows().length) void data.loadRange(0);
  return (
    <>
      <DataTable columns={gridColumns()} rows={data.rows()} loading={data.loading()}
        semanticRowKey={options.semanticRowKey}
        testID={options.testID} style={options.style} rowHeader={options.rowHeader}
        class={options.class} classList={options.classList} classes={options.classes}
        rowClasses={options.rowClasses} cellClasses={options.cellClasses}
        accessibilityLabel={options.accessibilityLabel} color={options.color} size={options.size}
        groups={options.groups} stripe={options.stripe} renderCell={options.renderCell}
        renderHeaderCell={options.renderHeaderCell} rowHeight={options.rowHeight} headerHeight={options.headerHeight}
        columnSelectable={options.columnSelectable} rowSelectable={options.rowSelectable}
        resizableColumns={options.resizableColumns} movableColumns={options.movableColumns}
        loopSelection={options.loopSelection} selectOnModifierPress={options.selectOnModifierPress}
        onContextMenu={options.onContextMenu} onRowPress={options.onRowPress} onColumnPress={options.onColumnPress}
        onActivate={options.onActivate} onDoublePress={event => {
          options.onDoublePress?.(event);
          editCell(event.target);
        }}
        onVisibleColumnsChange={options.onVisibleColumnsChange} loadMoreThreshold={options.loadMoreThreshold}
        dataStart={first()} rowCount={rangeMode() ? data.total() : data.rows().length}
        onVisibleRowsChange={visibleRows} tableRef={connect}
        cellSelectable={options.cellSelectable ?? true} cellRangeSelectable={options.cellRangeSelectable ?? true}
        selection={selected()} onSelectionChange={select}
        sortKey={data.sort()[0]?.key} sortDirection={data.sort()[0]?.direction}
        onSortChange={(key, direction) => { void data.setSort(direction ? [{ key, direction }] : []); }}
        hasMore={options.mode === "append" && data.hasMore()} onLoadMore={() => { void data.loadMore(); }}
        onColumnResize={event => {
          updateLayout(state => ({ ...state, widths: { ...state.widths, [event.key]: event.width } }));
          options.onColumnResize?.(event);
        }}
        onColumnMove={event => {
          updateLayout(state => ({ ...state, order: event.order }));
          options.onColumnMove?.(event);
        }}
        empty={data.error() && options.renderError ? options.renderError(data.error(), data.retry) : options.empty}
      />
      <If when={!!editor()}><EditDialog editor={editor()!} close={() => editor.set(null)} /></If>
    </>
  );
}
