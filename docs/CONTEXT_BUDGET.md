# 🧭 Context window

The global indicator sits immediately before the model selector. It is hidden in new chats until conversation data is available. Hover for a graphical overview of utilization and tokens used. Click for the breakdown of instructions, tools, conversation and available input, cache and output counters. No per-turn token badges, deltas or footprint calculations are performed.

## 🔎 Native controls first

When Antigravity provides its own `context-usage-indicator`, the plugin uses the native values and popup, hides the fallback and skips local estimation and transcript reads. In Antigravity 2.38.0, enable **Context and quota indicator** under **Settings → Appearance → Advanced Settings** to use the native control. The plugin respects that preference.

The fallback uses the latest available transcript API counters and local estimates. Model capacities inferred from labels and locally estimated system/tool/rule components are approximate; they are not a guarantee of the host's active context. Cache counters are not counted twice. Unknown breakdown categories remain unavailable instead of being invented.

For models with a documented or observed compaction limit, the fallback ring shows progress toward that limit. The click panel shows the tokens remaining before compaction and the estimated model capacity. For other models, the ring uses the estimated model capacity. The threshold is an estimate and can vary with the host version or configuration.

The estimated compaction threshold is **512,000 tokens** for Gemini 4 Argon, Carbon and Hydrogen, following the [November 16 Antigravity announcement](https://x.com/_mohansolo/status/2122119826575646918). The fallback estimates **256,000 tokens** for Gemini 3.8 Flash, [Claude Opus and Sonnet 5.5](https://github.com/AGI-is-going-to-arrive/Antigravity-Context-Window-Monitor/releases/tag/v1.16.18) and the [named Orchestrator variants](https://github.com/AGI-is-going-to-arrive/Antigravity-Context-Window-Monitor/releases/tag/v1.17.1), based on earlier IDE catalog observations.

Google documents a [1 million-token model capacity for Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/). The fallback uses that capacity until an Antigravity compaction threshold for Neon is verified.

## ⚙️ Implementation

- `common/transcript-reader.cjs` reads bounded, regular local transcript files. It keeps the latest input/cache/output counters and aggregate text/image totals, caches unchanged files, and never scrolls the conversation.
- `common/context-budget.cjs` maintains global conversation statistics and calibration. It ignores legacy per-turn telemetry when hydrating or restoring state.
- `common/context-budget.js` renders the fallback global ring and its popup, including keyboard dismissal, accessible labeling and viewport clamping. Recorded compactions appear as response markers and navigation links in the fallback panel.
- The daemon rejects transcript requests while the plugin is disabled or busy. Controller teardown removes injected elements and listeners without changing native controls.

An optional **Compact context** action prepares `/compact` in the native editor; it does not send the command automatically. Local estimates and cached statistics remain local. Original transcripts are read-only.

## ✅ Verification

Regression checks cover global counter preservation, legacy per-turn data removal, empty-chat visibility, native context handoff, the position before the model selector, popup breakdowns and responsive placement. Linux is verified interactively and Windows desktop testing is community-provided; browser fixtures do not constitute Windows or macOS OS tests.
