import {
  authorize,
  DriveError,
  loadIdentity,
  validClient,
  Drive,
} from "./drive.ts";
import { exchange, type Choice, type Config, type Conflict } from "./sync.ts";
import type { Progress } from "./model.ts";

import {
  workerOrigin,
  inspectWorker,
  pair,
  renew,
  forget,
  PairingExpired,
  type Pairing,
} from "./personal.ts";
const storageKey = "woord-drive-v1";
export const startedKey = "woord-started";
export class Cloud {
  config?: Config;
  conflict?: Conflict;
  status = "Offline only";
  busy = false;
  ready = false;
  loading = false;
  setup = false;
  workerUrl = "";
  workerClient = "";
  get automatic() {
    return !!this.config?.pairing;
  }
  toggleSetup() {
    this.setup = !this.setup;
    this.workerClient = "";
    this.workerUrl = this.config?.workerUrl ?? "";
    this.message(
      this.authorized
        ? "Connected"
        : this.config
          ? "Sign in to resume"
          : "Offline only",
    );
    if (this.setup) void this.prepare();
    else this.schedule(0);
  }
  async checkWorker(raw: string) {
    if (this.busy) return;
    this.busy = true;
    const version = ++this.generation;
    this.message("Checking Worker…");
    try {
      const url = workerOrigin(raw);
      const client = await inspectWorker(url);
      if (version !== this.generation) return;
      if (this.config && this.config.client !== client)
        throw new DriveError(
          "Use the existing Google Web client in your Worker to keep this connection.",
        );
      this.workerUrl = url;
      this.workerClient = client;
      this.message("Worker ready · Confirm this is your own Google client.");
    } catch (error) {
      if (version === this.generation)
        this.message(
          error instanceof DriveError
            ? error.message
            : "Couldn’t reach this Worker. Check the URL and deployment.",
        );
    } finally {
      if (version === this.generation) {
        this.busy = false;
        this.hooks.changed();
      }
    }
  }
  private drive?: Drive;
  private timer?: number;
  private generation = 0;
  private again = false;
  constructor(
    private hooks: {
      size: number;
      read: () => Progress;
      apply: (p: Progress) => void;
      current: () => void;
      studying: () => boolean;
      changed: () => void;
      connected: () => void;
    },
  ) {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (
        saved &&
        validClient(saved.client) &&
        typeof saved.device === "string"
      ) {
        this.config = saved;
        this.status = saved.pairing
          ? "Connecting to Drive…"
          : "Sign in to resume";
      }
    } catch {}
    window.addEventListener("storage", (e) => {
      if ((e.key === storageKey || e.key === null) && this.config) {
        this.reset();
        this.message("Drive settings changed in another tab. Reopen Woord.");
      }
    });
    window.addEventListener("online", () => {
      if (this.config && !this.drive && !this.automatic)
        this.status = "Sign in to resume";
      this.schedule(0);
    });
    window.addEventListener("offline", () => {
      if (this.drive) this.message("Offline · Waiting to sync");
    });
    document.addEventListener("visibilitychange", () => this.schedule(0));
    window.addEventListener("pageshow", () => this.schedule(0));
    window.setInterval(() => {
      if (!document.hidden && !this.conflict) this.schedule(0);
    }, 60000);
  }
  get authorized() {
    return !!this.drive && Date.now() < this.drive.expires;
  }
  private message(text: string) {
    this.status = text;
    this.hooks.changed();
  }
  async prepare() {
    if (
      this.ready ||
      (this.authorized && !this.setup) ||
      this.loading ||
      (this.automatic && !this.setup)
    )
      return;
    this.loading = true;
    this.hooks.changed();
    try {
      await loadIdentity();
      this.ready = true;
      if (!this.setup)
        this.status = this.config ? "Sign in to resume" : "Offline only";
    } catch {
      this.status =
        "Can’t reach Google. Check your connection or content blocker and retry.";
    } finally {
      this.loading = false;
      this.hooks.changed();
    }
  }
  private persist(config: Config) {
    localStorage.setItem(storageKey, JSON.stringify(config));
    this.config = config;
  }
  cancelLogin() {
    if (!this.busy || (this.authorized && !this.setup)) return;
    this.generation++;
    this.busy = false;
    this.message(
      "Sign-in cancelled. Allow pop-ups for Woord before trying again.",
    );
  }
  async stageUpdate(worker: ServiceWorker) {
    if (!this.authorized || !this.config || this.automatic) return;
    try {
      await this.drive?.stage(worker, this.config.device);
    } catch {
      // Storage restrictions must not prevent a progress-safe update.
    }
  }
  async resumeUpdate() {
    if (!this.config?.account) return;
    const version = this.generation;
    const session = await Drive.take(this.config.device).catch(() => undefined);
    if (!session) {
      if (this.automatic) this.schedule(0);
      return;
    }
    if (version !== this.generation || this.busy || this.authorized)
      return session.close();
    await this.connect(this.config.client, session);
  }
  async connect(id: string, resumed?: Drive, url?: string) {
    if (this.busy) return;
    if (!validClient(id))
      return this.message(
        id
          ? "Use the full Web client ID ending in .apps.googleusercontent.com."
          : "Paste your client ID first. Open “Get your own client ID” above for setup.",
      );
    const version = ++this.generation;
    this.busy = true;
    this.message(
      resumed
        ? "Resuming Drive sync…"
        : "Finish in the Google window. If it didn’t open, cancel and retry with pop-ups allowed.",
    );
    let session: Drive | undefined;
    let pairing: Pairing | undefined;
    try {
      this.hooks.current();
      if (url) {
        const code = await authorize(id, true);
        if (version !== this.generation) return;
        this.message("Pairing device…");
        const result = await pair(url, code);
        pairing = result.connection;
        session = result.drive;
        if (version !== this.generation) {
          void forget(pairing).catch(() => {});
          return session.close();
        }
      } else session = resumed ?? (await authorize(id));
      if (version !== this.generation) return session.close();
      this.message("Connecting to Drive…");
      const account = await session.account();
      if (version !== this.generation) {
        if (pairing) void forget(pairing).catch(() => {});
        return session.close();
      }
      if (
        this.config &&
        (account !== this.config.account || id !== this.config.client)
      )
        throw new DriveError(
          "Use the original Google account, or disconnect before switching.",
        );
      const config = this.config ?? {
        client: id,
        device: crypto.randomUUID(),
        account,
      };
      this.persist(
        pairing ? { ...config, pairing, workerUrl: pairing.url } : config,
      );
      this.setup = false;
      this.drive?.close();
      this.drive = session;
      this.hooks.connected();
    } catch (error) {
      session?.close();
      if (pairing) void forget(pairing).catch(() => {});
      if (version === this.generation)
        this.message(
          error instanceof DriveError
            ? error.message
            : "Could not connect. Check Google settings and browser storage.",
        );
    } finally {
      if (version === this.generation) {
        this.busy = false;
        this.hooks.changed();
      }
    }
    if (version === this.generation && this.authorized) await this.sync();
  }
  private reset() {
    this.generation++;
    this.drive?.close();
    this.drive = undefined;
    this.busy = false;
    this.conflict = undefined;
    this.again = false;
    this.config = undefined;
    this.setup = false;
    clearTimeout(this.timer);
  }
  disconnect() {
    const link = this.config?.pairing;
    if (link)
      void forget(link).catch(() => {
        if (!this.config)
          this.message(
            "Disconnected locally · Remove the device in Cloudflare KV if needed",
          );
      });
    this.reset();
    try {
      localStorage.removeItem(storageKey);
    } catch {
      return this.message("Couldn’t remove the saved client ID.");
    }
    this.message("Offline only");
  }
  schedule(delay = 1500) {
    if ((!this.drive && !this.automatic) || this.conflict || this.setup) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.sync(), delay);
  }
  async sync(choice?: Choice) {
    if (this.busy) {
      this.again = true;
      return;
    }
    const config = this.config;
    if (!config || this.setup || (!this.drive && !config.pairing)) return;
    if (!navigator.onLine) return this.message("Offline · Waiting to sync");
    if (this.conflict && !choice) return;
    this.busy = true;
    const version = this.generation;
    try {
      if (
        config.pairing &&
        (!this.drive || this.drive.expires <= Date.now() + 60000)
      ) {
        this.message("Connecting to Drive…");
        const next = await renew(config.pairing);
        if (version !== this.generation) return next.close();
        try {
          if ((await next.account()) !== config.account)
            throw new PairingExpired(
              "Drive account changed. Connect the original account.",
            );
        } catch (error) {
          next.close();
          throw error;
        }
        if (version !== this.generation) return next.close();
        this.drive?.close();
        this.drive = next;
      }
      const drive = this.drive;
      if (!drive || !this.authorized) {
        drive?.close();
        this.drive = undefined;
        return this.message("Session expired · Sign in again");
      }
      this.message("Syncing…");
      this.hooks.current();
      const local = this.hooks.read();
      const initial = JSON.stringify(local);
      const current = () =>
        version === this.generation &&
        initial === JSON.stringify(this.hooks.read());
      const result = await exchange(
        drive,
        config,
        local,
        this.hooks.size,
        current,
        choice,
      );
      if (version !== this.generation) return;
      if (!result || !current()) {
        // Another local edit during upload belongs on top of the file just written.
        if (result?.base && !result.changed)
          this.persist({ ...config, base: result.base });
        this.conflict = undefined;
        this.again = true;
        return;
      }
      if (result.conflict) {
        this.conflict = result.conflict;
        this.message("Choose which progress to keep");
        return;
      }
      this.hooks.current();
      if (result.changed && this.hooks.studying()) {
        this.message(
          "Drive changes waiting · Finish your lesson or close Settings",
        );
        return;
      }
      if (result.changed) this.hooks.apply(result.data);
      if (
        !config.last ||
        Date.now() - config.last > 30000 ||
        JSON.stringify(config.base) !== JSON.stringify(result.base)
      )
        this.persist({ ...config, base: result.base, last: Date.now() });
      this.conflict = undefined;
      this.message("Synced");
    } catch (error) {
      if (version !== this.generation) return;
      if (error instanceof PairingExpired) {
        this.drive?.close();
        this.drive = undefined;
        this.persist({ ...config, pairing: undefined });
        this.setup = true;
        this.workerUrl = config.pairing!.url;
        this.workerClient = config.client;
      }
      if (config.pairing && this.drive?.expires === 0) {
        this.drive.close();
        this.drive = undefined;
        this.again = true;
      }
      this.message(
        error instanceof DriveError
          ? error.message
          : "Sync paused · Check your connection and retry",
      );
    } finally {
      if (version === this.generation) {
        this.busy = false;
        this.hooks.changed();
        if (this.again) {
          this.again = false;
          this.schedule(500);
        }
      }
    }
  }
}
