import { TextView as BaseTextView, type TextViewDocument, type TextViewProps as BaseTextViewProps } from "nsh/base";

export type { TextViewDocument, TextViewLinkPressEvent, TextViewRef, TextViewSelectionEvent } from "nsh/base";

export type TextViewProps = Omit<BaseTextViewProps, "links" | "markdown" | "html" | "document"> & (
  | { markdown: string; html?: never; document?: never }
  | { html: string; markdown?: never; document?: never }
  | { document: TextViewDocument; markdown?: never; html?: never }
);

/** Link presses are reported to the caller. The view never launches an external app. */
export function TextView(props: TextViewProps) {
  return <BaseTextView {...props} links="report" selectable={props.selectable ?? true} />;
}
