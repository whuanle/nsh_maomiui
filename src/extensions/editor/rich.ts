import { withComponentStyles } from "maomi-ui";
import { RichEditor as NativeRichEditor } from "nsh/base";

export { createRichEditor, RichEditorPlugin, RichEditorSession, RichExtension, RichSchema, StarterKit, TableKit } from "nsh/base";

export const RichEditor = withComponentStyles("RichEditor", NativeRichEditor, "classes");
export type {
  RichEditorProps, RichEditorRef, RichEditorOptions, RichEditorChange, RichEditorSelection,
  RichEditorStateJSON, RichNodeJSON, RichSchemaSpec, RichPluginSpec,
} from "nsh/base";
