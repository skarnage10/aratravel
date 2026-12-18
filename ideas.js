/* Ara: Ideas — the group's wishlist of places, with voting */
var IDEA_CATS = {
  food:{e:ic('food'),l:'Food',c:'#EFEAE0'}, cafe:{e:ic('cafe'),l:'Cafe',c:'#EFEAE0'}, sightseeing:{e:ic('sightseeing'),l:'Sightseeing',c:'#EFEAE0'},
  shopping:{e:ic('shopping'),l:'Shopping',c:'#EFEAE0'}, nightlife:{e:ic('nightlife'),l:'Nightlife',c:'#EFEAE0'}, activity:{e:ic('activity'),l:'Activity',c:'#EFEAE0'},
  other:{e:ic('place'),l:'Other',c:'#EFEAE0'}
};
var TOD = {morning:'Morning', lunch:'Lunch', afternoon:'Afternoon', dinner:'Dinner', night:'Night', any:'Any time'};

function tripCities(){ // stay cities in trip order, then any other cities ideas mention
  var out=[], seen={};
  function add(c){ var k=normCityC(c); if(k&&!seen[k]){ seen[k]=1; out.push(String(c).trim()); } }
  (S.data.stays||[]).forEach(function(s){ add(s.city); });
  (S.data.ideas||[]).forEach(function(i){ add(i.city); });
  return out;
}
function mapsUrl(name,area,city){ return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([name,area,city].filter(Boolean).join(', ')); }
function safeHref(u){ return /^https?:\/\//i.test(String(u||''))?String(u):''; }
function linkLabel(u){ try{ var h=new URL(u).hostname.replace(/^www\./,''); return /instagram/.test(h)?'Instagram':/tiktok/.test(h)?'TikTok':/google\./.test(h)||/goo\.gl/.test(h)?'Google Maps':/youtu/.test(h)?'YouTube':h; }catch(e){ return 'Link'; } }

/* ---------- the Ideas tab ---------- */
function renderIdeas(){
  var d=S.data, ideas=d.ideas||[], F=S.ideaF;
  if(!ideas.length){
    $('body').innerHTML='<div class="empty"><b>Nothing curated yet</b>Paste a caption, a blog list or a Google Maps link. Ara turns it into places the group can vote on.'+
      '<div style="margin-top:18px"><button class="btn mango" id="eAdd">Add the first ideas</button></div></div>';
    $('eAdd').onclick=function(){ ensureUnlocked().then(openAddIdea).catch(noop); };
    return;
  }
  var cities=tripCities(), cats={};
  ideas.forEach(function(i){ cats[i.category]=1; });
  if(F.city!=='all'&&cities.indexOf(F.city)<0) F.city='all';
  var chip=function(k,v,label,on){ return '<button class="chip" data-k="'+k+'" data-v="'+esc(v)+'" aria-pressed="'+on+'">'+label+'</button>'; };
  var anyRain=ideas.some(function(i){ return i.rainy; }), anyPlanned=ideas.some(function(i){ return i.dayDate; });
  var isAll=F.city==='all'&&F.cat==='all'&&!F.rainy&&!F.unsched;
  // one row, one filter at a time: tapping a filter replaces the previous one
  var filters='<div class="chips" role="radiogroup" aria-label="Show">'+chip('all','all','All',isAll)+
    (cities.length>1?cities.map(function(c){ return chip('city',c,esc(c),F.city===c); }).join(''):'')+
    Object.keys(IDEA_CATS).filter(function(k){ return cats[k]; }).map(function(k){ return chip('cat',k,IDEA_CATS[k].e+' '+IDEA_CATS[k].l,F.cat===k); }).join('')+
    (anyRain?chip('rainy','1',ic('rain')+' Rainy-day',F.rainy):'')+(anyPlanned?chip('unsched','1','Not planned',F.unsched):'')+'</div>';
  var shown=ideas.filter(function(i){
    return (F.city==='all'||i.city.toLowerCase()===F.city.toLowerCase())&&(F.cat==='all'||i.category===F.cat)&&(!F.rainy||i.rainy)&&(!F.unsched||!i.dayDate);
  }).sort(function(a,b){ return b.voters.length-a.voters.length||b.createdAt-a.createdAt; });
  var groups={}, order=[];
  shown.forEach(function(i){ var c=i.city||'No city'; if(!groups[c]){ groups[c]=[]; order.push(c); } groups[c].push(i); });
  order.sort(function(a,b){ var x=cities.indexOf(a), y=cities.indexOf(b); return (x<0?99:x)-(y<0?99:y); });
  $('body').innerHTML='<div class="sechead"><h2>Ideas</h2><span class="muted">'+ideas.length+' place'+(ideas.length===1?'':'s')+'</span></div>'+filters+swipeHint()+
    (shown.length?order.map(function(c){ return (order.length>1||cities.length>1?'<div class="day">'+esc(c)+'</div>':'')+'<div class="ideas">'+groups[c].map(ideaCard).join('')+'</div>'; }).join('')
      :'<div class="empty" style="padding:28px 10px">Nothing matches these filters.</div>');
  var act=document.querySelector('#body .chip[aria-pressed=true]'); if(act&&act.dataset.k!=='all') act.scrollIntoView({block:'nearest',inline:'center'});
  Array.prototype.forEach.call(document.querySelectorAll('#body .chip'),function(b){ b.onclick=function(){
    var k=b.dataset.k, on=b.getAttribute('aria-pressed')==='true';
    setIdeaFilter(on||k==='all'?null:k,b.dataset.v); renderIdeas(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.idea'),function(el){
    if(/^tmp/.test(el.dataset.id)) return; // still saving
    el.querySelector('.ibody').onclick=function(){ ensureUnlocked().then(function(){ openIdea(el.dataset.id); }).catch(noop); };
    el.querySelector('.vote').onclick=function(){ toggleVote(el.dataset.id); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('#body .swipe.card'),function(el){
    if(/^tmp/.test(el.dataset.id)) return;
    bindSwipe(el,{ tap:false, del:function(id){ ensureUnlocked().then(function(){ removeIdea(id); }).catch(function(){ renderIdeas(); }); },
      edit:function(id){ ensureUnlocked().then(function(){ openIdea(id); }).catch(noop); }, menu:ideaMenu });
  });
}
/* Only one filter is ever on. Tapping the active one again goes back to All. */
function setIdeaFilter(k,v){
  S.ideaF={city:'all',cat:'all',rainy:false,unsched:false};
  if(k==='city') S.ideaF.city=v; else if(k==='cat') S.ideaF.cat=v; else if(k==='rainy') S.ideaF.rainy=true; else if(k==='unsched') S.ideaF.unsched=true;
}
function ideaCard(i){
  var c=IDEA_CATS[i.category]||IDEA_CATS.other, mine=i.voters.indexOf(S.me)>=0;
  var where=[i.neighbourhood,i.city].filter(Boolean).join(', ');
  var faces=i.voters.slice(0,3).map(function(v){ return av(v,'mini'); }).join('')+(i.voters.length>3?'<span class="more">+'+(i.voters.length-3)+'</span>':'');
  return '<div class="swipe card" data-id="'+esc(i.ideaId)+'"><div class="sw-bg" aria-hidden="true"><span class="sw-edit">✎ Edit</span><span class="sw-del">Delete</span></div>'+
    '<div class="idea sw-fg'+(i._saving?' saving':'')+'" data-id="'+esc(i.ideaId)+'">'+
    '<button class="ibody"><span class="tile" style="background:'+c.c+'">'+c.e+'</span><span class="mid">'+
      '<span class="t">'+esc(i.name)+'</span><span class="s">'+esc(where||'Add a city')+'</span>'+
      '<span class="tags">'+(i._saving?'<span class="tag wait">Saving…</span>':'')+(noStay(i.city)?'<span class="tag wait">No stay in '+esc(i.city||'any city')+'</span>':'')+'<span class="tag">'+esc(TOD[i.timeOfDay]||'Any time')+'</span>'+(i.rainy?'<span class="tag">'+ic('rain','inl')+' Rainy-day</span>':'')+(i.dayDate?'<span class="tag on">'+esc(fmtDay(i.dayDate,{weekday:'short',day:'numeric',month:'short'}))+(i.time?' '+esc(niceTime(i.time)):'')+'</span>':'')+'</span></span></button>'+
    '<button class="vote" aria-pressed="'+mine+'" aria-label="'+(mine?'Remove your vote':'Vote')+' for '+esc(i.name)+'">'+
      '<span class="heart" aria-hidden="true">'+ic('heart')+'</span><b>'+i.voters.length+'</b><span class="faces">'+faces+'</span></button></div></div>';
}
/* Voting updates the screen at once, then tells the server. */
function toggleVote(id){
  var i=(S.data.ideas||[]).filter(function(x){ return x.ideaId===id; })[0]; if(!i) return;
  ensureUnlocked().then(function(){
    var on=i.voters.indexOf(S.me)<0;
    if(on) i.voters.push(S.me); else i.voters=i.voters.filter(function(v){ return v!==S.me; });
    renderIdeas();
    write(function(p){ return call('voteIdea',S.tripId,id,S.me,on,p); }).then(function(d){ mergeData(d); if(S.tab==='ideas') renderIdeas(); })
      .catch(function(e){ if(!e.cancelled) toast(e.message,5000); loadTrip(); });
  }).catch(noop);
}

/* ---------- adding ideas ---------- */
function openAddIdea(){
  openSheet('<div class="head"><h3>Add ideas</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<div class="ways">'+
      '<button class="way primary" id="iPaste"><span class="e">'+ic('paste')+'</span><span><b>Paste a caption or link</b><small>Reels, TikToks, blogs, Maps</small></span></button>'+
      '<button class="way" id="iShot"><span class="e">'+ic('image')+'</span><span><b>Screenshot</b><small>Of a post or list</small></span></button>'+
      '<button class="way" id="iSay"><span class="e">'+ic('mic')+'</span><span><b>Say it</b><small>“Tsukiji market for breakfast”</small></span></button>'+
      '<button class="way" id="iManual"><span class="e">'+ic('pen')+'</span><span><b>Add one myself</b><small>Fill in the details</small></span></button>'+
    '</div>');
  $('iPaste').onclick=openIdeaPaste;
  $('iShot').onclick=function(){ $('shotInput').click(); };
  $('iSay').onclick=function(){ openRecorder(function(b64){ runIdeaAI({fileBase64:b64,mimeType:'audio/wav'},'Listening for places…'); },
    'Name the places and anything useful, like “Tsukiji Outer Market for breakfast in Tokyo”. Tap Done when finished.'); };
  $('iManual').onclick=function(){ openIdea(null); };
}
function openIdeaPaste(){
  openSheet('<div class="head"><h3>Paste a caption or link</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<textarea class="input" id="ipText" style="min-height:150px" placeholder="Paste the caption text from Instagram or TikTok, a blog list, or a Google Maps link"></textarea>'+
    '<p class="muted">For Instagram and TikTok, copy the caption text itself. A link on its own usually can\'t be read.</p>'+
    (navigator.clipboard&&navigator.clipboard.readText?'<button class="btn soft" id="ipClip" style="margin-bottom:10px">Paste from clipboard</button>':'')+
    '<button class="btn mango" id="ipGo">Find places</button>');
  setTimeout(function(){ if($('ipText')) $('ipText').focus(); },300);
  if($('ipClip')) $('ipClip').onclick=function(){ navigator.clipboard.readText().then(function(t){ $('ipText').value=t; }).catch(function(){ toast('Long-press the box and choose Paste instead.'); }); };
  $('ipGo').onclick=function(){ var t=$('ipText').value.trim(); if(!t) return toast('Paste something first'); runIdeaAI({text:t},'Finding places…'); };
}
/* screenshots: shrink like receipts */
document.addEventListener('DOMContentLoaded',function(){
  var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.id='shotInput'; inp.className='hidden';
  document.body.appendChild(inp);
  inp.onchange=function(){
    var file=this.files[0]; this.value=''; if(!file) return;
    var url=URL.createObjectURL(file), img=new Image();
    img.onload=function(){
      var max=1400, s=Math.min(1,max/Math.max(img.width,img.height)), c=document.createElement('canvas');
      c.width=Math.round(img.width*s); c.height=Math.round(img.height*s); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      var data=c.toDataURL('image/jpeg',0.8); URL.revokeObjectURL(url);
      runIdeaAI({fileBase64:data.split(',')[1],mimeType:'image/jpeg'},'Reading your screenshot…',data);
    };
    img.onerror=function(){ toast('That image couldn\'t be opened. Try another.'); };
    img.src=url;
  };
});
function runIdeaAI(input,msg,preview){
  var token=Math.random(); S.busyToken=token;
  openSheet('<div class="thinking">'+(preview?'<img src="'+preview+'" alt="Your screenshot">':'')+'<div class="dots"><i></i><i></i><i></i></div>'+
    '<h3 style="margin:0 0 6px">'+esc(msg)+'</h3><p class="muted">Usually takes 3 to 10 seconds.</p><div style="margin-top:18px"><button class="btn soft" data-close>Cancel</button></div></div>');
  input.me=S.me;
  write(function(p){ return call('parseIdeas',S.tripId,input,p); }).then(function(r){
    if(S.busyToken!==token) return;
    var cards=Array.isArray(r)?r:(r.cards||[]), seen=r&&r.seen;
    if(!cards.length){
      openSheet('<div class="head"><h3>No places found</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
        '<p style="margin-top:0">The AI couldn\'t find specific places in that. If you pasted only an Instagram or TikTok link, copy the caption text instead. For screenshots, make sure the place names are visible and not too small.</p>'+
        (seen?'<p class="muted">What the AI could read: “'+esc(seen)+'”</p>':'')+
        '<div class="two"><button class="btn soft" id="nfPaste">Paste again</button><button class="btn" id="nfManual">Add one myself</button></div>');
      $('nfPaste').onclick=openIdeaPaste; $('nfManual').onclick=function(){ openIdea(null); };
      return;
    }
    openPicker(cards);
  }).catch(function(e){
    if(S.busyToken!==token) return; if(e.cancelled) return closeSheet();
    openSheet('<div class="head"><h3>Couldn\'t read that</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
      '<div class="err" style="margin-top:0">'+esc(e.message)+'</div><div class="two" style="margin-top:16px"><button class="btn soft" id="eAgain">Try again</button><button class="btn" id="eManual">Add one myself</button></div>');
    $('eAgain').onclick=function(){ runIdeaAI(input,msg,preview); };
    $('eManual').onclick=function(){ openIdea(null); };
  });
}
/* Pick which of the found places to add */
function openPicker(cards){
  cards.forEach(function(c){ c.pick=true; });
  var cities=tripCities();
  function draw(){
    var n=cards.filter(function(c){ return c.pick; }).length;
    openSheet('<div class="head"><h3>Found '+cards.length+' place'+(cards.length===1?'':'s')+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
      '<p class="muted" style="margin-top:-6px">Untick any you don\'t want. Tap Edit to fix a name or city.</p>'+
      '<datalist id="cityList">'+cities.map(function(c){ return '<option value="'+esc(c)+'">'; }).join('')+'</datalist>'+
      '<div class="picks">'+cards.map(function(c,k){
        var cat=IDEA_CATS[c.category]||IDEA_CATS.other;
        return '<div class="pick" data-k="'+k+'"><span class="check" role="checkbox" tabindex="0" aria-checked="'+c.pick+'">'+(c.pick?'✓':'')+'</span>'+
          '<span class="tile" style="background:'+cat.c+'">'+cat.e+'</span><span class="mid"><span class="t">'+esc(c.name)+'</span>'+
          '<span class="s">'+esc([c.neighbourhood,c.city].filter(Boolean).join(', ')||'No city yet')+', '+esc((TOD[c.timeOfDay]||'Any time').toLowerCase())+'</span>'+
          (c.sameAs?'<span class="dup">Already in ideas as '+esc(c.sameAsName)+'. Your vote will be added.</span>':'')+
          (!c.city?'<span class="dup">Add a city so it shows up in the right place.</span>':'')+
          '<span class="pedit hidden"><input class="input" data-f="name" value="'+esc(c.name)+'" aria-label="Name">'+cityField('pc'+k,c.city,cities,'City').replace('id="pc'+k+'"','id="pc'+k+'" data-f="city" aria-label="City"')+''+
          '<input class="input" data-f="neighbourhood" value="'+esc(c.neighbourhood)+'" placeholder="Neighbourhood" aria-label="Neighbourhood"></span></span>'+
          '<button class="btn sm soft pe">Edit</button></div>';
      }).join('')+'</div>'+
      '<div class="actions"><button class="btn mango" id="pkGo"'+(n?'':' disabled')+'>Add '+n+' place'+(n===1?'':'s')+'</button></div>');
    Array.prototype.forEach.call(document.querySelectorAll('.pick'),function(el){
      var c=cards[+el.dataset.k];
      el.querySelector('.check').onclick=function(){ c.pick=!c.pick; draw(); };
      el.querySelector('.pe').onclick=function(){ el.querySelector('.pedit').classList.toggle('hidden'); };
      Array.prototype.forEach.call(el.querySelectorAll('.pedit input'),function(inp){ inp.oninput=function(){ c[inp.dataset.f]=inp.value; c.sameAs=''; }; });
    });
    bindCityFields($('sheet'));
    $('pkGo').onclick=function(){
      var chosen=cards.filter(function(c){ return c.pick; }); if(!chosen.length) return;
      // show them straight away; the server confirms in the background
      closeSheet(); showPending(chosen); toast('Adding '+chosen.length+' place'+(chosen.length===1?'':'s')+'…',2000);
      write(function(p){ return call('addIdeas',S.tripId,chosen,S.me,p); }).then(function(r){
        mergeData(r.data); if(S.tab==='ideas') render();
        var msg=(r.added.length?'Added '+r.added.length:'')+(r.added.length&&r.merged.length?'. ':'')+
          (r.merged.length?'Your vote was added to '+(r.merged.length===1?r.merged[0]:r.merged.length+' existing places'):'');
        toastAction(msg||'Nothing new to add','Undo',function(){
          write(function(p){ return call('undoIdeas',S.tripId,r.batch,S.me,p); }).then(function(d){ mergeData(d); render(); toast('Undone'); }).catch(function(e){ if(!e.cancelled) toast(e.message,5000); });
        });
      }).catch(function(e){ clearPending(); if(!e.cancelled) toast('Couldn\'t add: '+e.message,6000); });
    };
  }
  draw();
}

/* ---------- one idea: view, edit, vote, notes, maps, delete ---------- */
function openIdea(id){
  var x=id?(S.data.ideas||[]).filter(function(i){ return i.ideaId===id; })[0]:null;
  if(id&&!x) return;
  var f={ name:x?x.name:'', city:x?x.city:(S.newIdeaCity||(S.ideaF.city!=='all'?S.ideaF.city:(tripCities()[0]||''))), neighbourhood:x?x.neighbourhood:'',
    category:x?x.category:'food', timeOfDay:x?x.timeOfDay:'any', rainy:x?x.rainy:false, removeNotes:[] };
  var cities=tripCities();
  var notes=x?x.notes.map(function(n,k){ n._k=k; return n; }).filter(function(n){ return n.text||n.link; }):[];
  openSheet('<div class="head"><h3>'+(x?esc(x.name):'Add a place')+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    (x?'<div class="ivotes"><button class="vote big" id="dVote" aria-pressed="'+(x.voters.indexOf(S.me)>=0)+'"><span class="heart" aria-hidden="true">'+ic('heart')+'</span><b>'+x.voters.length+'</b></button>'+
      '<span class="muted">'+(x.voters.length?esc(x.voters.join(', '))+' voted':'No votes yet')+(x.addedBy?'. Added by '+esc(x.addedBy):'')+'</span></div>':'')+
    '<datalist id="cityList">'+cities.map(function(c){ return '<option value="'+esc(c)+'">'; }).join('')+'</datalist>'+
    '<div class="field"><label for="dName">Place</label><input class="input" id="dName" value="'+esc(f.name)+'" placeholder="e.g. Tsukiji Outer Market" autocomplete="off"></div>'+
    '<div class="two"><div class="field"><label for="dCity">City</label>'+cityField('dCity',f.city,cities)+'</div>'+
    '<div class="field"><label for="dArea">Neighbourhood</label><input class="input" id="dArea" value="'+esc(f.neighbourhood)+'" autocomplete="off"></div></div>'+
    '<div class="field"><span class="lab">Category</span><div class="pick" id="dCat"></div></div>'+
    '<div class="field"><span class="lab">Best time</span><div class="pick" id="dTod"></div></div>'+
    '<div class="field"><button class="opt" id="dRain" aria-pressed="'+f.rainy+'"><span class="em">'+ic('rain')+'</span>Rainy-day friendly</button></div>'+
    (notes.length?'<div class="field"><span class="lab">Notes and sources</span>'+notes.map(function(n){
      var h=safeHref(n.link);
      return '<div class="note" data-k="'+n._k+'"><span>'+(n.text?esc(n.text):'')+(h?' <a href="'+esc(h)+'" target="_blank" rel="noopener noreferrer">'+esc(linkLabel(h))+' ↗</a>':'')+
        (n.by?'<small> '+esc(n.by)+'</small>':'')+'</span><button class="ix" aria-label="Remove note">✕</button></div>'; }).join('')+'</div>':'')+
    '<div class="field"><label for="dNote">'+(x?'Add a note':'Note')+'</label><input class="input" id="dNote" placeholder="e.g. Cash only, order the truffle ramen" autocomplete="off"></div>'+
    '<div class="field"><label for="dLink">Link (optional)</label><input class="input" id="dLink" inputmode="url" placeholder="https://…" autocomplete="off"></div>'+
    (x?'<div class="field"><button class="btn soft" id="dPlan">'+(x.dayDate?'Planned for '+esc(fmtDay(x.dayDate,{weekday:'short',day:'numeric',month:'short'}))+(x.time?', '+esc(niceTime(x.time)):'')+'. Change':'Add to a day in the plan')+'</button></div>'+
      '<div class="field" style="margin-top:8px"><a class="btn soft" id="dMaps" target="_blank" rel="noopener noreferrer" href="'+esc(mapsUrl(x.name,x.neighbourhood,x.city))+'">Open in Google Maps</a></div>':'')+
    '<div id="dErr"></div><div class="actions">'+(x?'<button class="btn danger" id="dDel" style="width:auto;padding:0 18px">Delete</button>':'')+'<button class="btn mango" id="dSave">'+(x?'Save':'Add place')+'</button></div>');
  function drawPick(){
    $('dCat').innerHTML=Object.keys(IDEA_CATS).map(function(k){ return '<button class="opt" data-k="'+k+'" aria-pressed="'+(f.category===k)+'"><span class="em" style="background:'+IDEA_CATS[k].c+'">'+IDEA_CATS[k].e+'</span>'+IDEA_CATS[k].l+'</button>'; }).join('');
    $('dTod').innerHTML=Object.keys(TOD).map(function(k){ return '<button class="opt notile" data-k="'+k+'" aria-pressed="'+(f.timeOfDay===k)+'">'+TOD[k]+'</button>'; }).join('');
    Array.prototype.forEach.call($('dCat').children,function(b){ b.onclick=function(){ f.category=b.dataset.k; drawPick(); }; });
    Array.prototype.forEach.call($('dTod').children,function(b){ b.onclick=function(){ f.timeOfDay=b.dataset.k; drawPick(); }; });
  }
  drawPick(); bindCityFields($('sheet'));
  $('dRain').onclick=function(){ f.rainy=!f.rainy; this.setAttribute('aria-pressed',String(f.rainy)); };
  Array.prototype.forEach.call(document.querySelectorAll('.note .ix'),function(b){ b.onclick=function(){ var el=b.parentNode; f.removeNotes.push(+el.dataset.k); el.remove(); }; });
  if(x) $('dVote').onclick=function(){ closeSheet(); toggleVote(x.ideaId); };
  if(x) $('dDel').onclick=function(){ closeSheet(); removeIdea(x.ideaId); };
  if(x) $('dPlan').onclick=function(){ if(!tripDays().length){ toast('Add your stays in Itinerary first',4000); return; } openStop(x.ideaId); };
  if(!x) setTimeout(function(){ $('dName').focus(); },300);
  $('dSave').onclick=function(){
    var body={ ideaId:x?x.ideaId:'', name:$('dName').value, city:$('dCity').value, neighbourhood:$('dArea').value, category:f.category,
      timeOfDay:f.timeOfDay, rainy:f.rainy, newNote:$('dNote').value, newLink:$('dLink').value, removeNotes:f.removeNotes };
    if($('dLink').value&&!safeHref($('dLink').value.trim())){ $('dErr').innerHTML='<div class="err">Links must start with https://</div>'; return; }
    if(!body.name.trim()||!body.city.trim()){ $('dErr').innerHTML='<div class="err">Enter the place and the city.</div>'; return; }
    closeSheet();
    if(x){ Object.assign(x,{ name:body.name.trim(), city:body.city.trim(), neighbourhood:body.neighbourhood.trim(), category:body.category, timeOfDay:body.timeOfDay, rainy:body.rainy, _saving:true }); }
    else showPending([body]);
    S.tab='ideas'; render();
    write(function(p){ return call('saveIdea',S.tripId,body,S.me,p); }).then(function(r){
      mergeData(r.data); render();
      if(r.merged) toastAction('Already in ideas. Your vote was added to '+r.merged,'Undo',function(){
        write(function(p){ return call('undoIdeas',S.tripId,r.batch,S.me,p); }).then(function(d){ mergeData(d); render(); }).catch(noop); });
      else toast(x?'Saved':'Added');
    }).catch(function(e){ clearPending(); loadTrip(); if(!e.cancelled) toast('Couldn\'t save: '+e.message,6000); });
  };
}
function removeIdea(id){
  var i=-1; S.data.ideas.forEach(function(e,k){ if(e.ideaId===id) i=k; }); if(i<0) return;
  var x=S.data.ideas[i], undone=false;
  S.data.ideas.splice(i,1); render();
  var job=write(function(p){ return call('deleteIdea',S.tripId,id,p); });
  job.then(function(d){ if(!undone){ mergeData(d); render(); } }).catch(function(e){ if(undone) return; S.data.ideas.splice(i,0,x); render(); if(!e.cancelled) toast(e.message,5000); });
  toastAction('Deleted "'+x.name+'"','Undo',function(){
    undone=true; S.data.ideas.splice(i,0,x); render();
    job.then(function(){ return write(function(p){ return call('restoreIdea',S.tripId,id,p); }); },function(){ return null; })
      .then(function(d){ if(d){ mergeData(d); render(); } }).catch(function(e){ if(!e.cancelled) toast(e.message,5000); });
  });
}

/* Cards shown while the server is still saving them */
function showPending(list){
  list.forEach(function(c){
    var hit=(S.data.ideas||[]).filter(function(i){ return (c.sameAs&&i.ideaId===c.sameAs); })[0];
    if(hit){ if(hit.voters.indexOf(S.me)<0) hit.voters.push(S.me); hit._saving=true; return; }
    S.data.ideas.push({ ideaId:'tmp'+Math.random().toString(36).slice(2), name:c.name, city:c.city||'', neighbourhood:c.neighbourhood||'', category:c.category||'other',
      timeOfDay:c.timeOfDay||'any', rainy:!!c.rainy, notes:[], addedBy:S.me, voters:S.me?[S.me]:[], createdAt:Date.now(), dayDate:'', _saving:true });
  });
  S.tab='ideas'; render();
}
function clearPending(){
  S.data.ideas=(S.data.ideas||[]).filter(function(i){ return !/^tmp/.test(i.ideaId); });
  S.data.ideas.forEach(function(i){ delete i._saving; });
  if(S.tab==='ideas') render();
}
function ideaMenu(id){
  var x=(S.data.ideas||[]).filter(function(i){ return i.ideaId===id; })[0]; if(!x) return;
  var c=IDEA_CATS[x.category]||IDEA_CATS.other;
  openItemMenu({ tile:'<span class="tile" style="background:'+c.c+'">'+c.e+'</span>', title:x.name, sub:[x.neighbourhood,x.city].filter(Boolean).join(', '),
    edit:function(){ ensureUnlocked().then(function(){ openIdea(id); }).catch(noop); },
    del:function(){ ensureUnlocked().then(function(){ removeIdea(id); }).catch(noop); } });
}

/* An idea whose city matches none of the stays can't be planned: say so on the card. */
function noStay(city){ var st=S.data.stays||[]; return st.length&&!st.some(function(s){ return normCityC(s.city)===normCityC(city)&&normCityC(city); }); }
