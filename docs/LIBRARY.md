# 📚 Library

Open **Library**, below **Automations**. **Generated** is the initial view; **Uploaded** shows conversation attachments and manually added files, and **All** combines them. Search, file type and **Favorites** work independently within each view. Sort by date, name or size. Each card shows its source, and duplicate paths appear once. **Add files** adds supported local files without copying them. **Remove from Library** untracks a manually added file; it never deletes the original.

## 🔎 What appears

Library discovers saved files in Antigravity's local conversation artifact folders, plus supported outputs referenced by file-writing tools or file links in assistant transcripts. It does not scan your home folder, browser profiles or whole project trees. Supported local attachments inside each conversation’s `.user_uploaded` folder are included under **Uploaded**. Hidden metadata, internal logs, scratch folders and symbolic links are excluded. Attachments that are remote-only, no longer stored locally or absent from this official upload folder may require **Add files**; arbitrary user message links and files merely read by tools are not treated as uploads. Remote-only and unsaved plugin views are not local files and are not indexed.

Use **Refresh Library** for new or changed outputs. Very large transcripts and catalogs are bounded; Library reports incomplete discovery and offers **Add files** for missing outputs. An old transcript format, an output created only by a shell command without a file link, or a moved file may require adding the file manually.

Disable **Settings → Appearance → Library → Enable Library** to remove Library from navigation, close previews and stop discovery. Favorites and manually added paths are kept for reactivation; originals are never deleted.

## 👁️ Previews

Cards load previews as they enter the visible area: raster images (including files over 512 KB), first-page PDFs and self-contained 3D models get thumbnails; documents and HTML get content excerpts. HTML card previews never execute artifact scripts or load online resources. Unsupported or oversized files retain a type icon. One sandbox renderer and a bounded, in-memory thumbnail cache keep resource use predictable. Closing or disabling Library releases its renderer; thumbnails are never written to disk.

| Format | Built-in preview |
| --- | --- |
| DOCX | Read-only page rendering, including ordinary formatting, images and tables; complex Word features can differ |
| XLSX | Sheet tabs and saved cell values; up to 1,000 rows and 100 columns per sheet; no recalculation or chart rendering |
| PPTX | Slide text and embedded images; not a pixel-exact layout or animation player |
| Markdown, text, TeX | Formatted Markdown or source text; TeX is not compiled |
| Images, audio and video | Local preview using Chromium-supported codecs |
| PDF | Offline PDF.js rendering with page navigation and selectable text; complex font/decoder features can differ |
| GLB, self-contained glTF, STL, OBJ, PLY | Interactive orbit, zoom and pan; external textures, sidecar buffers and compressed decoder extensions are not loaded |
| HTML | Isolated interactive preview; external resources start blocked; **Allow online resources** enables HTTPS resources for that preview only, with one click |
| ODT, ODS, ODP, RTF | Listed and revealed in the file manager; open the original in its desktop application |

Files above 25 MiB remain listed but are not loaded into the built-in viewer. **Show in folder** reveals the original. Generated files also offer **Open conversation** when their originating conversation is known.

For PDF, Markdown, audio and video, **Open in Antigravity** can hand off an exact file link already visible in the active source conversation. The native side panel can play audio and video up to 200 MB in Antigravity 2.33.0. Library keeps its local preview for supported files within the 25 MiB limit.

Select text in a supported document preview, then choose **Discuss selection**. The plugin appends the file path and selected text to the native chat draft. It preserves existing draft text and does not send the message. Interactive HTML does not expose its selections to this action.

## 🔒 Local processing

Preview engines ship with the plugin and load on demand. Documents are not uploaded to an online converter. Viewers run in sandboxed iframes with opaque origins, without Node, native application APIs or agent tools. File contents are loaded only for a requested preview or a visible card thumbnail, within the same 25 MiB limit. HTML can run scripts inside its isolated preview; allowing online resources enables HTTPS code and requests that can send its content to websites. The online-resources choice resets when the preview closes; there is no additional confirmation dialog. Resource CSP is not a general network-containment guarantee for arbitrary executable HTML.

Only favorites and manually added paths persist in the plugin's private `library.json`. The discovery catalog and extracted transcript references remain in memory. `workspace.json` stores the independent sidebar-mode choice and Library enable/disable preference. Sidebar transitions are always smooth while the plugin is active. Official conversation files and document originals remain read-only.

The shared implementation runs on Linux, Windows and macOS. Interactive validation was performed locally on Linux; Windows desktop testing is community-provided. macOS support remains experimental, with native preview and file-picker behavior requiring target-machine validation.
