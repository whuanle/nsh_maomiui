// Only the source launcher and build tools need project paths and dependencies.
import type { DemoId } from "./catalog";

export const projects = {
  plot: { entry: "apps/plot-studio", module: "maomi-ui-plot" },
  video: { entry: "apps/video-studio", module: "maomi-ui-video" },
  chat: { entry: "apps/chat-studio", module: "maomi-ui-chat" },
  editor: { entry: "apps/editor-studio", module: "maomi-ui-editor" },
  webview: { entry: "apps/webview-studio", module: "maomi-ui-webview/browser" },
  terminal: { entry: "apps/terminal-studio", module: "maomi-ui-terminal" },
  desktop: { entry: "apps/desktop-studio", module: "maomi-ui-designs/desktop" },
  glass: { entry: "apps/glass-studio", module: "maomi-ui-designs/glass" },
  shader: { entry: "apps/shader-studio", module: "maomi-ui-shader" },
  theme: { entry: "apps/theme-studio", module: "maomi-ui" },
  floating: { entry: "examples/floating", module: "maomi-ui/platform" },
  gallery: { entry: "Gallery.tsx", module: "maomi-ui" },
  workbench: { entry: "App.tsx", module: "maomi-ui" },
} as const satisfies Record<DemoId, { entry: string; module: string }>;
