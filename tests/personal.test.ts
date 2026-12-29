import assert from "node:assert/strict";
import worker from "../worker/index.ts";
import { workerOrigin } from "../src/personal.ts";

const store = new Map<string, string>();
const env = {
  GOOGLE_CLIENT_ID: "123-demo.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-secret",
  OWNER_EMAIL: "owner@example.com",
  SESSIONS: {
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  },
};
const origin = "https://kallesi.github.io";
const request = (path: string, body: object, from = origin) =>
  worker.fetch(
    new Request("https://example.user.workers.dev/" + path, {
      method: "POST",
      headers: {
        Origin: from,
        "X-Woord": "1",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }),
    env,
  );
let owner = false,
  revoked = false,
  first = true;
const original = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (String(url).endsWith("/userinfo"))
    return Response.json({
      email: owner ? env.OWNER_EMAIL : "intruder@example.com",
      sub: "subject",
      email_verified: true,
    });
  assert.equal(url, "https://oauth2.googleapis.com/token");
  const form = options!.body as URLSearchParams;
  assert.equal(form.get("client_secret"), env.GOOGLE_CLIENT_SECRET);
  const pairing = form.has("code");
  if (pairing) assert.equal(form.get("redirect_uri"), origin);
  else assert.equal(form.get("refresh_token"), "private-refresh");
  if (revoked)
    return Response.json({ error: "invalid_grant" }, { status: 400 });
  return Response.json({
    access_token: "test-access",
    expires_in: 3600,
    scope:
      "openid https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/drive.appdata",
    ...(first && pairing ? { refresh_token: "private-refresh" } : {}),
  });
};
try {
  assert.throws(() => workerOrigin("http://x.foo.workers.dev"));
  assert.throws(() => workerOrigin("https://x.foo.workers.dev.evil.com"));
  assert.equal(
    (await request("pair", { code: "ok" }, "https://external.example")).status,
    403,
  );
  assert.equal((await request("pair", { code: "ok" })).status, 403);
  assert.equal(store.size, 0);
  owner = true;
  const res = await request("pair", { code: "ok" });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(!JSON.stringify(data).includes("private-refresh"));
  assert.equal(data.access, "test-access");
  first = false;
  assert.equal((await request("pair", { code: "ok" })).status, 409);
  first = true;
  const second = await (await request("pair", { code: "ok" })).json();
  assert.notEqual(second.handle, data.handle);
  assert.equal((await request("renew", { handle: data.handle })).status, 200);
  await request("disconnect", { handle: data.handle });
  assert.equal((await request("renew", { handle: data.handle })).status, 401);
  assert.equal((await request("renew", { handle: second.handle })).status, 200);
  revoked = true;
  assert.equal((await request("renew", { handle: second.handle })).status, 401);
} finally {
  globalThis.fetch = original;
}
