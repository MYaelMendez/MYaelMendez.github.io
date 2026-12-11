'use strict';
const prefix='ae-white-label-shell:',key=prefix+'6',files=['./','./index.html','./app.js','./app.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','./ae.html','./brand/brand.css','./brand/brand.js','./brand/deck.webmanifest','./brand/icon-192.png','./brand/icon-512.png'];
const target=new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)));await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);u.search='';if(!target.has(u.href))return;e.respondWith(fetch(r).catch(async()=>{const c=await caches.open(key);return await c.match(u.href)||Response.error();}));});
