# Configuration and development reference

See the [README](../README.md), [Linux guide](../linux/README.md), [Windows guide](../windows/README.md), and experimental [macOS guide](../macos/README.md) for installation.

## Settings

![Appearance preferences](images/preferences.png)

![Application startup preferences](images/startup.png)

![Patch status and recovery](images/integration.png)

Open **Settings → Appearance** for visual options:

- **Application icon:** fixed Antigravity, fixed Gemini, or Dynamic.

Open **Settings → Application → Startup** for launch behavior:

- **Start in:** Antigravity, Gemini, or **Remember last view**. The last view is shared across app windows and survives helper/app restarts. With no saved view, Antigravity is used.
- **Launch at desktop sign-in:** whether the desktop should launch the app after you sign in.

These choices are independent. For example, you can start in Gemini, use a fixed Antigravity icon, and keep autostart disabled.

On Linux, the helper service starting with your session does **not** itself launch Antigravity. The separate autostart checkbox creates/removes its own launcher in `~/.config/autostart/`. Desktop policy or separate startup entries created outside this project can affect autostart behavior. See the [XDG autostart specification](https://specifications.freedesktop.org/autostart/latest/).

In Dynamic mode, the taskbar and supported tray follow the last view reported by an app window. The icon is global to the app; multiple windows do not have separate taskbar identities.

Open **Settings → Shortcuts** for the configurable window-local switch between Antigravity and Gemini (default **Ctrl+Alt+G**). Choose Change shortcut, press Ctrl+Alt or Ctrl+Shift with a letter/number, then Save shortcut. Escape cancels recording; Reset shortcut restores the default, and Disable shortcut turns the binding off. Preferences update existing native and Gemini views without reloading them. System shortcuts may take priority. It does not register an operating-system-wide shortcut, and repeated keys, input-method composition, and AltGr typing are ignored. The in-page shortcut is added only on the official Gemini origin; account sign-in pages retain the visible return button.

## Models, reasoning effort and approvals

Open the native model menu and use the star beside a model to pin it. **Manage models** provides Favorite/Hidden checkboxes, up/down arrows within each group, and **Reset order**. Favorites appear first; **Show hidden models** restores hidden entries in the menu. Each model row also offers a window-local Ctrl+Alt+letter shortcut. Choose the empty shortcut option to remove it. If that exact model is unavailable, the plugin displays a notice and keeps the current selection. The picker treats existing New badges as seen. Later additions keep their native New label for the first opening in which they appear. Model information and availability notices remain accessible. Use the sidebar to view usage. Gemini effort groups are organized as one family; the duplicate simple effort submenu is hidden while the custom slider is available. Complex context-window menus keep their native controls. Preferences live in the plugin's private `models.json`, separate from Antigravity model configuration.

On current hosts, **Orchestrator** is one entry with a separate native master picker. Its icon is followed by one master symbol: an element badge for Gemini 4, or the provider icon for other models. Legacy `Orchestrator (Neon)` / `Orchestrator (Argon)` preferences migrate into that entry when it appears, retaining the current binding if already configured, otherwise the first legacy shortcut. Older hosts retain their master-specific entries. Use the composer slider to change the chosen master's effort.

The composer keeps approval permissions on the left and model/effort controls on the right. Open the effort control for a stepped slider using only the selected model’s enabled native levels. Dragging previews a value; releasing commits it through Antigravity’s native selection. Arrow keys, Home/End and Escape work too. The plugin remembers the last chosen native effort per model in `models.json` and restores it when you select that model again. Unavailable saved levels fall back to native selection. Models without adjustable effort do not show this control; complex context-window submenus retain the full native menu. No model calls or approval changes are made when opening or adjusting these controls.

The multi-agent button next to the effort control starts with 🐝 **Swarm** in every new conversation. Its arrow opens a menu with 🐝 **Swarm**, 🚀 **Boost**, and **Teamwork**. The main icon follows the native command in the draft. Clicking the active icon removes that command, while choosing another mode replaces it. The prompt and reasoning effort are preserved.

The Context Window control shows an estimated token count and percentage. It uses a capacity shown in the model label when available and otherwise estimates capacity from the model family. Antigravity can compact older turns before reaching that capacity.

Anthropic, Google and OpenAI icons identify recognized providers in the menu and selected-model button. Unknown providers keep their native presentation. Approval colors indicate Request Review (blue), Default (green), Auto (amber) and Turbo (red); they do not change native approval rules.

## Enable or pause the plugin

Use **Settings → Application → Plugin updates → Enable plugin**. Turning it off asks for confirmation, disconnects Computer use and Browser use, removes added controls and restores native icons. Preferences, conversation data, desktop startup choices and existing Gemini web contents are kept. A hidden Gemini view is parked without reloading or deleting its session/draft. A small management layer remains so the same switch can turn customizations back on, including after restarting the app. Desktop/browser access must be enabled separately; it is never silently regranted. The choice is stored in the private `plugin.json` file.

**Antigravity → Check Antigravity Updates** retains the official app's action. **Check Plugin Updates** opens the plugin's settings and checks GitHub releases immediately, even when customizations are paused. Manual plugin installation is available after re-enabling; automatic update timers stop while paused.

The platform disable scripts stop the helper entirely and have their existing platform-specific behavior. Use the GUI switch for reversible suspension with preferences retained.

## Compatibility and recovery

The helper checks native interface hooks internally and periodically restores missing controls. The Application page shows update controls and the plugin enable/disable switch; technical readiness checklists are not shown. If an upstream Antigravity update changes its interface, install a compatible plugin release or rerun the platform installer. Updating the plugin preserves preferences and open Gemini sessions.

## Languages

The additions follow the native page's declared interface language (`<html lang>`), including changes while the app is open. If the page declares no language, the additions stay in English; the operating system/browser language is not used to create a mixed interface. Regional variants map to their base language, and unsupported languages fall back to English.

Translations cover settings, project editing, the compact sidebar, accessibility labels, tooltips, status/error messages, and the Antigravity return button in Gemini. Icon names can be searched in the selected language; stable icon IDs remain unchanged. Changing language preserves open inputs and unsaved project appearance choices. Project names, user text, and Google's website content are not translated by this helper.

The initial localization inspection on Antigravity 2.26.0 found an English interface without a native display-language selector. The current tested Linux compatibility baseline is 2.28.0. This integration does not add a separate language preference or translate the native app. Live language checks change the native document's language temporarily, then restore it; following an upstream language preference depends on the app declaring that language.

## Gemini sessions and switching

On Antigravity 2.40, use **Alt+Left** and **Alt+Right** inside Gemini to move through its history. **F5** or **Ctrl+R** (**Cmd+R** on macOS) reloads the page and may discard unsent text. Use **Ctrl+Alt+G** to switch views while keeping the page open.

- **Ctrl+F** (**Cmd+F** on macOS) searches text loaded in the current Gemini page. Use **Enter** and **Shift+Enter** to move between matches. **Esc** clears the search and returns focus to Gemini. Load older messages first if you need to search them.
- **Ctrl+J** (**Cmd+J** on macOS) shows the ten most recent downloads from this Gemini view. Choose **Show in folder** to locate a completed file. The list lives in memory and clears when the view is destroyed or the plugin reloads.
- Right-click an image and choose **Save image**. Antigravity handles file saving and chooses the destination. Explicit download links stay in the embedded session. Ordinary external links still open in your default browser.

Gemini runs in an isolated persistent session. Antigravity 2.40 uses a dedicated native browser view. Earlier versions use Electron’s webview. The new session does not import cookies from the old one, so you may need to sign in again after upgrading. User-initiated external links open in the default system browser; sign-in redirects remain in the embedded session. This does not enable popups or copy browser credentials. Returning to Antigravity keeps that guest mounted, preserving the page and unsent draft. The native app stays mounted as well.

Sign in to Google inside the embedded website on first use. Browser cookies and passwords are not imported, and native Antigravity credentials are not reused. Google controls website availability, account checks, and whether embedded sign-in is accepted. A Google prompt may need the normal **Resend** action; this project does not bypass authentication.

Only the return button is added to the Gemini page, in an isolated JavaScript world. The website does not receive Node.js, Antigravity's preload APIs, or the local settings bridge. Web security, context isolation, and sandboxing remain enabled. All platforms use a loopback renderer debugging endpoint for the local companion. On Windows and macOS, the customized launcher also temporarily uses the existing main-process inspector capability for native icons, then closes it; see the [Windows integration details](../windows/README.md#native-window-and-tray-icons) and [macOS guide](../macos/README.md).

## Validation

```bash
node --test tests/*.test.cjs
node --check common/daemon.cjs
bash -n linux/install.sh linux/disable.sh
python3 -m py_compile linux/refresh-icon-theme.py linux/sync-tray-icon.py
```

Automated tests cover preference migration, independent startup/icon choices, one-time/remember-last startup, session-state persistence and recovery, shortcut handling and AltGr, compatibility/recovery gates, translation coverage/placeholders, regional languages, English fallback, and updating open controls without losing input. Live checks cover switching with the shortcut from both the native page and Gemini, recovery after removing a helper stylesheet, refusing recovery when a native hook is missing, helper restarts with the last view preserved, and localized controls in all seven languages. Earlier live checks cover project appearance, compact sidebar, fixed/dynamic icons, tray, menu hiding, and XDG autostart. A full logout/login is deliberately not part of the automated checks.

Windows-specific tests additionally cover path handling, native icon requests, stale-process detection, inspector-closure reporting, existing-tray preservation, and owned-autostart rollback. See [Windows validation](../windows/README.md#validation-status) for actual VM coverage and remaining boundaries.

This repository contains the integration source and generic tests, not personal diagnostics, account information, cookies, conversations, or feedback submission receipts.

## Branding and attribution

See [NOTICE.md](../NOTICE.md) and [asset sources](../assets/SOURCES.md). Google owns the Antigravity and Gemini branding. No rights in Google logos or the proprietary application are granted by this repository.

## Source layout

- `common/`: shared renderer, settings, localization, preferences and runtime.
- `linux/`: GNOME/tray integration and Linux installer/disable scripts.
- `windows/`: native icon attachment, launcher, autostart and PowerShell scripts.
- `tests/`: shared and platform-adapter fixtures; `common/distribution.json` defines deployment payloads.

Installation commands live in their platform folders. Owned Windows shortcuts from older installations are migrated, while deployed icon paths remain stable. Configuration directories, the service name and icon/backup paths retain their existing names so upgrades keep user preferences.

## 🖱️ Computer use

Open **Settings → Computer use** for optional Cua Driver installation, entire-desktop or selected-application access, MCP checks and disconnection. See the [computer-use guide](COMPUTER_USE.md) for setup, OS permissions and validation limits.
