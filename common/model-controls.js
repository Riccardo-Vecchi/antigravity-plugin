/* Separate model/effort controls, delegating selection to native menu items. */
(() => {
  "use strict";
  const VERSION = "1.3.17";
  if (globalThis.__AGModelControls?.version === VERSION) return;
  globalThis.__AGModelControls?.destroy();
  const rules = globalThis.__AGPA_MODEL_CONTROLS__;
  const teamworkIcon = globalThis.__AGPA_TEAMWORK_ICON__;
  delete globalThis.__AGPA_TEAMWORK_ICON__;
  const swarm = globalThis.__AGPA_SWARM_FACTORY__();
  delete globalThis.__AGPA_MODEL_CONTROLS__;
  delete globalThis.__AGPA_SWARM_FACTORY__;
  const i18n = globalThis.__AGPAI18n;
  const controls = new Map(),
    unsupported = new Set(),
    swarmControls = new Map(),
    masterLevels = new Set();
  const selectedModel = (trigger) => rules.selectionFor(trigger, masterLevels);
  let session = null,
    stopped = false,
    scheduled = false,
    bypass = false,
    modeBusy = null;
  const attributes = [
    "data-agpa-composer-footer",
    "data-agpa-footer-flat",
    "data-agpa-footer-model",
    "data-agpa-footer-context",
    "data-agpa-footer-permission",
    "data-agpa-footer-tail",
    "data-agpa-effort-suffix",
    "data-agpa-native-effort-menu",
    "data-agpa-native-model-row",
    "data-agpa-keep-effort-chevron",
  ];
  const mark = (node, attribute) => {
    if (!node.hasAttribute(attribute)) node.setAttribute(attribute, "");
  };
  const t = (key, values) => i18n.t(key, values);
  function element(tag, attributes = {}, text) {
    const node = document.createElement(tag);
    node.setAttribute("data-agpa-effort-ui", "");
    for (const [key, value] of Object.entries(attributes))
      node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  const saved = (base) =>
    globalThis.__AGModelUI?.status().preferences.models[base]?.effort;
  async function remember(base, value) {
    if (saved(base) !== value)
      await globalThis.__AGModelUI?.setEffort(base, value);
  }
  const tick = () => new Promise((resolve) => setTimeout(resolve, 20));
  async function until(read, current) {
    const deadline = Date.now() + (current.origin.masterSummary ? 5000 : 3000);
    while (!stopped && session === current && Date.now() < deadline) {
      const result = read();
      if (result) return result;
      await tick();
    }
    throw Error("Native model menu unavailable");
  }
  function close({ native = true, focus = false } = {}) {
    const current = session;
    session = null;
    document.documentElement.removeAttribute("data-agpa-effort-bridge");
    if (!current) return;
    try {
      current.popup?.hidePopover();
    } catch {
      /* Native menu was already removed. */
    }
    current.popup?.remove();
    current.button?.setAttribute("aria-expanded", "false");
    current.button?.removeAttribute("aria-busy");
    if (
      native &&
      current.trigger.isConnected &&
      current.trigger.getAttribute("aria-expanded") === "true"
    )
      current.trigger.click();
    if (focus)
      queueMicrotask(
        () => current.button?.isConnected && current.button.focus(),
      );
  }
  function fallback(current, unsupportedMenu = true) {
    if (session !== current) return;
    close({ native: false });
    // A new/unsupported native menu keeps working instead of accepting a fake level.
    if (unsupportedMenu && !current.origin.masterSummary)
      unsupported.add(current.base);
    schedule();
    if (current.preferred && current.group?.isConnected) {
      bypass = true;
      try {
        current.group.click();
      } finally {
        bypass = false;
      }
    } else current.group?.focus();
  }
  function sameSelection(selection, origin) {
    return (
      selection?.base === origin.base &&
      (origin.masterSummary
        ? selection.masterSummary === origin.masterSummary
        : selection.effortLabel === origin.effortLabel)
    );
  }
  async function commit(current, index) {
    if (session !== current || current.committing) return;
    const option = current.options[index];
    if (!option?.row?.isConnected || !current.trigger.isConnected) {
      close();
      return;
    }
    const before = selectedModel(current.trigger);
    if (!sameSelection(before, current.origin)) {
      close();
      return;
    }
    if (current.base === before.base && option.label === current.activeLevel) {
      close({ focus: true });
      return;
    }
    current.committing = true;
    if (current.range) current.range.disabled = true;
    try {
      option.row.click();
      await until(() => {
        const selected = selectedModel(current.trigger);
        if (selected?.base !== current.base) return false;
        return current.master
          ? selected.masterSummary === current.master + " " + option.label
          : selected.effortLabel === option.label;
      }, current);
      close({ focus: !current.preferred });
      if (!current.master) await remember(current.base, option.value);
    } finally {
      if (session === current) close({ focus: !current.preferred });
      schedule();
    }
  }
  function position(current) {
    if (!current.popup || !current.button.isConnected) return;
    const anchor = current.button.getBoundingClientRect(),
      popup = current.popup.getBoundingClientRect();
    current.popup.style.left =
      Math.max(
        8,
        Math.min(
          anchor.right - popup.width,
          window.innerWidth - popup.width - 8,
        ),
      ) + "px";
    current.popup.style.top = Math.max(8, anchor.top - popup.height - 8) + "px";
    if (anchor.top < popup.height + 16)
      current.popup.style.top =
        Math.min(anchor.bottom + 8, window.innerHeight - popup.height - 8) +
        "px";
  }
  function paintValue(current, index) {
    const option = current.options[index];
    current.value.textContent = option.label;
    current.popup.toggleAttribute(
      "data-agpa-extra-effort",
      option.value === "xhigh" || option.value === "extra",
    );
    current.range.setAttribute("aria-valuetext", option.label);
    current.range.style.setProperty(
      "--effort-fill",
      (index / Math.max(1, current.options.length - 1)) * 100 + "%",
    );
    for (const [n, dot] of [...current.dots.children].entries())
      dot.toggleAttribute("data-active", n <= index);
  }
  function showSlider(current) {
    const popup = element("div", {
      popover: "manual",
      role: "dialog",
      "aria-label": t("Reasoning effort"),
      class: "agpa-effort-popup",
    });
    const heading = element("div", { class: "agpa-effort-heading" });
    const labels = element("div", { class: "agpa-effort-labels" });
    current.value = element("strong");
    labels.append(
      current.value,
      element(
        "span",
        { class: "agpa-effort-model" },
        current.master || current.base,
      ),
    );
    const dismiss = element(
      "button",
      { type: "button", class: "agpa-effort-close", "aria-label": t("Close") },
      "×",
    );
    dismiss.addEventListener("click", () => close({ focus: true }));
    heading.append(labels, dismiss);
    const track = element("div", { class: "agpa-effort-track" });
    current.range = element("input", {
      type: "range",
      min: "0",
      max: String(current.options.length - 1),
      step: "1",
      "aria-label": t("Reasoning effort"),
    });
    current.dots = element("div", {
      class: "agpa-effort-dots",
      "aria-hidden": "true",
    });
    for (const option of current.options)
      current.dots.append(element("span", { title: option.label }));
    track.append(current.range, current.dots);
    const extremes = element("div", {
      class: "agpa-effort-extremes",
      "aria-hidden": "true",
    });
    extremes.append(
      element("span", {}, current.options[0].label),
      element("span", {}, current.options.at(-1).label),
    );
    popup.append(heading, track, extremes);
    current.popup = popup;
    // Keeping this a DOM descendant of the native submenu preserves its focus /
    // outside-dismiss behavior. The top layer paints it above the cloaked menus.
    current.menu.append(popup);
    const chosen = current.options.findIndex((option) => option.selected);
    const index = Math.max(
      0,
      chosen < 0
        ? current.options.findIndex(
            (option) => option.label === current.activeLevel,
          )
        : chosen,
    );
    current.range.value = String(index);
    paintValue(current, index);
    current.range.addEventListener("input", () =>
      paintValue(current, Number(current.range.value)),
    );
    current.range.addEventListener("change", () => {
      if (!current.keyboardEditing)
        commit(current, Number(current.range.value)).catch(() => close());
    });
    popup.showPopover();
    position(current);
    current.range.focus({ preventScroll: true });
    current.button.removeAttribute("aria-busy");
    current.button.setAttribute("aria-expanded", "true");
  }
  async function openSubmenu(row, current) {
    if (!row || row.matches("[aria-disabled=true],[data-disabled]"))
      throw Error("Native menu row unavailable");
    row.focus({ preventScroll: true });
    for (const type of ["keydown", "keyup"])
      row.dispatchEvent(
        new KeyboardEvent(type, {
          key: "ArrowRight",
          code: "ArrowRight",
          keyCode: 39,
          bubbles: true,
        }),
      );
    return until(
      () =>
        [...document.querySelectorAll("[role=menu]")].find(
          (menu) =>
            menu.getAttribute("aria-labelledby") === row.id &&
            !menu.hasAttribute("data-closed"),
        ),
      current,
    );
  }
  async function openMasterEffort(current) {
    const masterMenu = await openSubmenu(current.group, current);
    const candidates = await until(() => {
      const rows = [
        ...masterMenu.querySelectorAll(
          "[data-testid=orchestrator-picker-row][data-model-base]",
        ),
      ];
      if (!rows.length) return;
      return rows.filter((row) =>
        current.origin.masterSummary.startsWith(row.dataset.modelBase + " "),
      );
    }, current);
    // Validate the exact master and current level using the host's own menu.
    const exact = candidates.find(
      (row) => row.dataset.modelBase === current.origin.master,
    );
    const row = exact || (candidates.length === 1 ? candidates[0] : null);
    if (!row) return;
    const menu = await openSubmenu(row, current);
    const master = row.dataset.modelBase;
    const activeLevel = current.origin.masterSummary.slice(master.length + 1);
    const options = await until(() => {
      const ready = rules.optionsFor(menu, "orchestrator-picker-effort");
      return ready.some((option) => option.label === activeLevel) && ready;
    }, current);
    options.forEach(({ label }) => masterLevels.add(label));
    return { menu, master, activeLevel, options };
  }
  async function open(trigger, button, preferred, group) {
    close();
    const origin = selectedModel(trigger);
    if (!origin || !trigger.isConnected) return;
    const current = {
      trigger,
      button,
      origin,
      base:
        group?.querySelector("[data-testid=model-selector-effort-group]")
          ?.dataset.modelBase || origin.base,
      preferred,
      group,
      activeLevel: origin.effortLabel,
    };
    session = current;
    button?.setAttribute("aria-busy", "true");
    document.documentElement.setAttribute("data-agpa-effort-bridge", "");
    try {
      if (trigger.getAttribute("aria-expanded") !== "true") trigger.click();
      current.group = await until(() => {
        const panel = document.querySelector(
          "[data-testid=model-selector-panel]",
        );
        if (!preferred && origin.masterSummary)
          return panel?.querySelector(
            "[data-testid=model-selector-orchestrator]",
          );
        return [
          ...(panel?.querySelectorAll(
            "[data-testid=model-selector-effort-group]",
          ) || []),
        ]
          .find((node) => node.dataset.modelBase === current.base)
          ?.closest("[role=menuitem]");
      }, current);
      if (!preferred && origin.masterSummary) {
        const native = await openMasterEffort(current);
        if (!native) {
          fallback(current);
          return;
        }
        Object.assign(current, native);
      } else {
        current.menu = await openSubmenu(current.group, current);
        current.options = rules.optionsFor(current.menu);
      }
      if (!current.options.length) {
        fallback(current);
        return;
      }
      if (preferred) {
        const index = current.options.findIndex(
          (option) => option.value === preferred,
        );
        if (index < 0) {
          fallback(current, false);
          return;
        }
        await commit(current, index);
      } else {
        showSlider(current);
      }
    } catch {
      // Slow or interrupted native rendering is transient, not proof that the
      // model lacks effort support. Keep the control available for another try.
      fallback(current, false);
    }
  }
  function hideNativeEfforts() {
    for (const menu of document.querySelectorAll("[role=menu]")) {
      const group = document.getElementById(
        menu.getAttribute("aria-labelledby"),
      );
      const base = group?.querySelector(
        "[data-testid=model-selector-effort-group]",
      )?.dataset.modelBase;
      if (
        !base ||
        !menu.querySelector("[data-testid=model-selector-effort-option]")
      )
        continue;
      if (unsupported.has(base) || !rules.optionsFor(menu).length) {
        mark(group, "data-agpa-keep-effort-chevron");
        continue;
      }
      mark(menu, "data-agpa-native-effort-menu");
      mark(group, "data-agpa-native-model-row");
      if (!session && menu.contains(document.activeElement))
        group.focus({ preventScroll: true });
    }
  }
  function apply() {
    scheduled = false;
    if (stopped) return;
    if (session && !session.committing) {
      const selected = selectedModel(session.trigger);
      if (
        !session.trigger.isConnected ||
        (session.popup &&
          (!session.menu.isConnected ||
            session.trigger.getAttribute("aria-expanded") !== "true" ||
            !sameSelection(selected, session.origin)))
      )
        close({ native: false });
    }
    for (const [trigger, button] of controls) {
      const selection = trigger.isConnected && selectedModel(trigger);
      if (
        !selection ||
        !(selection.effortLabel || selection.masterSummary) ||
        unsupported.has(selection.base)
      ) {
        button.remove();
        controls.delete(trigger);
        trigger.querySelector("[data-agpa-master-label]")?.remove();
        trigger
          .querySelector("[data-agpa-effort-suffix]")
          ?.removeAttribute("data-agpa-effort-suffix");
      }
    }
    for (const trigger of document.querySelectorAll(
      "[data-testid=model-selector-trigger]",
    )) {
      const selection = selectedModel(trigger);
      const permission = (() => {
        let root = trigger.parentElement;
        while (root && !root.classList.contains("@container/input-footer"))
          root = root.parentElement;
        return root?.querySelector(
          "[data-testid=permissions-selector-trigger]",
        );
      })();
      const layout = rules.layoutFor(trigger, permission);
      if (layout) {
        mark(layout.footer, "data-agpa-composer-footer");
        for (const node of layout.flatten) mark(node, "data-agpa-footer-flat");
        for (const node of layout.tail) mark(node, "data-agpa-footer-tail");
        mark(trigger, "data-agpa-footer-model");
        mark(permission, "data-agpa-footer-permission");
        if (layout.context) mark(layout.context, "data-agpa-footer-context");
      }
      syncSwarm(trigger);
      if (
        !selection ||
        !(selection.effortLabel || selection.masterSummary) ||
        unsupported.has(selection.base)
      )
        continue;
      let button = controls.get(trigger);
      if (!button) {
        button = element("button", {
          type: "button",
          class: "agpa-effort-trigger",
          "aria-haspopup": "dialog",
          "aria-expanded": "false",
        });
        const label = element("span", { class: "agpa-effort-label" }),
          arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        for (const [key, value] of Object.entries({
          width: 10,
          height: 10,
          viewBox: "0 0 14 14",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.4",
          "aria-hidden": "true",
        }))
          arrow.setAttribute(key, value);
        const path = document.createElementNS(arrow.namespaceURI, "path");
        path.setAttribute("d", "M3 8.5 7 4.5 11 8.5");
        arrow.append(path);
        button.append(label, arrow);
        button.addEventListener("pointerdown", (event) =>
          event.preventDefault(),
        );
        button.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          session?.trigger === trigger
            ? close({ focus: true })
            : open(trigger, button);
        });
        trigger.after(button);
        controls.set(trigger, button);
      }
      const label = selection.effortLabel || t("Reasoning effort");
      if (button.firstElementChild.textContent !== label)
        button.firstElementChild.textContent = label;
      button.setAttribute(
        "aria-label",
        selection.effortLabel
          ? t("Reasoning effort: {effort}", { effort: label })
          : t("Reasoning effort"),
      );
      button.toggleAttribute(
        "data-agpa-extra-effort",
        /^extra(?: high)?$/i.test(label),
      );
      button.title = t("Reasoning effort");
      button.disabled = trigger.disabled;
      let masterLabel = trigger.querySelector("[data-agpa-master-label]");
      if (selection.master && selection.suffix) {
        if (!masterLabel)
          masterLabel = element("span", {
            "data-agpa-master-label": "",
            "aria-hidden": "true",
          });
        if (masterLabel.textContent !== " " + selection.master)
          masterLabel.textContent = " " + selection.master;
        if (masterLabel.previousElementSibling !== selection.suffix)
          selection.suffix.after(masterLabel);
      } else {
        masterLabel?.remove();
      }
      selection.suffix?.toggleAttribute(
        "data-agpa-effort-suffix",
        !!selection.effortLabel,
      );
    }
    for (const [trigger, control] of swarmControls) {
      if (trigger.isConnected && swarm.editorFor(trigger)) continue;
      control.group.remove();
      control.menu.remove();
      control.error?.remove();
      swarmControls.delete(trigger);
    }
    hideNativeEfforts();
  }
  function schedule() {
    if (!scheduled && !stopped) {
      scheduled = true;
      queueMicrotask(apply);
    }
  }
  const modes = [
    { id: "swarm", icon: "🐝", label: "Swarm" },
    { id: "boost", icon: "🚀", label: "Boost" },
    { id: "teamwork", image: teamworkIcon, label: "Teamwork" },
  ];
  function modeIcon(mode) {
    return mode.image
      ? element("img", { src: mode.image, alt: "", width: "16", height: "16" })
      : document.createTextNode(mode.icon || "");
  }
  function syncSwarm(trigger) {
    if (!swarm.editorFor(trigger)) return;
    let control = swarmControls.get(trigger);
    if (!control) {
      const group = element("div", { class: "agpa-multi-agent" });
      const button = element("button", {
        type: "button",
        class: "agpa-swarm-trigger",
        "data-agpa-swarm-trigger": "",
      });
      const glyph = element("span", {
        class: "agpa-mode-icon",
        "aria-hidden": "true",
      });
      button.append(glyph);
      const arrow = element("button", {
        type: "button",
        class: "agpa-multi-agent-arrow",
        "aria-label": t("Multi-agent modes"),
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        title: t("Multi-agent modes"),
      });
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 12 12");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(svg.namespaceURI, "path");
      path.setAttribute("d", "M3 4.5 6 7.5 9 4.5");
      svg.append(path);
      arrow.append(svg);
      const menu = element("div", {
        class: "agpa-multi-agent-menu",
        popover: "auto",
        role: "menu",
        "aria-label": t("Multi-agent modes"),
      });
      const heading = element(
        "div",
        {
          class: "agpa-multi-agent-heading",
          "aria-hidden": "true",
        },
        t("Multi-agent modes"),
      );
      menu.append(heading);
      const rows = [];
      menu.id = "agpa-modes-" + crypto.randomUUID();
      arrow.setAttribute("popoverTarget", menu.id);
      arrow.setAttribute("aria-controls", menu.id);
      function positionMenu() {
        const rect = arrow.getBoundingClientRect();
        menu.style.left =
          Math.max(
            8,
            Math.min(
              rect.right - menu.offsetWidth,
              innerWidth - menu.offsetWidth - 8,
            ),
          ) + "px";
        menu.style.top =
          (rect.top >= menu.offsetHeight + 8
            ? rect.top - menu.offsetHeight - 6
            : Math.min(rect.bottom + 6, innerHeight - menu.offsetHeight - 8)) +
          "px";
      }
      menu.addEventListener("beforetoggle", (event) => {
        if (event.newState === "open") close();
      });
      menu.addEventListener("toggle", () => {
        const open = menu.matches(":popover-open");
        arrow.setAttribute("aria-expanded", String(open));
        if (open) {
          positionMenu();
          (menu.querySelector('[aria-checked="true"]') || rows[0]).focus();
        }
      });
      menu.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          menu.hidePopover();
          arrow.focus();
          return;
        }
        const index = rows.indexOf(document.activeElement);
        if (event.key === "ArrowDown") rows[(index + 1) % rows.length].focus();
        else if (event.key === "ArrowUp")
          rows[(index + rows.length - 1) % rows.length].focus();
        else if (event.key === "Home") rows[0].focus();
        else if (event.key === "End") rows.at(-1).focus();
        else return;
        event.preventDefault();
        event.stopPropagation();
      });
      async function toggle(mode) {
        if (modeBusy) return;
        if (menu.matches(":popover-open")) menu.hidePopover();
        close();
        modeBusy = trigger;
        control.error?.remove();
        control.error = null;
        schedule();
        try {
          const changed = await swarm
            .set(trigger, !swarm.active(trigger, mode), mode)
            .catch(() => false);
          if (changed || !button.isConnected) return;
          control.error = element(
            "span",
            { role: "status", class: "agpa-swarm-error" },
            t("Could not change the mode. Use /{mode} in the message input.", {
              mode,
            }),
          );
          group.after(control.error);
        } finally {
          modeBusy = null;
          schedule();
        }
      }
      for (const mode of modes) {
        const item = element("button", {
          type: "button",
          role: "menuitemcheckbox",
          "aria-checked": "false",
          "data-mode": mode.id,
        });
        const icon = element("span", {
          class: "agpa-mode-icon",
          "aria-hidden": "true",
        });
        icon.append(modeIcon(mode));
        item.append(icon, mode.label);
        item.addEventListener("click", () => toggle(mode.id));
        rows.push(item);
        menu.append(item);
      }
      control = {
        group,
        button,
        glyph,
        arrow,
        menu,
        positionMenu,
        rows,
        displayedMode: null,
        error: null,
      };
      swarmControls.set(trigger, control);
      group.append(button, arrow);
      trigger.after(group);
      document.body.append(menu);
      button.addEventListener("pointerdown", (event) => event.preventDefault());
      button.addEventListener("click", () => toggle(control.displayedMode.id));
    }
    const active = modes.find(({ id }) => swarm.active(trigger, id));
    const displayed = active || modes[0];
    if (control.displayedMode !== displayed) {
      control.displayedMode = displayed;
      control.glyph.replaceChildren(modeIcon(displayed));
      control.button.setAttribute("aria-label", displayed.label);
      control.button.title = displayed.label + " (/" + displayed.id + ")";
    }
    const menuLabel = t("Multi-agent modes");
    const heading = control.menu.firstElementChild;
    if (heading.textContent !== menuLabel) {
      heading.textContent = menuLabel;
      control.menu.setAttribute("aria-label", menuLabel);
      control.arrow.setAttribute("aria-label", menuLabel);
      control.arrow.title = menuLabel;
    }
    const pressed = String(Boolean(active));
    if (control.button.getAttribute("aria-pressed") !== pressed)
      control.button.setAttribute("aria-pressed", pressed);
    for (const item of control.rows)
      item.setAttribute(
        "aria-checked",
        String(swarm.active(trigger, item.dataset.mode)),
      );
    control.arrow.toggleAttribute(
      "data-active",
      Boolean(active && active.id !== "swarm"),
    );
    control.arrow.disabled = control.button.disabled =
      trigger.disabled || Boolean(modeBusy);
    control.button.toggleAttribute("aria-busy", modeBusy === trigger);
  }
  function click(event) {
    if (
      bypass ||
      session ||
      event.target.closest?.("[data-agpa-model-ui],[data-agpa-effort-ui]")
    )
      return;
    const option =
      event.target.closest?.("[data-testid=model-selector-effort-option]") ||
      event.target
        .closest?.("[role=menuitemradio]")
        ?.querySelector("[data-testid=model-selector-effort-option]");
    if (option) {
      const menu = option.closest("[role=menu]"),
        group = document.getElementById(menu?.getAttribute("aria-labelledby"));
      const base = group?.querySelector(
        "[data-testid=model-selector-effort-group]",
      )?.dataset.modelBase;
      if (base && !option.closest("[aria-disabled=true],[data-disabled]"))
        setTimeout(() => {
          const trigger = [
            ...document.querySelectorAll(
              "[data-testid=model-selector-trigger]",
            ),
          ].find((node) => selectedModel(node)?.base === base);
          if (selectedModel(trigger)?.effortLabel === option.textContent.trim())
            remember(base, option.dataset.effort).catch(() => {});
        }, 80);
      return;
    }
    const group = event.target.closest?.("[role=menuitem][aria-haspopup=menu]");
    const base = group?.querySelector(
        "[data-testid=model-selector-effort-group]",
      )?.dataset.modelBase,
      preferred = base && saved(base);
    if (
      !preferred ||
      unsupported.has(base) ||
      group.getAttribute("aria-disabled") === "true" ||
      group.hasAttribute("data-disabled")
    )
      return;
    const trigger = document.querySelector(
      "[data-testid=model-selector-trigger][aria-expanded=true]",
    );
    if (!trigger) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    open(trigger, controls.get(trigger), preferred, group);
  }
  // The host's click selects the master with its native effort. Only the
  // dedicated slider should open the third level of the picker.
  const masterRowSelector = "[data-testid=orchestrator-picker-row]";
  const masterHoverEvents = [
    "pointerover",
    "pointerenter",
    "pointermove",
    "mouseover",
    "mouseenter",
    "mousemove",
  ];
  function suppressMasterHover(event) {
    if (!session && event.target.closest?.(masterRowSelector))
      event.stopImmediatePropagation();
  }
  function keyboard(event) {
    const current = session;
    const master = !current && event.target.closest?.(masterRowSelector);
    if (master && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const submenuKey =
        getComputedStyle(master).direction === "rtl"
          ? "ArrowLeft"
          : "ArrowRight";
      if ([submenuKey, "Enter", " "].includes(event.key)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (
          event.key !== submenuKey &&
          !event.repeat &&
          !master.matches("[aria-disabled=true],[data-disabled]")
        )
          master.click();
        return;
      }
    }
    if (current?.popup && event.target.closest?.("[data-agpa-effort-ui]")) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        close({ focus: true });
        return;
      }
      if (
        event.target === current.range &&
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
        ].includes(event.key)
      ) {
        current.keyboardEditing = true;
        event.stopImmediatePropagation();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        event.stopImmediatePropagation();
        (event.target === current.range
          ? current.popup.querySelector("button")
          : current.range
        ).focus();
        return;
      }
    }
    // CSS ordering does not change DOM Tab order. Match the visible toolbar order.
    if (event.key !== "Tab" || event.ctrlKey || event.altKey || event.metaKey)
      return;
    const nativeGroup = event.target.closest?.("[data-agpa-native-model-row]");
    if (nativeGroup && event.key === "ArrowRight" && !session) {
      event.preventDefault();
      event.stopImmediatePropagation();
      nativeGroup.click();
      return;
    }
    const footer = event.target.closest?.("[data-agpa-composer-footer]");
    if (!footer || document.querySelector("[role=menu][data-open]")) return;
    const buttons = [...footer.querySelectorAll("button:not(:disabled)")]
      .filter((node) => node.tabIndex >= 0 && node.getClientRects().length)
      .sort(
        (a, b) =>
          a.getBoundingClientRect().top - b.getBoundingClientRect().top ||
          a.getBoundingClientRect().left - b.getBoundingClientRect().left,
      );
    const index = buttons.indexOf(event.target),
      next = index + (event.shiftKey ? -1 : 1);
    if (index >= 0 && next >= 0 && next < buttons.length) {
      event.preventDefault();
      event.stopImmediatePropagation();
      buttons[next].focus();
    }
  }
  function keyup(event) {
    if (session?.keyboardEditing && event.target === session.range) {
      session.keyboardEditing = false;
      event.stopImmediatePropagation();
      commit(session, Number(session.range.value)).catch(() => close());
    }
  }
  const style = element("style");
  style.textContent = `
  [data-agpa-composer-footer]{gap:4px!important;flex-wrap:wrap}
  [data-agpa-footer-flat]{display:contents!important}
  [data-agpa-footer-model]{order:20;margin-inline-start:auto;color:var(--foreground,#ededed)!important;font-weight:500;max-width:min(52%,320px)!important}
  [data-agpa-footer-context]{order:19;margin-inline-start:auto}
  [data-agpa-composer-footer]:has([data-agpa-footer-context]) [data-agpa-footer-model]{margin-inline-start:0}
  [data-agpa-footer-permission]{order:1}
  [data-agpa-footer-tail]{order:40}
  [data-agpa-effort-suffix]{display:none!important}
  [data-agpa-master-label]{color:var(--muted-foreground,#aaa)}
  [data-agpa-native-effort-menu]{visibility:hidden!important;pointer-events:none!important}
  /* The picker mounts before lazy effort submenus. Hide the native level on first paint. */
  [data-testid=model-selector-panel] [data-testid=model-selector-effort-group]+span.shrink-0:not(.rounded-full,[data-tooltip-id]):not(:has(*)),
  [data-agpa-native-model-row] [data-testid=model-selector-effort-group]+span{display:none!important}
  [data-testid=model-selector-panel] [role=menuitem]:has([data-testid=model-selector-effort-group]):not([data-agpa-keep-effort-chevron])
  > span:is(.opacity-50:has(>svg),:has(> svg path[d^="M517.85-480"])){display:none!important}
  [data-testid=model-selector-orchestrator] > span:is(.opacity-50:has(>svg),:has(> svg path[d^="M517.85-480"])),
  [data-testid=orchestrator-picker-row] > span:is(.opacity-50:has(>svg),:has(> svg path[d^="M517.85-480"])),
  [data-testid=orchestrator-picker-row] > span > span.shrink-0:not(:has(*)),
  :root:not([data-agpa-effort-bridge]) [role=menu]:has([data-testid=orchestrator-picker-effort]){
    display:none!important
  }
  [data-testid=orchestrator-picker-row]:hover:not([data-disabled],[aria-disabled=true]){
    background:var(--secondary,#303030)
  }
  .agpa-effort-trigger{display:inline-flex;align-items:center;gap:3px;order:21;height:28px;flex-shrink:0;border:0;border-radius:999px;background:transparent;color:var(--muted-foreground,#999);font:inherit;font-size:12px;padding:0 8px;cursor:pointer;white-space:nowrap}
  .agpa-effort-trigger[aria-busy=true]{cursor:progress;opacity:.7}
  .agpa-effort-trigger:hover,.agpa-effort-trigger[aria-expanded=true]{background:var(--secondary,#303030);color:var(--foreground,#eee)}
  .agpa-effort-trigger:focus-visible{outline:2px solid #398bdb;outline-offset:2px}.agpa-effort-trigger:disabled{opacity:.5;cursor:default}
  .agpa-multi-agent{order:22;display:flex;align-items:center;flex:none;border-radius:999px}
  .agpa-swarm-trigger{display:inline-grid;place-items:center;width:28px;height:28px;flex:none;border:0;border-radius:50%;background:transparent;color:inherit;font:15px system-ui;cursor:pointer}
  .agpa-mode-icon{display:inline-grid;place-items:center;width:16px;height:16px;flex:none}.agpa-mode-icon img{display:block}
  .agpa-swarm-trigger[aria-pressed=false]>span{opacity:.55}.agpa-swarm-trigger:hover,.agpa-swarm-trigger[aria-pressed=true]{background:#e3ad2426}.agpa-swarm-trigger[aria-pressed=true]{box-shadow:inset 0 0 0 1px #e3ad2466}.agpa-swarm-trigger:focus-visible{outline:2px solid #398bdb}.agpa-swarm-trigger[aria-busy]{cursor:progress}.agpa-swarm-error{order:50;color:#f3a4aa;font-size:11px;flex-basis:100%;padding:4px 8px}
  .agpa-multi-agent-arrow{display:grid;place-items:center;width:19px;height:26px;border:0;border-radius:7px;background:transparent;color:var(--muted-foreground,#aaa);cursor:pointer;padding:0}
  .agpa-multi-agent-arrow svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
  .agpa-multi-agent-arrow:is(:hover,[aria-expanded=true]){background:var(--secondary,#333);color:var(--foreground,#eee)}
  .agpa-multi-agent-arrow[data-active]{color:#edbc5b}
  .agpa-multi-agent-arrow:focus-visible,.agpa-multi-agent-menu button:focus-visible{outline:2px solid #398bdb;outline-offset:-2px}
  .agpa-multi-agent-menu{position:fixed;inset:auto;margin:0;padding:4px;min-width:132px;border:1px solid var(--border,#444);border-radius:10px;background:var(--popover,#242424);color:var(--popover-foreground,#eee);box-shadow:0 8px 24px #0005}
  .agpa-multi-agent-heading{padding:4px 8px 5px;color:var(--muted-foreground,#aaa);font:500 11px/1.35 system-ui}
  .agpa-multi-agent-menu button{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:6px;background:none;color:inherit;font:13px system-ui;text-align:start;cursor:pointer}
  .agpa-multi-agent-menu button:is(:hover,:focus-visible){background:var(--secondary,#333)}
  .agpa-multi-agent-menu button[aria-checked=true]::after{content:"✓";margin-inline-start:auto;color:#edbc5b}
  :root[data-agpa-effort-bridge] [role=menu]{opacity:0!important;pointer-events:none!important}
  .agpa-effort-popup{position:fixed;inset:auto;margin:0;width:252px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:12px;border:1px solid var(--border,#444);border-radius:16px;background:var(--card,#252525);color:var(--foreground,#eee);font:12px/1.4 system-ui,sans-serif;box-shadow:0 10px 30px #0005;pointer-events:auto!important;opacity:1!important;visibility:visible!important}
  .agpa-effort-trigger[data-agpa-extra-effort]{color:#d4b1ff;background:#8f46df26;box-shadow:inset 0 0 0 1px #9e5bef45}
  .agpa-effort-trigger[data-agpa-extra-effort]:is(:hover,[aria-expanded=true]){background:#8f46df42}
  .agpa-effort-popup[data-agpa-extra-effort]{border-color:#9c65df80;--effort-color:#a464f6}
  .agpa-effort-popup[data-agpa-extra-effort] .agpa-effort-labels strong{color:#d4afff}
  .agpa-effort-popup[data-agpa-extra-effort] .agpa-effort-dots span[data-active]{background:#dfbdff}
  .agpa-effort-popup::backdrop{background:transparent}
  .agpa-effort-heading{display:grid;grid-template-columns:22px minmax(0,1fr) 22px;align-items:center;gap:6px;margin-bottom:9px}.agpa-effort-labels{grid-column:2;min-width:0;text-align:center;display:grid;gap:1px}.agpa-effort-labels strong{font-size:13px;font-weight:500;color:#6ba9ff}.agpa-effort-model{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--secondary-foreground,#aaa);font-size:11px}.agpa-effort-close{grid-column:3;border:0;background:transparent;color:var(--secondary-foreground,#aaa);font:18px/1 system-ui;cursor:pointer;padding:3px;border-radius:4px}.agpa-effort-close:focus-visible{outline:2px solid #398bdb}
  .agpa-effort-track{position:relative;height:28px;display:flex;align-items:center}.agpa-effort-track input{appearance:none;width:100%;height:24px;margin:0;border:0;border-radius:999px;background:linear-gradient(to right,var(--effort-color,#347df1) 0 var(--effort-fill),#454545 var(--effort-fill) 100%);cursor:pointer;position:relative;z-index:1;outline:none}.agpa-effort-track input::-webkit-slider-thumb{appearance:none;width:25px;height:25px;border-radius:50%;background:#fff;border:1px solid #ddd;box-shadow:0 1px 3px #0003}.agpa-effort-track input:focus-visible{outline:2px solid #90baff;outline-offset:3px}.agpa-effort-track input:disabled{cursor:wait}
  .agpa-effort-dots{position:absolute;inset:0 12px;display:flex;align-items:center;justify-content:space-between;pointer-events:none;z-index:2}.agpa-effort-dots span{width:4px;height:4px;border-radius:50%;background:#858585}.agpa-effort-dots span[data-active]{background:#9cbeff}.agpa-effort-extremes{display:flex;justify-content:space-between;color:var(--secondary-foreground,#aaa);font-size:10px;margin-top:4px}
  `;
  document.head.append(style);
  const observer = new MutationObserver((records) => {
    if (
      records.some((record) => {
        const target =
          record.target.nodeType === 1
            ? record.target
            : record.target.parentElement;
        if (target?.closest("[data-agpa-effort-ui]")) return false;
        const nodes = [...record.addedNodes, ...record.removedNodes];
        if (
          nodes.length &&
          nodes.every(
            (node) =>
              node.nodeType === 1 && node.hasAttribute("data-agpa-effort-ui"),
          )
        )
          return false;
        return (
          target?.closest(
            "[data-testid=model-selector-trigger],[data-testid=context-usage-indicator],[data-testid=model-selector-panel],[role=menu],[contenteditable=true]",
          ) ||
          nodes.some(
            (node) =>
              node.nodeType === 1 &&
              (node.matches(
                "[data-testid=model-selector-trigger],[data-testid=context-usage-indicator],[data-testid=permissions-selector-trigger],[role=menu],[contenteditable=true]",
              ) ||
                node.querySelector(
                  "[data-testid=model-selector-trigger],[data-testid=context-usage-indicator],[data-testid=permissions-selector-trigger],[contenteditable=true]",
                )),
          )
        );
      })
    )
      schedule();
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-expanded", "aria-label", "disabled"],
  });
  document.addEventListener("click", click, true);
  for (const event of masterHoverEvents)
    window.addEventListener(event, suppressMasterHover, true);
  window.addEventListener("keydown", keyboard, true);
  window.addEventListener("keyup", keyup, true);
  const reposition = () => {
    if (session) position(session);
    for (const control of swarmControls.values())
      if (control.menu.matches(":popover-open")) control.positionMenu();
  };
  window.addEventListener("resize", reposition);
  window.addEventListener("scroll", reposition, true);
  const unsubscribe = i18n.subscribe(schedule);
  globalThis.__AGModelControls = {
    version: VERSION,
    status: () => ({
      controls: controls.size,
      open: !!session?.popup,
      unsupported: [...unsupported],
      modeBusy,
    }),
    destroy() {
      stopped = true;
      close();
      swarm.destroy();
      observer.disconnect();
      unsubscribe();
      document.removeEventListener("click", click, true);
      for (const event of masterHoverEvents)
        window.removeEventListener(event, suppressMasterHover, true);
      window.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("keyup", keyup, true);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
      for (const [trigger, button] of controls) {
        button.remove();
        trigger.querySelector("[data-agpa-master-label]")?.remove();
      }
      controls.clear();
      style.remove();
      for (const { group, menu, error } of swarmControls.values()) {
        group.remove();
        menu.remove();
        error?.remove();
      }
      swarmControls.clear();
      for (const attribute of attributes)
        for (const node of document.querySelectorAll("[" + attribute + "]"))
          node.removeAttribute(attribute);
      delete globalThis.__AGModelControls;
    },
  };
  schedule();
})();
