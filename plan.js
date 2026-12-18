/* Split-it: Plan — where you're staying in each city (the day-by-day builder arrives in the next version) */
function fmtDay(d,opts){ return new Date(d+'T12:00:00').toLocaleDateString(undefined,opts||{day:'numeric',month:'short'}); }
function nightsBetween(a,b){ return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5); }
function addDays(d,n){ var x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); }

function renderStays(){
  var stays=S.data.stays||[], ideas=S.data.ideas||[];
  var html='<div class="sechead"><h2>Stays</h2>'+(stays.length?'<span class="muted">'+nightsBetween(stays[0].fromDate,stays[stays.length-1].toDate)+' nights, '+uniqCount(stays)+' cit'+(uniqCount(stays)===1?'y':'ies')+'</span>':'')+'</div>';
  if(!stays.length){
    html+='<div class="empty" style="padding:28px 16px"><b>Where are you staying?</b>Add each city or base with its dates and hotel. Ideas are then grouped by city, and each day is built around where you sleep.'+
      '<div style="margin-top:18px"><button class="btn mango" id="sFirst">Add the first stay</button></div></div>';
  } else {
    html+=swipeHint()+'<div class="stays">'+stays.map(function(s,k){
      var n=nightsBetween(s.fromDate,s.toDate), count=ideas.filter(function(i){ return i.city.toLowerCase()===s.city.toLowerCase(); }).length;
      var gap=k>0&&stays[k-1].toDate<s.fromDate?'<div class="gapnote">No stay booked for '+gapText(stays[k-1].toDate,s.fromDate)+'</div>':'';
      return gap+'<div class="swipe card" data-id="'+esc(s.stayId)+'"><div class="sw-bg" aria-hidden="true"><span class="sw-edit">✎ Edit</span><span class="sw-del">Delete</span></div>'+
        '<button class="stay sw-fg'+(s._saving?' saving':'')+'" data-k="'+k+'"><span class="when"><b>'+esc(fmtDay(s.fromDate,{day:'numeric'}))+'</b><small>'+esc(fmtDay(s.fromDate,{month:'short'}))+'</small></span>'+
        '<span class="mid"><span class="t">'+esc(s.city)+'</span>'+
        '<span class="s">'+esc(fmtDay(s.fromDate))+' to '+esc(fmtDay(s.toDate))+', '+n+' night'+(n===1?'':'s')+'</span>'+
        (s.hotel?'<span class="s">'+ic('stay','inl')+' '+esc(s.hotel)+(s.neighbourhood?', '+esc(s.neighbourhood):'')+'</span>':'<span class="s warn">No hotel added</span>')+
        '<span class="tags">'+(s._saving?'<span class="tag wait">Saving…</span>':s._finding?'<span class="tag wait">Finding area…</span>':'')+'<span class="tag">'+count+' idea'+(count===1?'':'s')+'</span></span></span></button></div>';
    }).join('')+'</div>'+
    '<button class="additem" id="sAdd" style="margin-top:10px">+ Add another stay</button>';
  }
  $('body').innerHTML=planSwitch()+html;
  bindPlanSwitch();
  if($('sFirst')) $('sFirst').onclick=function(){ ensureUnlocked().then(function(){ openStayForm(null); }).catch(noop); };
  if($('sAdd')) $('sAdd').onclick=function(){ ensureUnlocked().then(function(){ openStayForm(null); }).catch(noop); };
  Array.prototype.forEach.call(document.querySelectorAll('.stay'),function(b){ b.onclick=function(){ var s=stays[+b.dataset.k]; if(s._saving) return; ensureUnlocked().then(function(){ openStayForm(s); }).catch(noop); }; });
  Array.prototype.forEach.call(document.querySelectorAll('#body .swipe.card'),function(el){
    var s=stays.filter(function(x){ return x.stayId===el.dataset.id; })[0]; if(!s||s._saving) return;
    bindSwipe(el,{ tap:false, del:function(){ ensureUnlocked().then(function(){ removeStay(s.stayId); }).catch(function(){ renderPlan(); }); },
      edit:function(){ ensureUnlocked().then(function(){ openStayForm(s); }).catch(noop); },
      menu:function(){ openItemMenu({ tile:'<span class="tile">'+ic('stay')+'</span>', title:s.city, sub:fmtDay(s.fromDate)+' to '+fmtDay(s.toDate)+(s.hotel?', '+s.hotel:''),
        edit:function(){ ensureUnlocked().then(function(){ openStayForm(s); }).catch(noop); },
        del:function(){ ensureUnlocked().then(function(){ removeStay(s.stayId); }).catch(noop); } }); } });
  });
}
function uniqCount(stays){ var o={}; stays.forEach(function(s){ o[s.city.toLowerCase()]=1; }); return Object.keys(o).length; }
function gapText(a,b){ var n=nightsBetween(a,b); return n===1?'the night of '+fmtDay(a):n+' nights from '+fmtDay(a); }

function openStayForm(s){
  var stays=S.data.stays||[], last=stays[stays.length-1];
  var from=s?s.fromDate:(last?last.toDate:today()), to=s?s.toDate:addDays(from,2);
  var cities=tripCities();
  openSheet('<div class="head"><h3>'+(s?'Edit stay':'Add a stay')+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<div class="field" style="margin-top:0"><label for="yCity">City or base</label>'+cityField('yCity',s?s.city:'',cities)+'</div>'+
    '<div class="two"><div class="field"><label for="yFrom">Arrive</label><input class="input" id="yFrom" type="date" value="'+esc(from)+'"></div>'+
    '<div class="field"><label for="yTo">Leave</label><input class="input" id="yTo" type="date" value="'+esc(to)+'"></div></div>'+
    '<p class="muted" id="yNights" style="margin:6px 2px 0"></p>'+
    '<div class="two"><div class="field"><label for="yArrT">Arrive around</label><input class="input" id="yArrT" type="time" value="'+esc(s&&s.arriveTime||'')+'" placeholder="14:00"></div>'+
    '<div class="field"><label for="yLeaveT">Leave around</label><input class="input" id="yLeaveT" type="time" value="'+esc(s&&s.leaveTime||'')+'" placeholder="11:00"></div></div>'+
    '<p class="muted" style="margin:6px 2px 0">Used to plan your first day here (default 14:00) and the trip\'s last day (default 11:00).</p>'+
    '<div class="field"><label for="yHotel">Hotel or place you\'re staying</label><div class="row2"><input class="input" id="yHotel" value="'+esc(s?s.hotel:'')+'" placeholder="e.g. Park Hyatt Tokyo" autocomplete="off">'+
      '<button class="btn sm" id="yFind">Find area</button></div></div>'+
    '<p class="muted" id="yHint" style="margin:6px 2px 0">Leave the area blank and it\'s looked up for you after you save. Or tap Find area now.</p>'+
    '<div class="two"><div class="field"><label for="yArea">Neighbourhood</label><input class="input" id="yArea" value="'+esc(s?s.neighbourhood:'')+'" autocomplete="off"></div>'+
    '<div class="field"><label for="yAddr">Address</label><input class="input" id="yAddr" value="'+esc(s?s.address:'')+'" autocomplete="off"></div></div>'+
    '<div class="field"><a class="btn soft" id="yMaps" target="_blank" rel="noopener noreferrer" href="#">Check on Google Maps</a></div>'+
    '<div id="yErr"></div><div class="actions">'+(s?'<button class="btn danger" id="yDel" style="width:auto;padding:0 18px">Delete</button>':'')+'<button class="btn mango" id="ySave">'+(s?'Save':'Add stay')+'</button></div>');
  function refresh(){
    var a=$('yFrom').value, b=$('yTo').value, n=a&&b?nightsBetween(a,b):0;
    $('yNights').textContent=a&&b?(n<0?'Leave is before arrive.':n+' night'+(n===1?'':'s')):'';
    var m=$('yMaps'); m.href=mapsUrl($('yHotel').value,$('yAddr').value||$('yArea').value,$('yCity').value);
    m.classList.toggle('hidden',!$('yHotel').value&&!$('yCity').value);
  }
  ['yFrom','yTo','yHotel','yArea','yAddr','yCity'].forEach(function(k){ $(k).oninput=refresh; $(k).onchange=refresh; });
  refresh(); bindCityFields($('sheet'));
  if(!s&&!$('yCity_s')) setTimeout(function(){ $('yCity').focus(); },300);
  $('yFind').onclick=function(){
    var h=$('yHotel').value.trim(); if(!h){ $('yHint').textContent='Enter the hotel name first.'; return; }
    var btn=this; btn.disabled=true; btn.textContent='Finding…'; $('yHint').textContent='Asking the AI…';
    write(function(p){ return call('lookupHotel',S.tripId,h,$('yCity').value,p); }).then(function(r){
      btn.disabled=false; btn.textContent='Find area';
      if(r.confident){ $('yArea').value=r.neighbourhood; $('yAddr').value=r.address; $('yHint').innerHTML='Suggested by the AI. <b>Check it on the map</b> before you save.'; }
      else $('yHint').textContent='The AI doesn\'t know this place well enough to say. Type the neighbourhood yourself, or check Google Maps.';
      refresh();
    }).catch(function(e){ btn.disabled=false; btn.textContent='Find area'; if(!e.cancelled) $('yHint').textContent=e.message; });
  };
  if(s) $('yDel').onclick=function(){ closeSheet(); removeStay(s.stayId); };
  $('ySave').onclick=function(){
    var body={ stayId:s?s.stayId:'', city:$('yCity').value, fromDate:$('yFrom').value, toDate:$('yTo').value, hotel:$('yHotel').value, neighbourhood:$('yArea').value, address:$('yAddr').value, arriveTime:$('yArrT').value, leaveTime:$('yLeaveT').value };
    var err=!body.city.trim()?'Enter the city or base.':!body.fromDate||!body.toDate?'Choose the arrival and leaving dates.':body.toDate<body.fromDate?'The leaving date is before the arrival date.':'';
    if(err){ $('yErr').innerHTML='<div class="err">'+err+'</div>'; return; }
    closeSheet(); saveStayInBackground(body,s);
  };
}

/* Show the stay at once; save it, then (if needed) look up the hotel's area, all in the background. */
function saveStayInBackground(body,old){
  var local=Object.assign({lockedDays:old?old.lockedDays:[]},body,{ city:body.city.trim(), hotel:body.hotel.trim(), _saving:true });
  if(!old) local.stayId='tmp'+Math.random().toString(36).slice(2);
  S.data.stays=(S.data.stays||[]).filter(function(x){ return !old||x.stayId!==old.stayId; }).concat([local])
    .sort(function(a,b){ return a.fromDate<b.fromDate?-1:a.fromDate>b.fromDate?1:0; });
  S.tab='plan'; S.planView='stays'; render();
  var needArea=body.hotel.trim()&&!body.neighbourhood.trim();
  write(function(p){ return call('saveStay',S.tripId,body,p); }).then(function(d){
    mergeData(d); if(S.tab==='plan') render();
    var movedMsg=d&&d.moved?' '+d.moved+' stop'+(d.moved===1?' was':'s were')+' on days that now belong to another city, so '+(d.moved===1?'it\'s':'they\'re')+' back in Ideas. Rebuild to place '+(d.moved===1?'it':'them')+'.':'';
    if(!needArea){ toast((old?'Stay saved.':'Stay added.')+movedMsg,movedMsg?6000:1800); return; }
    if(movedMsg) toast((old?'Stay saved.':'Stay added.')+movedMsg,6000);
    var saved=(S.data.stays||[]).filter(function(x){ return x.city===local.city&&x.fromDate===local.fromDate&&x.hotel===local.hotel; })[0];
    if(!saved) return;
    saved._finding=true; if(S.tab==='plan') render();
    write(function(p){ return call('lookupHotel',S.tripId,body.hotel,body.city,p); }).then(function(r){
      if(!r.confident){ saved._finding=false; if(S.tab==='plan') render(); toast('Couldn\'t find the area for '+body.hotel+'. Tap the stay to add it.',5000); return null; }
      return write(function(p){ return call('saveStay',S.tripId,Object.assign({},saved,{ neighbourhood:r.neighbourhood, address:r.address }),p); })
        .then(function(d2){ mergeData(d2); if(S.tab==='plan') render(); toast('Found the area for '+body.hotel+': '+r.neighbourhood+'. Check it on the map.',5000); });
    }).catch(function(e){ saved._finding=false; if(S.tab==='plan') render(); if(!e.cancelled) toast(e.message,5000); });
  }).catch(function(e){ loadTrip(); if(!e.cancelled) toast('Couldn\'t save the stay: '+e.message,6000); });
}
function removeStay(id){
  var i=-1; (S.data.stays||[]).forEach(function(x,k){ if(x.stayId===id) i=k; }); if(i<0) return;
  var x=S.data.stays[i], undone=false;
  S.data.stays.splice(i,1); render();
  var job=write(function(p){ return call('deleteStay',S.tripId,id,p); });
  job.then(function(d){ if(!undone){ mergeData(d); render(); } }).catch(function(e){ if(undone) return; S.data.stays.splice(i,0,x); render(); if(!e.cancelled) toast(e.message,5000); });
  toastAction('Deleted the '+x.city+' stay','Undo',function(){
    undone=true; S.data.stays.splice(i,0,x); render();
    job.then(function(){ return write(function(p){ return call('restoreStay',S.tripId,id,p); }); },function(){ return null; })
      .then(function(d){ if(d){ mergeData(d); render(); } }).catch(function(e){ if(!e.cancelled) toast(e.message,5000); });
  });
}

/* =========================================================
   DAYS: the day-by-day plan
   ========================================================= */
var DAY_SLOTS=[{t:540,g:'morning'},{t:630,g:'morning'},{t:720,g:'lunch',meal:1},{t:840,g:'afternoon'},{t:930,g:'afternoon'},{t:1020,g:'afternoon'},{t:1140,g:'dinner',meal:1},{t:1260,g:'night'},{t:1350,g:'night'}];
var ANY_SLOT={cafe:'morning',food:'lunch',sightseeing:'morning',shopping:'afternoon',nightlife:'night',activity:'afternoon',other:'afternoon'};
function hhmm(m){ m=Math.max(0,Math.min(m,23*60+30)); return ('0'+Math.floor(m/60)).slice(-2)+':'+('0'+(m%60)).slice(-2); }
function toMin(t){ var m=String(t||'').match(/^(\d{1,2}):(\d{2})/); return m?(+m[1])*60+(+m[2]):null; }
function niceTime(t){ var m=toMin(t); if(m===null) return ''; var d=new Date(2000,0,1,Math.floor(m/60),m%60); return d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}); }

/* Same rule as the server: a day belongs to the stay you sleep in that night; the last day is the leaving day. */
function tripDays(){
  var stays=S.data.stays||[]; if(!stays.length) return [];
  var start=stays[0].fromDate, end=stays.reduce(function(m,s){ return s.toDate>m?s.toDate:m; },start), out=[];
  for(var d=start; d<=end; d=addDays(d,1)){
    var st=null, gap=false;
    stays.forEach(function(s){ if(s.fromDate<=d&&d<s.toDate) st=s; });
    if(!st){ stays.forEach(function(s){ if(s.toDate<=d) st=s; }); gap=d!==end; }
    if(!st) st=stays[0];
    out.push({ date:d, stay:st, city:st.city, kind:d===end?'leave':d===st.fromDate?'arrive':'full', gap:gap, locked:(st.lockedDays||[]).indexOf(d)>=0, arriveTime:st.arriveTime, leaveTime:st.leaveTime });
  }
  return out;
}
function dayStops(date){ return (S.data.ideas||[]).filter(function(i){ return i.dayDate===date; }).sort(function(a,b){ return (toMin(a.time)||0)-(toMin(b.time)||0)||a.order-b.order; }); }
function sameCityC(a,b){ return normCityC(a)===normCityC(b)&&!!normCityC(a); }
/* show "Lunch" / "Dinner" in the day when no food place is planned at 12:00 / 19:00 */
function withMeals(stops,d){
  var w=dayWindow(d), out=stops.slice();
  [[720,'Lunch, nothing planned'],[1140,'Dinner, nothing planned']].forEach(function(m){
    if(m[0]<w.start||m[0]>w.end) return;
    if(stops.some(function(s){ var t=toMin(s.time); return t!==null&&Math.abs(t-m[0])<=60; })) return;
    out.push({_meal:m[1],time:hhmm(m[0])});
  });
  return out.sort(function(a,b){ return (toMin(a.time)||0)-(toMin(b.time)||0); });
}
function minVotes(){ return store('splitit_unvoted_'+S.tripId)==='1'?0:1; }

function planSwitch(){
  var v=planView(), t=todayInTrip();
  return '<div class="seg'+(t?' three':'')+'" style="margin:4px 0 12px">'+(t?'<button data-pv="today" aria-pressed="'+(v==='today')+'">Today</button>':'')+
    '<button data-pv="days" aria-pressed="'+(v==='days')+'">Days</button><button data-pv="stays" aria-pressed="'+(v==='stays')+'">Stays</button></div>';
}
function planView(){ var v=S.planView||((S.data.stays||[]).length?'days':'stays'); return v==='today'&&!todayInTrip()?'days':v; }
function bindPlanSwitch(){ Array.prototype.forEach.call(document.querySelectorAll('[data-pv]'),function(b){ b.onclick=function(){ S.planView=b.dataset.pv; renderPlan(); window.scrollTo(0,0); }; }); }
function renderPlan(){
  var v=planView();
  if(v==='stays') return renderStays();
  if(v==='today') return renderToday();
  renderDays();
}

/* ---------- Today: what's next, on the day ---------- */
function nowDate(){ return window.__now?new Date(window.__now):new Date(); } // __now: tests only
function todayStr(){ var d=nowDate(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function todayInTrip(){ var t=todayStr(); return S.data&&(S.data.stays||[]).length?tripDays().filter(function(d){ return d.date===t; })[0]||null:null; }
function directionsUrl(i){ return 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent([i.name,i.neighbourhood,i.city].filter(Boolean).join(', ')); }
var STOP_CAT={ food:'food', cafe:'food', nightlife:'drinks', shopping:'shopping', sightseeing:'activities', activity:'activities', other:'other' };
function logFromStop(id){
  var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===id; })[0]; if(!i) return;
  if(S.offline){ toast('You\'re offline. Logging an expense needs a connection.',3500); return; }
  ensureUnlocked().then(function(){ openForm(null,{description:i.name,date:i.dayDate||todayStr(),category:STOP_CAT[i.category]||'other',stay:true}); }).catch(noop);
}
function renderToday(){
  var d=todayInTrip(), days=tripDays(), n=days.map(function(x){ return x.date; }).indexOf(d.date)+1, stops=dayStops(d.date);
  var dt=nowDate(), now=dt.getHours()*60+dt.getMinutes();
  // the stop happening now (started, next one not yet), else the next one
  var cur=-1, next=-1;
  stops.forEach(function(s,k){ var m=toMin(s.time), nm=k+1<stops.length?toMin(stops[k+1].time):null;
    if(m!==null&&m<=now&&(nm===null||nm>now)&&now<m+120) cur=k; });
  if(cur<0) stops.some(function(s,k){ var m=toMin(s.time); if(m===null||m>now){ next=k; return true; } return false; });
  var focus=cur>=0?cur:next, st=d.stay;
  var html=planSwitch()+'<div class="todayh"><h2>'+esc(fmtDay(d.date,{weekday:'long',day:'numeric',month:'long'}))+'</h2>'+
    '<span class="muted">Day '+n+' of '+days.length+', '+esc(d.city)+(d.kind==='arrive'?', arrival day':d.kind==='leave'?', departure day':'')+'</span></div>';
  if(!stops.length){
    html+='<div class="upnext quiet"><b>Nothing planned today</b><span class="muted">An open day. Add a stop in Days, or pick from the group\'s ideas.</span>'+
      '<div style="margin-top:14px"><button class="btn soft" id="tDays">Go to Days</button></div></div>';
  } else if(focus<0){
    html+='<div class="upnext quiet"><b>That\'s everything for today</b><span class="muted">'+(st.hotel?'Back to '+esc(st.hotel)+'.':'Rest well.')+'</span></div>';
  } else {
    var f=stops[focus], c=IDEA_CATS[f.category]||IDEA_CATS.other;
    html+='<div class="upnext"><span class="lbl">'+(focus===cur?'Now':'Up next')+(f.time?', '+esc(niceTime(f.time)):'')+'</span>'+
      '<div class="unrow"><span class="tile">'+c.e+'</span><span class="mid"><b>'+esc(f.name)+'</b><span class="muted">'+esc(f.neighbourhood||f.city||'')+'</span></span></div>'+
      '<div class="two" style="margin-top:14px"><a class="btn mango" target="_blank" rel="noopener noreferrer" href="'+esc(directionsUrl(f))+'">Directions</a>'+
      '<button class="btn soft" data-log="'+esc(f.ideaId)+'">Log expense</button></div></div>';
  }
  if(stops.length) html+='<h2 class="small">The day</h2><div class="dayc today">'+withMeals(stops,d).map(function(i){
      if(i._meal) return '<div class="meal"><span class="stime">'+esc(niceTime(i.time))+'</span><span>'+i._meal+'</span></div>';
      var k=stops.indexOf(i), c=IDEA_CATS[i.category]||IDEA_CATS.other;
      return '<button class="stop tstop'+(k<focus||focus<0?' past':'')+(k===focus?' on':'')+'" data-id="'+esc(i.ideaId)+'"><span class="sbody"><span class="stime">'+esc(niceTime(i.time))+'</span>'+
        '<span class="tile sm">'+c.e+'</span><span class="mid"><span class="t">'+esc(i.name)+'</span><span class="s">'+esc(i.neighbourhood||'')+'</span></span></span></button>';
    }).join('')+
    (st.hotel?'<a class="hotelline" target="_blank" rel="noopener noreferrer" href="'+esc(mapsUrl(st.hotel,st.address||st.neighbourhood,st.city))+'">'+ic('stay','inl')+' '+esc(st.hotel)+(st.neighbourhood?', '+esc(st.neighbourhood):'')+' <span>Maps ↗</span></a>':'')+'</div>';
  var tm=days[n]; // tomorrow
  if(tm){ var ts=dayStops(tm.date);
    html+='<h2 class="small">Tomorrow'+(sameCityC(tm.city,d.city)?'':', '+esc(tm.city))+'</h2><div class="tomorrow">'+
      (ts.length?ts.slice(0,3).map(function(i){ return '<div><span class="stime">'+esc(niceTime(i.time))+'</span>'+esc(i.name)+'</div>'; }).join('')+(ts.length>3?'<div class="muted">and '+(ts.length-3)+' more</div>':'')
        :'<div class="muted">Nothing planned yet.</div>')+'</div>';
  }
  $('body').innerHTML=html;
  bindPlanSwitch();
  if($('tDays')) $('tDays').onclick=function(){ S.planView='days'; renderPlan(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-log]'),function(b){ b.onclick=function(){ logFromStop(b.dataset.log); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.tstop'),function(b){ b.onclick=function(){ openTodayStop(b.dataset.id); }; });
}
/* A simple sheet for a stop on the Today screen: directions, log expense, or edit it in the plan */
function openTodayStop(id){
  var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===id; })[0]; if(!i) return;
  var c=IDEA_CATS[i.category]||IDEA_CATS.other;
  openSheet('<div class="menuhead"><span class="tile">'+c.e+'</span><span><b>'+esc(i.name)+'</b><span class="muted">'+esc([niceTime(i.time),i.neighbourhood].filter(Boolean).join(', '))+'</span></span></div>'+
    (i.notes?'<p class="muted" style="margin:-4px 2px 14px">'+esc(i.notes)+'</p>':'')+
    '<div class="stack"><a class="btn mango" target="_blank" rel="noopener noreferrer" href="'+esc(directionsUrl(i))+'">Directions</a>'+
    '<button class="btn soft" id="tsLog">Log expense</button>'+(S.offline?'':'<button class="btn soft" id="tsEdit">Change time or day</button>')+
    '<button class="btn soft" data-close>Close</button></div>');
  $('tsLog').onclick=function(){ logFromStop(id); };
  if($('tsEdit')) $('tsEdit').onclick=function(){ ensureUnlocked().then(function(){ openStop(id); }).catch(noop); };
}

function renderDays(){
  var days=tripDays();
  if(!days.length){
    $('body').innerHTML=planSwitch()+'<div class="empty" style="padding:28px 16px"><b>Add your stays first</b>The itinerary is built around where you\'re staying each night. Add each city with its dates and hotel.'+
      '<div style="margin-top:18px"><button class="btn mango" id="toStays">Add stays</button></div></div>';
    bindPlanSwitch(); $('toStays').onclick=function(){ S.planView='stays'; renderPlan(); }; return;
  }
  // consecutive days in the same city form one block
  var blocks=[]; days.forEach(function(d){ var b=blocks[blocks.length-1]; if(b&&sameCityC(b.city,d.city)) b.days.push(d); else blocks.push({city:d.city,days:[d]}); });
  var mv=minVotes(), n=0;
  var html=planSwitch()+'<div class="chips"><button class="chip" id="incl" aria-pressed="'+(mv===0)+'">Include ideas with no votes</button></div>';
  blocks.forEach(function(b,bi){
    var waiting=(S.data.ideas||[]).filter(function(i){ return sameCityC(i.city,b.city)&&!i.dayDate&&i.voters.length>=mv; }).length;
    var planned=b.days.some(function(d){ return dayStops(d.date).length; });
    html+='<div class="cityhead"><div><h2>'+esc(b.city)+'</h2><span class="muted">'+esc(fmtDay(b.days[0].date))+' to '+esc(fmtDay(b.days[b.days.length-1].date))+
      (waiting?', '+waiting+' idea'+(waiting===1?'':'s')+' not planned yet':'')+'</span></div>'+
      '<button class="btn sm '+(planned?'soft':'mango')+'" data-build="'+bi+'">'+(planned?'Rebuild':'Build days')+'</button></div>';
    var notPlanned=(S.data.ideas||[]).filter(function(i){ return sameCityC(i.city,b.city)&&!i.dayDate&&i.voters.length>=mv; });
    if(planned&&notPlanned.length) html+='<details class="notplanned"><summary>'+notPlanned.length+' voted idea'+(notPlanned.length===1?'':'s')+' not planned (days are full)</summary>'+
      notPlanned.map(function(i){ return '<button class="addrow" data-np="'+esc(i.ideaId)+'"><span class="mid"><span class="t">'+esc(i.name)+'</span><span class="s">'+i.voters.length+' vote'+(i.voters.length===1?'':'s')+'. Tap to put it on a day</span></span><span class="plus">+</span></button>'; }).join('')+'</details>';
    b.days.forEach(function(d){
      n++;
      var stops=dayStops(d.date), st=d.stay;
      var label=d.kind==='arrive'?'Arrive':d.kind==='leave'?'Leave':'Day '+n;
      html+='<div class="dayc'+(d.locked?' locked':'')+'" data-date="'+d.date+'"><div class="dayh"><span><b>'+esc(fmtDay(d.date,{weekday:'short',day:'numeric',month:'short'}))+'</b><small>'+label+(d.gap?', no stay booked':'')+'</small></span>'+
        '<button class="lockb" data-lock="'+d.date+'" aria-pressed="'+d.locked+'" aria-label="'+(d.locked?'Unlock':'Lock')+' this day">'+(d.locked?ic('lock','inl')+' Locked':ic('unlock','inl'))+'</button></div>'+
        (stops.length?'<div class="stops">'+withMeals(stops,d).map(function(i,k){
          if(i._meal) return '<div class="meal"><span class="stime">'+esc(niceTime(i.time))+'</span><span>'+i._meal+'</span></div>';
          k=stops.indexOf(i);
          var c=IDEA_CATS[i.category]||IDEA_CATS.other;
          return '<div class="stop" data-id="'+esc(i.ideaId)+'"><button class="sbody"><span class="stime">'+esc(niceTime(i.time))+'</span>'+
            '<span class="tile sm" style="background:'+c.c+'">'+c.e+'</span><span class="mid"><span class="t">'+esc(i.name)+(i.pinned?' <span class="pin" title="Kept here when rebuilding">'+ic('keep','inl')+'</span>':'')+'</span>'+
            '<span class="s">'+esc(i.neighbourhood||'')+(sameCityC(i.city,d.city)?'':'<span class="tag guest">'+esc(i.city||'No city')+'</span>')+'</span></span></button>'+
            (d.locked?'':'<span class="updown"><button class="ud" data-ud="-1" aria-label="Move up"'+(k===0?' disabled':'')+'>↑</button><button class="ud" data-ud="1" aria-label="Move down"'+(k===stops.length-1?' disabled':'')+'>↓</button></span>')+'</div>';
        }).join('')+'</div>':'<p class="muted" style="margin:4px 2px 8px">Nothing planned yet.</p>')+
        (d.locked?'':'<button class="addstop" data-add="'+d.date+'">+ Add a stop</button>')+
        (st.hotel?'<a class="hotelline" target="_blank" rel="noopener noreferrer" href="'+esc(mapsUrl(st.hotel,st.address||st.neighbourhood,st.city))+'">'+ic('stay','inl')+' '+esc(st.hotel)+(st.neighbourhood?', '+esc(st.neighbourhood):'')+' <span>Maps ↗</span></a>':'')+
        '</div>';
    });
  });
  $('body').innerHTML=html;
  bindPlanSwitch();
  Array.prototype.forEach.call(document.querySelectorAll('[data-np]'),function(b){ b.onclick=function(){ ensureUnlocked().then(function(){ openStop(b.dataset.np); }).catch(noop); }; });
  $('incl').onclick=function(){ store('splitit_unvoted_'+S.tripId,minVotes()===1?'1':'0'); renderDays(); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-build]'),function(b){ b.onclick=function(){ var bl=blocks[+b.dataset.build]; ensureUnlocked().then(function(){ buildCity(bl.city); }).catch(noop); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-lock]'),function(b){ b.onclick=function(){ ensureUnlocked().then(function(){ toggleLock(b.dataset.lock); }).catch(noop); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-add]'),function(b){ b.onclick=function(){ ensureUnlocked().then(function(){ openAddStop(b.dataset.add); }).catch(noop); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.stop'),function(el){
    el.querySelector('.sbody').onclick=function(){ ensureUnlocked().then(function(){ openStop(el.dataset.id); }).catch(noop); };
    Array.prototype.forEach.call(el.querySelectorAll('.ud'),function(b){ b.onclick=function(){ ensureUnlocked().then(function(){ moveStop(el.dataset.id,+b.dataset.ud); }).catch(noop); }; });
  });
}

/* ---------- build a city's days with the AI ---------- */
function buildCity(city){
  var ideas=(S.data.ideas||[]).filter(function(i){ return sameCityC(i.city,city); });
  var cand=ideas.filter(function(i){ return i.voters.length>=minVotes(); });
  if(!cand.length){
    openSheet('<div class="head"><h3>Nothing to plan yet</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
      '<p style="margin-top:0">There are no '+(minVotes()?'voted ':'')+'ideas for '+esc(city)+' yet. Add ideas and vote for them in Ideas'+(minVotes()?', or switch on "Include ideas with no votes"':'')+'.</p>'+
      '<button class="btn" id="goIdeas">Go to Ideas</button>');
    $('goIdeas').onclick=function(){ closeSheet(); setIdeaFilter('all'); S.scrollCity=city; S.tab='ideas'; render(); };
    return;
  }
  var snapshot=ideas.map(function(i){ return {ideaId:i.ideaId,dayDate:i.dayDate||'',time:i.time||'',order:i.order||0,pinned:!!i.pinned}; });
  var token=Math.random(); S.busyToken=token;
  openSheet('<div class="thinking"><div class="dots"><i></i><i></i><i></i></div><h3 style="margin:0 0 6px">Planning your '+esc(city)+' days…</h3>'+
    '<p class="muted">Grouping '+cand.length+' idea'+(cand.length===1?'':'s')+' by neighbourhood and time of day. Locked days and kept stops stay as they are.</p>'+
    '<div style="margin-top:18px"><button class="btn soft" data-close>Cancel</button></div></div>');
  write(function(p){ return call('buildDays',S.tripId,city,{includeUnvoted:minVotes()===0},p); }).then(function(r){
    if(S.busyToken!==token) return;
    closeSheet(); mergeData(r.data); S.tab='plan'; S.planView='days'; render();
    var msg='Planned '+r.placed+' stop'+(r.placed===1?'':'s')+' in '+city+(r.left?'. '+r.left+' didn\'t fit, see the list':'')+(r.usedAI?'':' (AI busy, grouped by neighbourhood)');
    toastAction(msg,'Undo',function(){
      write(function(p){ return call('setSchedule',S.tripId,snapshot,p); }).then(function(d){ mergeData(d); render(); toast('Itinerary restored'); }).catch(function(e){ if(!e.cancelled) toast(e.message,5000); });
    });
  }).catch(function(e){
    if(S.busyToken!==token) return; if(e.cancelled) return closeSheet();
    openSheet('<div class="head"><h3>Couldn\'t build the days</h3><button class="close" aria-label="Close" data-close>✕</button></div><div class="err" style="margin-top:0">'+esc(e.message)+'</div>');
  });
}

/* ---------- manual changes (instant on screen, saved in the background) ---------- */
function saveSchedule(changes,msg){
  changes.forEach(function(c){ var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===c.ideaId; })[0]; if(i){ i.dayDate=c.dayDate; i.time=c.time; i.order=c.order; i.pinned=c.pinned; } });
  render();
  write(function(p){ return call('setSchedule',S.tripId,changes,p); }).then(function(d){ mergeData(d); render(); if(msg) toast(msg); })
    .catch(function(e){ loadTrip(); if(!e.cancelled) toast('Couldn\'t save the plan: '+e.message,6000); });
}
function renumber(date,extra){ // order a day's stops by time; returns change records
  var list=dayStops(date).filter(function(i){ return !extra||i.ideaId!==extra.ideaId; });
  if(extra) list.push(extra);
  list.sort(function(a,b){ return (toMin(a.time)||0)-(toMin(b.time)||0); });
  return list.map(function(i,k){ return {ideaId:i.ideaId,dayDate:date,time:i.time,order:k+1,pinned:!!i.pinned}; });
}
function moveStop(id,dir){
  var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===id; })[0]; if(!i) return;
  var list=dayStops(i.dayDate), k=list.indexOf(i), j=k+dir; if(j<0||j>=list.length) return;
  var o=list[j], t=i.time; // swap places and times; both are now kept where you put them
  saveSchedule([{ideaId:i.ideaId,dayDate:i.dayDate,time:o.time,order:o.order,pinned:true},{ideaId:o.ideaId,dayDate:o.dayDate,time:t,order:i.order,pinned:true}]);
}
function dayWindow(d){ // same rule as the server
  var s=8*60+30, e=23*60+59;
  if(d.kind==='arrive') s=Math.max(s,(toMin(d.arriveTime)!==null?toMin(d.arriveTime):14*60)+60);
  if(d.kind==='leave') e=(toMin(d.leaveTime)!==null?toMin(d.leaveTime):11*60)-30;
  return {start:s,end:e};
}
function slotPrefs(it){
  var tod=it.timeOfDay, cat=it.category;
  if(cat==='food'){ if(tod==='morning') return ['morning']; if(tod==='afternoon') return ['afternoon','lunch']; if(tod==='dinner'||tod==='night') return ['dinner','lunch']; return ['lunch','dinner']; }
  if(cat==='nightlife') return ['night'];
  var first={morning:'morning',afternoon:'afternoon',night:'night'}[tod]||ANY_SLOT[cat]||'afternoon';
  return [first].concat(['morning','afternoon','night'].filter(function(g){ return g!==first; }));
}
/* the first free proper slot (lunch 12:00 / dinner 19:00 for food) that suits this place */
function suggestTime(date,idea){
  var d=tripDays().filter(function(x){ return x.date===date; })[0]||{kind:'full'}, w=dayWindow(d);
  var taken=dayStops(date).filter(function(x){ return x.ideaId!==idea.ideaId; }).map(function(x){ return toMin(x.time); });
  var free=DAY_SLOTS.filter(function(s){ return s.t>=w.start&&s.t<=w.end&&!taken.some(function(m){ return Math.abs(m-s.t)<45; }); });
  var g=slotPrefs(idea);
  for(var k=0;k<g.length;k++){ var s=free.filter(function(x){ return x.g===g[k]&&(!x.meal||idea.category==='food'); })[0]; if(s) return hhmm(s.t); }
  var any=free.filter(function(x){ return !x.meal; })[0]; return hhmm(any?any.t:Math.max(w.start,540));
}
function toggleLock(date){
  var d=tripDays().filter(function(x){ return x.date===date; })[0]; if(!d) return;
  var on=!d.locked, st=d.stay; st.lockedDays=(st.lockedDays||[]).filter(function(x){ return x!==date; }); if(on) st.lockedDays.push(date);
  render();
  write(function(p){ return call('setDayLock',S.tripId,date,on,p); }).then(function(r){ mergeData(r); render(); toast(on?'Day locked. Rebuilding won\'t change it.':'Day unlocked'); })
    .catch(function(e){ loadTrip(); if(!e.cancelled) toast(e.message,5000); });
}

/* ---------- one stop: day, time, keep-here, remove ---------- */
function openStop(id){
  var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===id; })[0]; if(!i) return;
  var days=tripDays(), c=IDEA_CATS[i.category]||IDEA_CATS.other;
  var opts='<option value="">Not planned</option>'+days.map(function(d){
    return '<option value="'+d.date+'"'+(i.dayDate===d.date?' selected':'')+(d.locked&&i.dayDate!==d.date?' disabled':'')+'>'+esc(fmtDay(d.date,{weekday:'short',day:'numeric',month:'short'}))+', '+esc(d.city)+(d.locked?' (locked)':'')+'</option>'; }).join('');
  openSheet('<div class="menuhead"><span class="tile" style="background:'+c.c+'">'+c.e+'</span><span><b>'+esc(i.name)+'</b><span class="muted">'+esc([i.neighbourhood,i.city].filter(Boolean).join(', '))+'</span></span></div>'+
    '<div class="two"><div class="field" style="margin-top:0"><label for="stDay">Day</label><select class="input" id="stDay">'+opts+'</select></div>'+
    '<div class="field" style="margin-top:0"><label for="stTime">Time</label><input class="input" id="stTime" type="time" value="'+esc(i.time||'')+'"></div></div>'+
    (i.city&&days.length&&!days.some(function(d){ return sameCityC(d.city,i.city); })?'<p class="muted">There\'s no stay in '+esc(i.city)+' yet, but you can still put it on any day.</p>':'')+
    '<div class="field"><button class="opt notile" id="stPin" aria-pressed="'+(!!i.pinned||!i.dayDate)+'">'+ic('keep','inl')+' Keep here when rebuilding</button></div>'+
    '<div class="stack" style="margin-top:14px"><a class="btn soft" target="_blank" rel="noopener noreferrer" href="'+esc(mapsUrl(i.name,i.neighbourhood,i.city))+'">Open in Google Maps</a>'+
    '<button class="btn soft" id="stLog">Log expense</button><button class="btn soft" id="stIdea">Notes, votes and details</button>'+(i.dayDate?'<button class="btn danger" id="stOff">Take off the plan</button>':'')+'</div>'+
    '<div class="actions"><button class="btn soft" data-close>Cancel</button><button class="btn mango" id="stSave">Save</button></div>');
  var pinned=!!i.pinned||!i.dayDate;
  $('stPin').onclick=function(){ pinned=!pinned; this.setAttribute('aria-pressed',String(pinned)); };
  $('stDay').onchange=function(){ if(this.value&&!$('stTime').value) $('stTime').value=suggestTime(this.value,i); };
  $('stIdea').onclick=function(){ openIdea(id); };
  $('stLog').onclick=function(){ logFromStop(id); };
  if($('stOff')) $('stOff').onclick=function(){ closeSheet(); var from=i.dayDate;
    saveSchedule([{ideaId:id,dayDate:'',time:'',order:0,pinned:false}].concat(renumber(from).filter(function(x){ return x.ideaId!==id; })),'Back in Ideas, not planned'); };
  $('stSave').onclick=function(){
    var day=$('stDay').value, time=$('stTime').value||(day?suggestTime(day,i):'');
    closeSheet();
    if(!day){ saveSchedule([{ideaId:id,dayDate:'',time:'',order:0,pinned:false}],'Taken off the plan'); return; }
    var moved={ideaId:id,time:time,pinned:pinned,order:99};
    var ch=renumber(day,moved);
    if(i.dayDate&&i.dayDate!==day) ch=ch.concat(renumber(i.dayDate).filter(function(x){ return x.ideaId!==id; }));
    ch.forEach(function(x){ if(x.ideaId===id) x.pinned=pinned; });
    saveSchedule(ch,'Plan updated');
  };
}

/* ---------- add a stop to a day ---------- */
function openAddStop(date){
  var d=tripDays().filter(function(x){ return x.date===date; })[0]; if(!d) return;
  var ideas=(S.data.ideas||[]).filter(function(i){ return !i.dayDate; }).sort(function(a,b){ return b.voters.length-a.voters.length; });
  var here=ideas.filter(function(i){ return sameCityC(i.city,d.city); }), other=ideas.filter(function(i){ return !sameCityC(i.city,d.city); });
  function row(i){ var c=IDEA_CATS[i.category]||IDEA_CATS.other;
    return '<button class="addrow" data-id="'+esc(i.ideaId)+'"><span class="tile sm" style="background:'+c.c+'">'+c.e+'</span><span class="mid"><span class="t">'+esc(i.name)+'</span><span class="s">'+esc([i.neighbourhood,i.city].filter(Boolean).join(', '))+', '+i.voters.length+' vote'+(i.voters.length===1?'':'s')+'</span></span><span class="plus">+</span></button>'; }
  openSheet('<div class="head"><h3>Add to '+esc(fmtDay(date,{weekday:'short',day:'numeric',month:'short'}))+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    (here.length?'<div class="lab" style="margin:0 2px 6px">Not yet planned in '+esc(d.city)+'</div>'+here.map(row).join(''):'<p class="muted" style="margin-top:0">Every '+esc(d.city)+' idea is already planned.</p>')+
    (other.length?'<details><summary>Ideas from other cities ('+other.length+')</summary>'+other.map(row).join('')+'</details>':'')+
    '<button class="btn soft" id="asNew" style="margin-top:14px">Add a new place</button>');
  Array.prototype.forEach.call(document.querySelectorAll('.addrow'),function(b){ b.onclick=function(){
    var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===b.dataset.id; })[0];
    closeSheet(); saveSchedule(renumber(date,{ideaId:i.ideaId,time:suggestTime(date,i),pinned:true,order:99}),'Added '+i.name+' to '+fmtDay(date,{weekday:'short',day:'numeric',month:'short'}));
  }; });
  $('asNew').onclick=function(){ S.newIdeaCity=d.city; openIdea(null); S.newIdeaCity=null; };
}
