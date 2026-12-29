// Access tokens live only in this page. Google OAuth web client IDs are public.
const scope = "https://www.googleapis.com/auth/drive.appdata";
const api = "https://www.googleapis.com/drive/v3";
const upload = "https://www.googleapis.com/upload/drive/v3/files";
export const validClient = (id: string) =>
  /^\d+[-a-zA-Z0-9]*\.apps\.googleusercontent\.com$/.test(id);
export class DriveError extends Error {}
type Token = { access_token: string; expires_in: number; error?: string };
interface Identity {
  initTokenClient(options: {
    client_id: string;
    scope: string;
    include_granted_scopes: boolean;
    callback: (token: Token) => void;
    error_callback: () => void;
  }): { requestAccessToken(): void };
}
declare global {
  interface Window {
    google?: { accounts: { oauth2: Identity } };
  }
}
let loading: Promise<void> | undefined;
export function loadIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return (loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(
        new DriveError(
          "Google sign-in is unavailable. Check your connection and try again.",
        ),
      );
    };
    document.head.append(script);
  }));
}
export function authorize(client: string) {
  return new Promise<Drive>((resolve, reject) => {
    const fail = () =>
      reject(
        new DriveError(
          "Sign-in didn’t finish. Check your client ID, allowed origin and popup settings.",
        ),
      );
    const google = window.google?.accounts?.oauth2;
    if (!google || !validClient(client)) return fail();
    google
      .initTokenClient({
        client_id: client,
        scope,
        include_granted_scopes: false,
        error_callback: fail,
        callback: (t) => {
          if (t.error || !t.access_token || !(t.expires_in > 0)) return fail();
          resolve(new Drive(t.access_token, Date.now() + t.expires_in * 1000));
        },
      })
      .requestAccessToken();
  });
}
interface Entry {
  id: string;
  name: string;
  version: string;
}
const prefix = "woord-sync-v1-";
export class Drive {
  private stop = new AbortController();
  private cache = new Map<string, { version: string; text: string }>();
  constructor(
    private token: string,
    public expires: number,
  ) {}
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
