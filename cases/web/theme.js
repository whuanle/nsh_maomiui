export function createHost(player) {
  // Standalone and cross-origin previews follow the browser's theme.
  const container = window.frameElement;
  if (container) {
    const sync = () => {
      const scheme = getComputedStyle(container).colorScheme;
      if (scheme === "dark" || scheme === "light") player.setDark(scheme === "dark");
    };
    const observer = new MutationObserver(sync);
    observer.observe(container.ownerDocument.documentElement, { attributes: true, attributeFilter: ["style"] });
    sync();
    window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
  }
  return { call(name) { throw new Error("Unknown host function: " + name); } };
}
