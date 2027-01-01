import { cleanup, mount } from "nsh";
import { Application } from "nsh/desktop";
import { Window } from "maomi-ui/platform";
import { Workspace } from "./Workspace";

mount(() => {
  let guard: () => Promise<boolean>;
  let quitting = false;
  async function quit() {
    if (quitting) return;
    quitting = true;
    if (await guard()) Application.quit();
    else { quitting = false; Application.cancelQuitRequest(); }
  }
  cleanup(Application.on("quitRequest", quit));
  return <Window id="main" title="Maomi Editor" restoreBounds closeOnPress={false} onClosePress={quit}
    defaultSize={{ width: 1180, height: 820 }} minSize={{ width: 500, height: 560 }}>
    <Workspace onGuard={check => { guard = check; }} />
  </Window>;
});
