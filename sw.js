const CACHE_NAME = 'domino-calc-v1';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './Cairo-Variable.woff2',
    './icon-192.png',
    './icon-512.png'
];

// تثبيت وتخزين الملفات الأساسية
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE).catch(() => {
                // إذا لم توجد بعض الملفات (مثل الأيقونات) أكمل التخزين للموجود
                return Promise.all(
                    ASSETS_TO_CACHE.map(url =>
                        cache.add(url).catch(() => null)
                    )
                );
            });
        })
    );
    self.skipWaiting();
});

// تفعيل وحذف الكاشات القديمة
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

// اعتراض الطلبات: الكاش أولاً ثم الشبكة
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                // تحديث الكاش في الخلفية عند توفر إنترنت
                event.waitUntil(
                    fetch(event.request)
                        .then((networkResponse) => {
                            if (networkResponse && networkResponse.status === 200) {
                                caches.open(CACHE_NAME).then((cache) => {
                                    cache.put(event.request, networkResponse.clone());
                                });
                            }
                        })
                        .catch(() => {})
                );
                return cachedResponse;
            }

            return fetch(event.request)
                .then((networkResponse) => {
                    if (
                        networkResponse &&
                        networkResponse.status === 200 &&
                        networkResponse.type === 'basic'
                    ) {
                        const responseClone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseClone);
                        });
                    }
                    return networkResponse;
                })
                .catch(() => {
                    // عند انقطاع الإنترنت وعدم وجود الملف في الكاش
                    if (event.request.mode === 'navigate') {
                        return caches.match('./index.html');
                    }
                });
        })
    );
});
