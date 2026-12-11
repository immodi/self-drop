# Selfdrop Android v0.3.0

## Last opened chat

- Reopens the chat you had open when the app starts.
- Falls back to the first chat when the remembered chat was deleted or the server no longer has it.
- The selection is stored on the device with DataStore, so it survives process death and app restarts.
- The selection logic now has unit coverage for restoring, falling back, and empty-server cases.

## Also in this release

- Version 0.3.0 (versionCode 3), signed with the same release key as v0.2.0.
- The browser UI got the matching behaviour on the server side: `GET /` reopens the
  last chat from an `HttpOnly` cookie. Update the server to get that part; the APK
  works with the existing server API.

## Install

- Minimum Android 8.0 (API 26); target SDK 35.
- Install with:

  ```bash
  adb install -r selfdrop-v0.3.0.apk
  ```

- If a debug build of `com.projects.selfdrop` is already installed, uninstall it
  first: release builds use a different signing key.
- The server API is unchanged.

## Release file

```text
54375727c4c2fba74bf2e8041e690d3520830bc9e83280584e334e1da1e43e27  selfdrop-v0.3.0.apk
```
