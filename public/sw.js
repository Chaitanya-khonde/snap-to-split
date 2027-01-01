self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            `<!doctype html>
            <html>
              <head><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
              <body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#06090f;color:#e4e4e7;font-family:system-ui,sans-serif;text-align:center;padding:24px;">
                <h2 style="color:#34d399;margin-bottom:8px;">You're Offline</h2>
                <p style="color:#a1a1aa;max-width:300px;font-size:14px;">Connect to the internet to scan bills with Gemini AI and sync your UPI splits.</p>
                <button onclick="location.reload()" style="margin-top:16px;padding:10px 22px;border-radius:12px;border:none;background:#10b981;color:#06090f;font-weight:700;">Retry</button>
              </body>
            </html>`,
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
          )
      )
    );
  }
});