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
    html+='<div class="stays">'+stays.map(function(s,k){
      var n=nightsBetween(s.fromDate,s.toDate), count=ideas.filter(function(i){ return i.city.toLowerCase()===s.city.toLowerCase(); }).length;
      var gap=k>0&&stays[k-1].toDate<s.fromDate?'<div class="gapnote">No stay booked for '+gapText(stays[k-1].toDate,s.fromDate)+'</div>':'';
      return gap+'<button class="stay" data-k="'+k+'"><span class="when"><b>'+esc(fmtDay(s.fromDate,{day:'numeric'}))+'</b><small>'+esc(fmtDay(s.fromDate,{month:'short'}))+'</small></span>'+
        '<span class="mid"><span class="t">'+esc(s.city)+'</span>'+
        '<span class="s">'+esc(fmtDay(s.fromDate))+' to '+esc(fmtDay(s.toDate))+', '+n+' night'+(n===1?'':'s')+'</span>'+
        (s.hotel?'<span class="s">🏨 '+esc(s.hotel)+(s.neighbourhood?', '+esc(s.neighbourhood):'')+'</span>':'<span class="s warn">No hotel added</span>')+
        '<span class="tags"><span class="tag">'+count+' idea'+(count===1?'':'s')+'</span></span></span></button>';
    }).join('')+'</div>'+
    '<button class="additem" id="sAdd" style="margin-top:10px">+ Add another stay</button>';
  }
  html+='<div class="soon"><b>Day-by-day plan</b>Coming in the next update. The AI will turn each city\'s voted ideas into days, grouped by neighbourhood and starting from your hotel. You\'ll be able to reorder everything.</div>';
  $('body').innerHTML=html;
  if($('sFirst')) $('sFirst').onclick=function(){ ensureUnlocked().then(function(){ openStayForm(null); }).catch(noop); };
  if($('sAdd')) $('sAdd').onclick=function(){ ensureUnlocked().then(function(){ openStayForm(null); }).catch(noop); };
  Array.prototype.forEach.call(document.querySelectorAll('.stay'),function(b){ b.onclick=function(){ var s=stays[+b.dataset.k]; ensureUnlocked().then(function(){ openStayForm(s); }).catch(noop); }; });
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
    '<p class="muted" id="yHint" style="margin:6px 2px 0">Tap Find area and the AI fills in the neighbourhood and address. Check them on the map.</p>'+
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
  if(s) $('yDel').onclick=function(){
    if(!confirm('Delete the '+s.city+' stay? Its ideas stay in the Ideas list.')) return;
    write(function(p){ return call('deleteStay',S.tripId,s.stayId,p); }).then(function(d){ closeSheet(); S.data=d; render(); toast('Stay deleted'); })
      .catch(function(e){ if(!e.cancelled) $('yErr').innerHTML='<div class="err">'+esc(e.message)+'</div>'; });
  };
  $('ySave').onclick=function(){
    var body={ stayId:s?s.stayId:'', city:$('yCity').value, fromDate:$('yFrom').value, toDate:$('yTo').value, hotel:$('yHotel').value, neighbourhood:$('yArea').value, address:$('yAddr').value };
    var btn=this; btn.disabled=true; btn.textContent='Saving…';
    write(function(p){ return call('saveStay',S.tripId,body,p); }).then(function(d){ closeSheet(); S.data=d; S.tab='plan'; render(); toast(s?'Stay saved':'Stay added'); })
      .catch(function(e){ btn.disabled=false; btn.textContent=s?'Save':'Add stay'; if(!e.cancelled) $('yErr').innerHTML='<div class="err">'+esc(e.message)+'</div>'; });
  };
}
