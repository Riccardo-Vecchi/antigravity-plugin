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
        async executeJavaScriptInIsolatedWorld(id, world, code) {
          if (code.includes("?.takeAction()")) return action;
          window.signal = code.match(/"signal":"([^"]+)"/)?.[1];
          return { installed: true };
        },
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
  for (const name of ["gemini-switch", "gemini-origin", "gemini-inline"])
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
