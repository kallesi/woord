# Optional Google Drive sync

<img src="docs/images/start.png" width="240" alt="Woord start page with Google Drive setup or offline-only study">

Woord works offline without an account. Choose **Skip · Offline only** on the first screen or open **Settings → Google Drive sync** later. No Google script loads until you choose setup. Manual **Save a backup** and **Restore a backup** work independently of sync.

## Automatic sync with your own Cloudflare account

Choose **Google Drive sync → Set up automatic sync** at launch or in Settings. Each person owns their Google project and Cloudflare Worker. One Worker serves all their devices. You need a Google account, a Cloudflare account and a GitHub or GitLab account for Cloudflare’s deployment wizard. You can do the setup on a computer and pair your phone afterward.

1. In [Google Cloud](https://console.cloud.google.com/apis/library/drive.googleapis.com), enable the Drive API. Use the same project and Web client as your existing Woord sync to keep access to your records.
2. Configure Google Auth Platform with your app name, support email and audience. Under Data Access use OpenID, email and `https://www.googleapis.com/auth/drive.appdata`. For long-lived access, choose **In production** under [Audience](https://console.cloud.google.com/auth/audience). Google limits refresh tokens for external projects in Testing to seven days.
3. In [Clients](https://console.cloud.google.com/auth/clients), create or edit a Web application client. Add `https://kallesi.github.io` to **Authorized JavaScript origins** and **Authorized redirect URIs**. Use the origin without the /woord/ path. Keep your secret private.
4. [Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/kallesi/woord/tree/main/worker). Connect your Git provider and accept the new Worker repository and SESSIONS KV namespace. Enter the Web client ID, its secret and your primary Google email as GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and OWNER_EMAIL. If Cloudflare skips these prompts, follow the [Worker guide](worker/README.md). Never save credentials in the repository.
5. Visit your new workers.dev address and tap **Copy address**. In Woord paste it under **Your Worker address**, choose **Check Worker**, verify the displayed client ID belongs to you, then choose **Connect Google Drive**. Approve access and wait for **Synced**.
6. On each additional phone repeat only step 5. Reopening Woord while online renews access automatically. Offline changes sync when Woord is open and connected again. Google may still require consent after revocation, prolonged inactivity or policy changes.

### What gets stored

Your Worker checks the verified email against OWNER_EMAIL. Your Cloudflare KV stores a refresh token for each paired device. Your browser saves a private device credential and Worker URL in its local Drive settings. Keep the device credential private because it can request new access tokens. The browser uses short-lived access tokens in memory to transfer learning records directly to Drive. File backups exclude all sync credentials. No Woord-managed account or server is involved.

Only use your own Worker and a trusted browser profile. Scripts on the app origin, including other pages on that hostname, can read the device credential. Worker administrators can access the Google grant. **Disconnect on this device** removes the local connection and requests deletion of its KV entry. If disconnected offline, the entry can remain. To revoke access on every device, remove the grant under [Google Account connections](https://myaccount.google.com/connections) and clear the Worker’s KV namespace. Save a separate progress backup before deleting app data.

## Browser-only sync without Cloudflare

1. Open [Google Cloud](https://console.cloud.google.com/apis/library/drive.googleapis.com), select or create a project you control, and enable the **Google Drive API**.
2. In Google Auth Platform, configure branding, support email and audience. For an external app in testing, add the Google account you intend to use as a test user. Under Data Access, add `https://www.googleapis.com/auth/drive.appdata`.
3. Create a [Web application OAuth client](https://console.cloud.google.com/auth/clients). Under **Authorized JavaScript origins**, add the exact origin shown in Woord. For the published PWA use `https://kallesi.github.io` with no path or trailing slash. This authorizes the origin, including other pages on that hostname. Use an origin you trust. For a local preview add its exact localhost origin and port.
4. Paste the client ID ending in `.apps.googleusercontent.com` into Woord. **Never paste a client secret, token or API key.** Select **Sign in with Google** and approve access to the app data folder. Allow sign-in popups if prompted.
5. On each additional device, use the same client ID and Google account. Wait for **Synced** before switching devices. A fresh installation can retrieve progress directly from Drive.

### Browser-only authorization

The browser stores the public OAuth client ID, a Google account identifier, an installation ID and sync metadata under `woord-drive-v1`. The access token stays in memory. During an in-app update, the new service worker holds the current session for a single retrieval within 30 seconds. Only a random one-time ticket enters tab storage. Woord checks the Google account again before syncing. If the worker is stopped or the handoff fails, sign in again. After restarting or when authorization expires, select **Resume Drive sync** and sign in again. There is no Woord server, refresh-token store or background process running after the app closes.

## How both sync modes handle your progress

While authorized, Woord checks for changes after saving, after reconnecting, on returning to the app and about once a minute while visible. **Sync now** checks immediately. A download waits during an active lesson. Offline edits stay on the device until the next successful sync. Keep one Woord tab open per installation.

Each installation updates its own progress file in [Drive’s hidden app data folder](https://developers.google.com/workspace/drive/api/guides/appdata). These files include study history, the model, schedule, placement, bookmarks and voice preference. The normal Google Drive file list does not show them. The app requests only the app data scope. A person with access to the project and account may be able to read this data. Keep separate file backups for recovery.

Each copy records which other revisions it includes. When both sides changed, Woord pauses and offers the competing copies. Save the local record as a backup if needed, then select which complete record to keep. This is a whole-record choice. Scores from different copies are never added together. The other devices follow the selected version on their next sync.

**Disconnect on this device** forgets the local sync settings and ends the session. It leaves local progress and Drive files intact. Revoke project access in [Google Account connections](https://myaccount.google.com/connections) if needed. Removing app data in Drive can destroy the cloud copy.

## Testing

The browser suite uses simulated Google sign-in, Worker and Drive responses. Worker tests check allowed origins, owner verification, per-device renewal, disconnect and revocation. For the automatic flow, reopen the paired app, check that Settings shows Synced without a popup and verify a change reaches a second device. For a live smoke test use a separate test account and a project you control. Connect two independent browser profiles. Save a word in the first, sync the second and confirm it appears. Then edit both offline, reconnect and verify the conflict prompt before choosing a copy. Finally disconnect and confirm that local lessons still work. The PWA uses Google Identity Services for web. Packaged native apps need their own supported OAuth flow.
