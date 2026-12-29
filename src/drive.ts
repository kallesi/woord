// Access tokens live only in this page. Google OAuth web client IDs are public.
const scope = "https://www.googleapis.com/auth/drive.appdata";
const api = "https://www.googleapis.com/drive/v3";
const upload = "https://www.googleapis.com/upload/drive/v3/files";
export const validClient = (id: string) =>
  /^\d+[-a-zA-Z0-9]*\.apps\.googleusercontent\.com$/.test(id);
export class DriveError extends Error {}
type Token = { access_token: string; expires_in: number; error?: string };
interface Identity {
  initCodeClient(options: {
    client_id: string;
    scope: string;
    ux_mode: "popup";
    include_granted_scopes: boolean;
    callback: (value: { code?: string; error?: string }) => void;
    error_callback: (error: { type: string }) => void;
  }): { requestCode(): void };
  initTokenClient(options: {
    client_id: string;
    scope: string;
    include_granted_scopes: boolean;
    callback: (token: Token) => void;
    error_callback: (error: { type: string }) => void;
  }): { requestAccessToken(): void };
}
declare global {
  interface Window {
    google?: { accounts: { oauth2: Identity } };
  }
}
let loading: Promise<void> | undefined;
export function loadIdentity() {
  if (window.google?.accounts?.oauth2?.initTokenClient)
    return Promise.resolve();
  return (loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    const timeout = window.setTimeout(failed, 12000);
    script.onload = () => {
      if (!window.google?.accounts?.oauth2?.initTokenClient) return failed();
      clearTimeout(timeout);
      resolve();
    };
    script.onerror = failed;
    function failed() {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      loading = undefined;
      script.remove();
      reject(
        new DriveError(
          "Google sign-in is unavailable. Check your connection and try again.",
        ),
      );
    }
    document.head.append(script);
  }));
}
export function authorize(client: string): Promise<Drive>;
export function authorize(client: string, code: true): Promise<string>;
export function authorize(client: string, code = false) {
  return new Promise<Drive | string>((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => fail("timeout"), 120000);
    function fail(type?: string) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(
        new DriveError(
          type === "popup_failed_to_open"
            ? "Google couldn’t open. Allow pop-ups for Woord and try again."
            : type === "popup_closed"
              ? "Google sign-in closed. Tap Sign in to try again."
              : type === "access_denied"
                ? "Drive access was declined. Approve access to sync."
                : type === "timeout"
                  ? "Google didn’t respond. Check pop-up settings and try again."
                  : "Sign-in failed. Check your Web client ID and authorize " +
                    location.origin +
                    " in Google Cloud.",
        ),
      );
    }
    const google = window.google?.accounts?.oauth2;
    if (!google || !validClient(client)) return fail();
    try {
      if (code) {
        google
          .initCodeClient({
            client_id: client,
            scope: "openid email " + scope,
            ux_mode: "popup",
            include_granted_scopes: false,
            error_callback: (e) => fail(e?.type),
            callback: (value) => {
              if (settled) return;
              if (value.error || !value.code) return fail(value.error);
              settled = true;
              clearTimeout(timeout);
              resolve(value.code);
            },
          })
          .requestCode();
        return;
      }
      google
        .initTokenClient({
          client_id: client,
          scope,
          include_granted_scopes: false,
          error_callback: (e) => fail(e?.type),
          callback: (t) => {
            if (settled) return;
            if (t.error || !t.access_token || !(t.expires_in > 0))
              return fail(t.error);
            settled = true;
            clearTimeout(timeout);
            resolve(
              new Drive(t.access_token, Date.now() + t.expires_in * 1000),
            );
          },
        })
        .requestAccessToken();
    } catch {
      fail();
    }
  });
}
interface Entry {
  id: string;
  name: string;
  version: string;
}
const ticketKey = "woord-update-ticket";
function relay(worker: ServiceWorker, message: object): Promise<unknown> {
  const { port1, port2 } = new MessageChannel();
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(null), 1500);
    port1.onmessage = (e) => {
      clearTimeout(timeout);
      resolve(e.data);
    };
    worker.postMessage(message, [port2]);
  }).finally(() => port1.close());
}
const prefix = "woord-sync-v1-";
export class Drive {
  private stop = new AbortController();
  private cache = new Map<string, { version: string; text: string }>();
  private token: string;
  expires: number;
  constructor(token: string, expires: number) {
    this.token = token;
    this.expires = expires;
  }
  async stage(worker: ServiceWorker, device: string) {
    const ticket = crypto.randomUUID();
    const session = { device, token: this.token, expires: this.expires };
    if (await relay(worker, { type: "woord-stage", ticket, session }))
      sessionStorage.setItem(ticketKey, ticket);
  }
  static async take(device: string) {
    const ticket = sessionStorage.getItem(ticketKey);
    if (!ticket) return;
    sessionStorage.removeItem(ticketKey);
    const worker = navigator.serviceWorker?.controller;
    if (!worker) return;
    const value = (await relay(worker, { type: "woord-take", ticket })) as {
      device: string;
      token: string;
      expires: number;
    } | null;
    if (value?.device === device && value.token && value.expires > Date.now())
      return new Drive(value.token, value.expires);
  }
  close() {
    this.stop.abort();
    this.token = "";
    this.cache.clear();
  }
  private async request(url: string, init: RequestInit = {}) {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.any([this.stop.signal, AbortSignal.timeout(30000)]),
      headers: { Authorization: "Bearer " + this.token, ...init.headers },
    });
    if (response.status === 401) {
      this.expires = 0;
      throw new DriveError("Session expired. Sign in again.");
    }
    if (response.status === 403)
      throw new DriveError(
        "Drive denied access. Check the Drive API, app data permission and storage space.",
      );
    if (!response.ok) throw new DriveError("Drive couldn’t sync. Try again.");
    return response;
  }
  async account(): Promise<string> {
    const { user } = await (
      await this.request(api + "/about?fields=user(permissionId)")
    ).json();
    if (!user?.permissionId)
      throw new DriveError("Google account could not be verified.");
    return user.permissionId;
  }
  async list() {
    const entries: Entry[] = [];
    let next = "";
    do {
      const params = new URLSearchParams({
        spaces: "appDataFolder",
        q: "trashed = false and name contains '" + prefix + "'",
        fields: "nextPageToken,files(id,name,version)",
        pageSize: "100",
      });
      if (next) params.set("pageToken", next);
      const page = await (await this.request(api + "/files?" + params)).json();
      if (!Array.isArray(page.files))
        throw new DriveError("Could not read the app folder.");
      entries.push(...page.files);
      next = page.nextPageToken;
    } while (next);
    return entries;
  }
  async read(entry: Entry) {
    const cached = this.cache.get(entry.id);
    if (cached && cached.version === entry.version) return cached.text;
    const text = await (
      await this.request(
        api + "/files/" + encodeURIComponent(entry.id) + "?alt=media",
      )
    ).text();
    this.cache.set(entry.id, { text, version: entry.version });
    return text;
  }
  async put(id: string | undefined, device: string, text: string) {
    if (id) {
      await this.request(
        upload + "/" + encodeURIComponent(id) + "?uploadType=media",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: text,
        },
      );
      this.cache.delete(id);
      return;
    }
    const boundary = "woord-" + crypto.randomUUID();
    const metadata = {
      name: prefix + device + ".json",
      parents: ["appDataFolder"],
      mimeType: "application/json",
    };
    const body =
      [JSON.stringify(metadata), text]
        .map(
          (part) =>
            "--" +
            boundary +
            "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
            part +
            "\r\n",
        )
        .join("") +
      "--" +
      boundary +
      "--\r\n";
    await this.request(upload + "?uploadType=multipart", {
      method: "POST",
      headers: { "Content-Type": "multipart/related; boundary=" + boundary },
      body,
    });
  }
}
