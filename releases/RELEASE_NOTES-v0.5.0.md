# Selfdrop Android v0.5.0

## Global search only

- Search now always covers all chats from the top-bar search field.
- Removed the **This chat** / **All chats** scope chips.
- Every search result shows its owning chat; tap the chat label to jump there.
- Search results refresh from the live SSE stream and keep the timeline actions
  (preview, copy, download, delete).
- The search field no longer submits or reloads on Enter; results update as you type.

## Also in this release

- Version 0.5.0 (versionCode 5), signed with the same release key as v0.2.0–v0.4.0.
- Companion server/web/desktop updates add whole-folder uploads (Folder picker or
  drag-and-drop, with relative paths preserved) and global-only search. Update the
  Selfdrop server to get `GET /search` and folder uploads.

## Install

- Minimum Android 8.0 (API 26); target SDK 35.
- Install with:

  ```bash
  adb install -r selfdrop-v0.5.0.apk
  ```

- If a debug build of `com.projects.selfdrop` is already installed, uninstall it
  first: release builds use a different signing key.

## Release file

```text
b5533207e591b5306f369d3d523fd2de770a1a9b619fe2473101c12fba680d71  selfdrop-v0.5.0.apk
```
