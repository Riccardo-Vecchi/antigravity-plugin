<p align="center">
  <img src="assets/logos/antigravity.svg?v=1.2.1" width="84" align="middle" alt="Antigravity logo">
  &nbsp;&nbsp;
  <img src="assets/logos/gemini.png" width="58" align="middle" alt="Gemini logo">
</p>

# 🧩 Antigravity Plugin

[![Version 1.29.0](https://img.shields.io/badge/version-1.29.0-blue)](CHANGELOG.md)
[![Checks](https://github.com/Riccardo-Vecchi/antigravity-plugin/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Riccardo-Vecchi/antigravity-plugin/actions/workflows/checks.yml)
[![Linux verified](https://img.shields.io/badge/Linux-verified-brightgreen)](docs/CONFIGURATION.md)
[![Windows supported](https://img.shields.io/badge/Windows-supported-brightgreen)](windows/README.md)
[![Unofficial](https://img.shields.io/badge/Google-unofficial-lightgrey)](NOTICE.md)
[![License 0BSD](https://img.shields.io/badge/license-0BSD-blue)](LICENSE)

**Unofficial plugin** for the Google Antigravity app on **Linux, Windows, and macOS**. Requires the official Antigravity app to be installed separately.

> [!NOTE]
> Independent project, not affiliated with or endorsed by Google. Antigravity and Gemini names and logos belong to Google. See [NOTICE](NOTICE.md).

## 🖥️ Platforms

| Platform | Status |
| --- | --- |
| 🐧 Linux x86-64 | Verified with Antigravity App 2.42.0 on Zorin/GNOME Wayland |
| <img src="assets/logos/windows.svg" width="18" alt="Windows"> Windows 11 x64 | Community-tested with Antigravity App 2.42.0; ongoing Windows desktop testing |
| 🍎 macOS (Apple Silicon & Intel) | **Experimental**; contributor-verified on Apple Silicon with Antigravity App 2.42.0, including inspector cleanup after a failed connection. |

## ✨ Features

- Gemini in the same window, with external links opening in your default browser, an Antigravity return button beside Share, a right-click menu for editing and saving images, and a configurable shortcut (default **Ctrl+Alt+G**). Antigravity 2.40 uses a new isolated browser session. You may need to sign in to Gemini again.
- [Find and downloads in Gemini](docs/CONFIGURATION.md#gemini-sessions-and-switching). Use **Ctrl+F** to search the current page and **Ctrl+J** to see recent downloads and locate them on disk. On macOS, use **Cmd** instead of **Ctrl**.
- Optional **Computer Use** (Cua Driver **0.82.1**) with guided setup for the whole desktop or selected apps. [Setup guide](docs/COMPUTER_USE.md).
- **External browser** without an extension: choose a Chromium browser and connect through Google’s official Chrome DevTools tools. [Setup](docs/BROWSER_USE.md).
- Separate model and reasoning-effort controls with a stepped slider, per-model memory, and violet styling for native **Extra**. The multi-agent button offers 🐝 **Swarm**, 🚀 **Boost**, and **Teamwork** with a colored organization chart. The button follows the mode in your draft and starts on Swarm in a new chat.
- In **Manage models**, use the arrows to reorder each group and **Reset order** to restore catalog order. Assign an optional **Ctrl+Alt+letter** shortcut directly on a model’s row. Favorites stay at the top and hidden models remain under **Other**. The picker remembers which native **New** labels you have seen. Model details and notices stay available. Native provider icons are preserved, with element badges beside Gemini 4 models and a dedicated converging-arrow icon for **Orchestrator**. **Manage models** includes a short use case for each Gemini 4 variant.
- **View Usage** opens a dedicated live quota popup from the expanded or compact sidebar, including outside conversations.
- Use Antigravity's native **Context and quota indicator**, available under **Settings → Appearance → Advanced Settings** in 2.39.0. The context counter and breakdown are entirely native; View Usage remains independently available in the sidebar. [Details](docs/CONTEXT_BUDGET.md).
- Project icons, emoji and colors through **Project ⋯ → Edit**, shared across the sidebar, project search and project selector.
- Expanded, compact or **Expand on hover** sidebar modes; the compact view keeps navigation and project icons visible.
- Fixed Antigravity/Gemini icons or a Dynamic mode, including supported tray integrations.
- Startup view, Remember last view, desktop autostart, and automatic or manual plugin updates.
- Optional **Library** for generated files and uploads, with content thumbnails, sorting, search, favorites and local document, media and 3D previews. [Details](docs/LIBRARY.md).

Development and local verification: [Contributing](https://github.com/Riccardo-Vecchi/antigravity-plugin/blob/main/CONTRIBUTING.md) · [Developer guide](docs/DEVELOPMENT.md).

## 📸 Screenshots

<table width="100%">
  <tr>
    <th width="50%">A better and more colorful Antigravity</th>
    <th width="50%">Gemini in the same window</th>
  </tr>
  <tr>
    <td width="50%" align="center" valign="middle"><img src="docs/images/antigravity-demo.png?v=1.22.0" width="560" alt="Antigravity with the compact project sidebar, Swarm active, and Gemini 4 Hydrogen at Extra effort"></td>
    <td width="50%" align="center" valign="middle"><img src="docs/images/gemini-demo.png" width="560" alt="Gemini with the in-page Antigravity return button"></td>
  </tr>
  <tr>
    <th width="50%">Application and tray icons</th>
    <th width="50%">Startup and autostart</th>
  </tr>
  <tr>
    <td width="50%" align="center" valign="middle"><img src="docs/images/preferences.png" width="560" alt="Fixed Antigravity or Gemini icons and Dynamic mode"></td>
    <td width="50%" align="center" valign="middle"><img src="docs/images/startup.png" width="560" alt="Startup view, remember last view and desktop autostart"></td>
  </tr>
  <tr>
    <th width="50%">Library of generated artifacts</th>
    <th width="50%">Computer use</th>
  </tr>
  <tr>
    <td width="50%" align="center" valign="middle"><img src="docs/images/library.png?v=1.10.1" width="560" alt="Blue teapot rendered in Library’s interactive 3D viewer"></td>
    <td width="50%" align="center" valign="middle"><img src="docs/images/computer-use.png?v=1.11.0" width="560" alt="Current Computer use settings with full-desktop access and dedicated external browser navigation"></td>
  </tr>
  <tr>
    <th colspan="2">Global context window and token budget</th>
  </tr>
  <tr>
    <td colspan="2" align="center" valign="middle"><img src="docs/images/context-window.png" width="560" alt="Global context window usage indicator with detailed token breakdown"></td>
  </tr>
</table>

## 🐧 Install on Linux

Install the **latest official** [Antigravity AppImage](https://antigravity.google/download) and **Node.js 22+** first. Standard GNOME/Zorin desktop components are also used; see the [Linux requirements](linux/README.md#tested-linux-setup) for other distributions.

```bash
git clone https://github.com/Riccardo-Vecchi/antigravity-plugin.git
cd antigravity-plugin
./linux/install.sh
```

Open Antigravity normally. The helper runs as a user service. The AppImage and launcher are detected automatically. Ambiguous installations require an explicit selection; see the [Linux reference](linux/README.md#install-on-linux).

## <img src="assets/logos/windows.svg" width="22" alt="Windows"> Install on Windows

Install the **latest official** [Antigravity app for Windows x64](https://antigravity.google/download) first. The companion uses Windows PowerShell 5.1+ and the app's bundled runtime; no separate Node.js installation or administrator privileges are required.

Download this repository with **Code → Download ZIP**, extract it, and open PowerShell in the extracted folder. Then run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\windows\install.ps1 -Launch
```

Open **Antigravity (customized)** from the Start menu for subsequent launches. The execution-policy option applies only to that invocation. See the [Windows guide](windows/README.md) for custom app paths, integration details, and the exact validation limits.

## 🍎 Install on macOS

Install the **latest official** [Antigravity app for macOS](https://antigravity.google/download) first (in `/Applications/Antigravity.app` or `~/Applications/Antigravity.app`). Uses Node.js 22+ if available or the app's bundled runtime.

```bash
git clone https://github.com/Riccardo-Vecchi/antigravity-plugin.git
cd antigravity-plugin
./macos/install.sh --launch
```

Open **Antigravity (customized)** from `~/Applications` or Spotlight for subsequent launches. See the [macOS guide](macos/README.md) for custom app paths, permissions, and disabling the helper.

## ⚙️ Settings and updates

**Computer use:** open **Settings → Computer use** and enable it. Reuses saved access, or starts with **Entire desktop** on first setup; choose **Selected apps** to limit access. When disabled, only its activation controls remain visible. Works with the native Antigravity agent. On GNOME/Wayland, first setup may require a Linux logout/login. [Setup and troubleshooting](docs/COMPUTER_USE.md).

**External browser:** enable it in **Settings → Browser → External browser**, choose your browser and follow the remote-debugging instructions. On Windows and macOS, paste the address shown in Settings into your browser. Click **Connect browser** once remote debugging is active, then approve the connection prompt. No extension, folder copying or tab-by-tab sharing. Verified with **Brave on Linux**; Windows testing is community-provided. Chrome is supported by the upstream tools; Edge, Chromium, Vivaldi and Opera are offered when detected, with compatibility depending on the browser's DevTools implementation. macOS support remains experimental. [Setup](docs/BROWSER_USE.md).

**Shortcuts** lets you record, save, reset or disable the view-switch shortcut. **Appearance** contains app-icon choices; **Application → Startup** contains launch behavior; **Application → Plugin updates** contains update controls and the plugin enable/disable switch.

**Appearance → Sidebar** selects Expanded, Compact or Expand on hover. **Appearance → Library → Enable Library** shows or hides the library while preserving favorites and added files.

**Enable/disable:** use **Application → Plugin updates → Enable plugin**. Disabling pauses customizations, restores native icons and disconnects desktop/browser access while keeping preferences and Gemini sessions. Re-enable from the same place; tool access is enabled separately. The small management helper and desktop startup choices remain available.

**Plugin updates:** after installing this version once, the plugin checks stable GitHub releases every 24 hours and installs verified updates automatically when its settings/editors are closed. **Antigravity → Check Plugin Updates** or **Application → Plugin updates → Check Plugin Updates** forces an immediate check; you can disable automatic installation or install an available release manually. Local previews and modified plugin files are protected from automatic replacement. See the [update reference](docs/UPDATES.md).

To stop the helper entirely instead:

- **🐧 Linux:** run `./linux/disable.sh` from the repository. Save any Gemini draft first.
- **<img src="assets/logos/windows.svg" width="18" alt="Windows"> Windows:** run the command in [Update and disable](windows/README.md#update-and-disable).

The official application and conversation databases are not patched. Gemini sign-in stays separate from browser profiles. Detailed settings, session behavior, data locations and Linux recovery are in the [reference](docs/CONFIGURATION.md).

## 🛠️ Development

`common/` contains the shared runtime and UI; `linux/`, `windows/`, and `macos/` contain platform adapters and scripts. `common/distribution.json` defines deployment files; stable installed icon paths and older Windows shortcuts remain compatible. Run `node --test tests/*.test.cjs`; CI also checks script syntax. Preview libraries are bundled offline: maintainers use `npm ci --ignore-scripts` and `npm run build:viewers` to reproduce them; users do not need npm. Python 3 is used for Linux desktop integration and its checks. See [privacy notes](docs/PRIVACY.md) for published-data boundaries.

## 📜 License

The original integration code is licensed under [0BSD](LICENSE): use, modify, fork and redistribute it, including commercially, without an attribution requirement. Google branding is excluded; see [NOTICE](NOTICE.md).
