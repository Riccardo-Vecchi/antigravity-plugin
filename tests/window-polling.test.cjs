"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { createWindowPolling } = require("../common/window-polling.cjs");
const { Client } = require("../common/daemon.cjs");

function fixture(poll, available = true) {
  let timer, notify, watcher;
  const polling = createWindowPolling({
    profileDir: "profile",
    poll,
    watch(dir, options, callback) {
      assert.equal(dir, "profile");
      if (!available) throw Error("missing profile");
      notify = callback;
      watcher = new EventEmitter();
      watcher.close = () => {
        watcher = null;
      };
      return watcher;
    },
    setTimer(fn, delay) {
      assert.equal(timer, undefined);
      timer = { fn, delay };
      return timer;
    },
    clearTimer(id) {
      if (id === timer) timer = undefined;
    },
  });
  return {
    polling,
    delay: () => timer?.delay,
    tick: () => timer.fn(),
    change: (name) => notify("rename", name),
    watcher: () => watcher,
  };
}

test("closed app uses bounded backoff and wakes on launch, then releases the watcher", async () => {
  let mode = "closed";
  const f = fixture(() => mode);
  await f.polling.start();
  for (const ms of [1500, 3000, 6000, 12000, 24000, 30000, 30000]) {
    assert.equal(f.delay(), ms);
    await f.tick();
  }
  f.change("Preferences");
  assert.equal(f.delay(), 30000);
  f.change("DevToolsActivePort");
  assert.equal(f.delay(), 0);
  await f.tick();
  assert.equal(f.delay(), 1500);
  f.change("SingletonLock");
  assert.equal(f.delay(), 0);
  mode = "background";
  await f.tick();
  assert.equal(f.watcher(), null);
  assert.equal(f.delay(), 5000);
  mode = "steady";
  await f.tick();
  assert.equal(f.delay(), 5000);
  mode = "active";
  f.polling.wake();
  assert.equal(f.delay(), 0);
  await f.tick();
  assert.equal(f.delay(), 1500);
  f.polling.stop();
  assert.equal(f.delay(), undefined);
});

test("watcher failure keeps fast discovery, with no dangling resources", async () => {
  const f = fixture(() => "closed", false);
  await f.polling.start();
  for (let n = 0; n < 8; n++) await f.tick();
  assert.equal(f.delay(), 1500);
  f.polling.stop();
  const g = fixture(() => "closed");
  await g.polling.start();
  g.watcher().emit("error", Error("unavailable"));
  assert.equal(g.delay(), 0);
  assert.equal(g.watcher(), null);
  await g.tick();
  g.polling.stop();
  assert.equal(g.watcher(), null);
});

test("wakeups coalesce during a poll and shutdown cancels a pending wake", async () => {
  let count = 0;
  let resolve;
  const f = fixture(() => {
    count++;
    return new Promise((done) => {
      resolve = done;
    });
  });
  const first = f.polling.start();
  f.polling.wake();
  f.polling.wake();
  assert.equal(count, 1);
  resolve("closed");
  await first;
  assert.equal(f.delay(), 0);
  const next = f.tick();
  f.polling.wake();
  f.polling.stop();
  resolve("active");
  await next;
  assert.equal(f.delay(), undefined);
  assert.equal(count, 2);
});

test("one hidden window never throttles another or blocks an explicit repair", async () => {
  const hidden = new Client({}, "background"),
    visible = new Client({}, "visible");
  let hiddenCalls = 0,
    visibleCalls = 0;
  hidden.ensure = async () => hiddenCalls++;
  visible.ensure = async () => visibleCalls++;
  hidden.hidden = true;
  hidden.nextProbe = performance.now() + 15000;
  for (let i = 0; i < 9; i++) {
    await hidden.checkIfDue();
    await visible.checkIfDue();
  }
  assert.equal(hiddenCalls, 0);
  assert.equal(visibleCalls, 9);
  await hidden.ensure();
  assert.equal(hiddenCalls, 1);
  hidden.nextProbe = 0;
  await hidden.checkIfDue();
  assert.equal(hiddenCalls, 2);
});

test(
  "a real port file replacement wakes a sleeping service",
  { timeout: 5000 },
  async (t) => {
    const fs = require("node:fs/promises"),
      os = require("node:os"),
      path = require("node:path");
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "agpa-wake-"));
    const file = path.join(dir, "DevToolsActivePort");
    await fs.writeFile(file, "10001");
    const { promise, resolve } = Promise.withResolvers();
    let launched = false;
    const polling = createWindowPolling({
      profileDir: dir,
      poll: () => {
        if (launched) resolve();
        return launched ? "active" : "closed";
      },
      // Only an event can wake the service within this test's timeout.
      setTimer: (fn, delay) => setTimeout(fn, delay ? 60000 : 0),
    });
    t.after(async () => {
      polling.stop();
      await fs.rm(dir, { recursive: true, force: true });
    });
    await polling.start();
    await fs.writeFile(file + ".new", "10002");
    launched = true;
    await fs.rename(file + ".new", file);
    await promise;
  },
);
