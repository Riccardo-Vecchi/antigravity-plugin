/* Host-only controls. No search terms, paths or download IDs enter the guest. */
globalThis.__AGPACreateGeminiTools = function createGeminiTools(
  guest,
  dialog,
  i18n,
) {
  "use strict";
  const host = globalThis.electronNative,
    native = guest.hasAttribute("data-agpa-gemini-view");
  const browser = native && host?.wcvBrowser;
  const abort = new AbortController();
  const listen = (target, type, fn) =>
    target.addEventListener(type, fn, { signal: abort.signal });
  function id() {
    try {
      return guest.getWebContentsId();
    } catch {
      return null;
    }
  }
  function trusted() {
    try {
      return (
        !abort.signal.aborted &&
        guest.isConnected &&
        new URL(guest.getURL()).origin === "https://gemini.google.com"
      );
    } catch {
      return false;
    }
  }
  const allowed = () => dialog.open && trusted();
  const bar = document.createElement("section");
  bar.className = "agpa-gemini-tools";
  bar.hidden = true;
  const style = document.createElement("style");
  style.textContent = `
    .agpa-gemini-tools{flex:none;box-sizing:border-box;max-height:35vh;overflow:auto;background:var(--background,#161618);color:var(--foreground,#eee);border-bottom:1px solid var(--border,#444);font:13px system-ui,sans-serif;-webkit-app-region:no-drag}
    .agpa-gemini-tools>div{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:5px 12px;min-height:32px}
    .agpa-gemini-tools input{font:inherit;width:min(42vw,340px);min-width:50px;background:var(--secondary,#242426);border:1px solid var(--border,#555);color:inherit;border-radius:8px;padding:6px 10px}
    .agpa-gemini-tools output{min-width:4em;text-align:center;font-variant-numeric:tabular-nums}
    .agpa-gemini-tools button{border:0;background:transparent;color:inherit;font:inherit;min-width:28px;height:28px;padding:0 6px;border-radius:7px;cursor:pointer}
    .agpa-gemini-tools button:hover{background:var(--secondary,#303034)}
    .agpa-gemini-tools :focus-visible{outline:2px solid var(--accent-foreground,#8ab4f8);outline-offset:1px}
    .agpa-gemini-tools bdi{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  `;
  document.head.append(style);
  guest.before(bar);
  function button(label, text, fn) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = text;
    el.title = el.ariaLabel = i18n.t(label);
    el.onclick = fn;
    return el;
  }
  let key,
    mode = "",
    request,
    last = "",
    timer,
    autoHide;
  const input = document.createElement("input"),
    count = document.createElement("output");
  input.type = "search";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.maxLength = 1000;
  count.setAttribute("aria-live", "polite");
  const downloads = new Map();
  function stop() {
    clearTimeout(timer);
    clearTimeout(deadline);
    last = "";
    count.textContent = "";
    if (request == null) return;
    request = null;
    if (browser) browser.stopFind?.(key, "clearSelection").catch(() => {});
    else
      try {
        guest.stopFindInPage("clearSelection");
      } catch {
        /* detached */
      }
  }
  function close(restore = false) {
    clearTimeout(autoHide);
    stop();
    input.value = "";
    mode = "";
    bar.hidden = true;
    bar.replaceChildren();
    if (restore && allowed()) {
      if (browser && key)
        browser.elevate(key, "pointerdown", true).catch(() => {});
      else guest.focus();
    }
  }
  function result(r) {
    if (
      mode !== "find" ||
      request == null ||
      r?.requestId !== request ||
      !r.finalUpdate
    )
      return;
    clearTimeout(deadline);
    count.textContent = r.activeMatchOrdinal + " / " + r.matches;
  }
  // Existing 2.40 guests survive plugin reload. Learn their key from the
  // native event stream using the WebContents ID, never a URL or page title.
  const offGuest = browser?.onGuestEvent?.((e) => {
    if (
      !e.webContentsId ||
      e.webContentsId !== id() ||
      !e.tabKey?.startsWith("agpa-gemini-")
    )
      return;
    key ??= e.tabKey;
    if (e.tabKey === key && e.type === "found-in-page") result(e.result);
  });
  if (!native) listen(guest, "found-in-page", (e) => result(e.result));
  let serial = Date.now(),
    deadline;
  function failure() {
    stop();
    count.textContent = i18n.t("Search unavailable");
  }
  function find(forward = true) {
    clearTimeout(timer);
    const text = input.value;
    if (!text || !allowed()) return stop();
    const options = { forward, findNext: text !== last, matchCase: false };
    clearTimeout(deadline);
    deadline = setTimeout(failure, 5000);
    last = text;
    count.textContent = "…";
    if (browser) {
      if (!key || !browser.find) return failure();
      const token = ++serial;
      request = token;
      browser.find(key, text, options, token).catch(() => {
        if (request === token) failure();
      });
    } else {
      try {
        request = guest.findInPage(text, options);
      } catch {
        failure();
      }
    }
  }
  listen(input, "input", (e) => {
    clearTimeout(timer);
    if (!input.value) return stop();
    if (!e.isComposing) timer = setTimeout(find, 100);
  });
  function focus(target) {
    const select = () => {
      if (!allowed() || !bar.contains(target)) return;
      target.focus({ preventScroll: true });
      if (target === input) input.select();
    };
    if (browser && key) browser.focusHub(key).then(select, select);
    else select();
  }
  function showFind() {
    if (mode !== "find") {
      close();
      mode = "find";
      const row = document.createElement("div");
      input.placeholder = input.ariaLabel = i18n.t("Find in page");
      row.append(
        input,
        count,
        button("Previous match", "↑", () => find(false)),
        button("Next match", "↓", () => find()),
        button("Close", "×", () => close(true)),
      );
      bar.replaceChildren(row);
      bar.hidden = false;
    }
    focus(input);
  }
  const labels = {
    started: "Downloading…",
    progressing: "Downloading…",
    completed: "Downloaded",
    interrupted: "Download interrupted",
    cancelled: "Download cancelled",
  };
  function showDownloads(brief, activate = true) {
    if (mode === "find") close();
    mode = brief ? "notice" : "downloads";
    clearTimeout(autoHide);
    const rows = [];
    const head = document.createElement("div");
    const dismiss = button("Close", "×", () => close(true));
    if (!brief) {
      const title = document.createElement("bdi");
      title.textContent = i18n.t(
        downloads.size ? "Downloads" : "No recent downloads",
      );
      head.append(title, dismiss);
      rows.push(head);
    }
    for (const [downloadId, entry] of [...downloads].reverse()) {
      const row = document.createElement("div"),
        name = document.createElement("bdi"),
        state = document.createElement("span");
      name.textContent = entry.name;
      state.textContent = i18n.t(labels[entry.state]);
      state.setAttribute("role", "status");
      row.append(name, state);
      if (entry.state === "completed" && host.showWebviewDownloadInFolder) {
        row.append(
          button("Show in folder", i18n.t("Show in folder"), async () => {
            if (!allowed()) return;
            const ok = await host
              .showWebviewDownloadInFolder(downloadId)
              .catch(() => false);
            if (!ok) state.textContent = i18n.t("File unavailable");
          }),
        );
      }
      if (brief) row.append(dismiss);
      rows.push(row);
      if (brief) break;
    }
    bar.replaceChildren(...rows);
    bar.hidden = false;
    if (brief)
      autoHide = setTimeout(() => {
        if (mode === "notice" && !bar.matches(":hover,:focus-within")) close();
      }, 6000);
    else if (activate) focus(dismiss);
  }
  function recordDownload(e) {
    const wc = id();
    if (
      !wc ||
      !trusted() ||
      e.isAgentDownload ||
      (e.webContentsId !== wc && e.openerWebContentsId !== wc) ||
      !e.id ||
      !Object.hasOwn(labels, e.state)
    )
      return;
    if (downloads.get(e.id)?.state === e.state) return;
    downloads.delete(e.id);
    // Keep only display names and opaque IDs for the ten most recent files.
    const name = String(e.savePath || e.filename || "")
      .split(/[\\/]/)
      .pop()
      .slice(0, 255);
    downloads.set(e.id, { name, state: e.state });
    if (downloads.size > 10) downloads.delete(downloads.keys().next().value);
    if (!allowed() || mode === "find") return;
    if (mode === "downloads") showDownloads(false, false);
    else if (!["started", "progressing"].includes(e.state)) showDownloads(true);
  }
  const offDownload = host?.onWebviewDownloadProgress?.(recordDownload);
  listen(guest, "agpa-image-download-failed", () =>
    recordDownload({
      id: Symbol(),
      webContentsId: id(),
      filename: i18n.t("Save image"),
      state: "interrupted",
    }),
  );
  function open(tool) {
    if (!allowed()) return;
    if (tool === "find") showFind();
    if (tool === "downloads") {
      if (mode === "downloads") close(true);
      else showDownloads(false);
    }
  }
  function keys(e) {
    if (!mode || e.isComposing || e.altKey || !allowed()) return;
    if (e.key === "Escape") close(true);
    else if (mode === "find" && e.target === input && e.key === "Enter")
      find(!e.shiftKey);
    else if (
      e.ctrlKey !== e.metaKey &&
      !e.shiftKey &&
      ["f", "j"].includes(e.key.toLowerCase())
    )
      open(e.key.toLowerCase() === "f" ? "find" : "downloads");
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  document.addEventListener("keydown", keys, {
    capture: true,
    signal: abort.signal,
  });
  listen(dialog, "close", () => close());
  for (const name of [
    "did-start-navigation",
    "did-navigate",
    "did-fail-load",
    "render-process-gone",
  ])
    listen(guest, name, (e) => {
      if (e.isMainFrame !== false) close();
    });
  return {
    open,
    destroy() {
      abort.abort();
      offGuest?.();
      offDownload?.();
      close();
      bar.remove();
      style.remove();
      downloads.clear();
    },
  };
};
