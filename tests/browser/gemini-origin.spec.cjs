"use strict";
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const { classifyGuestURL } = require("../../common/gemini-origin.cjs");
const source = fs.readFileSync(
  path.join(__dirname, "../../common/gemini-origin.js"),
  "utf8",
);

async function setup(page) {
  await page.route("https://native.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<html></html>" }),
  );
  await page.goto("https://native.test/");
  await page.evaluate(
    require("../../common/renderer-state.cjs").installRegionFilter,
  );
  await page.setContent(
    '<title>Native conversation</title><dialog class="agpa-gemini" data-agpa-gemini open><webview></webview></dialog>',
  );
  await page.evaluate(
    (catalogs) => {
      window.__AGPA_TRANSLATIONS__ = catalogs;
    },
    JSON.parse(
      fs.readFileSync(path.join(__dirname, "../../common/locales.json")),
    ),
  );
  await page.evaluate(
    fs.readFileSync(path.join(__dirname, "../../common/i18n.js"), "utf8"),
  );
  await page.evaluate(() => {
    const guest = document.querySelector("webview");
    window.testGuest = guest;
    guest.url = "https://gemini.google.com/app";
    guest.getURL = () => guest.url;
    window.navigate = (url, eventName = "did-navigate", isMainFrame = true) => {
      if (isMainFrame) guest.url = url;
      const event = new Event(eventName);
      Object.assign(event, { url, isMainFrame });
      guest.dispatchEvent(event);
    };
  });
  await page.evaluate(
    `globalThis.__AGPAClassifyGuestURL=${classifyGuestURL.toString()}`,
  );
  await page.evaluate(source);
}
test("host identity follows authentication, redirects, history and unknown pages", async ({
  page,
}) => {
  await setup(page);
  const strip = page.locator("[data-agpa-guest-identity]");
  await expect(strip).toBeHidden();
  await page.evaluate(() =>
    navigate("https://accounts.google.com/login?token=secret"),
  );
  await expect(strip).toBeVisible();
  await expect(strip).toContainText("Google sign-in");
  await expect(page.locator("webview")).toHaveAttribute(
    "aria-label",
    "Google sign-in — https://accounts.google.com",
  );
  await expect(page.locator("dialog")).toHaveAttribute(
    "aria-label",
    "Google sign-in — https://accounts.google.com",
  );
  await expect(strip).not.toContainText("secret");
  await page.evaluate(() =>
    navigate("https://sso.example/login", "did-redirect-navigation"),
  );
  await expect(strip).toContainText("https://sso.example");
  await page.evaluate(() =>
    navigate("https://gemini.google.com/app", "did-navigate-in-page", false),
  );
  await expect(strip).toContainText("https://sso.example");
  for (const url of [
    "data:text/html,hello",
    "about:blank",
    "blob:https://gemini.google.com/id",
    "malformed",
  ]) {
    await page.evaluate((url) => navigate(url), url);
    await expect(strip).toBeVisible();
    await expect(strip).toContainText("Origin unavailable");
  }
  await page.evaluate(() =>
    navigate("https://gemini.google.com/app", "did-navigate-in-page"),
  );
  await expect(strip).toBeHidden();
});
test("navigation start cannot hide a foreign identity before Gemini commits", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() =>
    navigate("https://evil.example", "did-start-navigation"),
  );
  await expect(page.locator("[data-agpa-guest-identity]")).toContainText(
    "https://evil.example",
  );
  await page.evaluate(() =>
    navigate("https://gemini.google.com", "did-start-navigation"),
  );
  await expect(page.locator("[data-agpa-guest-identity]")).toBeVisible();
  await page.evaluate(() => navigate("https://gemini.google.com"));
  await expect(page.locator("[data-agpa-guest-identity]")).toBeHidden();
});
test("adoption, reload handoff, guest replacement and cleanup preserve the guest", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(source);
  await expect(page.locator("[data-agpa-guest-identity]")).toHaveCount(1);
  expect(
    await page.evaluate(() => document.querySelector("webview") === testGuest),
  ).toBe(true);
  await page.evaluate(() => {
    __AGGeminiOrigin.destroy();
    testGuest.url = "https://sso.example";
  });
  await page.evaluate(
    `globalThis.__AGPAClassifyGuestURL=${classifyGuestURL.toString()}`,
  );
  await page.evaluate(source);
  await expect(page.locator("[data-agpa-guest-identity]")).toContainText(
    "https://sso.example",
  );
  expect(
    await page.evaluate(() => document.querySelector("webview") === testGuest),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Return to Gemini", exact: true })
    .click();
  expect(await page.evaluate(() => testGuest.src)).toBe(
    "https://gemini.google.com/",
  );
  await page.evaluate(() => {
    const next = document.createElement("webview");
    next.getURL = () => "https://other.example";
    testGuest.replaceWith(next);
  });
  await expect(page.locator("[data-agpa-guest-identity]")).toContainText(
    "https://other.example",
  );
  await page.evaluate(() => __AGGeminiOrigin.destroy());
  await expect(page.locator("webview")).toHaveCount(1);
  await expect(page.locator("[data-agpa-guest-identity]")).toHaveCount(0);
});
test("native window and menu identities follow the guest and restore on close", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() => {
    const menu = document.createElement("nav");
    menu.dataset.testid = "title-menu-bar";
    document.body.prepend(menu);
    window.__AGPA_WORKSPACE__ = { sidebarMode: null };
    window.__AGPAPrimaryLayout = () => ({});
    window.__AGPACreateHoverIntent = () => ({ hide() {}, destroy() {} });
  });
  await page.evaluate(
    fs.readFileSync(
      path.join(__dirname, "../../common/workspace-ui.js"),
      "utf8",
    ),
  );
  await expect(page).toHaveTitle("Google Gemini");
  await page.evaluate(() => navigate("https://sso.example/login?token=secret"));
  await expect(page).toHaveTitle("External website — https://sso.example");
  await expect(page.locator("[data-agpa-gemini-menu-title]")).toHaveText(
    "External website — https://sso.example",
  );
  await page.evaluate(() => navigate("about:blank"));
  await expect(page).toHaveTitle("Web page");
  await page.evaluate(() => document.querySelector("dialog").close());
  await expect(page).toHaveTitle("Native conversation");
  expect(
    await page.evaluate(() => document.querySelector("webview") === testGuest),
  ).toBe(true);
});
test("a script in an opaque guest document cannot remove host-owned identity", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() => {
    navigate("https://external.example");
    const frame = document.createElement("iframe");
    frame.sandbox = "allow-scripts";
    frame.srcdoc = `<body><script>try{parent.document.querySelector('[data-agpa-guest-identity]').remove()}catch{document.body.textContent='isolated'}</script>`;
    testGuest.append(frame);
  });
  await expect(page.frameLocator("iframe").locator("body")).toHaveText(
    "isolated",
  );
  await expect(page.locator("[data-agpa-guest-identity]")).toBeVisible();
});
test("inline Gemini fills the window instead of exposing an inert native titlebar", async ({
  page,
}) => {
  await setup(page);
  await page.addStyleTag({
    content: fs.readFileSync(
      path.join(__dirname, "../../common/gemini-switch.css"),
      "utf8",
    ),
  });
  await page.evaluate(() => {
    window.__AGGeminiSwitch = { version: "fixture" };
    window.__AGPA_INLINE_ICON__ =
      "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
  });
  await page.evaluate(
    fs.readFileSync(
      path.join(__dirname, "../../common/gemini-inline.js"),
      "utf8",
    ),
  );
  const box = await page.locator("[data-agpa-gemini]").boundingBox();
  expect(box.y).toBe(0);
  expect(box.height).toBe(page.viewportSize().height);
  await expect(page.locator("[data-agpa-guest-identity]")).toBeHidden();
});
test("Gemini's modal keeps native window actions usable and follows maximize updates", async ({
  page,
}) => {
  await setup(page);
  await page.addStyleTag({
    content: fs.readFileSync(
      path.join(__dirname, "../../common/gemini-switch.css"),
      "utf8",
    ),
  });
  await page.evaluate(() => {
    window.__AGGeminiSwitch = { version: "fixture" };
    window.__AGPA_INLINE_ICON__ =
      "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
    window.windowActions = [];
    const controls = document.createElement("div");
    controls.dataset.testid = "custom-window-controls";
    controls.style.cssText =
      "position:fixed;top:0;right:0;height:46px;display:flex";
    for (const action of ["minimize", "maximize", "close"]) {
      const button = document.createElement("button");
      button.dataset.testid = "window-control-" + action;
      button.setAttribute("aria-label", action);
      button.textContent = action;
      button.onclick = () => {
        window.windowActions.push(action);
        if (action === "maximize") {
          const label =
            button.textContent === "maximize" ? "restore" : "maximize";
          button.textContent = label;
          button.setAttribute("aria-label", label);
        }
      };
      controls.append(button);
    }
    document.body.prepend(controls);
    const dialog = document.querySelector("dialog");
    dialog.close();
    dialog.showModal();
  });
  await page.evaluate(
    fs.readFileSync(
      path.join(__dirname, "../../common/gemini-inline.js"),
      "utf8",
    ),
  );
  const chrome = page.locator("[data-agpa-gemini-window-chrome]");
  await expect(chrome).toBeVisible();
  expect((await page.locator("webview").boundingBox()).y).toBe(46);
  await chrome.getByRole("button", { name: "minimize", exact: true }).click();
  await chrome.getByRole("button", { name: "maximize", exact: true }).click();
  await chrome.getByRole("button", { name: "restore", exact: true }).click();
  await chrome.getByRole("button", { name: "close", exact: true }).click();
  expect(await page.evaluate(() => window.windowActions)).toEqual([
    "minimize",
    "maximize",
    "maximize",
    "close",
  ]);
  expect(
    await page.evaluate(() => document.querySelector("webview") === testGuest),
  ).toBe(true);
  // React retains ownership of its original nodes outside the modal.
  await expect(
    page.locator('body > [data-testid="custom-window-controls"]'),
  ).toHaveCount(1);
  await expect(
    page.locator('[data-testid="window-control-minimize"]'),
  ).toHaveCount(1);
  await page.evaluate(() => document.querySelector("dialog").close());
  await expect(chrome).toBeHidden();
  await page.locator('[data-testid="window-control-minimize"]').click();
  await page.evaluate(() => document.querySelector("dialog").showModal());
  await expect(chrome).toBeVisible();
  await page.evaluate(() =>
    document.querySelector('[data-testid="custom-window-controls"]').remove(),
  );
  await expect(chrome).toHaveCount(0);
  expect((await page.locator("webview").boundingBox()).y).toBe(0);
  await page.evaluate(() => window.__AGGeminiInline.destroy());
  await expect(page.locator("#agpa-gemini-inline-styles")).toHaveCount(0);
});
test("recovery buttons remain clickable with the real inline fallback styles", async ({
  page,
}) => {
  await setup(page);
  await page.addStyleTag({
    content: fs.readFileSync(
      path.join(__dirname, "../../common/gemini-switch.css"),
      "utf8",
    ),
  });
  await page.evaluate(() => {
    window.__AGGeminiSwitch = { version: "fixture" };
    window.__AGPA_INLINE_ICON__ =
      "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
    const native = document.createElement("button");
    native.setAttribute("data-agpa-return-antigravity", "");
    native.onclick = () => document.querySelector("dialog").close();
    document.querySelector("dialog").append(native);
    navigate("https://external.example");
  });
  await page.evaluate(
    fs.readFileSync(
      path.join(__dirname, "../../common/gemini-inline.js"),
      "utf8",
    ),
  );
  await expect(page.locator(".agpa-gemini-fallback")).toBeHidden();
  await page
    .getByRole("button", { name: "Return to Gemini", exact: true })
    .click();
  expect(await page.evaluate(() => testGuest.src)).toBe(
    "https://gemini.google.com/",
  );
  await page
    .getByRole("button", { name: "Return to Antigravity", exact: true })
    .click();
  await expect(page.locator("dialog")).not.toBeVisible();
});

test("origin and accessible labels follow the native app language", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() => navigate("https://sso.example"));
  await page.evaluate(() => (document.documentElement.lang = "it"));
  await expect(page.locator("[data-agpa-guest-identity]")).toContainText(
    "Sito esterno",
  );
  await expect(page.locator("webview")).toHaveAttribute(
    "aria-label",
    "Sito esterno — https://sso.example",
  );
  await page.evaluate(() => {
    navigate("about:blank");
    document.documentElement.lang = "de";
  });
  await expect(page.locator("webview")).toHaveAttribute(
    "aria-label",
    "Webseite",
  );
});

test("guest context menu delegates editing to the webview", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() => {
    window.editCommands = [];
    for (const command of ["cut", "copy", "paste", "selectAll"])
      testGuest[command] = () => window.editCommands.push(command);
    window.openGuestMenu = (isEditable) => {
      const event = new Event("context-menu");
      event.params = {
        x: 20,
        y: 20,
        isEditable,
        editFlags: {
          canCut: true,
          canCopy: true,
          canPaste: false,
          canSelectAll: true,
        },
      };
      testGuest.dispatchEvent(event);
    };
    window.openGuestMenu(false);
  });
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem", { name: "Paste" })).toHaveCount(0);
  for (const name of ["Copy", "Select all"])
    await expect(
      menu.getByRole("menuitem", { name }).locator("svg[aria-hidden=true]"),
    ).toBeVisible();
  await menu.getByRole("menuitem", { name: "Copy" }).click();
  await expect(menu).toBeHidden();
  await page.evaluate(() => window.openGuestMenu(true));
  await expect(
    menu
      .getByRole("menuitem", { name: "Paste" })
      .locator("svg[aria-hidden=true]"),
  ).toBeVisible();
  await menu.getByRole("menuitem", { name: "Paste" }).click();
  expect(await page.evaluate(() => window.editCommands)).toEqual([
    "copy",
    "paste",
  ]);
  await page.evaluate(() => window.openGuestMenu(true));
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.locator("dialog")).toBeVisible();
});
