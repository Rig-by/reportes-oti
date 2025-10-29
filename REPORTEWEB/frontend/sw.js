// ========================================
// Service Worker - Soporte Offline PWA
// ========================================

const CACHE_NAME = 'incidencias-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/css/styles.css',
    '/js/app.js',
    '/js/db.js',
    '/js/sync.js',
    '/js/forms.js',
    '/js/dashboard.js',
    '/js/reportes.js',
    '/js/importar.js',
    '/manifest.json',
    '/offline.html'
];

// Instalación del Service Worker
self.addEventListener('install', event => {
    console.log('[SW] Instalando Service Worker...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Archivos en caché');
                return cache.addAll(urlsToCache);
            })
    );
});

// Activación del Service Worker
self.addEventListener('activate', event => {
    console.log('[SW] Service Worker activado');
    
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[SW] Eliminando caché antigua:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});

// Intercepción de peticiones
self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);

    // NO cachear peticiones que modifiquen datos (POST, PUT, DELETE)
    if (request.method !== 'GET') {
        event.respondWith(fetch(request));
        return;
    }

    // Estrategia: Network First para API, Cache First para assets
    if (url.pathname.startsWith('/api/')) {
        // API requests: intentar red primero, cache como fallback
        event.respondWith(
            fetch(request)
                .then(response => {
                    // Clonar respuesta para guardar en caché
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, responseClone);
                    });
                    return response;
                })
                .catch(() => {
                    // Si falla, intentar desde caché
                    return caches.match(request);
                })
        );
    } else {
        // Assets estáticos: cache first
        event.respondWith(
            caches.match(request)
                .then(response => {
                    return response || fetch(request)
                        .then(fetchResponse => {
                            // Guardar en caché si es exitoso
                            return caches.open(CACHE_NAME).then(cache => {
                                cache.put(request, fetchResponse.clone());
                                return fetchResponse;
                            });
                        });
                })
                .catch(() => {
                    // Si todo falla, mostrar página offline
                    if (request.destination === 'document') {
                        return caches.match('/offline.html');
                    }
                })
        );
    }
});

// Background Sync (cuando vuelve la conexión)
self.addEventListener('sync', event => {
    console.log('[SW] Background sync triggered:', event.tag);
    
    if (event.tag === 'sync-incidentes') {
        event.waitUntil(syncIncidentes());
    }
});

async function syncIncidentes() {
    console.log('[SW] Sincronizando incidentes en background...');
}

// Notificaciones push (opcional)
self.addEventListener('push', event => {
    const options = {
        body: event.data ? event.data.text() : 'Nueva notificación',
        icon: '/icon-192.png',
        badge: '/badge-72.png',
        vibrate: [200, 100, 200]
    };
    
    event.waitUntil(
        self.registration.showNotification('Sistema de Incidencias', options)
    );
});
