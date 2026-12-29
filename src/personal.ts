import { Drive, DriveError, validClient } from "./drive.ts";

export interface Pairing {
  url: string;
  handle: string;
}
export class PairingExpired extends DriveError {}
export function workerOrigin(raw: string) {
  const url = raw
    .trim()
    .toLowerCase()
    .replace(/^https:\/\//, "")
    .replace(/\/$/, "");
  if (!/^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(url))
    throw new DriveError(
      "Paste your own HTTPS workers.dev address without a path.",
    );
  return "https://" + url;
}
async function call(raw: string, path: string, body: object) {
  const url = workerOrigin(raw);
  const response = await fetch(url + path, {
    method: "POST",
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-Woord": "1" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(18000),
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401)
      throw new PairingExpired(
        "Reconnect Google Drive to resume automatic sync.",
      );
    const messages = new Map([
      ["setup", "Check your Worker secrets and SESSIONS binding."],
      ["owner", "Use the Google account matching OWNER_EMAIL in Cloudflare."],
      ["scope", "Allow access to the private Drive folder and email."],
      [
        "consent",
        "Google did not grant offline access. Remove this project in Google Account connections and connect again.",
      ],
      ["oauth", "Check that the client ID and secret match in Cloudflare."],
    ]);
    throw new DriveError(
      messages.get(data.error) ??
        "Your Worker is unavailable. Try again later.",
    );
  }
  return data;
}
export async function inspectWorker(url: string) {
  const data = await call(url, "/config", {});
  if (data.version !== 1 || !validClient(data.client))
    throw new DriveError("Check your Worker URL and Google Web client ID.");
  return data.client as string;
}
function session(data: { access: string; seconds: number }) {
  if (typeof data.access !== "string" || !data.access || !(data.seconds > 0))
    throw new DriveError("Invalid response from Worker.");
  return new Drive(data.access, Date.now() + data.seconds * 1000);
}
export async function pair(url: string, code: string) {
  const data = await call(url, "/pair", { code });
  if (typeof data.handle !== "string" || !/^[a-f0-9-]{72}$/.test(data.handle))
    throw new DriveError("Invalid device connection.");
  return { drive: session(data), connection: { url, handle: data.handle } };
}
export async function renew(connection: Pairing) {
  return session(
    await call(connection.url, "/renew", { handle: connection.handle }),
  );
}
export async function forget(connection: Pairing) {
  await call(connection.url, "/disconnect", { handle: connection.handle });
}
