# Maomi UI documentation plan

[中文](README.md) · [Guides and 13 example apps](guides.md) · [Inventory of 297 components](components.md)

**Keep the home page, navigation, templates and existing URLs. First make installation reliable and fix the paths from Gallery. Then document the new controls in the context of real tasks.** Use the order workbench to teach app architecture, small examples to explain individual controls and Studio apps to show how controls work together.

This plan is for maintainers. The content directories remain `zh/nsh__maomiui` and `en/nsh__maomiui`. The counts below are per language and come from those directories, the preview site, the [package manifests](../../nsh.lock) and the [Gallery inventory](../gallery-coverage.md).

## How readers find an answer

| Goal | Reading path | What the reader can do |
| --- | --- | --- |
| Open a first window | Quick start → Button → Your first multi-page app | Install core, click the counter twice and connect an order list and detail view to the same service |
| Extend an existing project | Extension packages → Component → Example | Find the install command, import and host feature together. Readers who only need Markdown can go straight to TextView |
| Change the look of a group of controls | Component styles → Design kits → Theme Studio | Start with one button, scope a glass dialog, export a patch and import it into a second project |
| Build a desktop app | Framework → Windows and system → Studio example | Choose a lifetime for windows and services, then handle permissions, failure and cleanup |
| Pick a chart or check its API | Component overview or chart guide → Component → Live monitoring | Choose TimeSeriesPlot for a time range and link that selection to a detail view |

Preserve the three hero actions, eight guide shortcuts, performance cards and component thumbnails. Keep the names and order of the five navigation destinations and eight component categories. Append pages within the relevant groups, preserving their first articles. Use `extensions.md` for package selection, `overview.md` for component lookup and `studio-apps.md` for complete apps. Cross-link them and maintain a single installation table. The largest proposed category has 54 entries. Use the existing filter and task-based selection tables to shorten the search.

## Problems to address first

1. **Conflicting installation advice.** Ten articles in each language cite old versions. Four more need entry point or import corrections, namely `starter`, `architecture`, `ai-protocols` and `ai-tools`. The preview build translates a legacy TextView import. Readers who copy the visible snippet get the old path. Fix and test the displayed source directly.
2. **Missing Gallery targets.** Generate URLs from [galleryDocs.ts](../../src/workbench/pages/galleryDocs.ts). The preview server returned 404 for both languages on 61 components, or 122 URLs. The one other core component without a reference page, `DataGrid`, already links to the `data-grid` tutorial. Keep that tutorial and move detailed props, edit events and ref methods to `DataGrid.md`.
3. **Broad destinations.** All 52 chart components link to `Plot`. For 19 design components, Chinese links open the repository and English links open general guides. Web views, terminals and shaders share the extensions article. Point individual links at the relevant component as each page becomes available. Keep the overview guides.
4. **Reusable examples.** Each locale has 121 pages, including home, overview, 41 guides and 78 component references. There are 479 shared example IDs across 93 pages. Of the 219 missing reference pages, 43 have named imports in other articles. Use Gallery and standalone projects to source the other 176. A named import is a lead for an example, and the behavior still needs review.

## Nine packages and 27 public entry points

Write for NSH 0.11.1 or later and the manifest version `0.1.0-preview.6`. Use the present tense and show crates.io commands directly. In a TSX application, use `nsh add maomi-ui@=0.1.0-preview.6` and install the extensions you need. Use subpaths in imports. Cover `Cargo.toml` in the Rust interop article for native modules.

| Package | Subpaths in addition to the root | Existing | Add | Focus |
| --- | --- | ---: | ---: | --- |
| `maomi-ui` | `/app`, `/runtime`, `/platform`, `/experimental`, `/emoji` | 73 | 62 | Layout, app scopes, windows, emoji and experimental controls |
| `maomi-ui-designs` | `/desktop`, `/glass`, `/fade`, `/aurora`, `/paper` | 0 | 79 | Kits, scoped styles, desktop interactions, loading, glass and motion |
| `maomi-ui-editor` | `/rich`, `/view` | 3 | 2 | Add RichEditor and EditorToolbar. Connect reading, editing and review |
| `maomi-ui-chat` | `/ai`, `/runtime`, `/protocols`, `/storage` | 0 | 13 | Preserve the five workflow articles and add individual component APIs |
| `maomi-ui-plot` | — | 1 | 51 | Chart selection, marks, statistics, networks, time series and editing |
| `maomi-ui-video` | — | 1 | 2 | Add VideoTimeline and Danmaku alongside Video |
| `maomi-ui-shader` | — | 0 | 5 | Distinguish component effects from whole-window transitions and show Canvas fallback |
| `maomi-ui-webview` | `/browser`, `/bridge` | 0 | 4 | Documents, tabs, address bar, viewport and host communication |
| `maomi-ui-terminal` | — | 0 | 1 | Separate read-only logs and local PTY sessions |
| **Total** | **9 roots and 18 subpaths** | **78** | **219** | **297 component pages** |

Keep the order example in `architecture.md`. Explain the six core entry points before introducing the five internal directories `foundation / runtime / platform / ui / shell`. Consolidate old-to-new mappings in `migration.md`. The legacy reader maps to `maomi-ui-editor/view`, emoji to `maomi-ui/emoji` and the headless chat engine to `maomi-ui-chat/ai`. Retain the order, form, routing and theming guides.

## Work sequence

| Stage | New components | New guides | Acceptance target |
| --- | ---: | ---: | --- |
| P0 Correct installation and imports | 0 | 0 | Revise 14 page pairs. Test the counter, reader and offline chat in isolated apps. Confine obsolete package names to the migration table |
| P1 Complete core and Gallery links | 62 | 5 | Start with `EmojiPicker`, `Grid`, `DataGrid`, `MotionView` and `WindowHost`. Cover all 61 missing destinations plus DataGrid and check the 13 app links |
| P2 Designs, editing and chat | 94 | 7 | Apply a local kit to an existing Button. Demonstrate undo in the editor and chat panel. Route design links to both language editions |
| P3 Charts, media and host extensions | 63 | 6 | Link all 52 chart components and their examples. Verify host differences and fallbacks for video, shaders, terminals and web content |
| **Total** | **219** | **18** | **358 pages per locale** including 121 existing pages and 237 additions |

Work in small feature groups and add each set to both `map.json` files when complete. P1 covers the example app index, Gallery, host features, floating windows and grid semantics. See the [guide index](guides.md) for all stages, sources and expected outcomes. The [component inventory](components.md) lists files, imports, categories, prior examples, current destinations and source code. The [interactive documentation specification](../28-interactive-docs-spec.md) calls for a stable page per public component. Show a child such as `CarouselItem` inside its smallest working parent and link to `Carousel` for composition.

## Reuse the current templates

- **Component pages** follow Button. Keep `nsh-import`, usage guidance, `nsh-example`, interaction steps, copyable TSX, props and events. Group complex examples by task as in FileUpload. Follow Editor for setup and Video for platform notes. Extract the necessary state and handlers and omit the Gallery shell.
- **App guides** follow the order workflow. Start with the launch command, action and expected result. Then explain ownership, failure and cleanup. Keep adjacent TSX and Rust tabs for native examples. Keep benchmark logs, engineering decisions and build reports in the repository.
- **Platform features** need genuine interactive examples. Describe what runs in a browser. Include native screenshots, commands and verification steps for windows, PTYs and web hosts. If a component requires a native host, support that case explicitly in the preview build and verify its thumbnail. Avoid unrelated placeholder controls.
- **Names and anchors** keep `Grid.md` for layout and use `Grid as PlotGrid` for the chart grid. Reserve `MotionView.md` for core and use `MotionView as DesignMotionView` for the designs package. The current `motion.md` owns the example ID `MotionView`. Move that example once, keep the old anchor and a link in the guide, update both locale scopes and preserve `MotionView.html`.
- **Components and services** have distinct destinations. Put `ThemeStudio` in `theme-studio.md` and use `system-dialog.md` for `systemDialog`. Cover protocols, storage and bridge APIs in guides. Count each public component once, excluding apps, services and example variants.

## Acceptance checks for each batch

1. Compare [package boundaries](../adr/009-package-boundaries.md), package manifests, the [Gallery catalog](../../src/workbench/pages/showcaseCatalog.ts) and public types. Check commands, host features, defaults, event arguments and platform constraints. Run `nsh check` in a project containing only the required dependencies.
2. Match filenames, groups, order, IDs, exported functions, APIs, defaults and interactions in both locales. Add `?lang=en` to English iframe URLs. Review prose, titles, screenshots, alt text, tables and non-preview snippets manually. Fourteen screenshots on the English desktop page currently use the Chinese image directory.
3. The [build script](../../scripts/build-maomi-docs.mjs) expects `docs/zh`, `docs/en`, `docs/tools`, `public` and TypeScript under the site root. The mounted `/Volumes/maomi-docs` is already the content directory. Use the actual site root or map this level in a staging directory. Run `--extract`, translate missing strings, run `--sync-en`, build and run `--check` as needed. Use `--locales` for dictionary-only changes. Check headers with `tools/maomi-ui-header.mjs --check` and keep generated styles intact.
4. Verify language switching, filters, search, thumbnails, `llm.txt`, preview reset, standalone links, copy actions, narrow layouts and both themes. Check [Gallery URLs](../../src/workbench/pages/galleryDocs.ts) and anchors. Update the [chart link tests](../../tests/gallery-plots.test.tsx) when introducing individual chart targets. Add links only when the corresponding pages and assets are ready.
