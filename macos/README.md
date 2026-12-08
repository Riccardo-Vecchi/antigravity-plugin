# Antigravity Plugin on macOS

## Install

1. Install the official [Antigravity app for macOS](https://antigravity.google/download) (placed in `/Applications/Antigravity.app` or `~/Applications/Antigravity.app`).
2. Clone or download this repository and run:

```bash
./macos/install.sh --launch
```

The installer uses Node.js 22+ if installed, or Antigravity's bundled runtime (`ELECTRON_RUN_AS_NODE=1`).

Subsequent launches: open **Antigravity (customized)** from `~/Applications` or Spotlight so remote debugging and Dock/menu bar icon synchronization are enabled.

If the official app is installed in a custom location, set `AGPA_APP_BUNDLE=/path/to/Antigravity.app` (or `AGPA_APP_EXE`) before running `./macos/install.sh`.

## Local files and updates

Plugin code is installed in `~/.local/share/antigravity-plugin`. Preferences and status are kept in `~/Library/Application Support/antigravity-plugin`; the official application profile remains `~/Library/Application Support/Antigravity`. The embedded Gemini session is separate from other browser profiles.

Use **Settings → Application → Plugin updates** for stable updates, or rerun `./macos/install.sh` from an updated checkout. The macOS package contains the shared runtime and macOS adapters; it preserves preferences and the official app. See the [update guide](../docs/UPDATES.md).

## Notes

- **Dock and menu bar icons:** Launching via **Antigravity (customized)** enables `app.dock.setIcon` and the native menu bar tray icon to follow **Settings → Appearance → Application icon** (Antigravity, Gemini, or Dynamic).
- **Computer use:** Uses the upstream `cua-driver` `0.73.6` universal macOS binary on Apple Silicon and Intel. Grant **Accessibility** and **Screen Recording** permissions in **System Settings → Privacy & Security** when prompted. The complete permission flow still needs hardware testing.
- **External browser:** Detects Brave, Chrome, Edge, Vivaldi, Opera, and Chromium in `/Applications` and `~/Applications`. Copy the `chrome://inspect/#remote-debugging` (or browser-specific) address shown in **Settings → Browser → External browser** into your browser's address bar, enable remote debugging, then click **Connect browser**.
- **Disable / uninstall helper:** Run `./macos/disable.sh` to stop the background LaunchAgent, restore default Dock/tray icons, and remove `Antigravity (customized).app` while keeping your preferences and Gemini sessions.
