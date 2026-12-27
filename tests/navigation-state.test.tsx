import { expect, open, test } from "nsh/test";
import { createPersistentState, type StateStorage } from "../src/framework/shell/persistence";
import { createRouter, nestRoutes } from "../src/framework/router";
import { linkPath } from "../src/framework/router-host";

const routes = { home: "/", ...nestRoutes("/orders", { orders: "/", order: "/:id" }) };

test("a late asynchronous guard cannot replace a more recent navigation", async () => {
  let resolve!: (allowed: boolean) => void;
  let reason = "";
  const router = createRouter({ routes, initial: "/", beforeEach: ({ to }) => {
    if (to.params.id === "1") return new Promise<boolean>(done => { resolve = done; });
    if (to.params.id === "2") return Promise.reject("blocked");
    if (to.params.id === "5") throw new Error("unavailable");
    return Promise.resolve(to.params.id !== "3");
  }, onError: error => { reason = String(error); } });
  const first = router.navigate("/orders/1");
  expect(router.pending()).toBe(true);
  expect(await router.navigate("/orders/4")).toBe(true);
  resolve(true);
  expect(await first).toBe(false);
  expect(router.pending()).toBe(false);
  expect(await router.navigate("/orders/2")).toBe(false);
  expect(reason).toBe("blocked");
  expect(router.push("/orders/5")).toBe(false);
  expect(reason).toBe("Error: unavailable");
  expect(await router.navigate("/orders/3")).toBe(false);
  expect(router.current().params.id).toBe("4");
  expect(await router.go(-1)).toBe(true);
  expect(router.current().name).toBe("home");
  expect(await router.go(1)).toBe(true);
  expect(router.current().params.id).toBe("4");
});

test("snapshots validate every entry before restoring history and applying guards", async () => {
  const router = createRouter({ routes, initial: "/", beforeEach: ({ to }) => to.params.id !== "private" });
  router.push("/orders");
  router.push("/orders/1");
  router.back();
  const saved = router.snapshot();
  expect(await router.restore({ entries: ["/", "/missing"], index: 0 })).toBe(false);
  expect(await router.restore({ entries: ["/orders/private"], index: 0 })).toBe(false);
  expect(await router.restore({ entries: ["/"], index: 1 })).toBe(false);
  expect(router.snapshot()).toEqual(saved);
  router.push("/orders/2");
  expect(await router.restore(saved)).toBe(true);
  expect(router.current().name).toBe("orders");
  expect(router.forward()).toBe(true);
  expect(router.current().params.id).toBe("1");
  expect(await router.go(-2)).toBe(true);
  expect(router.current().name).toBe("home");
});

test("deep links use only allow-listed schemes and resolve as internal routes", () => {
  const path = (url: string) => linkPath(url, ["maomi"]);
  expect(path("maomi://orders/42?tab=ship")).toBe("/orders/42?tab=ship");
  expect(path("MAOMI:///orders/42")).toBe("/orders/42");
  expect(path("https://orders/42")).toBe(null);
  expect(path("maomi://user@orders/42")).toBe(null);
  expect(path("maomi://orders/42#other")).toBe(null);
});

test("same-key persistent states migrate, sync committed fields and retry failed writes", async () => {
  let raw: string | null = JSON.stringify({ version: 1, value: "North" });
  let fail = false;
  const storage: StateStorage = {
    getItem: async () => raw,
    setItem: async (_, value) => {
      if (fail) throw new Error("quota");
      raw = value;
    },
    removeItem: async () => { raw = null; },
  };
  const create = () => createPersistentState("prefs", { store: "Home", draft: "" }, {
    version: 2, storage, debounce: 10000,
    migrate: saved => ({ store: String(saved), draft: "" }),
    select: value => value.store,
    merge: (saved, current) => ({ ...current, store: String(saved) }),
  });
  const a = create();
  await a.loaded;
  expect(a.value().store).toBe("North");
  expect(await a.flush()).toBe(true);
  const b = create();
  await b.loaded;
  fail = true;
  a.set({ store: "West", draft: "unsaved" });
  expect(await a.flush()).toBe(false);
  expect(a.dirty()).toBe(true);
  expect(b.value().store).toBe("North");
  fail = false;
  expect(await a.flush()).toBe(true);
  expect(b.value()).toEqual({ store: "West", draft: "" });
  expect(a.error()).toBe(null);
  expect(await b.reset()).toBe(true);
  expect(a.value().store).toBe("Home");
  raw = "{";
  expect(await a.reload()).toBe(false);
  expect(a.value().store).toBe("Home");
  await a.dispose();
  await b.dispose();
});

test("editing during hydration wins and writes with unequal latency are serialized", async () => {
  const writes: string[] = [];
  let read!: (raw: string) => void;
  const storage: StateStorage = {
    getItem: () => new Promise(done => { read = done; }),
    setItem: async (_, raw) => {
      if (!writes.length) await new Promise<void>(resolve => setTimeout(resolve, 10));
      writes.push(JSON.parse(raw).value);
    },
    removeItem: async () => {},
  };
  const a = createPersistentState("draft", "", { storage });
  await Promise.resolve();
  a.set("first");
  read(JSON.stringify({ version: 1, value: "old" }));
  await a.loaded;
  expect(a.value()).toBe("first");
  const first = a.flush();
  a.set("second");
  await Promise.all([first, a.flush()]);
  expect(writes).toEqual(["first", "second"]);
  await a.dispose();
});

test("keepAlive preserves the draft and layout, then evicts by LRU, route name or expiration", async () => {
  const app = await open("./navigation-state.fixture.tsx", { width: 850, height: 900 });
  await app.waitFor("Ready");
  await app.type("id:draft-list", "hello");
  await app.press("First");
  await app.waitFor("/order/1 · 1 · removed 0");
  await app.press("Back");
  await app.waitFor("/ · list · removed 0");
  expect(app.value("id:draft-list")).toBe("hello");
  await app.press("First");
  await app.press("Second");
  await app.waitFor("/order/2 · 2 · removed 1");
  await app.press("List");
  await app.waitFor("/ · list · removed 2");
  expect(app.value("id:draft-list")).toBe("");
  await app.press("First");
  await app.press("Clear");
  await app.waitFor("/order/1 · 1 · removed 4");
  await app.press("Second");
  await app.press("Expire");
  await app.waitFor("/order/2 · 2 · removed 5");
  expect(app.shows("Layout 1 · order")).toBe(true);
});

test("address changes retain forward history and restore it in a new owner", async () => {
  const app = await open("./navigation-state.fixture.tsx", { width: 800, height: 900 });
  await app.waitFor("Ready");
  await app.press("First");
  await app.press("Second");
  await app.waitFor("Draft 2");
  if (app.shows("web")) await app.back();
  else await app.press("Back");
  await app.waitFor("Layout 1 · order");
  await app.waitUntil(() => {
    const raw = app.storage()["sample-history"];
    return !!raw && JSON.parse(raw).value.index === 1 && JSON.parse(raw).value.entries.length === 3;
  });
  const storage = app.storage();
  if (app.shows("web")) await app.forward();
  else await app.press("Forward");
  await app.waitFor("/order/2 · 2 · removed 1");
  const reopened = await open("./navigation-state.fixture.tsx", { width: 800, height: 900, storage });
  await reopened.waitFor("Ready");
  await reopened.waitFor("Draft 1");
  await reopened.press("Forward");
  await reopened.waitFor("Draft 2");
});
