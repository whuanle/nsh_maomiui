import { cleanup, effect, keymap, signal, type JSX, type ViewStyle } from "nsh";
import { View } from "maomi-ui";

type Popup = { close: () => void; render: () => JSX.Element; voice?: boolean };

// Render at the conversation root. AppKit can hit-test the native slider and the scrollable
// menu here even where they cover the text area, outside the footer's own bounds.
export function createPopupLayer() {
  const current = signal<Popup>();
  const dismiss = () => current()?.close();
  effect(() => {
    if (current()) cleanup(keymap.bind({ escape: dismiss }, { when: "always" }));
  });
  function mount(entry: Popup) {
    current.update(previous => {
      if (previous && previous !== entry) previous.close();
      return entry;
    });
    cleanup(() => current.update(previous => previous === entry ? undefined : previous));
  }
  return { current, mount, dismiss };
}
export type PopupLayer = ReturnType<typeof createPopupLayer>;

export function ComposerPopup(p: {
  layer: PopupLayer; close: () => void; id: string; label: string; style: ViewStyle; children: JSX.Element; voice?: boolean;
}) {
  p.layer.mount({ close: p.close, voice: p.voice, render: () => (
    <View role="region" testID={p.id} accessibilityLabel={p.label} style={p.style}
      onTouchStart={e => e.stopPropagation()}>
      {p.children}
    </View>
  ) });
  return null;
}

export function PopupHost(p: { layer: PopupLayer; inset: number; bottom: number; microphone: boolean }) {
  const entry = p.layer.current;
  return (
    <>
      {entry() ? <View style={{ position: "absolute", zIndex: 10, bottom: p.bottom,
        right: p.inset + (p.microphone && !entry()?.voice ? 32 : 0) }}>
        {entry()?.render()}
      </View> : null}
    </>
  );
}
