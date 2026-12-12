"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { Client } = require("../common/daemon.cjs");
const { rendererProbe } = require("../common/renderer-state.cjs");

const origin = "https://127.0.0.1:8888";
const httpOrigin = "http://127.0.0.1:8888";
function probe(url, child = false, guest = null) {
  const scope = {
    location: { origin: url },
    electronNative: { executeJavaScriptInIsolatedWorld() {} },
  };
  scope.top = child ? {} : scope;
  if (guest)
    scope.document = {
      querySelector: (s) => (s.endsWith("webview") ? guest : null),
      getElementById: () => null,
    };
  return vm.runInNewContext(rendererProbe, scope);
}

test("the 2.40 local HTTP renderer and earlier HTTPS renderer both report their exact origin", () => {
  for (const url of [httpOrigin, origin])
    assert.equal(probe(url, false, {}).origin, url);
});

test("renderer probe rejects guest and child documents before reading UI hooks", () => {
  for (const url of [
    "https://gemini.google.com",
    "http://127.0.0.1",
    "http://localhost:8888",
    "http://127.0.0.1.example.org:8888",
    "http://user@127.0.0.1:8888",
    "ws://127.0.0.1:8888",
    "https://127.0.0.1.example.org:8888",
  ])
    assert.equal(probe(url), null);
  assert.equal(probe(origin, true), null);
  assert.equal(probe(httpOrigin, true), null);
  const localTab = { location: { origin: httpOrigin } };
  localTab.top = localTab;
  assert.equal(vm.runInNewContext(rendererProbe, localTab), null);
});

test("probe tolerates a mounting Gemini guest and reports its id when ready", () => {
  const guest = {
    getWebContentsId() {
      throw Error("not ready");
    },
  };
  assert.equal(probe(origin, false, guest).guestId, null);
  guest.getWebContentsId = () => 17;
  assert.equal(probe(origin, false, guest).guestId, 17);
});

test("only registered bindings in the native main world reach a handler", async () => {
  const client = new Client({}, "mock");
  let calls = 0;
  client.onLibrary = async () => {
    calls++;
  };
  const params = { name: "__agpaLibrary", executionContextId: 7 };
  const main = { origin, auxData: { isDefault: true, frameId: "top" } };
  client.contexts.set(7, main);
  await client.dispatchBinding(params);
  client.origin = origin;
  client.frameId = "top";
  for (const context of [
    { ...main, origin: "https://gemini.google.com" },
    { ...main, origin: httpOrigin },
    { ...main, origin: "https://127.0.0.1:8889" },
    { origin, auxData: { isDefault: true, frameId: "child" } },
    { origin, auxData: { isDefault: false, frameId: "top" } },
    main,
  ]) {
    client.contexts.set(7, context);
    await client.dispatchBinding({ ...params, name: "constructor" });
    await client.dispatchBinding({ ...params, executionContextId: 1 });
    await client.dispatchBinding(params);
  }
  assert.equal(calls, 1);
});
