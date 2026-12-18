/* Split-it: keeps the app's own files on the phone so it opens with no signal.
   It never stores trip data or talks to the server: that stays in the app. */
var CACHE='splitit-app-v16';
var FILES=['./','index.html','core.js','money.js','ideas.js','plan.js','main.js','config.js','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return Promise.all(FILES.map(function(f){ return c.add(f).catch(function(){}); })); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch',function(e){
  var r=e.request; if(r.method!=='GET') return;
  var u=new URL(r.url);
  if(u.origin===location.origin){
    // newest version when online; the saved copy when offline
    e.respondWith(fetch(r).then(function(res){ if(res.ok){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(r,cp); }); } return res; })
      .catch(function(){ return caches.match(r,{ignoreSearch:true}).then(function(m){ return m||caches.match('./'); }); }));
  } else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(function(m){ return m||fetch(r).then(function(res){ var cp=res.clone(); caches.open(CACHE).then(function(c){ c.put(r,cp); }); return res; }); }));
  }
});
