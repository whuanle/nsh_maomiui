import { test, expect } from "nsh/test";
import { showcaseIndex, galleryPath } from "../src/workbench/pages/showcaseCatalog";
import * as api0 from "maomi-ui";
import * as api1 from "maomi-ui/app";
import * as api2 from "maomi-ui/runtime";
import * as api3 from "maomi-ui/platform";
import * as api4 from "maomi-ui/experimental";
import * as api5 from "maomi-ui/emoji";
import * as api6 from "maomi-ui-chat";
import * as api7 from "maomi-ui-chat/runtime";
import * as api8 from "maomi-ui-chat/ai";
import * as api9 from "maomi-ui-chat/protocols";
import * as api10 from "maomi-ui-chat/storage";
import * as api11 from "maomi-ui-designs";
import * as api12 from "maomi-ui-designs/aurora";
import * as api13 from "maomi-ui-designs/paper";
import * as api14 from "maomi-ui-designs/glass";
import * as api15 from "maomi-ui-designs/desktop";
import * as api16 from "maomi-ui-designs/fade";
import * as api17 from "maomi-ui-editor";
import * as api18 from "maomi-ui-editor/rich";
import * as api19 from "maomi-ui-editor/view";
import * as api20 from "maomi-ui-plot";
import * as api21 from "maomi-ui-shader";
import * as api22 from "maomi-ui-terminal";
import * as api23 from "maomi-ui-video";
import * as api24 from "maomi-ui-webview";
import * as api25 from "maomi-ui-webview/browser";
import * as bridge from "maomi-ui-webview/bridge";

const entries: Record<string, object> = {
  "maomi-ui": api0,
  "maomi-ui/app": api1,
  "maomi-ui/runtime": api2,
  "maomi-ui/platform": api3,
  "maomi-ui/experimental": api4,
  "maomi-ui/emoji": api5,
  "maomi-ui-chat": api6,
  "maomi-ui-chat/runtime": api7,
  "maomi-ui-chat/ai": api8,
  "maomi-ui-chat/protocols": api9,
  "maomi-ui-chat/storage": api10,
  "maomi-ui-designs": api11,
  "maomi-ui-designs/aurora": api12,
  "maomi-ui-designs/paper": api13,
  "maomi-ui-designs/glass": api14,
  "maomi-ui-designs/desktop": api15,
  "maomi-ui-designs/fade": api16,
  "maomi-ui-editor": api17,
  "maomi-ui-editor/rich": api18,
  "maomi-ui-editor/view": api19,
  "maomi-ui-plot": api20,
  "maomi-ui-shader": api21,
  "maomi-ui-terminal": api22,
  "maomi-ui-video": api23,
  "maomi-ui-webview": api24,
  "maomi-ui-webview/browser": api25,
  "maomi-ui-webview/bridge": bridge,
};

// These are constructors for models, plugins or errors, never JSX.
const models = new Set(["RichEditorPlugin", "RichEditorSession", "RichExtension", "RichSchema", "StarterKit", "TableKit",
  "UnsupportedWindowError", "WebMessageError", "AgentError", "EditorFileError"]);
const aliases: Record<string, string> = { "maomi-ui.MotionView": "CoreMotionView", "maomi-ui-plot.Grid": "PlotGrid" };

test("all public JSX exports resolve to a live Gallery family and the correct import path", () => {
  const covered = new Set<string>();
  const gaps: string[] = [];
  for (const [path, api] of Object.entries(entries)) {
    for (const [name, value] of Object.entries(api)) {
      if (!/^[A-Z]/.test(name) || typeof value !== "function" || name.endsWith("Context") || models.has(name)) continue;
      const label = aliases[path + "." + name] ?? name;
      const entry = showcaseIndex.find(item => item.name === label);
      const source = entry && galleryPath(entry.group, label);
      // maomi-ui/app re-exports the same functions as the root and platform entries.
      if (!entry || !source || (source !== path && (path !== "maomi-ui/app" ||
        (entries[source] as Record<string, unknown>)[name] !== value))) gaps.push(path + "." + name);
      else covered.add(label);
    }
  }
  expect(gaps).toEqual([]);
  expect(showcaseIndex.filter(item => !covered.has(item.name)).map(item => item.name)).toEqual([]);
});
