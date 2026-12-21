"use strict";

// Serialized into the main renderer. Keep this probe read-only and self-contained.
function readRendererState() {
  if (
    globalThis.top !== globalThis ||
    // WebContentsView tabs also appear as page targets, including localhost sites.
    typeof globalThis.electronNative?.executeJavaScriptInIsolatedWorld !==
      "function" ||
    !/^https?:\/\/127\.0\.0\.1:\d+$/.test(location.origin)
  )
    return null;

  let guestId = null;
  try {
    guestId =
      document
        .querySelector("[data-agpa-gemini] webview")
        ?.getWebContentsId() || null;
  } catch {
    // Electron does not expose a guest ID until the webview is attached.
  }
  const signature = [
    "[data-testid=settings-button]",
    "[data-testid=sidebar-toggle]",
    "[data-testid=titlebar-more-actions]",
    "[data-testid=pane-titlebar-toolbar]",
    "[data-testid=settings-nav-item-General]",
    "#agpa-styles",
    "#agpa-app-settings-styles",
  ]
    .map((selector) => Number(!!document.querySelector(selector)))
    .join("");
  return {
    origin: location.origin,
    hidden: document.hidden,
    guestId,
    signature,
    shortcutRules: globalThis.__AGPAShortcutRules?.version,
    regionFilter: globalThis.__AGPAAffectsRegion?.version,
    sidebarLayout: globalThis.__AGPASidebarLayoutVersion,
    nativeMcp: !!globalThis.__AGNativeMcp,
    switchStyles: !!document.getElementById("agpa-gemini-styles"),
    chromeVersion: document
      .getElementById("agpa-window-chrome-styles")
      ?.getAttribute("data-version"),
    versions: {
      appearance: globalThis.__AGProjectAppearance?.version,
      projectPresentation: globalThis.__AGProjectPresentation?.version,
      i18n: globalThis.__AGPAI18n?.version,
      updates: globalThis.__AGPluginUpdates?.version,
      geminiSwitch: globalThis.__AGGeminiSwitch?.version,
      headerPlacement: globalThis.__AGHeaderPlacement?.version,
      inline: globalThis.__AGGeminiInline?.version,
      geminiOrigin: globalThis.__AGGeminiOrigin?.version,
      settings: globalThis.__AGAppSettings?.version,
      shortcuts: globalThis.__AGShortcuts?.version,
      settingsNavigation: globalThis.__AGSettingsNavigation?.version,
      computerUse: globalThis.__AGComputerUse?.version,
      models: globalThis.__AGModelUI?.version,
      modelControls: globalThis.__AGModelControls?.version,
      teamworkBadge: globalThis.__AGTeamworkBadge?.version,
      companion: globalThis.__AGCompanion?.version,
      workspace: globalThis.__AGWorkspace?.version,
      library: globalThis.__AGLibrary?.version,
    },
  };
}

// A toolbar or dialog can be replaced as a whole, including its parent.
// Inspect only the changed subtrees, never the entire chat transcript.
function affectsRegion(records, selector) {
  const seen = records.length > 2 ? new Set() : null;
  function containsRegion(nodes) {
    for (const node of nodes) {
      if (
        node.nodeType === 1 &&
        (node.matches(selector) ||
          (node.firstElementChild && node.querySelector(selector)))
      )
        return true;
    }
    return false;
  }
  for (const { target, addedNodes, removedNodes } of records) {
    const el = target.nodeType === 1 ? target : target.parentElement;
    if (el && (!seen || !seen.has(el))) {
      seen?.add(el);
      if (el.closest(selector)) return true;
    }
    if (
      (addedNodes.length && containsRegion(addedNodes)) ||
      (removedNodes.length && containsRegion(removedNodes))
    )
      return true;
  }
  return false;
}

const regionFilterVersion = 2;
module.exports = {
  rendererProbe: `(${readRendererState.toString()})()`,
  regionFilterVersion,
  installRegionFilter: `globalThis.__AGPAAffectsRegion=Object.assign(${affectsRegion.toString()},{version:${regionFilterVersion}});true`,
};
