# Optional Google Drive sync

<img src="docs/images/start.png" width="240" alt="Woord start page with Google Drive setup or offline-only study">

Woord works offline without an account. Choose **Skip · Offline only** on the first screen or open **Settings → Google Drive sync** later. No Google script loads until you choose setup. Manual **Save a backup** and **Restore a backup** work independently of sync.

## One-time setup

1. Open [Google Cloud](https://console.cloud.google.com/apis/library/drive.googleapis.com), select or create a project you control, and enable the **Google Drive API**.
2. In Google Auth Platform, configure branding, support email and audience. For an external app in testing, add the Google account you intend to use as a test user. Under Data Access, add `https://www.googleapis.com/auth/drive.appdata`.
3. Create a [Web application OAuth client](https://console.cloud.google.com/auth/clients). Under **Authorized JavaScript origins**, add the exact origin shown in Woord. For the published PWA use `https://kallesi.github.io` with no path or trailing slash. This authorizes the origin, including other pages on that hostname. Use an origin you trust. For a local preview add its exact localhost origin and port.
4. Paste the client ID ending in `.apps.googleusercontent.com` into Woord. **Never paste a client secret, token or API key.** Select **Sign in with Google** and approve access to the app data folder. Allow sign-in popups if prompted.
5. On each additional device, use the same client ID and Google account. Wait for **Synced** before switching devices. A fresh installation can retrieve progress directly from Drive.

## How it works

The browser stores the public OAuth client ID, a Google account identifier, an installation ID and sync metadata under `woord-drive-v1`. The access token stays in memory. During an in-app update, the new service worker holds the current session for a single retrieval within 30 seconds. Only a random one-time ticket enters tab storage. Woord checks the Google account again before syncing. If the worker is stopped or the handoff fails, sign in again. After restarting or when authorization expires, select **Resume Drive sync** and sign in again. There is no Woord server, refresh-token store or background process running after the app closes.

While authorized, Woord checks for changes after saving, after reconnecting, on returning to the app and about once a minute while visible. **Sync now** checks immediately. A download waits during an active lesson. Offline edits stay on the device until the next successful sync. Keep one Woord tab open per installation.

Each installation updates its own progress file in [Drive’s hidden app data folder](https://developers.google.com/workspace/drive/api/guides/appdata). These files include study history, the model, schedule, placement, bookmarks and voice preference. The normal Google Drive file list does not show them. The app requests only the app data scope. A person with access to the project and account may be able to read this data. Keep separate file backups for recovery.

Each copy records which other revisions it includes. When both sides changed, Woord pauses and offers the competing copies. Save the local record as a backup if needed, then select which complete record to keep. This is a whole-record choice. Scores from different copies are never added together. The other devices follow the selected version on their next sync.

**Disconnect on this device** forgets the local sync settings and ends the session. It leaves local progress and Drive files intact. Revoke project access in [Google Account connections](https://myaccount.google.com/connections) if needed. Removing app data in Drive can destroy the cloud copy.

## Testing

The browser suite uses simulated Google sign-in and Drive responses. For a live smoke test use a separate test account and a project you control. Connect two independent browser profiles. Save a word in the first, sync the second and confirm it appears. Then edit both offline, reconnect and verify the conflict prompt before choosing a copy. Finally disconnect and confirm that local lessons still work. The PWA uses Google Identity Services for web. Packaged native apps need their own supported OAuth flow.
