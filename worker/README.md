# Woord personal Drive Worker

[Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/kallesi/woord/tree/main/worker) · [Full setup guide](https://github.com/kallesi/woord/blob/main/DRIVE.md)

This template is for one person's Google account and their own devices. It accepts requests from the published Woord origin, `https://kallesi.github.io`. For a private fork, change the origin in `index.ts` and the Google OAuth client together.

Use a dedicated Google Cloud Web application client with the Drive API enabled. Set the authorized JavaScript origin and authorized redirect URI to `https://kallesi.github.io`. Add the following as **Worker secrets** when prompted, or under Workers & Pages → your Worker → Settings → Variables and Secrets.

| Name | Value |
|---|---|
| GOOGLE_CLIENT_ID | Web client ID ending in .apps.googleusercontent.com |
| GOOGLE_CLIENT_SECRET | Matching web client secret |
| OWNER_EMAIL | Primary email of the Google account that owns the Drive |

Allow Cloudflare to provision a new private KV namespace for `SESSIONS`. Visit the resulting workers.dev URL, copy the address and paste it into Woord's automatic sync setup. Never commit credentials or paste the client secret into Woord. For manual deployment, run `npm ci`, `npm run deploy` and add the three secrets in Cloudflare.

Each paired browser gets a random credential. Only its SHA-256 digest is used as the KV lookup key. KV holds a separate Google refresh token per device. The Worker returns short-lived tokens so the browser can read and write its private Drive folder directly. Anyone with access to the Worker or its KV can potentially access that folder. Avoid logging authorization payloads. Treat the browser profile and all scripts on the app origin as trusted.

Disconnecting online asks the Worker to delete that device's KV entry. Changes can take time to propagate. To invalidate all connections, revoke the Google project under [Google Account connections](https://myaccount.google.com/connections) and clear the KV entries. Revoke before changing the owner or transferring the Worker. Neither step deletes local progress.
