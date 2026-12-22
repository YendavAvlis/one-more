const prefix = "om-" + self.registration.scope + "-",
  cache = prefix + "83344415d30df205";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cache)
      .then((c) =>
        c.addAll(["./","192.png","512.png","Font-LICENSE","index.html","lucide-react-LICENSE","manifest.webmanifest","react-LICENSE","react-dom-LICENSE","scheduler-LICENSE","assets/font-B6Sd7_ZV.woff2","assets/index-5vwTz1tV.css","assets/index-Cpu7xby1.js","assets/ridge-9RH3VOs6.webp"]),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((a) =>
        Promise.all(
          a
            .filter((k) => k.startsWith(prefix) && k !== cache)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => clients.claim()),
  );
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(cache)
        .then(
          async (c) =>
            (await c.match(e.request, { ignoreSearch: true })) ||
            fetch(e.request),
        ),
    );
};
