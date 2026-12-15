const CACHE='workos-install-v5';
const OFFLINE='/offline.html';
const PREVIEW=/^[^.]+\.workos-system\.pages\.dev$/.test(new URL(self.location.origin).hostname);
const PUBLIC_ASSETS=PREVIEW?[OFFLINE,'/manifest-preview.webmanifest','/workos-ribbon.svg','/preview-favicon-light.svg','/preview-favicon-dark.svg','/icons/preview-icon-192.png','/icons/preview-icon-512.png','/icons/preview-icon-maskable-512.png','/icons/preview-apple-touch-icon.png']:[OFFLINE,'/manifest.webmanifest','/workos-ribbon.svg','/favicon-light.ico','/favicon-dark.ico','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png','/icons/apple-touch-icon.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PUBLIC_ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('workos-install-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){event.respondWith(fetch(request).catch(()=>caches.match(OFFLINE)));return;}
 if(PUBLIC_ASSETS.includes(url.pathname))event.respondWith(fetch(request).catch(()=>caches.match(url.pathname)));
});
