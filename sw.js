const CACHE_NAME = 'azkar-app-v1';

// الملفات الأساسية اللي هتتحفظ في ذاكرة الموبايل/المتصفح عشان تشتغل أوفلاين
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './data/azkar.json',
  './js/main.js',
  './js/ui.js',
  './js/storage.js',
  './js/audio.js',
  './js/cardGen.js',
  './img/logo.png',
  './img/icon1.png',
  './img/icon2.png',
  './img/icon3.png',
  './img/icon4.png',
  './img/icon5.png'
];

// 1. عند التثبيت: نحفظ كل الملفات الأساسية في الكاش
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS);
    })
  );
  self.skipWaiting();
});

// 2. عند التفعيل: نمسح أي كاش قديم لو عدّلنا رقم الإصدار مستقبلاً
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// 3. عند أي طلب (صفحة، صوت، خط): نجيبه من الكاش الأول، ولو مش موجود نجيبه من النت ونحفظه
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request)
        .then((networkResponse) => {
          // نحفظ أي ملف جديد يتحمل (زي ملفات الصوت أو خطوط جوجل) للاستخدام الأوفلاين بعدها
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // لو مفيش نت والملف مش في الكاش
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});