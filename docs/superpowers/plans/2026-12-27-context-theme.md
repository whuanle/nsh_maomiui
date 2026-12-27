# Scoped context and component styles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Share application data across modules, pages and desktop windows and let consumers import per-component styles at each scope.

**Architecture:** Use NSH's owner tree for inherited bindings. A captured scope carries live data, router, translations and style layers into detached content. Keep window state and feedback queues local. Merge classes at component entry before native state and slot handling.

**Tech Stack:** NSH, TSX, native Tailwind classes, nsh/test.

---

### Task 1. Context boundaries

- [x] In `tests/context-theme.fixture.tsx` and `tests/context-theme.test.tsx`, exercise a shared signal, a page override, navigation and a sibling window. Run `nsh test tests/context-theme.test.tsx` to reproduce missing exports.
- [x] Add `createContext`, `useContext`, `captureContext` and `ContextBridge` in `src/framework/scope.ts`. Bind `i18n.ts`, `router.tsx`, `theme.ts` and `context.ts` to the same scope. Use `useWindowInfo()` inside `window-adapter.tsx` and `custom-window.tsx` so display metrics belong to the receiving window.

### Task 2. Style layers

- [x] Test `{ Button: { class: "h-10", labelClass: "font-bold" } }` plus nested and instance overrides, hover and draft preservation.
- [x] Add `src/framework/component-styles.ts` and extend `ThemeProvider` with `components`. Only the application theme controls native appearance. Wire component entry points, slots, queued feedback and optional adapters to the resolver.
- [x] Expose the APIs in `src/framework/index.ts` and include their sources in `scripts/verify-package.ps1`. Exercise an imported style file in the consumer.

### Task 3. Verification

- [x] Document scoped and detached usage in `docs/04-ui-system.md`. Check `nsh check`, `nsh test`, focused Windows and Web runs and packaged consumers. Verify page dismissal restores inherited styles and window-local feedback.
