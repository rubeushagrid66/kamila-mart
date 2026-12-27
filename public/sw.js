// Service worker minimal: hanya agar app bisa dipasang ke layar utama.
// Sengaja TIDAK menyimpan cache, supaya data stok/harga dari Firestore dan
// versi terbaru app selalu langsung dari jaringan.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
