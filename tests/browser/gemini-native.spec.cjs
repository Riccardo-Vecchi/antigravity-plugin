"use strict";
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const source = (name) =>
  fs.readFileSync(require.resolve("../../common/" + name), "utf8");
const { classifyGuestURL } = require("../../common/gemini-origin.cjs");
const { createShortcutRules } = require("../../common/shortcut-config.cjs");
const { externalURL } = require("../../common/gemini-links.cjs");

async function setup(page, mode = "normal") {
  await page.route("**/*", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<button data-testid="titlebar-more-actions">Menu</button>',
    }),
  );
  await page.goto("http://127.0.0.1:8888/");
  await page.evaluate(
    ({ mode, css }) => {
      const calls = (window.calls = []),
        listeners = new Set();
      let action, tabKey;
      window.emit = (type, data = {}) => {
        for (const cb of listeners)
          cb({ type, webContentsId: 123, tabKey, ...data });
      };
      window.electronNative = {
        wcvBrowser: {
          onGuestEvent(cb) {
            listeners.add(cb);
            return () => listeners.delete(cb);
          },
          async focusHub() {},
          async elevate() {},
          async find(key, text, opts, requestId) {
            window.request = { key, text, opts, requestId };
          },
          async stopFind(key, reason) {
            window.stopped = [key, reason];
          },
          async acquire(req) {
            tabKey = req.tabKey;
            calls.push(["acquire", req]);
            if (mode === "reject" && calls.length === 1)
              throw Error("unavailable");
            if (mode === "pending")
              await new Promise((r) => (window.resolveAcquire = r));
            return { webContentsId: 123, url: req.initialUrl };
          },
          async show(key, bounds) {
            calls.push(["show", key, bounds]);
            return { webContentsId: 123 };
          },
          async hide(key) {
            calls.push(["hide", key]);
          },
          async setBounds(key, bounds) {
            calls.push(["bounds", key, bounds]);
          },
          async dispose(key) {
            calls.push(["dispose", key]);
          },
          async navigate(key, url) {
            calls.push(["navigate", key, url]);
          },
          async control(key, what) {
            calls.push(["control", key, what]);
          },
        },
        onWebviewDownloadProgress(cb) {
          window.download = cb;
          return () => delete window.download;
        },
        async downloadWebviewImage(id, url) {
          window.image = [id, url];
          return !window.rejectImage;
        },
        async showWebviewDownloadInFolder(id) {
          window.revealed = id;
          return true;
        },
        async executeJavaScriptInIsolatedWorld(id, world, code) {
          if (code.includes("?.takeAction()")) return action;
          window.signal = code.match(/"signal":"([^"]+)"/)?.[1];
          return { installed: true };
        },
      };
      window.openTool = (tool) => {
        action = { tool };
        window.emit("console-message", { message: window.signal });
      };
      window.returnClick = () => {
        action = { back: true };
        window.emit("console-message", { message: window.signal });
      };
      window.__AGPAI18n = {
        attrs() {},
        subscribe: () => () => {},
        t: (s) => s,
        set: (el, t) => (el.textContent = t),
      };
      window.__AGPA_GEMINI_CSS__ = css;
      const icon =
        "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
      window.__AGPA_SWITCH_ASSETS__ = { gemini: icon, antigravity: icon };
      window.__AGPA_INLINE_ICON__ = icon;
    },
    { mode, css: source("gemini-switch.css") },
  );
  await page.evaluate(
    `window.__AGPAClassifyGuestURL=${classifyGuestURL};window.__AGPACreateShortcutRules=${createShortcutRules};window.__AGPA_EXTERNAL_URL__=${externalURL};`,
  );
  for (const name of [
    "gemini-switch",
    "gemini-origin",
    "gemini-tools",
    "gemini-inline",
  ])
    await page.evaluate(source(name + ".js"));
  await page.locator("[data-agpa-open-gemini]").click();
}
test("2.40 uses the native Gemini view, trusts only committed navigation and keeps its tab on return", async ({
  page,
}) => {
  await setup(page);
  const identity = page.locator("[data-agpa-guest-identity]");
  await expect(page.locator("webview")).toHaveCount(0);
  await expect(identity).toBeVisible();
  expect(await page.evaluate(() => window.calls[0][1])).toMatchObject({
    initialUrl: "https://gemini.google.com/",
    partition: "persist:hub-browser-agpa-gemini",
  });
  await page.evaluate(() => {
    window.emit("did-navigate", {
      tabKey: "other",
      url: "https://gemini.google.com",
    });
    window.emit("did-navigate", {
      webContentsId: 124,
      url: "https://gemini.google.com",
    });
    window.emit("did-navigate", {
      isMainFrame: false,
      url: "https://gemini.google.com",
    });
    window.emit("did-start-navigation", { url: "https://gemini.google.com" });
  });
  await expect(identity).toBeVisible();
  await page.evaluate(() =>
    window.emit("did-navigate", { url: "https://accounts.google.com" }),
  );
  await expect(identity).toContainText("Google sign-in");
  await page.evaluate(() => {
    window.emit("did-navigate", { url: "https://gemini.google.com/app" });
    window.emit("dom-ready");
  });
  await expect(identity).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(
        () => window.__AGGeminiInline.status().guestButtonInstalled,
      ),
    )
    .toBe(true);
  await page.evaluate(() => window.returnClick());
  await expect(page.locator("[data-agpa-gemini]")).toBeHidden();
  await page.locator("[data-agpa-open-gemini]").click();
  await page.evaluate(() => window.__AGGeminiSwitch.destroy());
  expect(
    await page.evaluate(() =>
      window.calls.filter((c) => c[0] !== "bounds").map((c) => c[0]),
    ),
  ).toEqual(["acquire", "show", "hide", "show", "hide", "dispose"]);
});
test("a failed browser launch has a visible retry and can recover", async ({
  page,
}) => {
  await setup(page, "reject");
  await expect(page.locator(".agpa-gemini-recovery")).toBeVisible();
  await page.locator(".agpa-gemini-recovery button").first().click();
  await expect(page.locator(".agpa-gemini-recovery")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      window.calls.filter((c) => c[0] !== "bounds").map((c) => c[0]),
    ),
  ).toEqual(["acquire", "acquire", "show"]);
});
test("returning before acquire resolves does not leave a native surface above the app", async ({
  page,
}) => {
  await setup(page, "pending");
  await page.locator("[data-agpa-guest-identity] button").last().click();
  await page.evaluate(() => window.resolveAcquire());
  await expect(page.locator("[data-agpa-gemini]")).toBeHidden();
  expect(
    await page.evaluate(() =>
      window.calls.filter((c) => c[0] !== "bounds").map((c) => c[0]),
    ),
  ).toEqual(["acquire"]);
});

test("native edit menu delegates each action once and releases the overlay", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() => {
    window.electronNative.wcvBrowser.setOverlayActive = async (key, open) =>
      window.calls.push(["overlay", key, open]);
    window.emit("did-navigate", { url: "https://gemini.google.com/app" });
    window.emit("dom-ready");
  });
  for (const [label, action] of [
    ["Copy", "copy"],
    ["Paste", "paste"],
    ["Cut", "cut"],
    ["Select all", "selectAll"],
  ]) {
    await page.evaluate(() =>
      window.emit("context-menu", {
        params: {
          x: 50,
          y: 60,
          isEditable: true,
          editFlags: { canCut: true, canCopy: true, canSelectAll: true },
        },
      }),
    );
    await page.getByRole("menuitem", { name: label, exact: true }).click();
    await expect(page.locator(".agpa-guest-edit-menu")).toBeHidden();
    expect(
      await page.evaluate(() =>
        window.calls
          .filter(([name]) => name === "overlay" || name === "control")
          .slice(-3)
          .map(([name, , value]) => [name, value]),
      ),
    ).toEqual([
      ["overlay", true],
      ["overlay", false],
      ["control", action],
    ]);
  }
});

test("native view skips the initial redundant size update and tracks actual resizes", async ({
  page,
}) => {
  await setup(page);
  const sizes = () =>
    page.evaluate(() =>
      window.calls
        .filter(([name]) => name === "bounds")
        .map(([, , bounds]) => bounds.width),
    );
  await page.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
      ),
  );
  expect(await sizes()).toEqual([]);
  await page.setViewportSize({ width: 877, height: 640 });
  await expect.poll(sizes).toEqual([877]);
});

async function openTools(page, tool) {
  await setup(page);
  await page.evaluate((t) => {
    window.emit("did-navigate", { url: "https://gemini.google.com/app" });
    window.emit("dom-ready");
    if (t) window.openTool(t);
  }, tool);
  return page.locator(".agpa-gemini-tools");
}

test("find ignores outdated and unrelated results, steps in both directions and clears on navigation", async ({
  page,
}) => {
  const bar = await openTools(page, "find"),
    input = bar.getByRole("searchbox");
  await expect(input).toBeFocused();
  await input.fill("abc");
  await expect
    .poll(() => page.evaluate(() => window.request?.text))
    .toBe("abc");
  const req = await page.evaluate(() => window.request);
  expect(req.opts).toEqual({ findNext: true, forward: true, matchCase: false });
  await page.evaluate(() => {
    const result = {
      requestId: window.request.requestId,
      matches: 42,
      activeMatchOrdinal: 2,
      finalUpdate: true,
    };
    window.emit("found-in-page", { result, tabKey: "agpa-gemini-other" });
    window.emit("found-in-page", { result, webContentsId: 999 });
    window.emit("found-in-page", { result: { ...result, requestId: 1 } });
  });
  await expect(bar.locator("output")).toHaveText("…");
  await page.evaluate(() =>
    window.emit("found-in-page", {
      result: {
        requestId: window.request.requestId,
        activeMatchOrdinal: 1,
        matches: 2,
        finalUpdate: true,
      },
    }),
  );
  await expect(bar.locator("output")).toHaveText("1 / 2");
  await input.press("Enter");
  expect(await page.evaluate(() => window.request.opts)).toMatchObject({
    forward: true,
    findNext: false,
  });
  await input.press("Shift+Enter");
  expect(await page.evaluate(() => window.request.opts.forward)).toBe(false);
  await page.evaluate(() =>
    window.download({
      id: "dl",
      state: "completed",
      webContentsId: 123,
      filename: "photo.png",
    }),
  );
  await expect(input).toBeFocused();
  await input.press("Escape");
  await expect(bar).toBeHidden();
  expect(await page.evaluate(() => window.stopped)).toEqual([
    req.key,
    "clearSelection",
  ]);
  await page.evaluate(() => window.openTool("find"));
  await expect(input).toHaveValue("");
  await page.evaluate(() =>
    window.emit("did-start-navigation", { url: "https://accounts.google.com" }),
  );
  await expect(bar).toBeHidden();
  await page.evaluate(() => window.openTool("downloads"));
  await expect(bar).toBeHidden();
});

test("downloads keep only the guest's recent user files and reveal by opaque ID", async ({
  page,
}) => {
  const bar = await openTools(page);
  await page.evaluate(() => {
    const dl = {
      id: "dl",
      state: "completed",
      webContentsId: 123,
      filename: "wrong",
    };
    window.download({ ...dl, isAgentDownload: true });
    window.download({ ...dl, webContentsId: 41 });
  });
  await expect(bar).toBeHidden();
  await page.evaluate(() => {
    for (let i = 0; i < 11; i++)
      window.download({
        id: "dl" + i,
        state: "completed",
        webContentsId: 25,
        openerWebContentsId: 123,
        savePath: "/private/test" + i + ".txt",
      });
    window.download({
      id: "dl10",
      webContentsId: 123,
      state: "completed",
      filename: "wrong",
    });
  });
  await expect(bar).toContainText("test10.txt");
  await bar.getByText("Show in folder").click();
  expect(await page.evaluate(() => window.revealed)).toBe("dl10");
  await page.evaluate(() => window.openTool("downloads"));
  await expect(bar.getByText("Show in folder")).toHaveCount(10);
  await expect(bar).not.toContainText(/wrong|private|test0\.txt/);
  await page.evaluate(() =>
    window.download({
      id: "dl11",
      state: "cancelled",
      webContentsId: 123,
      filename: "no.txt",
    }),
  );
  await expect(bar).toContainText("Download cancelled");
  await page.evaluate(() => window.__AGGeminiInline.destroy());
  await expect(bar).toHaveCount(0);
  expect(await page.evaluate(() => typeof window.download)).toBe("undefined");
});

test("save image uses the owned browser view and reports a rejected download", async ({
  page,
}) => {
  const bar = await openTools(page);
  const menu = page.getByRole("menuitem", { name: "Save image" });
  await page.evaluate(() =>
    window.emit("context-menu", {
      params: { mediaType: "image", srcURL: "file:///not-allowed" },
    }),
  );
  await expect(menu).toHaveCount(0);
  await page.evaluate(() => {
    window.rejectImage = true;
    window.emit("context-menu", {
      params: { mediaType: "image", srcURL: "https://example.org/a.png" },
    });
  });
  await menu.click();
  expect(await page.evaluate(() => window.image)).toEqual([
    123,
    "https://example.org/a.png",
  ]);
  await expect(bar).toContainText("Download interrupted");
});
