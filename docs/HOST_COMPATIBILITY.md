# Antigravity host compatibility

Compatibility notes for Linux, Windows and macOS, with dated verification records below.

## Antigravity 2.39.0 — 8 December 2026

The custom context meter, estimator and transcript hydration have been removed. The context indicator and its breakdown are entirely native and follow the native Appearance setting. Sidebar View Usage remains independent of that setting. The official Linux 2.39.0 AppImage is available alongside the archive download; existing launch integration remains applicable.

## Antigravity 2.38.0 — 4 December 2026

- Reuse official provider icons, add Gemini element badges and retain a dedicated Orchestrator icon. Orchestrator shows one symbol for its chosen master and no empty native icon slot.
- Hide duplicate effort labels and chevrons in the picker while retaining native model/master selection and the separate composer slider.
- Recognize the current single Orchestrator catalog entry. Migrate legacy master-specific model preferences and shortcuts when that entry is available; older catalogs retain their original keys.
- Prefer the native Context and quota indicator, including its click breakdown. The estimated meter remains a fallback when the native indicator is unavailable.
- Apply project appearance to the matching folder in project Settings, preserving unrelated or ambiguous folders and restoring native icons when customization is removed.
- Linux 2.38.0 has local UI verification; Windows 2.38.0 has ongoing community desktop testing. macOS remains experimental, with contributor verification on Apple Silicon 2.36.0 and Linux/macOS CI coverage. Intel and the full macOS Computer Use permission/input flow still require hardware testing.

## Antigravity 2.33.0 repair — 18 November 2026

The 2.33.0 package creates its debugging endpoint only when started with an explicit remote-debugging port. The Linux application and login launchers now opt in with a loopback address and a random port. The Windows customized launcher supplies the same arguments. Existing configured ports are respected. Native page discovery and reload handoff accept origin-only URLs while retaining native-page and loopback-socket checks.

Regression checks cover in-place model label changes, Gemini 3.8 Flash's estimated 256k compaction threshold, launcher command restoration, and native endpoint validation.

On the user's running Linux 2.33.0 AppImage, restarting with explicit debugging restored the helper connection. The installed preview was checked for project styling, View Usage, Computer use and Browser use settings, Library catalog loading and previews, and the Gemini round trip. The helper restarted while keeping the native window mounted. Windows 2.33.0 has source and adapter coverage, with target-machine validation pending.

## Native features take priority

- Standard sidebar opening and closing use the native layout and animation.
  The plugin retains the compact icon rail and optional hover overlay.
- The native context-usage control takes priority as soon as it appears. Its
  counters, popup and events remain native. The plugin skips estimation and
  transcript hydration while the native control is mounted. No feature flags
  or native preferences are changed.
- Native permission icons, keyboard-shortcut settings, voice mode and notebook
  previews are retained. The plugin only adds its Gemini-switch shortcut; it does
  not replace native shortcut customization or implement a competing voice mode.
- **External browser** connects an existing Chromium profile. Antigravity’s
  **Browser** settings manage the native browser backends.
- Library retains cross-conversation discovery, favorites and local previews. It
  offers the native side panel for PDF, Markdown, audio and video when the active
  source conversation exposes the exact file link.

## Compatibility repairs

- Resolve virtualized sidebar project headers through their stable section IDs;
  keep support for legacy section links and new project links. Do not guess a
  project from ambiguous names. Preserve saved appearance preferences.
- Restore colors/icons in the sidebar, selector, settings and compact rail, plus
  the project Edit action. Use the current project link when opening a project.
- Use conversation search in the compact rail, replacing the retired History
  shortcut. Preserve native settings icons where present.
- Dock the native Usage submenu beside its sidebar button under Onyx/glass
  styling. Hidden menu ancestors must not establish a fixed-position containing
  block through transforms, transform hints or backdrop filters.
- Limit project-decoration scans to relevant UI changes, with no idle polling.
  Cache unchanged transcripts, stop programmatic scroll hydration, reject
  transcript requests while the plugin is disabled, and dispose of context and
  Teamwork controllers when the daemon detaches.

## Verification boundaries

Regression fixtures cover both legacy and 2.29 project identity, menu editing,
compact navigation, ambiguous labels, streamed text, context handoff and native
Usage placement. Existing automated checks cover parsers and isolated browser
behavior. These are distinct from live Linux checks; Windows has no new live
validation in this audit.

Official release notes: <https://antigravity.google/docs/changelog?tab=hub>.

## Recorded local results

- 385 Node tests, 3 Python checks and 36 isolated browser checks passed, plus
  lint, type and formatting checks. Browser checks used an installed Chromium
  headless shell in disposable profiles.
- On the running Linux 2.29.0 instance: all 5 project IDs resolved and all 5 saved
  styles rendered; selector icons and the Edit dialog were checked. Compact and
  expanded navigation and the Gemini round trip were verified.
- The context ring was visible immediately before the model. Usage's lower edge
  matched its sidebar anchor exactly while retaining the native glass styling.
- Native context replacement is tested with a fixture; no rollout flags were
  forced on the real account. Windows was not exercised live.

## Driver and reasoning-control follow-up

### 10 November 2026

- Updated the reviewed stable Cua Driver pin to 0.46.1. All three supported
  archive hashes match upstream checksums. On Linux, the 17 allowed MCP tools
  and a real desktop screen capture passed, preserving desktop access and the
  active GNOME helper. Windows was not exercised live.
- Custom project icons now cover pinned and grouped conversation subtitles,
  including views without project headers. Remote badges use the native cloud
  shape with a small, borderless blue badge. Seven focused browser regressions
  passed, including duplicate-name ambiguity and native-icon restoration.

### 4 November 2026

- Cua Driver 0.38.0 is the latest regular upstream release as checked on
  4 November 2026. GitHub's prerelease label is monorepo release routing; the
  versioned upstream notes classify plain Driver SemVer releases as stable.
  All supported binary assets remain SHA-256 pinned. Linux MCP advertised the
  expected 17 allowed tools and its desktop capture check succeeded after the
  upgrade, preserving the existing desktop scope and active GNOME helper.
- A new chat has no fallback context ring. Existing conversations retain a
  percentage ring, colored instruction/conversation usage and expandable
  system/tool/rule estimates where a consistent baseline exists.
- Native submenu delays now permit retry instead of permanently disabling a
  model's effort control. Slow-rendering, interrupted-menu, keyboard, memory
  and Teamwork regression flows pass in Chromium. The live Linux slider's
  preview was canceled and its native model selection remained unchanged.
  These checks do not reproduce a specific Windows report or validate a
  Windows installation.

## Antigravity 2.31.0 browser follow-up (10 November 2026)

- Read the installed package version as 2.31.0. Its bundled Chrome DevTools MCP
  is 1.9.0. The new private transport exposed its 29 tools and exercised a
  disposable Brave browser: create a page, read the local test page snapshot,
  then revoke access through the Browser use switch. No personal browser
  profile was used in that verification.
- Browser settings now contain activation, a browser picker and native browser
  permission guidance. No extension or Native Messaging installation is used.
  The `/browser` command itself remains native and is not redirected.
- Remote badges recover automatically after presentation-module replacement,
  even with cached styling signatures. Windows was not exercised live.

- The existing Brave 157.1.99.55 session also completed the real list_pages call
  and the UI reached Connected after native browser authorization. Its
  permission-based endpoint intentionally returned HTTP 404 for /json/version;
  discovery now checks the validated loopback socket and leaves browser
  verification to the official MCP. Initial consent/tab preparation runs in the
  background with a longer deadline rather than reporting a premature failure.

- The bundled 1.9.0 engine exhibited slow first connection on the existing
  profile. Browser use can now prepare the SHA-512-pinned official 1.12.0
  package automatically, without npm, extension installation or code forks.

- The managed 1.12.0 engine reached Connected on the user's two-profile Brave
  session after prompts were approved in the open browser/PWA windows.
  Permission guidance now explicitly covers installed web apps and multiple
  windows. No profile, PWA or browser window was restarted.
