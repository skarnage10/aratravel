/* Ara: shared basics (server calls, PIN, pop-ups, home, trip shell, settings) */
/* =========================================================
   Ara front end. Talks to the Apps Script API in config.js
   ========================================================= */
var API_URL = window.SPLITIT_API || '';
/* ---------- Ara line icons (24px grid, 1.5 stroke) ---------- */
var ICONS = {
  food:'<path d="M7 3v7a2 2 0 0 1-2 2V3M9 3v7a2 2 0 0 0 2 2V3M7 12v9M17 21V3c-2 1-3 4-3 8h3"/>',
  drinks:'<path d="M5 4h14l-7 8zM12 12v8M8 20h8M7.5 7h9"/>',
  groceries:'<path d="M4 9h16l-1.6 10.2a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8zM8.5 9 11 4M15.5 9 13 4M9 13v3M15 13v3M12 13v3"/>',
  transport:'<path d="M5 16v-4.5L7 6.5h10l2 5V16M5 16h14v2.5M5 16v2.5M3.5 11.5h17"/><circle cx="8" cy="13.6" r=".9"/><circle cx="16" cy="13.6" r=".9"/>',
  flights:'<path d="M21 3 3 10.4l7 2.6 2.6 7zM10 13l11-10"/>',
  stay:'<path d="M3 19V6M3 15h18v4M21 15v-2.5a3 3 0 0 0-3-3h-7V15"/><circle cx="7" cy="11.5" r="1.8"/>',
  activities:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14.5 7v1.5M14.5 11v2M14.5 15.5V17"/>',
  shopping:'<path d="M5.5 8h13l-1 12h-11zM9 8V6.5a3 3 0 0 1 6 0V8"/>',
  fuel:'<path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M3.5 20h12M5 10h9M14 8.5l3 3v5.5a1.5 1.5 0 0 0 3 0V9l-2.5-2.5"/>',
  other:'<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
  payment:'<path d="M4 9h15l-3.5-3.5M20 15H5l3.5 3.5"/>',
  cafe:'<path d="M5 9h11v4.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5zM16 10.5h1.5a2.25 2.25 0 0 1 0 4.5H16M4 21h13M9 3.5c-.8 1 .8 2 0 3M12.5 3.5c-.8 1 .8 2 0 3"/>',
  sightseeing:'<path d="M3 20h18M5 20v-9M19 20v-9M9 20v-5a3 3 0 0 1 6 0v5M3.5 11 12 5l8.5 6z"/>',
  nightlife:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
  activity:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14.5 7v1.5M14.5 11v2M14.5 15.5V17"/>',
  place:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/>',
  rain:'<path d="M3 12a9 9 0 0 1 18 0zM12 12v6.5a2 2 0 0 0 4 0M12 3v0"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  keep:'<path d="M9 3.5h6l-1 5.5 3 3H7l3-3zM12 12v8.5"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  unlock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.8"/>',
  paste:'<path d="M9 3.5h6v3H9zM8 5H5.5v15.5h13V5H16M9 11h6M9 15h4"/>',
  image:'<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 16l5-5 4.5 4.5 2.5-2.5 5 5"/><circle cx="15.5" cy="9.5" r="1.4"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  camera:'<path d="M3.5 8h3.5l2-3h6l2 3h3.5v11.5h-17z"/><circle cx="12" cy="13.5" r="3.5"/>',
  chat:'<path d="M4 5h16v11H9.5L4 20z"/>',
  pen:'<path d="M4 20l1-4.5L16 4.5l3.5 3.5-11 11zM13.5 7l3.5 3.5"/>',
  warn:'<path d="M12 4 21 19.5H3zM12 10v4.5M12 17.2v.1"/>',
  star:'<path d="M12 3c.6 5.2 2.8 8.4 9 9-6.2.6-8.4 3.8-9 9-.6-5.2-2.8-8.4-9-9 6.2-.6 8.4-3.8 9-9z"/>',
  calendar:'<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  list:'<path d="M4 6h16M4 12h16M4 18h10"/>',
  ledger:'<path d="M6 3.5h11.5a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6zM6 3.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2M9.5 8h6M9.5 12h6M9.5 16h3.5"/>'
};
function ic(n,cls){ return '<svg class="ic'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]||ICONS.other)+'</svg>'; }
/* The ARA wordmark: crossbar-less A (Λ) + R, tracked +0.18em */
var WORDMARK='<svg class="wm" viewBox="0 0 113 40" role="img" aria-label="Ara"><title>Ara</title>'+
  '<g transform="translate(0 5.2) scale(.865)"><polygon points="2.6,38 16.4,1.5 18.6,1.5 33,38 28,38 16.15,7.97 4.8,38" fill="currentColor"/><path d="M.5 37.3h8.6M25.5 37.3h10" stroke="currentColor" stroke-width="1.5"/></g>'+
  '<text x="56.5" y="38" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-weight="500" font-size="50" fill="currentColor">R</text>'+
  '<g transform="translate(81.6 5.2) scale(.865)"><polygon points="2.6,38 16.4,1.5 18.6,1.5 33,38 28,38 16.15,7.97 4.8,38" fill="currentColor"/><path d="M.5 37.3h8.6M25.5 37.3h10" stroke="currentColor" stroke-width="1.5"/></g>'+'</svg>';

var CATS = {
  food:{e:ic('food'),l:'Food',c:'#EFEAE0'}, drinks:{e:ic('drinks'),l:'Drinks',c:'#EFEAE0'}, groceries:{e:ic('groceries'),l:'Groceries',c:'#EFEAE0'},
  transport:{e:ic('transport'),l:'Transport',c:'#EFEAE0'}, flights:{e:ic('flights'),l:'Flights',c:'#EFEAE0'}, stay:{e:ic('stay'),l:'Stay',c:'#EFEAE0'},
  activities:{e:ic('activities'),l:'Activities',c:'#EFEAE0'}, shopping:{e:ic('shopping'),l:'Shopping',c:'#EFEAE0'}, fuel:{e:ic('fuel'),l:'Fuel',c:'#EFEAE0'},
  other:{e:ic('other'),l:'Other',c:'#EFEAE0'}, payment:{e:ic('payment'),l:'Payment',c:'#EFEAE0'}
};
var GUESS = [
  [/taxi|grab|uber|gojek|bus|train|mrt|ferry|toll|parking|car hire|rental|metro|tuk/i,'transport'],
  [/flight|airline|air ?asia|scoot|jetstar|airfare/i,'flights'],
  [/hotel|airbnb|hostel|villa|resort|room|stay|lodge|motel/i,'stay'],
  [/beer|wine|bar|cocktail|drinks|pub|club/i,'drinks'],
  [/grocer|supermarket|7-?eleven|fairprice|mart|countdown|woolworths|pak/i,'groceries'],
  [/petrol|fuel|gas station|diesel/i,'fuel'],
  [/ticket|tour|museum|entry|park|dive|surf|massage|spa|show|activity/i,'activities'],
  [/shop|souvenir|clothes|mall|market/i,'shopping'],
  [/dinner|lunch|breakfast|brunch|food|cafe|coffee|restaurant|meal|snack|pizza|noodle|bbq|hawker|kopi/i,'food']
];
var CURRENCIES = ['SGD','USD','EUR','GBP','AUD','NZD','INR','JPY','THB','MYR','IDR','PHP','VND','KRW','CNY','HKD','TWD',
  'CHF','CAD','AED','LKR','NPR','BDT','PKR','ZAR','SEK','NOK','DKK','MXN','BRL','TRY','ILS','SAR','QAR','KHR','LAK','MMK'];
var AV_COLORS = ['#D9C6A5','#C3CFC3','#E3CBBE','#D3CDBF','#C9B89A','#B6C3B8','#E8DCC8','#D2BFB2','#C6CCC6','#DCD3C2'];

var S = { tripId:null, data:null, me:'', tab:'', filter:'all', form:null, ideaF:{v:'all'} };
var $ = function(id){ return document.getElementById(id); };
var params = new URLSearchParams(location.search);
S.tripId = params.get('trip');

/* ---------- helpers ---------- */
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function store(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v);}catch(e){ return null; } }
function money(v,cur,opts){ try{ return new Intl.NumberFormat(undefined,Object.assign({style:'currency',currency:cur},opts||{})).format(v);}catch(e){ return esc(cur)+' '+Number(v).toFixed(2);} }
function base(){ return S.data.trip.baseCurrency; }
function cents(c){ return money(c/100, base()); }
function today(){ var d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
function initials(n){ var p=String(n).trim().split(/\s+/); return (p[0][0]+(p[1]?p[1][0]:(p[0][1]||''))).toUpperCase(); }
function color(n){ var m=S.data?S.data.trip.members:[]; var i=m.indexOf(n); if(i<0){i=0;for(var k=0;k<n.length;k++)i+=n.charCodeAt(k);} return AV_COLORS[i%AV_COLORS.length]; }
function av(n,cls){ return '<span class="av '+(cls||'')+'" style="background:'+color(n)+'" aria-hidden="true">'+esc(initials(n))+'</span>'; }
function tripCode(name){ var w=String(name).replace(/[^A-Za-z ]/g,' ').trim().split(/\s+/)[0]||'TRIP'; return w.slice(0,5).toUpperCase(); }
function shareUrl(){ return location.origin+location.pathname+'?trip='+S.tripId; }
function dayLabel(d){
  var t=today(), y=new Date(Date.now()-864e5); y.setMinutes(y.getMinutes()-y.getTimezoneOffset());
  if(d===t) return 'Today'; if(d===y.toISOString().slice(0,10)) return 'Yesterday';
  var dt=new Date(d+'T12:00:00'); return dt.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
}
function guessCat(text){ for(var i=0;i<GUESS.length;i++) if(GUESS[i][0].test(text)) return GUESS[i][1]; return null; }
var toastT; function toast(m,ms){ var t=$('toast'); t.classList.remove('act'); t.textContent=m; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(function(){t.classList.remove('on');},Math.min(ms||1800,3500)); }
function toastAction(m,label,fn,ms){
  var t=$('toast'); t.innerHTML='<span>'+esc(m)+'</span><button class="undo">'+esc(label)+'</button>'; t.classList.add('on','act');
  t.querySelector('.undo').onclick=function(){ clearTimeout(toastT); t.classList.remove('on','act'); fn(); };
  clearTimeout(toastT); toastT=setTimeout(function(){ t.classList.remove('on','act'); },4500);
}

/* ---------- API ---------- */
function call(action){
  var args=Array.prototype.slice.call(arguments,1);
  var ctl=new AbortController(); var timer=setTimeout(function(){ctl.abort();},90000);
  return fetch(API_URL,{method:'POST',body:JSON.stringify({action:action,args:args}),signal:ctl.signal,redirect:'follow'})
    .then(function(r){ return r.json(); })
    .then(function(j){ clearTimeout(timer); if(!j.ok) throw new Error(j.error); return j.data; })
    .catch(function(e){ clearTimeout(timer);
      if(e.name==='AbortError') throw new Error('That took too long. Check your connection and try again.');
      if(e instanceof TypeError) throw new Error('Can\'t reach the server. Check your connection, or the link in config.js.');
      throw e; })
    .then(function(v){ return v; },function(e){ if(/^Unknown action/.test(e.message)) throw new Error(OUTDATED); throw e; });
}
var NEED_SERVER=10;
/* tap a message to close it */
document.addEventListener('click',function(e){ var t=$('toast'); if(t&&e.target===t){ clearTimeout(toastT); t.classList.remove('on','act'); } });
var OUTDATED='The server is running an old version of Code.gs. In Apps Script click Deploy, Manage deployments, the pencil icon, Version: New version, then Deploy.';
function outdatedBar(){ return '<button class="lockbar warnbar" id="oldsrv"><span aria-hidden="true">'+ic('warn')+'</span><span>Server needs updating. Some features won\'t work.</span><b>How?</b></button>'; }
function bindOutdated(){ if($('oldsrv')) $('oldsrv').onclick=function(){ toast(OUTDATED,9000); }; }

/* ---------- trip PIN ---------- */
function pin(){ return store('splitit_pin_'+S.tripId)||''; }
function locked(){ return !!(S.data&&S.data.trip.hasPin&&!pin()); }
function noop(){}
/* Ask for the PIN in a box on top of everything (keeps any half-filled form underneath). */
function askPin(msg){
  return new Promise(function(ok,fail){
    var old=$('pinModal'); if(old) old.remove();
    var m=document.createElement('div'); m.className='pinmodal'; m.id='pinModal';
    m.innerHTML='<div class="pinbox" role="dialog" aria-modal="true" aria-labelledby="pinH"><h3 id="pinH">Enter the journey PIN</h3><p class="muted" id="pinMsg" style="margin:0">'+esc(msg||'Ask whoever shared the journey with you.')+'</p>'+
      '<input class="pininput" id="pinIn" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-label="Journey PIN">'+
      '<div class="two" style="margin-top:12px"><button class="btn soft" id="pinNo">Cancel</button><button class="btn" id="pinGo">Unlock</button></div></div>';
    document.body.appendChild(m);
    var inp=$('pinIn'); setTimeout(function(){ inp.focus(); },50);
    function done(){ m.remove(); }
    $('pinNo').onclick=function(){ done(); var e=new Error('cancelled'); e.cancelled=true; fail(e); };
    function go(){
      var v=inp.value.trim(); if(!v) return;
      $('pinGo').disabled=true; $('pinGo').textContent='Checking…';
      call('checkPin',S.tripId,v).then(function(){
        store('splitit_pin_'+S.tripId,v); done(); toast('Unlocked on this phone'); refreshLock(); ok(v);
      }).catch(function(e){
        $('pinGo').disabled=false; $('pinGo').textContent='Unlock'; inp.value=''; inp.focus();
        $('pinMsg').innerHTML='<span style="color:var(--neg)">'+esc(e.message.replace(/^PIN:\s*/,''))+'</span>';
      });
    }
    $('pinGo').onclick=go; inp.onkeydown=function(e){ if(e.key==='Enter') go(); };
  });
}
function ensureUnlocked(){ return locked()?askPin('Enter the journey PIN to make changes on this phone.'):Promise.resolve(); }
/* Run a change; if the server asks for the PIN, ask once and try again. */
function write(make){
  if(S.offline) return Promise.reject(new Error('You\'re offline. This needs a connection.'));
  return make(pin()).catch(function(e){
    if(/^PIN:/.test(e.message)){
      store('splitit_pin_'+S.tripId,null);
      return askPin(e.message.replace(/^PIN:\s*/,'')).then(function(){ return write(make); });
    }
    throw e;
  });
}
function refreshLock(){ var b=$('lockbar'); if(b&&!locked()) b.remove(); }

/* ---------- copy to clipboard ---------- */
var COPY_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
function plainAmount(c){ // 47743 -> "477.43": no currency or commas, ready to paste into a banking app
  var fd=2; try{ fd=new Intl.NumberFormat('en',{style:'currency',currency:base()}).resolvedOptions().maximumFractionDigits; }catch(e){}
  return (c/100).toFixed(fd);
}
function copyText(text,msg){
  function fallback(){
    var t=document.createElement('textarea'); t.value=text; t.setAttribute('readonly',''); t.style.position='fixed'; t.style.opacity='0';
    document.body.appendChild(t); t.select(); var okd=false; try{ okd=document.execCommand('copy'); }catch(e){} t.remove();
    if(okd) toast(msg); else prompt('Copy this:',text);
  }
  if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(text).then(function(){ toast(msg); },fallback);
  else fallback();
}

/* ---------- swipe left = delete, swipe right = edit, press and hold = menu (expenses, ideas, stays) ---------- */
var SWIPE_AT=70, FLING=0.45; // px to commit, or a quick flick (px per ms)
/* h = { del(id), edit(id), menu(id), tap }  — tap:false leaves taps to the buttons inside the card */
function bindSwipe(el,h){
  h=h||{ del:removeExpense, edit:editGuarded, menu:openRowMenu };
  var row=el.querySelector('.sw-fg')||el.querySelector('.row'), id=el.dataset.id, sx=null, sy=0, dx=0, drag=false, moved=false, lp=null, lastX=0, lastT=0, vel=0;
  function reset(){ row.style.transition=''; row.style.transform=''; el.classList.remove('l','r','go'); }
  row.addEventListener('pointerdown',function(e){
    if(e.button>0) return; sx=e.clientX; sy=e.clientY; dx=0; drag=false; moved=false;
    clearTimeout(lp); lp=setTimeout(function(){ moved=true; sx=null; if(navigator.vibrate) navigator.vibrate(12); h.menu(id); },550);
  });
  row.addEventListener('pointermove',function(e){
    if(sx===null) return;
    var mx=e.clientX-sx, my=e.clientY-sy;
    if(!drag){
      if(Math.abs(mx)>8||Math.abs(my)>8) clearTimeout(lp);
      if(Math.abs(mx)>12&&Math.abs(mx)>Math.abs(my)*1.3){ drag=true; moved=true; try{ row.setPointerCapture(e.pointerId); }catch(_){} row.style.transition='none'; }
      else if(Math.abs(my)>12){ sx=null; return; }
    }
    if(drag){ var now=e.timeStamp||Date.now(); if(lastT&&now>lastT) vel=(e.clientX-lastX)/(now-lastT); lastX=e.clientX; lastT=now;
      dx=mx; row.style.transform='translateX('+dx+'px)'; el.classList.toggle('l',dx<0); el.classList.toggle('r',dx>0); el.classList.toggle('go',Math.abs(dx)>SWIPE_AT); }
  });
  function end(){
    clearTimeout(lp);
    if(drag){
      store('splitit_swiped','1'); row.style.transition='';
      var flickL=vel<-FLING&&dx<-35, flickR=vel>FLING&&dx>35;
      if(dx<-SWIPE_AT||flickL){ row.style.transform='translateX(-110%)'; el.style.transition='height .18s ease'; el.style.height=el.offsetHeight+'px';
        setTimeout(function(){ el.style.height='0px'; },120); setTimeout(function(){ h.del(id); },300); }
      else if(dx>SWIPE_AT||flickR){ reset(); h.edit(id); }
      else reset();
    }
    sx=null; drag=false; lastT=0; vel=0;
  }
  row.addEventListener('pointerup',end);
  row.addEventListener('pointercancel',function(){ clearTimeout(lp); sx=null; drag=false; reset(); });
  row.addEventListener('click',function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved=false; return; } if(h.tap!==false) h.edit(id); },true);
  row.addEventListener('contextmenu',function(e){ e.preventDefault(); clearTimeout(lp); h.menu(id); });
}

var itemMenuAt=0;
function openItemMenu(o){ // o = { tile, title, sub, edit(), del(), delLabel }
  if(Date.now()-itemMenuAt<800) return; itemMenuAt=Date.now();
  openSheet('<div class="menuhead">'+o.tile+'<span><b>'+esc(o.title)+'</b><span class="muted">'+esc(o.sub||'')+'</span></span></div>'+
    '<div class="stack">'+(o.edit?'<button class="btn" id="imEdit">Edit</button>':'')+'<button class="btn danger" id="imDel">'+esc(o.delLabel||'Delete')+'</button><button class="btn soft" data-close>Cancel</button></div>');
  if(o.edit) $('imEdit').onclick=o.edit;
  $('imDel').onclick=function(){ closeSheet(); o.del(); };
}
function swipeHint(){ return store('splitit_swiped')?'':'<p class="swipehint">Swipe left to delete, right to edit, or press and hold for options.</p>'; }

/* ---------- city picker (stops spelling differences between stays and ideas) ---------- */
function normCityC(c){ return String(c||'').split(',')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(city|prefecture|province|metropolis|shi|town)\b/g,' ').replace(/[^a-z0-9\u00c0-\uffff]+/g,' ').trim(); }
/* A dropdown of known cities plus "New city…". The text box with the given id always holds the chosen city. */
function cityField(id,value,list,ph){
  var has=list.some(function(c){ return normCityC(c)===normCityC(value); });
  var opts=list.map(function(c){ return '<option'+(normCityC(c)===normCityC(value)&&value?' selected':'')+'>'+esc(c)+'</option>'; }).join('');
  if(!list.length) return '<input class="input" id="'+id+'" value="'+esc(value||'')+'" placeholder="'+esc(ph||'e.g. Tokyo')+'" autocomplete="off">';
  return '<select class="input" id="'+id+'_s" data-cityfor="'+id+'">'+(value?'':'<option value="" selected disabled>Choose a city</option>')+opts+'<option value="__new"'+(value&&!has?' selected':'')+'>New city…</option></select>'+
    '<input class="input'+(value&&!has?'':' hidden')+'" id="'+id+'" value="'+esc(value&&has?list.filter(function(c){ return normCityC(c)===normCityC(value); })[0]:(value||''))+'" placeholder="'+esc(ph||'Type the city')+'" autocomplete="off" style="margin-top:6px">';
}
function bindCityFields(root){
  Array.prototype.forEach.call((root||document).querySelectorAll('[data-cityfor]'),function(sel){
    var inp=$(sel.dataset.cityfor);
    sel.onchange=function(){
      if(sel.value==='__new'){ inp.classList.remove('hidden'); inp.value=''; inp.focus(); }
      else { inp.classList.add('hidden'); inp.value=sel.value; }
      if(inp.oninput) inp.oninput(); if(inp.onchange) inp.onchange();
    };
  });
}

/* ---------- sheets (pop-up panels) ---------- */
function openSheet(html){
  var sh=$('sheet'), sc=$('scrim');
  sh.innerHTML='<div class="grab"></div>'+html;
  sc.classList.remove('hidden'); requestAnimationFrame(function(){ sc.classList.add('on'); sh.classList.add('on'); });
  sh.scrollTop=0;
}
function closeSheet(){ stopRecorder(true); $('sheet').classList.remove('on'); $('scrim').classList.remove('on'); setTimeout(function(){ $('scrim').classList.add('hidden'); },250); S.busyToken=null; }
$('scrim').onclick=closeSheet;
document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeSheet(); });

/* =========================================================
   HOME
   ========================================================= */
function renderHome(){
  $('bottombar').classList.add('hidden');
  var recent=JSON.parse(store('splitit_recent')||'[]');
  $('app').innerHTML =
    '<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div>'+
    '<h1 class="hero-h">Curate together,<br>settle effortlessly.</h1>'+
    '<p class="hero-p">The private workspace that transforms scattered inspiration into an intentional journey.</p>'+
    (recent.length?'<h2>Your journeys</h2>'+recent.map(function(r){ return '<button class="tripcard" data-id="'+esc(r.id)+'"><span class="code">'+esc(tripCode(r.name))+'</span><span><b>'+esc(r.name)+'</b><small>Open journey</small></span></button>'; }).join(''):'')+
    '<h2>Join a journey</h2><div class="panel"><div class="field" style="margin-top:0"><label for="jLink">Paste the link you were sent</label>'+
      '<input class="input" id="jLink" placeholder="https://…?trip=…" autocomplete="off" inputmode="url"></div><div id="jErr"></div>'+
      '<div style="margin-top:12px"><button class="btn" id="jGo">Open journey</button></div></div>'+
    '<h2>Begin a journey</h2><div class="panel">'+
      '<div class="field" style="margin-top:0"><label for="nName">Journey name</label><input class="input" id="nName" placeholder="Kyoto, spring 2027" autocomplete="off"></div>'+
      '<div class="field"><label for="nBase">Settle up in</label><select class="input" id="nBase">'+CURRENCIES.map(function(c){return '<option'+(c==='SGD'?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select></div>'+
      '<div class="field"><label for="nMem">Travelling together. One name per line, up to 10</label><textarea class="input" id="nMem" placeholder="Swapnil&#10;Alex&#10;Priya"></textarea></div>'+
      '<div class="field"><label for="nPin">Journey PIN, 4 to 8 digits</label><input class="input" id="nPin" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" placeholder="e.g. 258036" style="letter-spacing:.2em"><p class="muted" style="margin:6px 2px 0">Your group needs the link and this PIN. Send them separately. Six digits is safest.</p></div>'+
      '<div id="nErr"></div><div style="margin-top:16px"><button class="btn mango" id="nGo">Create journey</button></div>'+
    '</div>';
  Array.prototype.forEach.call(document.querySelectorAll('.tripcard'),function(b){ b.onclick=function(){ location.href='?trip='+encodeURIComponent(b.dataset.id); }; });
  $('jGo').onclick=function(){
    var v=$('jLink').value.trim(), m=v.match(/[?&]trip=([A-Za-z0-9]+)/)||v.match(/^(t[a-z0-9]{10,})$/i);
    if(!m){ $('jErr').innerHTML='<div class="err">That doesn\'t look like a journey link. Copy the whole link from the message and paste it here.</div>'; return; }
    location.href='?trip='+encodeURIComponent(m[1]);
  };
  call('version').then(function(v){ if(v<NEED_SERVER) showHomeOutdated(); },function(e){ if(e.message===OUTDATED) showHomeOutdated(); });
  var flash=sessionStorage.getItem('splitit_flash'); if(flash){ sessionStorage.removeItem('splitit_flash'); toast(flash,4000); }
  $('nGo').onclick=function(){
    var mem=$('nMem').value.split(/\n|,/).map(function(s){return s.trim();}).filter(Boolean);
    var btn=this; btn.disabled=true; btn.textContent='Creating…';
    var newPin=$('nPin').value.trim();
    if(!/^\d{4,8}$/.test(newPin)){ btn.disabled=false; btn.textContent='Create journey'; $('nErr').innerHTML='<div class="err">Choose a PIN of 4 to 8 digits. Your group will need it to open the journey.</div>'; return; }
    call('createTrip',$('nName').value,$('nBase').value,mem,newPin).then(function(r){
      store('splitit_pin_'+r.tripId,newPin);
      history.replaceState(null,'','?trip='+encodeURIComponent(r.tripId)); S.tripId=r.tripId; S.tab='';
      if(r.data) setData(r.data); else loadTrip();
    }).catch(function(e){ btn.disabled=false; btn.textContent='Create journey'; $('nErr').innerHTML='<div class="err">'+esc(e.message)+'</div>'; });
  };
}
function showHomeOutdated(){ if($('oldsrv')) return; var h=document.querySelector('.hero-p'); if(h){ h.insertAdjacentHTML('afterend',outdatedBar()); bindOutdated(); } }
function remember(id,name){
  var r=JSON.parse(store('splitit_recent')||'[]').filter(function(x){return x.id!==id;});
  r.unshift({id:id,name:name}); store('splitit_recent',JSON.stringify(r.slice(0,20)));
}

/* =========================================================
   TRIP
   ========================================================= */
function loadTrip(){
  $('app').innerHTML='<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div><div class="skeleton" style="height:150px;border-radius:22px"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  call('getTrip',S.tripId,pin()).then(setData).catch(function(e){
    if(/^PIN:/.test(e.message)){ store('splitit_pin_'+S.tripId,null); store('splitit_cache_'+S.tripId,null); S.data=null; return renderPinGate(e.message.replace(/^PIN:\s*/,'')); }
    if(/deleted/.test(e.message)){ forgetTrip(S.tripId); S.data=null; }
    else if(!S.data&&/connection|reach the server/i.test(e.message)&&openOffline()) return;
    if(!S.data){ $('app').innerHTML='<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div><div class="empty"><b>This journey couldn\'t be opened</b>'+esc(e.message)+'<div style="margin-top:18px"><button class="btn soft" data-home>Back to your journeys</button></div></div>'; }
    else toast(e.message,5000);
  });
}
function forgetTrip(id){
  ['splitit_cache_','splitit_pin_','splitit_me_','splitit_cur_','splitit_tab_','splitit_offline_'].forEach(function(k){ store(k+id,null); });
  store('splitit_recent',JSON.stringify(JSON.parse(store('splitit_recent')||'[]').filter(function(r){ return r.id!==id; })));
}
/* Full-screen PIN entry shown before a protected trip opens. */
function renderPinGate(msg){
  $('bottombar').classList.add('hidden');
  $('app').innerHTML='<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div>'+
    '<div class="gate"><div class="lock" aria-hidden="true">'+ic('lock')+'</div><h1 id="gName">Enter the journey PIN</h1>'+
    '<p class="muted" id="gMsg">'+(msg&&!/^Enter the (trip|journey) PIN\.$/.test(msg)?'<span style="color:var(--neg)">'+esc(msg)+'</span>':'Ask the person who shared the link for the PIN.')+'</p>'+
    '<input class="pininput" id="gPin" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-label="Journey PIN">'+
    '<button class="btn mango" id="gGo">Open journey</button>'+
    '<button class="btn soft" id="gHome">Back to your journeys</button></div>';
  call('tripInfo',S.tripId).then(function(i){ $('gName').textContent=i.name; })
    .catch(function(e){ if(/deleted|not found/i.test(e.message)){ forgetTrip(S.tripId); $('gName').textContent='Journey not available'; $('gMsg').textContent=e.message; $('gPin').remove(); $('gGo').remove(); } });
  var inp=$('gPin'); setTimeout(function(){ if(inp) inp.focus(); },100);
  function go(){
    var v=inp.value.trim(); if(!v) return;
    $('gGo').disabled=true; $('gGo').textContent='Checking…';
    call('checkPin',S.tripId,v).then(function(){ store('splitit_pin_'+S.tripId,v); loadTrip(); })
      .catch(function(e){ $('gGo').disabled=false; $('gGo').textContent='Open journey'; inp.value=''; inp.focus();
        $('gMsg').innerHTML='<span style="color:var(--neg)">'+esc(e.message.replace(/^PIN:\s*/,''))+'</span>'; });
  }
  $('gGo').onclick=go; inp.onkeydown=function(e){ if(e.key==='Enter') go(); };
  $('gHome').onclick=function(){ location.href=location.pathname; };
}
function mergeData(d){ // a reply with only part of the trip (e.g. just ideas) updates just that part
  if(d&&d.partial&&S.data){ Object.keys(d).forEach(function(k){ if(k!=='partial') S.data[k]=d[k]; }); } else S.data=d;
}
function setData(d){
  mergeData(d); S.offline=null; remember(S.tripId,S.data.trip.name); saveOffline(); afterLoad();
}
/* A view-only copy of the itinerary on this phone, for when there's no signal.
   Only kept on phones that are unlocked with the PIN (or journeys with no PIN). No expenses, no PIN. */
function saveOffline(){
  var d=S.data; if(!d||!d.trip||locked()) return;
  var keep=['ideaId','name','city','neighbourhood','category','timeOfDay','rainy','notes','dayDate','order','time','pinned','voters'];
  var copy={ at:Date.now(), data:{ trip:{name:d.trip.name,members:d.trip.members,baseCurrency:d.trip.baseCurrency,hasPin:d.trip.hasPin},
    stays:d.stays||[], ideas:(d.ideas||[]).filter(function(i){ return i.dayDate; }).map(function(i){ var o={}; keep.forEach(function(k){ o[k]=i[k]; }); return o; }),
    serverVersion:d.serverVersion } };
  store('splitit_offline_'+S.tripId,JSON.stringify(copy));
}
function openOffline(){
  var c=null; try{ c=JSON.parse(store('splitit_offline_'+S.tripId)||'null'); }catch(e){}
  if(!c||!c.data) return false;
  S.data=c.data; S.data.expenses=[]; S.data.balances={}; S.data.settlements=[]; S.offline=c.at;
  afterLoad(); return true;
}
window.addEventListener('online',function(){ if(S.offline&&S.tripId) loadTrip(); });
function afterLoad(){
  S.me=store('splitit_me_'+S.tripId)||'';
  if(S.data.trip.members.indexOf(S.me)<0) return renderWho();
  render();
}
function renderWho(){
  $('bottombar').classList.add('hidden');
  $('app').innerHTML='<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div>'+
    '<h1 class="hero-h" style="font-size:32px">'+esc(S.data.trip.name)+'</h1><p class="hero-p">Which one is you? Your phone will remember.</p>'+
    '<div class="whogrid">'+S.data.trip.members.map(function(m){ return '<button data-m="'+esc(m)+'">'+av(m)+esc(m)+'</button>'; }).join('')+'</div>';
  Array.prototype.forEach.call(document.querySelectorAll('.whogrid button'),function(b){ b.onclick=function(){ S.me=b.dataset.m; store('splitit_me_'+S.tripId,S.me); render(); }; });
}

function myShare(x){ // what an expense means for me, in cents: + I'm owed / - I owe
  var mine=x.split[S.me]||0, paid=x.paidBy===S.me?x.baseCents:0; return paid-mine;
}
function render(){
  $('bottombar').classList.remove('hidden');
  var d=S.data, t=d.trip, mb=d.balances[S.me]||0;
  var spent=0, myCost=0; d.expenses.forEach(function(x){ if(x.type!=='payment'){ spent+=x.baseCents; myCost+=x.split[S.me]||0; } });
  var lbl=mb>0?'You\'re owed':mb<0?'You owe':'You\'re';
  var big=mb===0?'all square':cents(Math.abs(mb));
  if(!S.tab&&!S.openedOnce&&typeof todayInTrip==='function'&&todayInTrip()){ S.tab='plan'; S.planView='today'; }
  S.openedOnce=true;
  if(S.offline){ S.tab='plan'; if(S.planView==='stays') S.planView=null; }
  if(!S.tab) S.tab=store('splitit_tab_'+S.tripId)||(d.expenses.length?'activity':'ideas');
  var money=S.tab==='activity'||S.tab==='balances';
  var head=
    '<div class="topbar"><div class="wordmark">'+WORDMARK+'</div>'+
    '<button class="iconbtn" id="gear" aria-label="Journey settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button></div>'+
    (S.tab==='ideas'?'':!money?'<div class="triphead"><span class="code">'+esc(tripCode(t.name))+'</span><span><b>'+esc(t.name)+'</b><small>'+t.members.length+' people</small></span><span class="faces">'+t.members.map(function(m){return av(m);}).join('')+'</span></div>':
    '<section class="ticket" aria-label="Journey summary"><div class="main"><div class="code">'+esc(tripCode(t.name))+'</div>'+
      '<div class="name">'+esc(t.name)+'</div><div class="meta">'+cents(spent)+' spent so far</div>'+
      '<div class="faces">'+t.members.map(function(m){return av(m);}).join('')+'</div></div>'+
    '<div class="stub"><div class="lbl">'+lbl+'</div><div class="big '+(mb>0?'pos':mb<0?'neg':'')+'" style="font-size:'+(big.length>12?17:big.length>10?19:22)+'px">'+big+'</div><div class="small">Your share '+cents(myCost)+'</div></div></section>');
  var lock=locked()?'<button class="lockbar" id="lockbar"><span aria-hidden="true">'+ic('lock')+'</span><span>View only on this phone</span><b>Enter PIN</b></button>'
    :!t.hasPin?'<button class="lockbar warnbar" id="nopin"><span aria-hidden="true">'+ic('warn')+'</span><span>No PIN: anyone with the link can see and change this journey</span><b>Add PIN</b></button>':'';
  if(!(S.data.serverVersion>=NEED_SERVER)&&!S.offline) lock=outdatedBar()+lock;
  if(S.offline){ var at=new Date(S.offline); lock='<div class="lockbar offbar"><span aria-hidden="true">'+ic('warn')+'</span><span>Offline. Itinerary as of '+esc(at.toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'}))+', view only.</span></div>'; }
  $('app').innerHTML=head+lock+'<div id="body"></div>';
  bindOutdated();
  $('gear').onclick=openSettings;
  if($('lockbar')) $('lockbar').onclick=function(){ askPin().catch(noop); };
  if($('nopin')) $('nopin').onclick=function(){ openSettings(); setTimeout(function(){ var e=$('sPin'); if(e) e.scrollIntoView({block:'center'}); },350); };
  Array.prototype.forEach.call(document.querySelectorAll('.tab'),function(b){ b.setAttribute('aria-current',String(b.dataset.tab===S.tab)); b.onclick=function(){ if(S.offline&&b.dataset.tab!=='plan'){ toast('You\'re offline. Only the itinerary is available.',3000); return; } S.tab=b.dataset.tab; store('splitit_tab_'+S.tripId,S.tab); render(); window.scrollTo(0,0); }; });
  $('fab').setAttribute('aria-label',S.tab==='ideas'?'Add sparks':S.tab==='plan'?'Add a stay':'Add an expense');
  if(S.tab==='balances') renderBalances(); else if(S.tab==='ideas') renderIdeas(); else if(S.tab==='plan') renderPlan(); else renderActivity();
  if(!S.offline) consumeShare();
}

/* =========================================================
   SETTINGS
   ========================================================= */
function openSettings(){
  var t=S.data.trip;
  openSheet('<div class="head"><h3>'+esc(t.name)+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<div class="field" style="margin-top:0"><span class="lab">Invite friends</span><div class="linkbox">'+esc(shareUrl())+'</div>'+
    '<div class="two"><button class="btn mango" id="sShare">Share link</button><button class="btn soft" id="sCopy">Copy</button></div>'+
    '<p class="muted">'+(t.hasPin?'Anyone with the link can view the journey. Send the PIN separately, so only the group can make changes.':'Anyone with this link can add and edit expenses. Turn on a PIN below to stop that.')+'</p></div>'+
    '<div class="field"><span class="lab">I am</span><div class="pick" id="sMe"></div></div>'+
    '<div class="field"><label for="sMem">Travelling together (one per line, up to 10)</label><textarea class="input" id="sMem">'+esc(t.members.join('\n'))+'</textarea>'+
    '<div id="sErr"></div><button class="btn soft" id="sSaveMem" style="margin-top:10px">Save people</button></div>'+
    '<div class="field"><span class="lab">Journey PIN</span><div id="sPin"></div></div>'+
    '<div class="field"><span class="lab">On your phone</span><p class="muted" style="margin:0 2px">To install the app, use Add to Home Screen while this journey is open. The app then opens straight to it. You\'ll enter the PIN and pick your name once more the first time.</p></div>'+
    '<div class="field"><div class="stack"><button class="btn soft" id="sHome">All journeys</button><button class="btn soft" id="sForget">Remove from this phone</button><button class="btn danger" id="sDelTrip">Delete this journey</button></div>'+
    '<p class="muted" style="margin:8px 2px 0">Remove from this phone forgets the PIN and journey here only. Use it on a borrowed or shared phone.</p></div>');
  $('sForget').onclick=function(){ forgetTrip(S.tripId); sessionStorage.setItem('splitit_flash','Removed from this phone'); location.href=location.pathname; };
  $('sDelTrip').onclick=openDeleteTrip;
  drawPinSettings();
  $('sMe').innerHTML=t.members.map(function(m){ return '<button class="opt" data-m="'+esc(m)+'" aria-pressed="'+(m===S.me)+'">'+av(m)+esc(m)+'</button>'; }).join('');
  Array.prototype.forEach.call($('sMe').children,function(b){ b.onclick=function(){ S.me=b.dataset.m; store('splitit_me_'+S.tripId,S.me); closeSheet(); render(); toast('Hi '+S.me); }; });
  $('sShare').onclick=function(){
    if(navigator.share) navigator.share({title:t.name+' on Ara',text:'Join '+t.name+' on Ara:',url:shareUrl()}).catch(function(){});
    else copyLink();
  };
  $('sCopy').onclick=copyLink;
  $('sSaveMem').onclick=function(){
    var mem=$('sMem').value.split(/\n|,/).map(function(s){return s.trim();}).filter(Boolean);
    write(function(p){ return call('updateMembers',S.tripId,mem,p); }).then(function(d){ setData(d); closeSheet(); toast('People updated'); })
      .catch(function(e){ if(!e.cancelled) $('sErr').innerHTML='<div class="err">'+esc(e.message)+'</div>'; });
  };
  $('sHome').onclick=function(){ location.href=location.pathname; };
}
function openDeleteTrip(){
  var t=S.data.trip;
  openSheet('<div class="head"><h3>Delete '+esc(t.name)+'?</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<p style="margin-top:0">This permanently deletes the journey and all '+S.data.expenses.length+' expense'+(S.data.expenses.length===1?'':'s')+' for everyone. Settle up first if anyone still owes money.</p>'+
    (t.hasPin?'<div class="field"><label for="dPin">Enter the journey PIN to confirm</label><input class="input" id="dPin" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" style="letter-spacing:.2em"></div>'
             :'<div class="field"><label for="dPin">Type DELETE to confirm</label><input class="input" id="dPin" autocomplete="off" autocapitalize="characters"></div>')+
    '<div id="dErr"></div><div class="two" style="margin-top:16px"><button class="btn soft" data-close>Cancel</button><button class="btn danger" id="dGo">Delete journey</button></div>');
  $('dGo').onclick=function(){
    var v=$('dPin').value.trim(), btn=this; btn.disabled=true; btn.textContent='Deleting…';
    call('deleteTrip',S.tripId,t.hasPin?v:'',t.hasPin?'':v.toUpperCase()).then(function(){
      forgetTrip(S.tripId); sessionStorage.setItem('splitit_flash','Journey deleted'); location.href=location.pathname;
    }).catch(function(e){ btn.disabled=false; btn.textContent='Delete journey'; $('dErr').innerHTML='<div class="err">'+esc(e.message.replace(/^PIN:\s*/,''))+'</div>'; });
  };
}
function drawPinSettings(){
  var t=S.data.trip, el=$('sPin'); if(!el) return;
  var field='<input class="input" id="pNew" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" placeholder="New PIN" aria-label="New PIN" style="letter-spacing:.2em">';
  if(!t.hasPin) el.innerHTML='<p class="muted" style="margin:0 2px 8px">Add a PIN so a forwarded link isn\'t enough to make changes. 6 digits is safest.</p><div class="two">'+field+'<button class="btn" id="pSet">Turn on PIN</button></div>';
  else if(!pin()) el.innerHTML='<p class="muted" style="margin:0 2px 8px">PIN is on. Enter it to make changes on this phone.</p><button class="btn" id="pUnlock">Enter PIN</button>';
  else el.innerHTML='<p class="muted" style="margin:0 2px 8px">PIN is on and this phone is unlocked.</p><div class="two"><button class="btn soft" id="pCopy">Copy PIN</button><button class="btn soft" id="pOff">Turn off PIN</button></div>'+
    '<div class="two" style="margin-top:10px">'+field+'<button class="btn" id="pSet">Change PIN</button></div>';
  el.innerHTML+='<div id="pErr"></div>';
  if($('pUnlock')) $('pUnlock').onclick=function(){ askPin().then(drawPinSettings).catch(noop); };
  if($('pCopy')) $('pCopy').onclick=function(){ copyText(pin(),'PIN copied. Send it separately from the link.'); };
  if($('pSet')) $('pSet').onclick=function(){
    var v=$('pNew').value.trim(), had=t.hasPin;
    if(!/^\d{4,8}$/.test(v)){ $('pErr').innerHTML='<div class="err">The PIN must be 4 to 8 digits.</div>'; return; }
    write(function(p){ return call('setPin',S.tripId,p,v); }).then(function(d){
      store('splitit_pin_'+S.tripId,v); setData(d); drawPinSettings(); toast(had?'PIN changed. Tell the group the new one.':'PIN is on. Send it to the group separately.',4000);
    }).catch(function(e){ if(!e.cancelled) $('pErr').innerHTML='<div class="err">'+esc(e.message.replace(/^PIN:\s*/,''))+'</div>'; });
  };
  if($('pOff')) $('pOff').onclick=function(){
    if(!confirm('Turn off the PIN? Anyone with the link will be able to make changes.')) return;
    write(function(p){ return call('setPin',S.tripId,p,''); }).then(function(d){ setData(d); drawPinSettings(); toast('PIN turned off'); })
      .catch(function(e){ if(!e.cancelled) $('pErr').innerHTML='<div class="err">'+esc(e.message)+'</div>'; });
  };
}
function copyLink(){
  var u=shareUrl();
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){ toast('Link copied'); },function(){ prompt('Copy this link:',u); });
  else prompt('Copy this link:',u);
}

