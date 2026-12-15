# Selfdrop Android v0.4.0

## Search

- Search the open chat or all chats from the search button in the top bar.
- Tap **This chat** or **All chats** to change the scope; results update as you type.
- Global results show the owning chat name. Tap the chat label to jump to that chat.
- Search matches text items and filenames through `GET /search`.
- Results refresh when items change over the live SSE stream, and keep the same
  preview, copy, download, and delete actions as the timeline.

## Also in this release

- Version 0.4.0 (versionCode 4), signed with the same release key as v0.2.0 and v0.3.0.
- Search needs a server that includes `GET /search`; update the Selfdrop server
  to get per-chat and global search. The rest of the app works with the existing API.

## Install

- Minimum Android 8.0 (API 26); target SDK 35.
- Install with:

  ```bash
  adb install -r selfdrop-v0.4.0.apk
  ```

- If a debug build of `com.projects.selfdrop` is already installed, uninstall it
  first: release builds use a different signing key.

## Release file

```text
499631eb3ad3d2e51c0611d93f843ca9c5b8f6cc4f96018853eccba90778f3c3  selfdrop-v0.4.0.apk
```
