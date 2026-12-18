/* Split-it: start-up */
/* Buttons marked data-close / data-home (no inline handlers, so the security policy can block injected code) */
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-close],[data-home]'); if(!t) return;
  if(t.hasAttribute('data-close')) closeSheet(); else location.href=location.pathname;
});
/* Older versions kept a copy of trip data on the phone; remove it. */
try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('splitit_cache_')===0) localStorage.removeItem(k); }); }catch(e){}

if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){ try{ navigator.serviceWorker.register('sw.js').catch(function(){}); }catch(e){} }

/* =========================================================
   START
   ========================================================= */
if(!API_URL||/PASTE_YOUR/.test(API_URL)){
  $('app').innerHTML='<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div><div class="empty"><b>Almost there</b>Open config.js and paste your Apps Script Web app URL, then reload this page.</div>';
} else { var shared=captureShare(); if(S.tripId) loadTrip(); else if(shared||pendingShare()) routeShare(); else renderHome(); }
