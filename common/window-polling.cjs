"use strict";

const fs = require("node:fs");
const ACTIVE_MS = 1500;
const STEADY_MS = 5000;
const BACKGROUND_MS = 5000;
const HIDDEN_PROBE_MS = 15000;
const CLOSED_MS = 30000;

// The profile directory survives replacement of DevToolsActivePort. Watch it
// only while disconnected, and keep a timer in case a notification is lost.
function createWindowPolling({
  profileDir,
  poll,
  watch = fs.watch,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let timer,
    watcher,
    running = false,
    pending = false,
    stopped = false,
    retryMs = ACTIVE_MS;

  function schedule(delay) {
    clearTimer(timer);
    timer = setTimer(run, delay);
  }
  function wake() {
    if (stopped) return;
    retryMs = ACTIVE_MS;
    if (running) pending = true;
    else schedule(0);
  }
  function unwatch() {
    watcher?.close();
    watcher = undefined;
  }
  function watchStartup() {
    if (watcher) return;
    try {
      watcher = watch(profileDir, { persistent: false }, (_event, file) => {
        if (!file || file === "DevToolsActivePort" || file === "SingletonLock")
          wake();
      });
      watcher.on("error", () => {
        unwatch();
        wake();
      });
    } catch {
      // A first launch can precede creation of the profile directory.
      unwatch();
    }
  }
  async function run() {
    if (stopped || running) return;
    running = true;
    let mode;
    try {
      mode = await poll();
    } finally {
      running = false;
      if (!stopped) {
        let delay = ACTIVE_MS;
        if (mode === "closed") {
          watchStartup();
          if (watcher) {
            delay = retryMs;
            retryMs = Math.min(CLOSED_MS, retryMs * 2);
          }
        } else {
          unwatch();
          retryMs = ACTIVE_MS;
          if (mode === "background") delay = BACKGROUND_MS;
          else if (mode === "steady") delay = STEADY_MS;
        }
        schedule(pending ? 0 : delay);
        pending = false;
      }
    }
  }

  return {
    start: run,
    wake,
    stop() {
      stopped = true;
      clearTimer(timer);
      unwatch();
    },
  };
}
module.exports = { createWindowPolling, HIDDEN_PROBE_MS };
