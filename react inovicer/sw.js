
const CACHE_NAME = 'invoice-generator-cache-v1';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/index.tsx',
    '/App.tsx',
    '/types.ts',
    '/hooks/useLocalStorage.ts',
    '/contexts/ThemeContext.tsx',
    '/components/common/Button.tsx',
    '/components/common/Card.tsx',
    '/components/common/Input.tsx',
    '/components/common/Modal.tsx',
    '/components/Sidebar.tsx',
    '/components/Dashboard.tsx',
    '/components/ClientManager.tsx',
    '/components/InvoiceForm.tsx',
    '/components/InvoiceList.tsx',
    '/components/InvoicePreview.tsx',
    '/components/Settings.tsx'
];

// Install event: cache all static assets
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Service Worker: Caching app shell');
                // Use addAll with a catch block to prevent install failure if one asset fails.
                return cache.addAll(ASSETS_TO_CACHE).catch(error => {
                    console.error('Failed to cache all assets during install:', error);
                });
            })
    );
});

// Activate event: clean up old caches
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        console.log('Service Worker: Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});

// Fetch event: serve from cache first, then network (Cache-first strategy)
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                // If we have a cached response, return it.
                if (cachedResponse) {
                    return cachedResponse;
                }

                // Otherwise, fetch from the network.
                return fetch(event.request).then(
                    networkResponse => {
                        // Check if we received a valid response.
                        if (!networkResponse || networkResponse.status !== 200) {
                            return networkResponse;
                        }
                        
                        // Do not cache requests from browser extensions.
                        if (event.request.url.startsWith('chrome-extension://')) {
                            return networkResponse;
                        }

                        // Clone the response because it's a one-time-use stream.
                        const responseToCache = networkResponse.clone();

                        caches.open(CACHE_NAME)
                            .then(cache => {
                                cache.put(event.request, responseToCache);
                            });

                        return networkResponse;
                    }
                ).catch(error => {
                    console.error('Fetching from network failed:', error);
                    // Optional: return a fallback offline page here.
                });
            })
    );
});
