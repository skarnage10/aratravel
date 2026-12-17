/* Split-It: Plan — where you're staying in each city (the day-by-day builder arrives in the next version) */
function fmtDay(d,opts){ return new Date(d+'T12:00:00').toLocaleDateString(undefined,opts||{day:'numeric',month:'short'}); }
function nightsBetween(a,b){ return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5); }
function addDays(d,n){ var x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); }

function renderPlan(){
  var stays=S.data.stays||[], ideas=S.data.ideas||[];
  var html='<div class="sechead"><h2>Stays</h2>'+(stays.length?'<span class="muted">'+nightsBetween(stays[0].fromDate,stays[stays.length-1].toDate)+' nights, '+uniqCount(stays)+' cit'+(uniqCount(stays)===1?'y':'ies')+'</span>':'')+'</div>';
  if(!stays.length){
    html+='<div class="empty" style="padding:28px 16px"><b>Where are you staying?</b>Add each city or base with its dates and hotel. Ideas are then grouped by city, and the day planner in the next update builds each day around your hotel.'+
      '<div style="margin-top:18px"><button class="btn mango" id="sFirst">Add the first stay</button></div></div>';
  } else {
    html+=swipeHint()+'<div class="stays">'+stays.map(function(s,k){
      var n=nightsBetween(s.fromDate,s.toDate), count=ideas.filter(function(i){ return i.city.toLowerCase()===s.city.toLowerCase(); }).length;
      var gap=k>0&&stays[k-1].toDate<s.fromDate?'<div class="gapnote">No stay booked for '+gapText(stays[k-1].toDate,s.fromDate)+'</div>':'';
      return gap+'<div class="swipe card" data-id="'+esc(s.stayId)+'"><div class="sw-bg" aria-hidden="true"><span class="sw-edit">✎ Edit</span><span class="sw-del">Delete</span></div>'+
        '<button class="stay sw-fg'+(s._saving?' saving':'')+'" data-k="'+k+'"><span class="when"><b>'+esc(fmtDay(s.fromDate,{day:'numeric'}))+'</b><small>'+esc(fmtDay(s.fromDate,{month:'short'}))+'</small></span>'+
        '<span class="mid"><span class="t">'+esc(s.city)+'</span>'+
        '<span class="s">'+esc(fmtDay(s.fromDate))+' to '+esc(fmtDay(s.toDate))+', '+n+' night'+(n===1?'':'s')+'</span>'+
        (s.hotel?'<span class="s">🏨 '+esc(s.hotel)+(s.neighbourhood?', '+esc(s.neighbourhood):'')+'</span>':'<span class="s warn">No hotel added</span>')+
        '<span class="tags">'+(s._saving?'<span class="tag wait">Saving…</span>':s._finding?'<span class="tag wait">Finding area…</span>':'')+'<span class="tag">'+count+' idea'+(count===1?'':'s')+'</span></span></span></button></div>';
    }).join('')+'</div>'+
    '<button class="additem" id="sAdd" style="margin-top:10px">+ Add another stay</button>';
  }
  html+='<div class="soon"><b>Day-by-day plan</b>Coming in the next update. The AI will turn each city\'s voted ideas into days, grouped by neighbourhood and starting from your hotel. You\'ll be able to reorder everything.</div>';
  $('body').innerHTML=html;
  if($('sFirst')) $('sFirst').onclick=function(){ ensureUnlocked().then(function(){ openStayForm(null); }).catch(noop); };
  if($('sAdd')) $('sAdd').onclick=function(){ ensureUnlocked().then(function(){ openStayForm(null); }).catch(noop); };
  Array.prototype.forEach.call(document.querySelectorAll('.stay'),function(b){ b.onclick=function(){ var s=stays[+b.dataset.k]; if(s._saving) return; ensureUnlocked().then(function(){ openStayForm(s); }).catch(noop); }; });
  Array.prototype.forEach.call(document.querySelectorAll('#body .swipe.card'),function(el){
    var s=stays.filter(function(x){ return x.stayId===el.dataset.id; })[0]; if(!s||s._saving) return;
    bindSwipe(el,{ tap:false, del:function(){ ensureUnlocked().then(function(){ removeStay(s.stayId); }).catch(function(){ renderPlan(); }); },
      edit:function(){ ensureUnlocked().then(function(){ openStayForm(s); }).catch(noop); },
      menu:function(){ openItemMenu({ tile:'<span class="tile" style="background:#E8E1FF">🏨</span>', title:s.city, sub:fmtDay(s.fromDate)+' to '+fmtDay(s.toDate)+(s.hotel?', '+s.hotel:''),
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
    '<datalist id="cityList">'+cities.map(function(c){ return '<option value="'+esc(c)+'">'; }).join('')+'</datalist>'+
    '<div class="field" style="margin-top:0"><label for="yCity">City or base</label><input class="input" id="yCity" list="cityList" value="'+esc(s?s.city:'')+'" placeholder="e.g. Tokyo" autocomplete="off"></div>'+
    '<div class="two"><div class="field"><label for="yFrom">Arrive</label><input class="input" id="yFrom" type="date" value="'+esc(from)+'"></div>'+
    '<div class="field"><label for="yTo">Leave</label><input class="input" id="yTo" type="date" value="'+esc(to)+'"></div></div>'+
    '<p class="muted" id="yNights" style="margin:6px 2px 0"></p>'+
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
  refresh();
  if(!s) setTimeout(function(){ $('yCity').focus(); },300);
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
    var body={ stayId:s?s.stayId:'', city:$('yCity').value, fromDate:$('yFrom').value, toDate:$('yTo').value, hotel:$('yHotel').value, neighbourhood:$('yArea').value, address:$('yAddr').value };
    var err=!body.city.trim()?'Enter the city or base.':!body.fromDate||!body.toDate?'Choose the arrival and leaving dates.':body.toDate<body.fromDate?'The leaving date is before the arrival date.':'';
    if(err){ $('yErr').innerHTML='<div class="err">'+err+'</div>'; return; }
    closeSheet(); saveStayInBackground(body,s);
  };
}

/* Show the stay at once; save it, then (if needed) look up the hotel's area, all in the background. */
function saveStayInBackground(body,old){
  var local=Object.assign({},body,{ city:body.city.trim(), hotel:body.hotel.trim(), _saving:true });
  if(!old) local.stayId='tmp'+Math.random().toString(36).slice(2);
  S.data.stays=(S.data.stays||[]).filter(function(x){ return !old||x.stayId!==old.stayId; }).concat([local])
    .sort(function(a,b){ return a.fromDate<b.fromDate?-1:a.fromDate>b.fromDate?1:0; });
  S.tab='plan'; render();
  var needArea=body.hotel.trim()&&!body.neighbourhood.trim();
  write(function(p){ return call('saveStay',S.tripId,body,p); }).then(function(d){
    mergeData(d); if(S.tab==='plan') render();
    if(!needArea){ toast(old?'Stay saved':'Stay added'); return; }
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
