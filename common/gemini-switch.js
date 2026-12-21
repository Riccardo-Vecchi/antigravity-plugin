/* Same-window Gemini guest. The native Antigravity page stays mounted. */
(() => {
  "use strict";
  const VERSION = "1.3.3";
  const i18n = globalThis.__AGPAI18n;
  const icons = globalThis.__AGPA_SWITCH_ASSETS__;
  const css = globalThis.__AGPA_GEMINI_CSS__;
  delete globalThis.__AGPA_GEMINI_CSS__;
  delete globalThis.__AGPA_SWITCH_ASSETS__;
  if (globalThis.__AGGeminiSwitch?.version === VERSION) return;
  globalThis.__AGGeminiSwitch?.destroy();
  if (!icons?.gemini || !icons?.antigravity) return;
  const GEMINI = "https://gemini.google.com/";
  const browser = globalThis.electronNative?.wcvBrowser;
  const useNative =
    location.protocol === "http:" && typeof browser?.acquire === "function";
  const PARTITION = useNative
    ? "persist:hub-browser-agpa-gemini"
    : "persist:agpa-gemini";
  let destroyed = false,
    button = null,
    dialog = null,
    guest = null,
    ready = false,
    opener = null,
    lastURL = GEMINI,
    lastError = null;
  let statusText = null,
    originText = null,
    back = null,
    forward = null,
    reload = null;
  const listeners = [];
  const viewListeners = [];
  function el(tag, attrs = {}, ...children) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") n.textContent = v;
      else n.setAttribute(k, v);
    }
    for (const c of children) if (c) n.append(c);
    i18n.attrs(n, attrs);
    return n;
  }
  function icon(name) {
    return el("img", {
      src: icons[name],
      alt: "",
      width: "20",
      height: "20",
      draggable: "false",
    });
  }
  function listen(node, event, fn) {
    node.addEventListener(event, fn);
    (node === button ? listeners : viewListeners).push(() =>
      node.removeEventListener(event, fn),
    );
  }
  const styles = el("style", { id: "agpa-gemini-styles", text: css });
  document.head.append(styles);
  function applyButton() {
    if (destroyed) return;
    const anchor = document.querySelector(
      '[data-testid="titlebar-more-actions"]',
    );
    const toolbar = document.querySelector(
      '[data-testid="pane-titlebar-toolbar"]',
    );
    if (!anchor && !toolbar) return;
    if (!button) {
      button = el(
        "button",
        {
          type: "button",
          class: "agpa-app-switch",
          "data-agpa-open-gemini": "",
          "aria-label": "Open Gemini in this window",
          title: "Gemini",
        },
        icon("gemini"),
        el("span", { text: "Gemini" }),
      );
      listen(button, "click", open);
    }
    if (anchor) {
      if (button.parentElement !== anchor.parentElement) anchor.before(button);
    } else {
      const host =
        toolbar.querySelector(":scope > .flex.items-center.gap-1") || toolbar;
      if (button.parentElement !== host) host.append(button);
    }
  }
  function update() {
    if (!guest || !ready) return;
    try {
      lastURL = guest.getURL();
      const u = new URL(lastURL);
      originText.textContent = ["https:", "http:"].includes(u.protocol)
        ? u.origin
        : i18n.t("Origin unavailable");
      originText.title = u.origin;
      back.disabled = !guest.canGoBack();
      forward.disabled = !guest.canGoForward();
    } catch {}
  }
  function hide() {
    if (!dialog?.open) return;
    guest?.hideView?.();
    dialog.removeAttribute("data-agpa-view-preparing");
    dialog.close();
    guest?.removeAttribute?.("data-agpa-view-shown");
    // Do not remove the guest: its page, draft, and session survive switching.
    if (opener?.isConnected) opener.focus();
    else button?.focus();
  }
  // Antigravity 2.40 reserves <webview> for MCP Apps. Its browser API owns
  // a separate WebContentsView, positioned in CSS pixels over this slot.
  function createNativeView(api, owner) {
    const slot = el("div", { "data-agpa-gemini-view": "", role: "region" });
    const tabKey = "agpa-gemini-" + crypto.randomUUID();
    let closed = false,
      acquired = false,
      shown = false;
    let id,
      committed = "",
      canGoBack = false,
      canGoForward = false,
      lastBounds,
      timeout;
    const emit = (type, fields = {}) =>
      slot.dispatchEvent(Object.assign(new Event(type), fields));
    const bounds = () => {
      const { x, y, width, height } = slot.getBoundingClientRect();
      return { x, y, width, height };
    };
    function fail(code = -2) {
      if (closed || lastError) return;
      clearTimeout(timeout);
      committed = "";
      slot.hideView();
      slot.disposeView();
      emit("did-fail-load", { isMainFrame: true, errorCode: code });
    }
    const resize = new ResizeObserver(() => {
      if (!shown || !owner.open) return;
      const next = bounds();
      // The first observation normally repeats the geometry already sent to show().
      if (Object.keys(next).every((key) => lastBounds[key] === next[key]))
        return;
      lastBounds = next;
      api.setBounds(tabKey, next).catch(() => fail());
    });
    function present() {
      if (closed || !acquired || !owner.open || shown) return;
      shown = true;
      slot.setAttribute("data-agpa-view-ready", "");
      emit("agpa-view-ready");
      lastBounds = bounds();
      resize.observe(slot);
      api
        .show(tabKey, lastBounds)
        .then(async (state) => {
          if (closed || !shown) return;
          if (!state || state.crashed || state.webContentsId !== id)
            return fail();
          await api.elevate?.(tabKey, "pointerdown", true);
          if (closed || !shown) return;
          owner.removeAttribute("data-agpa-view-preparing");
          slot.setAttribute("data-agpa-view-shown", "");
        })
        .catch(() => fail());
    }
    slot.isAcquired = () => acquired && !closed;
    slot.hideView = () => {
      resize.disconnect();
      owner.removeAttribute("data-agpa-view-preparing");
      if (!shown) return;
      shown = false;
      api.hide(tabKey).catch(() => {});
    };
    slot.setMenuOpen = (open) => {
      if (shown) api.setOverlayActive?.(tabKey, open).catch(() => {});
    };
    slot.getURL = () => committed;
    slot.getWebContentsId = () => id;
    slot.canGoBack = () => canGoBack;
    slot.canGoForward = () => canGoForward;
    for (const action of [
      "goBack",
      "goForward",
      "reload",
      "copy",
      "cut",
      "paste",
      "selectAll",
    ])
      slot[action] = () => api.control(tabKey, action).catch(() => {});
    slot.returnToGemini = () => {
      if (lastError) {
        hide();
        slot.disposeView();
        guest = null;
        open();
      } else if (acquired) api.navigate(tabKey, GEMINI).catch(() => fail());
    };
    const off = api.onGuestEvent((event) => {
      if (
        closed ||
        event.tabKey !== tabKey ||
        (id && event.webContentsId !== id) ||
        event.isMainFrame === false
      )
        return;
      const { type, url, webContentsId } = event;
      id = webContentsId;
      canGoBack = !!event.canGoBack;
      canGoForward = !!event.canGoForward;
      switch (type) {
        case "did-start-navigation":
        case "did-redirect-navigation":
          committed = "";
          emit("did-start-navigation", { url, isMainFrame: true });
          break;
        case "did-navigate":
        case "did-navigate-in-page":
          committed = url;
          emit(type, { url, isMainFrame: true });
          break;
        case "dom-ready":
          if (!committed || event.lastLoadError) return;
          clearTimeout(timeout);
          emit(type);
          break;
        case "did-start-loading":
        case "did-stop-loading":
          emit(type);
          break;
        case "console-message":
          if (shown && typeof event.message === "string")
            emit(type, { message: event.message });
          break;
        case "context-menu":
          if (shown) emit(type, { params: event.params });
          break;
        case "render-process-gone":
        case "did-fail-load":
          fail(event.errorCode);
          break;
      }
    });
    slot.disposeView = () => {
      if (closed) return;
      closed = true;
      clearTimeout(timeout);
      resize.disconnect();
      slot.removeAttribute("data-agpa-view-ready");
      slot.removeAttribute("data-agpa-view-shown");
      off();
      if (acquired) api.dispose(tabKey).catch(() => {});
    };
    slot.showView = () => {
      if (acquired) return present();
      if (timeout || closed) return;
      timeout = setTimeout(() => fail(-7), 30000);
      api
        .acquire({ tabKey, partition: PARTITION, initialUrl: GEMINI })
        .then((state) => {
          if (closed) return api.dispose(tabKey);
          acquired = true;
          if (!state?.webContentsId || (id && state.webContentsId !== id))
            return fail();
          id = state.webContentsId;
          if (!lastError) present();
        })
        .catch(() => fail());
    };
    return slot;
  }
  function create() {
    lastError = null;
    ready = false;
    lastURL = "";
    dialog = el("dialog", {
      class: "agpa-gemini",
      "aria-label": "Gemini web",
      "data-agpa-gemini": "",
    });
    const bar = el("div", { class: "agpa-gemini-bar" });
    back = el("button", {
      type: "button",
      class: "agpa-gemini-tool",
      "aria-label": "Back",
      title: "Back",
      text: "‹",
      disabled: "",
    });
    forward = el("button", {
      type: "button",
      class: "agpa-gemini-tool",
      "aria-label": "Forward",
      title: "Forward",
      text: "›",
      disabled: "",
    });
    reload = el("button", {
      type: "button",
      class: "agpa-gemini-tool",
      "aria-label": "Reload Gemini",
      title: "Reload",
      text: "↻",
    });
    originText = el("span", {
      class: "agpa-gemini-origin",
      text: "gemini.google.com",
    });
    statusText = el("span", {
      class: "agpa-gemini-state",
      role: "status",
      "aria-live": "polite",
      text: "Loading…",
    });
    const external = el("button", {
      type: "button",
      class: "agpa-gemini-tool",
      "aria-label": "Open Gemini in external browser",
      title: "Open Gemini in browser",
      text: "↗",
    });
    const returnButton = el(
      "button",
      {
        type: "button",
        class: "agpa-app-switch",
        "data-agpa-return-antigravity": "",
        "aria-label": "Return to Antigravity",
        title: "Return to Antigravity",
      },
      icon("antigravity"),
      el("span", { text: "Antigravity" }),
    );
    bar.append(
      back,
      forward,
      reload,
      originText,
      statusText,
      external,
      returnButton,
    );
    guest = useNative
      ? createNativeView(browser, dialog)
      : el("webview", {
          partition: PARTITION,
          webpreferences:
            "nodeIntegration=no,contextIsolation=yes,sandbox=yes,webSecurity=yes,allowRunningInsecureContent=no",
          "aria-label": "Google Gemini website",
        });
    // No preload, Node integration, popups, browser profile import, or page injection.
    listen(guest, "dom-ready", () => {
      ready = true;
      lastError = null;
      update();
    });
    listen(guest, "did-start-loading", () => {
      i18n.set(statusText, "Loading…");
    });
    listen(guest, "did-stop-loading", () => {
      if (!lastError) i18n.set(statusText, "");
      update();
    });
    listen(guest, "did-navigate", update);
    listen(guest, "did-navigate-in-page", update);
    listen(guest, "did-fail-load", (event) => {
      if (!event.isMainFrame || event.errorCode === -3) return;
      ready = false;
      lastError = `Could not load Gemini (${event.errorCode}). Try Reload or open in browser.`;
      i18n.set(
        statusText,
        "Could not load Gemini ({code}). Try Reload or open in browser.",
        { code: event.errorCode },
      );
      if (useNative) {
        const recovery = el("div", { class: "agpa-gemini-recovery" });
        reload.textContent = i18n.t("Reload");
        external.textContent = i18n.t("Open Gemini in browser");
        recovery.append(statusText, reload, external);
        guest.replaceChildren(recovery);
      }
    });
    listen(guest, "render-process-gone", () => {
      ready = false;
      i18n.set(
        statusText,
        "Gemini stopped. Return to Antigravity and reopen Gemini.",
      );
      guest.remove();
      guest = null;
    });
    // Guest will-navigate is informational: preventDefault cannot cancel it.
    // The separate host-owned identity controller labels every foreign origin.
    listen(back, "click", () => {
      if (ready && guest?.canGoBack()) guest.goBack();
    });
    listen(forward, "click", () => {
      if (ready && guest?.canGoForward()) guest.goForward();
    });
    listen(reload, "click", () => {
      if (lastError && guest?.returnToGemini) return guest.returnToGemini();
      if (guest) {
        lastError = null;
        guest.reload();
      }
    });
    listen(external, "click", () =>
      globalThis.electronNative?.openExternal(GEMINI),
    );
    listen(returnButton, "click", hide);
    listen(dialog, "cancel", (e) => {
      e.preventDefault();
      hide();
    });
    dialog.append(bar, guest);
    document.body.append(dialog);
    if (!useNative) guest.src = GEMINI;
  }
  function open() {
    if (destroyed) return;
    opener = document.activeElement;
    if (!dialog || !guest || (useNative && lastError)) {
      for (const remove of viewListeners.splice(0)) remove();
      dialog?.remove();
      create();
    }
    if (!dialog.open) {
      if (useNative && guest?.isAcquired?.())
        dialog.setAttribute("data-agpa-view-preparing", "");
      dialog.showModal();
    }
    guest.showView?.();
    update();
  }
  const observer = new MutationObserver((records) => {
    if (
      globalThis.__AGPAAffectsRegion?.(
        records,
        "[data-testid=titlebar-more-actions],[data-testid=pane-titlebar-toolbar],[data-agpa-open-gemini]",
      ) !== false
    )
      applyButton();
  });
  observer.observe(document.body, { subtree: true, childList: true });
  globalThis.__AGGeminiSwitch = {
    version: VERSION,
    reapplyButton: applyButton,
    status() {
      return {
        version: VERSION,
        buttonInstalled: !!button?.isConnected,
        visible: !!dialog?.open,
        guestCreated: !!guest,
        ready,
        origin: (() => {
          try {
            return ready ? new URL(lastURL).origin : null;
          } catch {
            return null;
          }
        })(),
        partition: PARTITION,
        error: lastError,
      };
    },
    destroy() {
      destroyed = true;
      observer.disconnect();
      for (const remove of [...listeners, ...viewListeners]) remove();
      hide();
      guest?.disposeView?.();
      dialog?.remove();
      button?.remove();
      styles.remove();
      delete globalThis.__AGGeminiSwitch;
    },
  };
  applyButton();
})();
