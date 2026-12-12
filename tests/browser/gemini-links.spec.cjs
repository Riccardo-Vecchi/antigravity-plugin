"use strict";
const { test, expect } = require("@playwright/test"),
  fs = require("node:fs");
const { externalURL } = require("../../common/gemini-links.cjs"),
  { createShortcutRules } = require("../../common/shortcut-config.cjs");
const source = fs.readFileSync(
  require.resolve("../../common/gemini-inline.js"),
  "utf8",
);
const install = source.slice(
  source.indexOf("function installInGuest("),
  source.indexOf("\n  async function isolated"),
);
test("trusted outbound links route externally once while sign-in and internal links retain native behavior", async ({
  page,
}) => {
  const opened = [];
  page.on("console", (msg) => {
    if (msg.text().startsWith("test-proof:external:"))
      opened.push(JSON.parse(msg.text().slice("test-proof:external:".length)));
  });
  await page.route("**/*", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<a id="activity" href="https://myactivity.google.com/product/gemini" target="_blank">Activity</a><a id="internal" href="#section">Internal</a><a id="signin" href="https://accounts.google.com/signin">Sign in</a><a id="unsafe" href="javascript:void(0)">Unsafe</a>',
    }),
  );
  await page.goto("https://gemini.google.com/app");
  await page.evaluate(
    `(${install})({icon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',signal:'test-proof',returnLabel:'Return'},${createShortcutRules.toString()},${externalURL.toString()})`,
  );
  await page.evaluate(() => document.querySelector("#activity").click());
  expect(opened).toEqual([]);
  await page.locator("#activity").click();
  await expect.poll(() => opened.length).toBe(1);
  expect(opened[0]).toBe("https://myactivity.google.com/product/gemini");
  expect(page.url()).toBe("https://gemini.google.com/app");
  await page.locator("#internal").click();
  expect(page.url()).toMatch(/#section$/);
  expect(opened).toHaveLength(1);
  await page.locator("#unsafe").click();
  expect(opened).toHaveLength(1);
  await page.locator("#signin").click();
  await expect(page).toHaveURL("https://accounts.google.com/signin");
  expect(opened).toHaveLength(1);
});

test("Antigravity moves beside Share when Gemini opens a conversation", async ({
  page,
}) => {
  await page.route("https://gemini.google.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<div class="top-bar-actions"><div class="buttons-container" style="display:flex;justify-content:flex-end"><temp-chat-button><button>Temporary chat</button></temp-chat-button></div></div>',
    }),
  );
  await page.goto("https://gemini.google.com/app");
  await page.evaluate(
    `(${install})({icon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',signal:'test-proof',returnLabel:'Return'},${createShortcutRules.toString()},${externalURL.toString()})`,
  );
  await expect(
    page.locator("#agpa-inline-return + temp-chat-button"),
  ).toBeVisible();
  await page.locator(".buttons-container").evaluate((row) => {
    row.querySelector("temp-chat-button").remove();
    row.insertAdjacentHTML(
      "beforeend",
      '<gem-button class="persistent-share-button"><button aria-label="Condividi conversazione">Condividi</button></gem-button><button aria-label="More">⋮</button>',
    );
  });
  const back = page.locator("#agpa-inline-return");
  const share = page.getByRole("button", { name: "Condividi conversazione" });
  await expect(
    page.locator("#agpa-inline-return + .persistent-share-button"),
  ).toBeVisible();
  const [a, b] = await Promise.all([back.boundingBox(), share.boundingBox()]);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x);
  expect(a.y).toBeLessThan(b.y + b.height);
  expect(b.y).toBeLessThan(a.y + a.height);
});

test("the native browser wakeup carries no URL and each isolated action is consumed once", async ({
  page,
}) => {
  const warnings = [];
  page.on("console", (msg) => {
    if (msg.type() === "warning") warnings.push(msg.text());
  });
  await page.route("https://gemini.google.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<a href="https://example.org/article" target="_blank">Article</a>',
    }),
  );
  await page.goto("https://gemini.google.com/app");
  await page.evaluate(
    `(${install})({nativeView:true,icon:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',signal:'native-wake',returnLabel:'Return'},${createShortcutRules.toString()},${externalURL.toString()})`,
  );
  await page.getByText("Article").click();
  await page.locator("#agpa-inline-return").click();
  expect(warnings).toEqual(["native-wake", "native-wake"]);
  expect(
    await page.evaluate(() =>
      Array.from(
        { length: 3 },
        () => window.__agpaInlineReturn.takeAction() ?? null,
      ),
    ),
  ).toEqual([{ url: "https://example.org/article" }, { back: true }, null]);
});

test("streaming in Gemini does not rescan the document to place the return button", async ({
  page,
}) => {
  await page.route("https://gemini.google.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<div class="top-bar-actions"><temp-chat-button>Temporary</temp-chat-button></div><main></main>',
    }),
  );
  await page.goto("https://gemini.google.com/app");
  await page.evaluate(
    `(${install})({nativeView:true,icon:'data:,',signal:'native-wake',returnLabel:'Return'},${createShortcutRules.toString()},${externalURL.toString()})`,
  );
  const scans = await page.evaluate(async () => {
    const chat = document.querySelector("main");
    const query = document.querySelector;
    let count = 0;
    document.querySelector = function (...args) {
      count++;
      return query.apply(this, args);
    };
    try {
      for (let i = 0; i < 100; i++) {
        chat.append(document.createElement("span"));
        await Promise.resolve();
        await Promise.resolve();
      }
      return count;
    } finally {
      delete document.querySelector;
    }
  });
  expect(scans).toBe(0);
  await page
    .locator(".top-bar-actions")
    .evaluate((el) => el.replaceWith(el.cloneNode(false)));
  await expect(
    page.locator("#agpa-inline-return[data-floating]"),
  ).toBeVisible();
});

test("native Gemini keyboard navigation stays in the guest and respects modified keys", async ({
  page,
}) => {
  let loads = 0;
  await page.route("https://gemini.google.com/**", (route) => {
    loads++;
    return route.fulfill({
      contentType: "text/html",
      body: "<temp-chat-button>Temporary</temp-chat-button>",
    });
  });
  await page.goto("https://gemini.google.com/app");
  await page.evaluate(
    `(${install})({nativeView:true,icon:'data:,',signal:'native-wake',returnLabel:'Return',toggleShortcut:null},${createShortcutRules.toString()},${externalURL.toString()})`,
  );
  await page.evaluate(() => history.pushState(null, "", "#two"));
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(page).toHaveURL("https://gemini.google.com/app");
  await page.keyboard.press("Alt+ArrowRight");
  await expect(page).toHaveURL(/#two$/);
  expect(
    await page.evaluate(() =>
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "F5", cancelable: true }),
      ),
    ),
  ).toBe(true);
  await Promise.all([
    page.waitForEvent("load"),
    page.keyboard.press("Control+r"),
  ]);
  await expect(page).toHaveURL(/#two$/);
  expect(loads).toBe(2);
});

test("Ctrl+F and Ctrl+J queue only explicit guest commands and authenticated attachments stay in the guest", async ({
  page,
}) => {
  await page.route("https://gemini.google.com/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<a download href="https://example.org/attachment">File</a>',
    }),
  );
  await page.route("https://example.org/attachment", (r) =>
    r.fulfill({
      headers: { "Content-Disposition": 'attachment; filename="test.txt"' },
      contentType: "text/plain",
      body: "attachment",
    }),
  );
  await page.goto("https://gemini.google.com/app");
  await page.evaluate(
    `(${install})({nativeView:true,icon:'data:,',signal:'native-wake',returnLabel:'Return'},${createShortcutRules.toString()},${externalURL.toString()})`,
  );
  await page.keyboard.press("Control+f");
  await page.keyboard.press("Control+j");
  await page.evaluate(() =>
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "f", ctrlKey: true }),
    ),
  );
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("File").click(),
  ]);
  expect(file.suggestedFilename()).toBe("test.txt");
  expect(fs.readFileSync(await file.path(), "utf8")).toBe("attachment");
  expect(
    await page.evaluate(() =>
      Array.from(
        { length: 3 },
        () => window.__agpaInlineReturn.takeAction() ?? null,
      ),
    ),
  ).toEqual([{ tool: "find" }, { tool: "downloads" }, null]);
  expect(page.url()).toBe("https://gemini.google.com/app");
});
