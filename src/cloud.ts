import {
  authorize,
  DriveError,
  loadIdentity,
  validClient,
  Drive,
} from "./drive.ts";
import { exchange, type Choice, type Config, type Conflict } from "./sync.ts";
import type { Progress } from "./model.ts";

const storageKey = "woord-drive-v1";
export const startedKey = "woord-started";
export class Cloud {
  config?: Config;
  conflict?: Conflict;
  status = "Offline only";
  busy = false;
  ready = false;
  loading = false;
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
        this.status = "Sign in to resume";
      }
    } catch {}
    window.addEventListener("storage", (e) => {
      if ((e.key === storageKey || e.key === null) && this.config) {
        this.reset();
        this.message("Drive settings changed in another tab. Reopen Woord.");
      }
    });
    window.addEventListener("online", () => {
      if (this.config && !this.drive) this.status = "Sign in to resume";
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
    if (this.ready || this.authorized || this.loading) return;
    this.loading = true;
    this.hooks.changed();
    try {
      await loadIdentity();
      this.ready = true;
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
    if (!this.busy || this.authorized) return;
    this.generation++;
    this.busy = false;
    this.message(
      "Sign-in cancelled. Allow pop-ups for Woord before trying again.",
    );
  }
  async stageUpdate(worker: ServiceWorker) {
    if (!this.authorized || !this.config) return;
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
    if (!session) return;
    if (version !== this.generation || this.busy || this.authorized)
      return session.close();
    await this.connect(this.config.client, session);
  }
  async connect(id: string, resumed?: Drive) {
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
    try {
      this.hooks.current();
      session = resumed ?? (await authorize(id));
      if (version !== this.generation) return session.close();
      this.message("Connecting to Drive…");
      const account = await session.account();
      if (version !== this.generation) return session.close();
      if (
        this.config &&
        (account !== this.config.account || id !== this.config.client)
      )
        throw new DriveError(
          "Use the original Google account, or disconnect before switching.",
        );
      this.persist(
        this.config ?? { client: id, device: crypto.randomUUID(), account },
      );
      this.drive = session;
      this.hooks.connected();
    } catch (error) {
      session?.close();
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
    clearTimeout(this.timer);
  }
  disconnect() {
    this.reset();
    try {
      localStorage.removeItem(storageKey);
    } catch {
      return this.message("Couldn’t remove the saved client ID.");
    }
    this.message("Offline only");
  }
  schedule(delay = 1500) {
    if (!this.drive || this.conflict) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.sync(), delay);
  }
  async sync(choice?: Choice) {
    if (this.busy) {
      this.again = true;
      return;
    }
    const drive = this.drive,
      config = this.config;
    if (!drive || !config) return;
    if (!this.authorized) {
      drive.close();
      this.drive = undefined;
      return this.message("Session expired · Sign in again");
    }
    if (!navigator.onLine) return this.message("Offline · Waiting to sync");
    if (this.conflict && !choice) return;
    this.busy = true;
    const version = this.generation;
    this.message("Syncing…");
    try {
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
      if (version === this.generation)
        this.message(
          error instanceof DriveError
            ? error.message
            : "Sync paused · Check your connection and local progress",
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
