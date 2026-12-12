import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=file=>fs.readFileSync(new URL('../public/'+file,import.meta.url),'utf8');

test('manifest and document expose an installable standalone WorkOS',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.id,'/');
 assert.equal(manifest.start_url,'/');
 assert.equal(manifest.scope,'/');
 assert.equal(manifest.display,'standalone');
 assert.ok(manifest.icons.some(icon=>icon.purpose==='any'));
 assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'));
 for(const icon of manifest.icons){const bytes=fs.readFileSync(new URL('../public'+icon.src,import.meta.url));assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes);}
 const html=read('index.html');
 assert.match(html,/rel="manifest"/);
 assert.match(html,/apple-mobile-web-app-capable/);
 assert.match(html,/src="pwa\.js"/);
 assert.match(html,/href="pwa\.css"/);
});

test('small browser uses a neumorphic menu while standalone mode uses glass navigation',()=>{
 const css=read('pwa.css'),html=read('index.html'),app=read('app.js'),pwa=read('pwa.js');
 assert.match(css,/html\[data-theme="light"\]:not\(\.pwa-mode\) #sidebar :is\(\.nav-home,nav button\)\.active\{background:color-mix/);
 assert.match(css,/html\[data-theme="dark"\]:not\(\.pwa-mode\) #sidebar :is\(\.nav-home,nav button\)\.active\{background:hsl/);
 assert.match(css,/\.pwa-mode #sidebar\{position:fixed/);
 assert.match(css,/#sidebar :is\(\.nav-home,nav button\)>span:nth-child\(2\).*display:none/);
 assert.match(css,/\.active>span:nth-child\(2\)\{display:block/);
 assert.match(css,/background:var\(--identity-solid\)/);
 assert.match(css,/\.pwa-mode #menu\{display:none\}/);
 assert.match(html,/id="home"[^>]+aria-label="Visão geral"/);
 assert.match(html,/id="menu"[^>]+aria-label="Abrir navegação"/);
 assert.match(html,/id="menu"[^>]+aria-expanded="false"><span class="pwa-nav-toggle-icon"/);
 assert.match(css,/:is\(\.pwa-nav-toggle,#menu\)\[aria-expanded="true"\] \.pwa-nav-toggle-icon::before/);
 assert.match(app,/setAttribute\('aria-label',open\?'Fechar navegação':'Abrir navegação'\)/);
 assert.match(app,/setAttribute\('aria-label',n\.title\)/);
 assert.match(app,/b\.title=n\.title/);
 assert.match(pwa,/display-mode: standalone/);
 assert.match(pwa,/navigator\.standalone===true/);
 assert.match(pwa,/classList\.toggle\('pwa-mode',standalone\(\)\)/);
});

test('service worker caches only public installation assets and falls back offline',async()=>{
 const listeners={},cached=[],deleted=[];let online=true,claimed=false;
 const cache={async addAll(paths){cached.push(...paths)},async match(path){return path==='/offline.html'?new Response('OFFLINE'):undefined}};
 const self={location:{origin:'https://workos.example'},addEventListener(type,fn){listeners[type]=fn},async skipWaiting(){},clients:{async claim(){claimed=true}}};
 const context=vm.createContext({self,URL,Response,caches:{async open(){return cache},async match(path){return cache.match(path)},async keys(){return ['workos-install-v0','unrelated']},async delete(key){deleted.push(key)}},async fetch(){if(!online)throw Error('offline');return new Response('ONLINE')}});
 vm.runInContext(read('sw.js'),context);
 let task;listeners.install({waitUntil(promise){task=promise}});await task;
 assert.deepEqual(cached,['/offline.html','/manifest.webmanifest','/workos-ribbon.svg','/favicon-light.ico','/favicon-dark.ico','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png','/icons/apple-touch-icon.png']);
 assert.ok(!cached.includes('/app.js'));
 listeners.activate({waitUntil(promise){task=promise}});await task;
 assert.equal(claimed,true);assert.deepEqual(deleted,['workos-install-v0']);
 let response;listeners.fetch({request:{method:'GET',url:'https://workos.example/',mode:'navigate'},respondWith(promise){response=promise}});assert.equal(await (await response).text(),'ONLINE');
 online=false;listeners.fetch({request:{method:'GET',url:'https://workos.example/',mode:'navigate'},respondWith(promise){response=promise}});assert.equal(await (await response).text(),'OFFLINE');
 let intercepted=false;listeners.fetch({request:{method:'GET',url:'https://mavwaulkfeppjwftiohj.supabase.co/rest/v1/workos_pages',mode:'cors'},respondWith(){intercepted=true}});assert.equal(intercepted,false);
});
