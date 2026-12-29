// One personal Worker per owner. Only OAuth requests pass through here.
interface Env {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  OWNER_EMAIL: string;
  SESSIONS: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string): Promise<void>;
    delete(key: string): Promise<void>;
  };
}
const origin = "https://kallesi.github.io";
const driveScope = "https://www.googleapis.com/auth/drive.appdata";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Woord",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
function reply(body: object, status = 200) {
  return Response.json(body, { status, headers });
}
async function keyFor(handle: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(handle),
  );
  return (
    "device:" +
    Array.from(new Uint8Array(digest), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("")
  );
}
async function handle(request: Request, env: Env) {
  if (request.method === "GET" && new URL(request.url).pathname === "/") {
    return new Response(
      `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Woord · Personal sync</title>
      <style>body{max-width:28rem;margin:10vh auto;padding:24px;color:#172e47;background:#fffaf4;font:17px/1.5 system-ui}h1{font-family:Georgia}input,button{box-sizing:border-box;padding:14px;width:100%;border:1px solid #ccc;border-radius:12px;font:inherit}button{margin-top:12px;background:#a43e2a;color:white}</style>
      <h1>Woord · Personal sync</h1><p>In Woord, open Settings → Google Drive sync → Set up automatic sync. Paste this address and tap Check Worker.</p>
      <input readonly aria-label="Worker address"><button>Copy address</button>
      <script>const field=document.querySelector('input');field.value=location.origin;document.querySelector('button').onclick=async function(){field.select();try{await navigator.clipboard.writeText(location.origin);this.textContent='Copied'}catch{this.textContent='Select and copy the address'}}</script>`,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Frame-Options": "DENY",
        },
      },
    );
  }
  if (request.headers.get("Origin") !== origin) return reply({}, 403);
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (
    request.method !== "POST" ||
    request.headers.get("X-Woord") !== "1" ||
    request.headers.get("Content-Type") !== "application/json"
  )
    return reply({}, 403);
  if (
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET ||
    !env.OWNER_EMAIL ||
    !env.SESSIONS
  )
    return reply({ error: "setup" }, 503);
  const path = new URL(request.url).pathname;
  if (path === "/config")
    return reply({ client: env.GOOGLE_CLIENT_ID.trim(), version: 1 });
  if (!["/pair", "/renew", "/disconnect"].includes(path)) return reply({}, 404);
  const body = (await request.json()) as { code?: string; handle?: string };
  const pairing = path === "/pair";
  let device: string, grant: Record<string, string>;
  if (pairing) {
    if (typeof body.code !== "string" || !body.code || body.code.length > 2048)
      return reply({}, 400);
    device = crypto.randomUUID() + crypto.randomUUID();
    grant = {
      grant_type: "authorization_code",
      code: body.code,
      redirect_uri: origin,
    };
  } else {
    if (typeof body.handle !== "string" || !/^[a-f0-9-]{72}$/.test(body.handle))
      return reply({}, 401);
    device = body.handle;
    const key = await keyFor(device);
    if (path === "/disconnect") {
      await env.SESSIONS.delete(key);
      return reply({ ok: true });
    }
    const token = await env.SESSIONS.get(key);
    if (!token) return reply({ error: "unpaired" }, 401);
    grant = { grant_type: "refresh_token", refresh_token: token };
  }
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    redirect: "error",
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID.trim(),
      client_secret: env.GOOGLE_CLIENT_SECRET.trim(),
      ...grant,
    }),
  });
  const result = (await response.json()) as {
    error?: string;
    access_token?: string;
    expires_in?: number;
    refresh_token?: string;
    scope?: string;
  };
  if (result.error === "invalid_grant") {
    if (!pairing) await env.SESSIONS.delete(await keyFor(device));
    return reply({ error: "expired" }, 401);
  }
  if (!response.ok || !result.access_token || !result.expires_in)
    return reply({ error: "oauth" }, 502);
  const scopes = result.scope?.split(" ") ?? [];
  if (
    !scopes.includes(driveScope) ||
    scopes.some(
      (s) =>
        ![
          driveScope,
          "openid",
          "email",
          "https://www.googleapis.com/auth/userinfo.email",
        ].includes(s),
    )
  )
    return reply({ error: "scope" }, 403);
  if (pairing) {
    const user = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        redirect: "error",
        headers: { Authorization: "Bearer " + result.access_token },
      },
    );
    if (!user.ok) return reply({ error: "owner" }, 403);
    const identity = (await user.json()) as {
      email?: string;
      email_verified?: boolean;
      sub?: string;
    };
    if (
      !identity.sub ||
      identity.email_verified !== true ||
      identity.email?.toLowerCase() !== env.OWNER_EMAIL.trim().toLowerCase()
    )
      return reply({ error: "owner" }, 403);
    if (!result.refresh_token) return reply({ error: "consent" }, 409);
  }
  if (result.refresh_token)
    await env.SESSIONS.put(await keyFor(device), result.refresh_token);
  return reply({
    access: result.access_token,
    seconds: result.expires_in,
    ...(pairing ? { handle: device } : {}),
  });
}
export default {
  async fetch(request: Request, env: Env) {
    try {
      return await handle(request, env);
    } catch {
      return reply({ error: "unavailable" }, 503);
    }
  },
};
