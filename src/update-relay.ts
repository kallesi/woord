// Imported by the newly activated service worker. Never cache or persist tokens.
(() => {
  const transfers = new Map<string, { until: number; session: unknown }>();
  globalThis.addEventListener("message", (e: MessageEvent) => {
    const { type, ticket, session } = e.data ?? {};
    const port = e.ports[0];
    if (!port || typeof ticket !== "string" || ticket.length !== 36) return;
    if (type === "woord-stage" && !transfers.has(ticket)) {
      transfers.set(ticket, { until: Date.now() + 30000, session });
      setTimeout(() => transfers.delete(ticket), 30000);
      port.postMessage(true);
    } else if (type === "woord-take") {
      const item = transfers.get(ticket);
      transfers.delete(ticket);
      port.postMessage(item && item.until > Date.now() ? item.session : null);
    }
  });
})();
