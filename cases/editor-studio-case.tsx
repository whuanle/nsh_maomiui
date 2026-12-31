import { cleanup, mount } from "nsh";
import { Application } from "nsh/desktop";
import { Window } from "maomi-ui/platform";
import { EditorStudio } from "./editor-studio";

mount(() => {
  let canClose: () => Promise<boolean>;
  async function close() {
    if (await canClose()) Application.quit();
    else Application.cancelQuitRequest();
  }
  cleanup(Application.on("quitRequest", close));
  return (
    <Window id="main" title="Maomi Editor" closeOnPress={false} onClosePress={close}
      defaultSize={{ width: 980, height: 700 }} minSize={{ width: 500, height: 550 }}>
      <EditorStudio onGuard={guard => { canClose = guard; }} />
    </Window>
  );
});
