# Changelog

## 1.30.0 — 2026-12-27

- Update the reviewed Cua Driver to **0.87.0** with pinned SHA-256 checksums for Linux (`x64`, `arm64`), Windows (`x64`), and macOS (universal), bringing native Wayland enabled by default on verified compositors, portal video capture in Linux releases, GPU-scaled and JPEG desktop screenshots, the unified cursor overlay core, and updated `winrects@cua` v14 GNOME helper support (`GetKeyboard` and popup window flags).
- Update Linux driver extraction to drop the removed standalone `cua-cursor-theme` binary (now integrated directly into `cua-driver`).
- Align the Selected apps capability manifest (`MANIFEST_TOOLS`) with Cua Driver 0.87.0's consolidated tool registry by removing the retired `get_guide`, `hotkey`, and `verify_state` entries (11 reviewed underlying GUI operations).

## 1.29.0 — 2026-12-21

- Update the reviewed Cua Driver to **0.82.1** (with pinned SHA-256 checksums for all platforms) and migrate Computer Use to the native **packed** MCP surface (`apps` and `computer`), blocking `browser` and `recording` while keeping the granular 14-tool capability manifest in Selected apps mode.
- Automatically prune older managed `driver-*` folders after a verified driver upgrade (preserving unrecognized/unowned directories) and update the bundled Linux `winrects@cua` GNOME helper when a driver upgrades.
- Eliminate cold-open and view-switch flickering between Antigravity and Gemini: wait for `api.show()` and `api.elevate()` before exposing the transparent native view slot, keep the dialog invisible (`data-agpa-view-preparing`) while re-opening an already-mounted guest, stop bouncing the origin strip across same-origin Gemini route changes, hide the floating fallback button until the native view is shown, and settle final slot bounds before presenting.
- Reduce background CPU, daemon RAM, and payload size: switch local CDP discovery from `fetch`/`undici` to built-in `node:http`, slow steady-state polling of healthy attached windows to 5 s while keeping instant event wakeups, deduplicate parent checks in `affectsRegion` during chat streaming, drop `characterData` observation in `i18n.js`, remove dead `__AGContextBudget` references, and shrink the inline Gemini switch button asset from 82 KB (512 px) to 5.5 KB (64 px).
- Fix a Linux tray sync crash in `sync-tray-icon.py` when a StatusNotifierItem entry has no bus name (restoring live `trayAvailable` icon sync).

## 1.28.0 — 2026-12-18

- Update Settings integration for Antigravity 2.42.0 by targeting the consolidated `General` page instead of the removed `App` entry across navigation, startup controls, plugin updates, compatibility checks, renderer probes, and MCP state lookup.
- Restore custom project icons in Settings while hiding the new native folder icon to prevent duplicates. Keep native icons untouched on all non-project Settings entries and remove the obsolete fallback SVG paths and Environment icon override.
- Move the **Computer use** Settings entry to the end of the **Agent** section right below **Browser**.
- Simplify Settings navigation by detecting projects directly from the native project registry instead of maintaining a hardcoded list of native keys, sharing the project-icon replacement helper, and reusing a single `GENERAL_NAV` selector in Plugin Updates.
- Add the **He** element badge with a distinct rose color (`#f08cae`) for **Gemini Helium**, and make the version number optional when matching Gemini element variants (including as an **Orchestrator** master).
- Update Linux desktop window identity (`StartupWMClass`) to `antigravity-app` to match Antigravity 2.42.0 and restore the application icon on the dock/dash.
- Update compatibility and Linux window-identity tests for Antigravity 2.42.0 and update platform compatibility notes in `README.md`.

## 1.27.0 — 2026-12-12

- Search the loaded Gemini page with Ctrl/Cmd+F. See match counts, move forward or back with Enter or Shift+Enter, and press Esc to return to the page.
- Show the ten most recent Gemini downloads with Ctrl/Cmd+J. Check their status and reveal completed files in their folder. The list stays in memory for the current view.
- Keep explicit downloads in the signed-in Gemini session and add Save image to the context menu. Ordinary external links still open in the default browser.
- Translate the new controls into all seven supported languages. Add browser tests for search, download events, link handling and cleanup.

## 1.26.0 — 2026-12-12

- Restore the plugin connection on Antigravity 2.40.0. Accept the new local HTTP origin on 127.0.0.1 with an explicit port and retain HTTPS compatibility for earlier builds (#12).
- Restore Gemini switching on 2.40 with Antigravity’s native browser view. Sign in once in the new session. Switching back keeps the same page and draft. A failed launch now offers a retry or the external browser.
- Add Alt+Left/Right for Gemini history and F5 or Ctrl/Cmd+R to reload. Skip repeated window sizing calls and stop searching for the return button position while Gemini streams a response.
- Slow background checks for hidden windows and disconnected sessions. Resume immediately on window restore or a new local debugging endpoint.
- Check each idle window in a single renderer round trip and repair only missing or outdated components.
- Centralize checks for all seven plugin bindings. Accept calls only from the main frame's default execution context at the exact local origin.
- Skip unrelated toolbar, sidebar, settings and Teamwork updates while chat text streams. Release Library layout observers on close and remove Gemini link listeners on teardown.
- Keep native minimize, maximize/restore, and close controls available in Gemini, without restoring the Antigravity toolbar or recreating the guest session.
- Update the reviewed Cua Driver to 0.73.7, fixing owned-dialog window IDs used with their parent application's element tokens.
- Add regression tests for local window discovery, background checks, streamed chat updates and Gemini window controls. Wait for initial menu focus before testing Teamwork keyboard navigation.

## 1.25.0 — 2026-12-08

- Restore updates from pre-macOS plugin versions on Windows and Linux by keeping macOS-only documentation out of their payloads. Validate upgrades with the 1.23.5 updater.
- Clear stale installation errors from update status after a new check, while retaining failures from subsequent installation attempts.
- Keep quota details exclusively in sidebar View Usage; show only the native context breakdown in the composer indicator popup.
- Fill the Gemini view without exposing the native titlebar, keep the native context indicator beside the model, and give Environment a terminal icon.
- Remove the custom context estimator, transcript hydration, fallback ring and popup. Use Antigravity’s native context and quota indicator while retaining standalone sidebar View Usage.
- Update the reviewed Cua Driver to 0.73.6.

## 1.24.0 — 2026-12-04

- Preserve the official provider icons introduced in Antigravity 2.38.0. Add Gemini element badges beside them and keep the dedicated Orchestrator icon.
- Hide the updated native effort chevrons and remove Orchestrator's empty icon slot. Show one chosen-master symbol beside the Orchestrator icon while keeping native master selection and the separate effort slider.
- Include the current Orchestrator entry in Manage models, ordering and visibility controls. Migrate legacy master-specific shortcuts and preferences instead of reporting an available Orchestrator as unavailable.
- Show custom project icons on the matching folder in project Settings; preserve unrelated folders and restore native icons when customization is removed.
- Add experimental macOS installation, desktop identity, External browser, Computer Use, and update packages. Includes PR #10 by ljh12138164 and its inspector cleanup recovery.
- Show transcript-confirmed compactions in the fallback Context Window and beside matching responses. Adapted from PR #11 by FrancescoMin.
- Update the reviewed Cua Driver to 0.73.0 with pinned Linux, Windows, and universal macOS release checksums.
- Document Windows as community-tested on Antigravity 2.38.0 and include macOS in platform, installation, Library, browser, update and contributor guidance.

## 1.23.5

- Restore custom project icons and remote badges in the expanded sidebar on Antigravity 2.35.0.
- Show custom project icons and remote badges in conversation hover cards.

## 1.23.4

- Select the Orchestrator master directly from its submenu. Use the composer slider to change effort.
- Update the reviewed Cua Driver to 0.58.1 with pinned release checksums. When Computer use and automatic plugin updates are enabled, install the reviewed version at startup for existing managed installations.

## 1.23.3

- Support the native Orchestrator master picker in Antigravity 2.34.0. Show a dedicated Orchestrator icon and provider icons for the available master models.
- Show Orchestrator's current effort in the composer effort control. Wait for the master's native options before opening the slider and keep the selected master when changing effort.
- Hide duplicate effort chevrons in the model picker while preserving Orchestrator's native master submenu.

## 1.23.2

- Detect Linux AppImage launches that drop the local plugin connection, including Antigravity’s updater restart. Show a desktop notification with recovery steps while the app stays open.

## 1.23.1

- Align shortcut selectors in a shared column in Manage models, including unavailable models and narrow windows.

## 1.23.0

- Assign optional Ctrl+Alt+letter shortcuts per model in **Manage models**. Shortcuts target the exact catalog entry and report when it is unavailable. Adapted from PR #8 by FrancescoMin.
- Reorder favorites, visible models and hidden models within each group. Restore catalog order independently of other preferences.
- Show Gemini 4 element symbols beside the Google logo in the picker and composer. Manage models includes brief use cases and updated keyboard-accessible controls.
- Keep usage in the sidebar, suppress previously seen New labels and hide duplicate effort labels from the first paint of the picker.
- Group External browser under the native Browser settings page, with a globe icon and a separate section. Older layouts retain the standalone settings entry.
- Prefer the native context indicator and matching native Library previews when available.

## 1.22.5

- Restore plugin connectivity with Antigravity 2.33.0 by enabling loopback debugging in the application launchers. Accept origin-only native page URLs during discovery and helper reload.
- Recognize Gemini 3.8 Flash's estimated 256k compaction threshold and refresh the meter when the model label changes in place. Includes PR #7.
- Update the Linux compatibility baseline to Antigravity App 2.33.0.

## 1.22.4

- Update the fallback compaction meter to 512,000 tokens for Gemini 4 Argon, Carbon and Hydrogen.
- Update the reviewed Cua Driver to 0.52.9 with pinned Linux and Windows release checksums. Preserve existing installations and access settings until the driver is explicitly upgraded.

## 1.22.3

- Show progress toward automatic compaction in the fallback context indicator for models with a known threshold. Keep the model capacity visible in the click panel and defer to the native indicator when available.

## 1.22.2

- Restore custom project icons and remote cloud badges in project search, conversation search, and the composer project picker.

## 1.22.1

- Add a localized **Multi-agent modes** heading above Swarm, Boost, and Teamwork.

## 1.22.0

- Group **Swarm**, **Boost**, and **Teamwork** in the composer. The main icon follows the native command in the draft and defaults to Swarm in new chats. Keep the reasoning slider independent, with violet styling for native **Extra**.
- Show provider icons in the Automations model picker. Identify **Orchestrator (Argon)** with the Google G and a converging arrow, and use a colored organization chart for Teamwork.
- Reuse one live **View Usage** popup across views and both sidebar layouts. Keep the native Usage action available in the model menu.
- Put the Antigravity return button beside Share in Gemini and add an icon-led edit menu with Cut, Copy, Paste, and Select All.
- Restore the compact navigation and project icons and match the Library label to native sidebar typography. Offer the native viewer for matching PDF and Markdown files in their source conversation.
- Simplify Computer use settings and pin the reviewed Cua Driver **0.47.23** prerelease. In-place upgrades preserve desktop access settings.

## 1.21.0

- Map **Ultra** on the compact effort slider to Antigravity’s native `/swarm` command. Ultra follows the model’s native levels, including **Extra** when available.
- Update the Linux compatibility baseline to Antigravity App **2.31.2**.
- On Windows, show the browser’s remote-debugging address with a copy control and enable Connect after remote debugging is detected.

## 1.20.0

- Replace the browser extension with official Chrome DevTools MCP tools: choose a Chromium browser and authorize the native connection. Remove the extension, Native Messaging runtime and extension packaging.
- Release browser control at task completion with `release_browser`, or after one idle minute. Keep browser windows open and avoid reconnecting during Settings refreshes.
- Restore Browser use controls when reopening Settings and match native text sizing for Browser use, Computer use and View Usage.
- Preserve remote-project identity with a smaller native cloud badge; restore custom project icons in pinned and grouped conversation subtitles, including after module reloads.
- Update Cua Driver to stable **0.46.1** with pinned release checksums. Tested with **Antigravity 2.31.0 on Linux**; the new browser connection was verified with Brave. Other Chromium variants and Windows still require live compatibility testing.

## 1.19.0

- Simplify Browser use with one-time whole-browser authorization, remembered reconnection and optional individual-tab sharing under Access settings. Explicit disconnect and browser cancellation revoke saved access.
- Add provider logos to native and standalone Usage, including both Claude and GPT logos for their shared quota.
- Keep hidden models in a collapsible Other group with direct hide/restore controls.

## 1.18.2

- Show a graphical global-context overview on hover; clicking keeps the full breakdown. Replace the native text tooltip and refresh the first README screenshot.

## 1.18.1

- Start visible Library thumbnails on opening, filtering and scrolling even when Electron defers visibility-observer callbacks. Keep loading bounded and release timers on close.

## 1.18.0

- Remove per-turn context calculations, badges and tooltips; preserve the global context indicator beside the model selector.
- Center and fit 3D thumbnail cameras around the whole model.
- Add visible-card thumbnails and document excerpts to Library, with sorting, bounded caching and an isolated offline renderer.
- Keep native quota information available from Usage outside conversations, with hover, refresh and automatic dismissal.
- Validate large update payloads without recursive Base64 regex matching, preserving strict size, hash and encoding checks.
- Recover the graphical session for boot-started Linux services, correctly report GNOME helper state and run the actual desktop capture check.

## 1.17.0

- Restore project icons, colors and editing on Antigravity 2.29, and keep Usage docked beside its sidebar button with native glass styling.
- Prefer native context usage and sidebar animations. Hide the fallback context ring in new chats; show a compact percentage ring before the model in existing conversations, with a colored breakdown and clearly labeled estimates.
- Update the checksum-pinned Cua Driver to stable 0.38.0. Keep reasoning-effort controls retryable after slow native submenu rendering.
- Reduce repeated UI scans and transcript reads, preserve native controls and improve controller cleanup.

## 1.16.2

- Keep the context-window control visible in new chats, with an explicit pending state until conversation data is available.

## 1.16.1

- Include PR #4: per-turn token metrics and context estimates with transcript hydration, compaction tracking, localized tooltips and a Teamwork badge.

## 1.16.0

- Keep the Usage popup beside its sidebar icon from the first frame, without briefly appearing in the top-left corner.

## 1.15.1

- Move **View Usage** from the model menu to the sidebar above Settings, keeping the native live quota information.

## 1.15.0

- Keep the closed effort label compact as **Ultra**, retaining **Ultra (Teamwork)** inside the slider. Match the native upward chevron and emphasize the model over the effort label.
- Hide duplicate simple native effort submenus while preserving the native model list and complex context-window options.
- Open user-initiated external Gemini links in the default browser, including button-driven new-window requests, without enabling popups or replacing the guest.
- Refresh the first README screenshot with the current real interface.

## 1.14.0

- Show trustworthy host-owned origin and accessible names outside Gemini without replacing its guest or disrupting federated sign-in.
- Load document/3D preview engines only on first use; retry failed reads and discard stale requests.
- Simplify plugin settings to update controls and the enable/disable switch; remove the technical compatibility checklist. Keep the existing one-click HTML online-resources control without an additional confirmation.
- Consolidate CDP connection handling, bound CSV column retention and fix update-operation state during DOM changes.
- Add privacy-preserving operational diagnostics, full JavaScript linting, incremental formatting and strict JSDoc checks.
- Add real sandboxed parser/browser regression tests, reproducible vendor notices and contributor/developer documentation.


## 1.13.0

- Separate model and reasoning-effort controls on the right of the composer; keep approval permissions on the left without moving native DOM controls.
- Add a keyboard-accessible stepped effort slider driven by enabled native options, with per-model memory and a safe fallback for unavailable levels or complex context-window menus. Fixed-effort models keep their native presentation.
- Add **Ultra (Teamwork)** after High: select native High and prepend the native `/teamwork` command once. Keep the violet slider/selector synchronized with manual command insertion/removal, with a brief burst honoring reduced-motion preferences. Teamwork is scoped to the current draft and never submits it.
- Add isolated real-renderer regression checks for preview/commit, keyboard use, model switching, narrow layouts and complete cleanup.

## 1.12.0

- Add a Browser use activation switch matching Computer use. Disabled pages keep only activation controls and actionable errors; disabling revokes sharing without uninstalling the extension.
- Keep a browser picker and a direct Open [browser] Extensions action available while enabled. Open the selected Chromium browser’s own extension list for Reload; remove the redundant off command from advanced help.

## 1.11.1

- Keep connected/shared tabs usable when an older extension omits scope metadata; do not mistake that metadata gap for a mandatory reload.
- Put Refresh status in the main Browser use actions and clarify the difference from reloading the browser extension.
- Call setup/update/recovery pages “browser extension” and explain that Antigravity Browser is the extension bundled with Antigravity Plugin. Open the extension list for Reload, with explicit Developer mode instructions.

## 1.11.0

- Detect the browser extension’s installation separately from its live connection. Offer reconnect, enable/reload or missing-folder recovery instructions, and open a standard profile containing the installed copy.
- Make folder-copy instructions name the browser’s Load unpacked folder-selection window, with Linux and Windows location-bar shortcuts. Keep browser approval and sharing explicit.
- Replace the README document preview with a current, privacy-safe Computer use screenshot including Browser use in settings navigation; clarify packed-extension distribution limits.

## 1.10.1

- Check for plugin updates every 24 hours, preserving the schedule across restarts; forced checks remain immediate.
- Use a single equal-width screenshot table in the README, refresh the colored Antigravity interface and show Library’s interactive teapot preview.

## 1.10.0

- Add an independent Library switch under Appearance; disabling hides navigation, closes previews and stops discovery while preserving saved preferences and originals.
- Separate Generated, Uploaded and All views, with independent format/search/favorite filters, source labels, automatic discovery of supported local conversation uploads and deduplicated paths. Adding files opens the Uploaded view.
- Make synchronized sidebar transitions the single active-plugin behavior and remove the old motion preference and settings control.
- Keep additions in English unless the native app explicitly declares another interface language; simplify the README feature list.

## 1.9.1

- Fix main sidebar targeting when a file viewer exposes its own sidebar button. Keep its state independent and remove the extra blank space in Library.
- Synchronize compact-rail and sidebar transitions, use a sliding overlay for hover mode, fix hover re-entry timers, and keep Library aligned throughout a transition. Add a local Smooth sidebar transitions choice while honoring system reduced motion when it is off.
- Replace Library’s native file-type menu with a themed, keyboard-accessible popover. Keep its selected label and icon synchronized.
- Show Google Gemini in the top-left menu bar while Gemini is open and restore native Antigravity menus on return.

## 1.9.0

- Add Library below Automations and in the compact rail, with local artifact discovery, search, file-type filters, favorites and explicit file additions. Keep originals and official profiles unchanged.
- Bundle offline DOCX, XLSX, PPTX content, Markdown, image/media and 3D previews in isolated viewers. Add selected-text discussion drafts without sending messages; preserve existing draft content.
- Add Expanded, Compact and Expand on hover sidebar modes under Appearance. Keep native sidebar controls and keyboard access.
- Use a transparent colored Antigravity logo in the header and set the window title to Google Gemini while its view is open, restoring the latest native title on return.
- Translate new controls into all seven supported languages and retain third-party licenses with reproducible, locked viewer builds.

## 1.8.0

- Distinguish Check Antigravity Updates from Check Plugin Updates in the Antigravity menu; keep the official updater action intact and route plugin checks to its own settings/status.
- Add a persistent Enable plugin switch under Application → Plugin updates, with disable confirmation and reactivation in the same place.
- Revoke Computer use and Browser use while paused, restore native icons, and keep preferences, desktop startup choices and existing Gemini web contents. Resuming customizations does not automatically regrant tool access.
- Keep only management controls active while paused; stop automatic plugin-update timers until re-enabled. Translate the new controls into all seven supported languages.

## 1.7.0

- Merge PR #2 by @FrancescoMin: fix legacy Windows upgrade paths, PowerShell 5.1 rollback and locked/empty migration directories.
- Add model favorites, recoverable hidden models and offline laboratory logos in the native menu and selected model. Store these preferences separately from native model/policy configuration.
- Color approval presets without changing their behavior.
- Simplify Browser use to the next required action, with recovery paths in one collapsed help section. Avoid status polling while the page is closed or the window is hidden.
- Reuse migration metadata checks without repeatedly hashing large driver binaries just to detect empty roots.

## 1.6.1

- Show official Brave, Chrome, Edge, Vivaldi, Opera and Chromium icons next to detected browser names, including the selected value and open menu.
- Use an accessible keyboard-operable browser picker with offline bundled icons and a neutral fallback for other Chromium browsers.

## 1.6.0

- Hide all Computer use configuration and diagnostics while disabled, keeping its activation switch, summary and actionable errors. Preserve saved access when re-enabled.
- Publish a reproducible, allowlisted Manifest V3 extension ZIP with every release and explain browser installation approval in the guide. No policy or browser-profile bypass.
- Give tray-created Linux windows a stable hidden desktop identity and refresh their selected icon even when its preference is unchanged. Preserve foreign desktop entries.
- Extract and regression-test Computer use switch state, centralize daemon injection versions, validate extension archives, and refresh the startup and disabled-mode screenshots.

## 1.5.1

- Detect older connected extensions and keep their browser-setup step visible, with reload or missing-folder recovery instructions after migration.

## 1.5.0

- Consolidate code, extension, settings and runtime under the canonical antigravity-plugin roots, with hash-verified migration, conflict detection and rollback. Remove the previous roots and Linux service after success.
- Preserve existing updater health checks before migrating older installations; update owned MCP, Native Messaging, launcher and autostart paths.
- Replace Browser use’s combined setup/diagnostics screen with a three-step guide, installed/default-browser detection and an explicit copy-folder/open-Extensions action.
- Simplify the extension popup to sharing controls, with collapsible profile settings and shared tabs; reuse translated catalogs for all seven languages.
- Surface real sharing scope per connected profile and add wizard, migration and browser-opening regressions. Windows runtime remains experimental and was not VM-tested.

## 1.4.0

- Place the Gemini return button within the signed-out header instead of covering Get App/Sign in; compact it on narrow screens.
- Equal-width application-icon and startup choices, with a narrow-window layout.
- Rename the extension to Antigravity Browser and use the official Antigravity icon.
- Publish its loadable folder under antigravity-plugin while preserving existing helper/config paths and extension identity.
- Add explicit, optional whole-profile web-tab sharing, including new tabs and cross-site navigation, lazy debugger attachment, per-tab exclusions and immediate revocation.
- Combine plugin updates and collapsible feature checks below the native app version, removing duplicate diagnostic/version text.
- Refresh the cross-platform Computer use example and all seven interface languages.

## 1.3.0

- Fix Windows PowerShell 5.1 installation and removal on fresh user profiles, and accept unsigned official builds while rejecting invalid signatures or a different signed publisher. Thanks to @FrancescoMin for PR #1 and Windows 11 installation/launch/removal verification on Antigravity 2.27.0.
- Add optional Chromium Browser use through explicitly shared tabs and existing profiles, with a dedicated seven-language Settings page and a private Native Messaging bridge.
- Remove the unpublished Activity dashboard, toolbar indicator and all tool-event/history recording. Delete preview history while preserving browser connection preferences.
- Match added Settings entries and the Projects heading to native inactive/selected theme colors.
- Linux browser integration exercised in isolated Chromium/Brave profiles; the Windows browser adapter remains experimental and has not been runtime-tested.

## 1.2.4

- Recognize the native toolbar introduced by Antigravity App 2.28.0.
- Keep the Gemini switch attached after toolbar rerenders without recreating its existing webview or controller.
- Verify the plugin against Antigravity App 2.28.0 on Linux.

## 1.2.3

- Automatic plugin update checks and verified stable-release installation on supported installations.
- Immediate manual update checks and installation controls in Settings → Application.
- SHA-256/package-path verification, update receipts, local-preview protection and transactional rollback on failed startup.
- Release packaging for Linux x86-64 and Windows x64; Windows runtime remains experimental.



## 1.2.2

- Update the verified Linux compatibility baseline to Antigravity App 2.27.0, reported working by the repository owner.
- Enable Apply access changes only for actual unsaved scope/allowlist changes; keep it gray otherwise.
- Use the top switch as the single connection control, including setup cancellation; retain Cancel setup only in the progress dialog.
- Simplify Disabled mode to access choices, removal and installation details. Remove the ellipsis from the removal button.

## 1.2.1

- Make the Antigravity README logo transparent by removing only the SVG favicon background.

- Add a top-level enable/disable switch sharing the existing connection state; keep setup when switched off.
- Move removal beside Stop and disconnect, style it red, and remove the redundant capture-explanation paragraph.
- Keep activity spinners rotating under reduced-motion preferences, without changing the OS setting.
- Match the Settings Projects label to the other navigation entries at 14 px and clarify Windows confidence limits after source review.

## 1.2.0

- Show a setup progress dialog with real phase labels, downloaded bytes, per-step spinners and background/Stop controls.
- Automatically test screen capture once Entire desktop access is ready, without retry loops or capture in Selected apps mode.
- Add an upstream Cua Driver version check beside the reviewed version, with a result dialog and prerelease disclosure; retain reviewed hash-pinned installation.
- Use a pointer icon for Computer use navigation and translate all new controls into the seven supported languages.

## 1.1.2

- Show Linux logout/login instructions directly beside the pending GNOME check and explain that lock/unlock keeps the same session.
- Remove repeated driver/handshake status paragraphs and show the driver version in its check row.
- Center computer-use removal in a modal confirmation with Cancel/Escape, visible progress and results beside the controls.

## 1.1.1

- Replace the oversized desktop-activation title with a compact notice and explicit Linux logout/login instructions; distinguish installed GNOME files from a loaded extension.
- Show separate connection checks with green checkmarks and orange pending dots, plus an optional screen-capture diagnostic that discards image data.
- Add confirmed removal and fresh setup for plugin-managed computer-use components, preserving shared helpers, other MCP servers and edited skills.
- Translate the new controls into all seven supported languages and shorten the Linux quick-start requirements.

## 1.1.0

- Add optional computer use for the native Antigravity agent through maintained Cua Driver 0.37.0, with hash-verified downloads and no deprecated packages.
- Add a dedicated Computer use Settings page and seven-language one-click setup, with Entire desktop and Selected apps modes. Preserve other MCP servers and user skills.
- Use standard driver permissions for Entire desktop and bounded sessions for Selected apps, with filtered tools, disabled driver telemetry and revocation on stop or scope changes.
- Add Settings navigation icons and a persistent, collapsible Projects group with the same configured icons, emoji and colors as the sidebar.
- Add Linux GNOME/Wayland helper setup and experimental Windows x64 support using the existing bundled runtime.

## 1.0.1

- Put all platform commands and installation guides under `linux/` and `windows/`; keep shared guidance in `docs/`.
- Consolidate runtime icons and platform logos under `assets/`.
- Preserve deployed icon file identities and migrate owned Windows launch shortcuts without changing account or preference paths.

## 1.0.0

First release of the unofficial Antigravity plugin. Earlier Git commits were local development iterations, not separately tagged releases.

- Project icons, emoji and colors shared across the sidebar and project selector, plus a compact navigation rail.
- Gemini in the same window, with a persistent isolated session and in-page return button.
- Fixed/dynamic application and supported tray icons, independent startup view, remembered last view, and desktop autostart.
- Configurable view-switch shortcut: record, save, reset or disable it in Settings → Shortcuts; updates apply to the native page and the existing Gemini guest.
- Automatic Linux AppImage/launcher discovery, respecting XDG directories, quoted launchers and explicit overrides; ambiguous installations require selection.
- Shared runtime with Linux/Windows adapters, an explicit distribution manifest, and CI for unit tests and script syntax. Windows remains experimental.
- Seven interface languages with English fallback; local compatibility checks and session-preserving recovery.
- 0BSD license for original integration code; third-party branding remains excluded.
