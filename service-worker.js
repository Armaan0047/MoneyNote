const CACHE_NAME = "budget-app-v4";
const WIDGET_DATA_CACHE = "moneynote-widget-data-v1";
const WIDGET_DATA_KEY = "./widget-data.json";

const urlsToCache = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./manifest.json",
  "./widget-template.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== WIDGET_DATA_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

/* ---------- Notification Click & Action Buttons ---------- */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const action = event.action || (event.notification.data && event.notification.data.action) || "open";
  let targetUrl = "./index.html";
  if (action === "add") targetUrl = "./index.html?action=add";
  if (action === "scan") targetUrl = "./index.html?action=scan";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.postMessage({ type: "NOTIFICATION_ACTION", action });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

/* ---------- Periodic Background Sync (6-hr & 10 PM check when supported) ---------- */
self.addEventListener("periodicsync", (event) => {
  if (event.tag !== "moneynote-periodic-reminder") return;

  event.waitUntil(
    (async () => {
      const hour = new Date().getHours();
      if (hour >= 22) {
        await self.registration.showNotification("MoneyNote · 10 PM Daily Hisab", {
          body: "Raat ke 10 baj gaye! Aaj ka poora hisab 30 seconds me add ya scan kar lo.",
          icon: "./icon-192.png",
          badge: "./icon-192.png",
          tag: "moneynote-nightly-10pm",
          renotify: true,
          requireInteraction: true,
          data: { action: "add" },
          actions: [
            { action: "add", title: "+ Add Expense" },
            { action: "scan", title: "Scan Hisab" }
          ]
        });
      } else {
        await self.registration.showNotification("MoneyNote Reminder", {
          body: "Koi kharcha kiya ho toh abhi log kar lo — budget track me rahega.",
          icon: "./icon-192.png",
          badge: "./icon-192.png",
          tag: "moneynote-6hr-reminder",
          renotify: true,
          data: { action: "add" },
          actions: [
            { action: "add", title: "+ Add Expense" },
            { action: "scan", title: "Scan Hisab" }
          ]
        });
      }
    })()
  );
});

/* ---------- PWA Widget Data & Lifecycle (for supported widget hosts) ---------- */
async function saveWidgetPayload(payload) {
  const cache = await caches.open(WIDGET_DATA_CACHE);
  await cache.put(
    WIDGET_DATA_KEY,
    new Response(JSON.stringify(payload), { headers: { "Content-Type": "application/json" } })
  );
}

async function loadWidgetPayload() {
  const cache = await caches.open(WIDGET_DATA_CACHE);
  const res = await cache.match(WIDGET_DATA_KEY);
  if (res) return res.json();
  return { budget: "₹0", spent: "₹0", remaining: "₹0", pct: 0, count: 0 };
}

async function renderWidgetIfSupported(tag = "moneynote-summary") {
  if (!self.widgets) return;
  try {
    const templateRes = await caches.match("./widget-template.json") || await fetch("./widget-template.json");
    const template = await templateRes.text();
    const data = JSON.stringify(await loadWidgetPayload());
    await self.widgets.updateByTag(tag, { template, data });
  } catch (err) {
    // Widget host API optional
  }
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "UPDATE_WIDGET_DATA") {
    event.waitUntil(
      saveWidgetPayload(event.data.payload).then(() => renderWidgetIfSupported())
    );
  }
});

self.addEventListener("widgetinstall", (event) => {
  event.waitUntil(renderWidgetIfSupported(event.widget.definition.tag));
});

self.addEventListener("widgetresume", (event) => {
  event.waitUntil(renderWidgetIfSupported(event.widget.definition.tag));
});

self.addEventListener("widgetclick", (event) => {
  const verb = event.action || "open";
  const url = verb === "scan" ? "./index.html?action=scan" : "./index.html?action=add";
  event.waitUntil(clients.openWindow ? clients.openWindow(url) : Promise.resolve());
});
