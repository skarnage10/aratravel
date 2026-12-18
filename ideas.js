/* Split-it: Ideas — the group's wishlist of places, with voting */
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

/* ---------- Ideas: the group's shortlist ---------- */
var VIBES=[['all','All'],['dine','Food & drink'],['wander','Things to do'],['must','Top voted']];
var DINE={food:1,cafe:1,nightlife:1};
/* Top voted: voted for by more than half the group */
function isMust(i){ return i.voters.length*2>S.data.trip.members.length; }
function vibeMatch(i,v){ return v==='dine'?!!DINE[i.category]:v==='wander'?!DINE[i.category]:v==='must'?isMust(i):true; }
function setIdeaFilter(v){ S.ideaF={v:VIBES.some(function(x){ return x[0]===v; })?v:'all'}; }
function collectedBy(ideas){
  var n={}, order=[]; ideas.forEach(function(i){ var a=i.addedBy; if(!a) return; if(!n[a]){ n[a]=0; order.push(a); } n[a]++; });
  order.sort(function(a,b){ return n[b]-n[a]; });
  if(!order.length) return '';
  if(order.length<=3) return order.length===1?order[0]:order.slice(0,-1).join(', ')+' & '+order[order.length-1];
  return order.slice(0,2).join(', ')+' and '+(order.length-2)+' others';
}
function renderIdeas(){
  var d=S.data, ideas=d.ideas||[], F=S.ideaF, t=d.trip;
  var by=collectedBy(ideas);
  var cover='<header class="cover"><h1>'+esc(t.name)+'</h1><p>'+(ideas.length?ideas.length+' idea'+(ideas.length===1?'':'s')+(by?' from '+esc(by):''):'Drop links, Reels, spots and notes here.')+'</p></header>';
  if(!ideas.length){
    $('body').innerHTML=cover+'<div class="empty"><b>No ideas yet</b>Paste a TikTok link or a caption, or add screenshots. Split-it turns them into ideas the group can vote on.'+
      '<div style="margin-top:18px"><button class="btn mango" id="eAdd">Add the first ideas</button></div></div>';
    $('eAdd').onclick=function(){ ensureUnlocked().then(openAddIdea).catch(noop); };
    return;
  }
  var cities=tripCities();
  if(!VIBES.some(function(x){ return x[0]===F.v; })) F.v='all';
  var filters='<nav class="vibes" aria-label="Show">'+VIBES.map(function(x){
    return '<button class="vibe" data-v="'+x[0]+'" aria-pressed="'+(F.v===x[0])+'">'+x[1]+'</button>'; }).join('')+'</nav>';
  var shown=ideas.filter(function(i){ return vibeMatch(i,F.v); })
    .sort(function(a,b){ return b.voters.length-a.voters.length||b.createdAt-a.createdAt; });
  var groups={}, order=[];
  shown.forEach(function(i){ var c=i.city||'No city'; if(!groups[c]){ groups[c]=[]; order.push(c); } groups[c].push(i); });
  order.sort(function(a,b){ var x=cities.indexOf(a), y=cities.indexOf(b); return (x<0?99:x)-(y<0?99:y); });
  var empty={dine:'No places to eat or drink yet.',wander:'No things to do yet.',must:'No idea has votes from most of the group yet.'}[F.v]||'Nothing here yet.';
  $('body').innerHTML=cover+filters+swipeHint()+
    (shown.length?order.map(function(c){ var folded=isFolded(c), many=order.length>1||cities.length>1;
      return (many?'<button class="cityh" data-city="'+esc(c)+'" aria-expanded="'+!folded+'"><span>'+esc(c)+'</span><small>'+groups[c].length+'</small><span class="chev" aria-hidden="true">'+(folded?'▸':'▾')+'</span></button>':'')+
        (many&&folded?'':'<div class="ideas">'+groups[c].map(ideaCard).join('')+'</div>'); }).join('')
      :'<div class="empty" style="padding:28px 10px">'+empty+'</div>');
  if(S.scrollCity){ var h=Array.prototype.filter.call(document.querySelectorAll('.cityh'),function(e){ return sameCityC(e.dataset.city,S.scrollCity); })[0]; S.scrollCity=null; if(h) setTimeout(function(){ h.scrollIntoView({block:'start'}); },50); }
  Array.prototype.forEach.call(document.querySelectorAll('#body .cityh'),function(b){ b.onclick=function(){ toggleFold(b.dataset.city); renderIdeas(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('#body .vibe'),function(b){ b.onclick=function(){
    setIdeaFilter(b.getAttribute('aria-pressed')==='true'?'all':b.dataset.v); renderIdeas(); }; });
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
/* Initials of who voted for it, in small overlapping circles */
function starFaces(voters,max){
  max=max||3;
  return voters.slice(0,max).map(function(v){ return '<span class="sf" title="'+esc(v)+'">'+esc(initials(v))+'</span>'; }).join('')+(voters.length>max?'<span class="sf more">+'+(voters.length-max)+'</span>':'');
}
function ideaCard(i){
  var c=IDEA_CATS[i.category]||IDEA_CATS.other, mine=i.voters.indexOf(S.me)>=0;
  var where=[i.neighbourhood,i.city].filter(Boolean).join(', ');
  return '<div class="swipe card" data-id="'+esc(i.ideaId)+'"><div class="sw-bg" aria-hidden="true"><span class="sw-edit">✎ Edit</span><span class="sw-del">Delete</span></div>'+
    '<div class="idea sw-fg'+(i._saving?' saving':'')+'" data-id="'+esc(i.ideaId)+'">'+
    '<button class="ibody"><span class="tile">'+c.e+'</span><span class="mid">'+
      '<span class="t">'+esc(i.name)+'</span><span class="s">'+esc(where||'Add a city')+'</span>'+
      (i.vibe?'<span class="vb">'+esc(i.vibe)+'</span>':'')+
      '<span class="tags">'+(i._saving?'<span class="tag wait">Saving…</span>':'')+(isMust(i)?'<span class="tag must">Top voted</span>':'')+(noStay(i.city)?'<span class="tag wait">No stay in '+esc(i.city||'any city')+'</span>':'')+
        (i.timeOfDay&&i.timeOfDay!=='any'?'<span class="tag">'+esc(TOD[i.timeOfDay])+'</span>':'')+(i.rainy?'<span class="tag">'+ic('rain','inl')+' Rainy-day</span>':'')+
        (i.dayDate?'<span class="tag on">'+esc(fmtDay(i.dayDate,{weekday:'short',day:'numeric',month:'short'}))+(i.time?' '+esc(niceTime(i.time)):'')+'</span>':'')+'</span></span></button>'+
    '<button class="vote" aria-pressed="'+mine+'" aria-label="'+(mine?'Remove your vote for ':'Vote for ')+esc(i.name)+(i.voters.length?', voted for by '+esc(i.voters.join(', ')):'')+'">'+
      '<span class="upc" aria-hidden="true"><span class="up">'+ic('up')+'</span><b>'+i.voters.length+'</b></span><span class="faces" aria-hidden="true">'+starFaces(i.voters)+'</span></button></div></div>';
}
/* Starring updates the screen at once, then tells the server. */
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
      '<button class="way primary" id="iPaste"><span class="e">'+ic('paste')+'</span><span><b>Paste a link or caption</b><small>TikTok links, captions, blogs, Maps</small></span></button>'+
      '<button class="way" id="iShot"><span class="e">'+ic('image')+'</span><span><b>Screenshots</b><small>One or several, like a carousel</small></span></button>'+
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
  openSheet('<div class="head"><h3>Paste a link or caption</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<textarea class="input" id="ipText" style="min-height:150px" placeholder="A TikTok link, an Instagram caption, a blog list or a Google Maps link"></textarea>'+
    '<p class="muted">TikTok links are read for you. Instagram links can\'t be read, so copy the caption text or <button class="linkish" id="ipShots">add screenshots</button> instead.</p>'+
    (navigator.clipboard&&navigator.clipboard.readText?'<button class="btn soft" id="ipClip" style="margin-bottom:10px">Paste from clipboard</button>':'')+
    '<button class="btn mango" id="ipGo">Find places</button>');
  setTimeout(function(){ if($('ipText')) $('ipText').focus(); },300);
  $('ipShots').onclick=function(){ $('shotInput').click(); };
  if($('ipClip')) $('ipClip').onclick=function(){ navigator.clipboard.readText().then(function(t){ $('ipText').value=t; }).catch(function(){ toast('Long-press the box and choose Paste instead.'); }); };
  $('ipGo').onclick=function(){ var t=$('ipText').value.trim(); if(!t) return toast('Paste something first'); runIdeaAI({text:t},'Finding places…'); };
}
/* screenshots: pick one or several (up to 6), shrink each, read them together */
function shrinkImage(file,max){
  return new Promise(function(ok,fail){
    var url=URL.createObjectURL(file), img=new Image();
    img.onload=function(){
      var s=Math.min(1,max/Math.max(img.width,img.height)), c=document.createElement('canvas');
      c.width=Math.round(img.width*s); c.height=Math.round(img.height*s); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg',0.78));
    };
    img.onerror=function(){ URL.revokeObjectURL(url); fail(new Error('bad image')); };
    img.src=url;
  });
}
document.addEventListener('DOMContentLoaded',function(){
  var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.multiple=true; inp.id='shotInput'; inp.className='hidden';
  document.body.appendChild(inp);
  inp.onchange=function(){
    var list=Array.prototype.slice.call(this.files||[]); this.value=''; if(!list.length) return;
    if(list.length>6){ toast('Using the first 6 screenshots',3000); list=list.slice(0,6); }
    Promise.all(list.map(function(f){ return shrinkImage(f,list.length>1?1200:1400).catch(function(){ return null; }); })).then(function(urls){
      urls=urls.filter(Boolean);
      if(!urls.length){ toast('Those images couldn\'t be opened. Try others.'); return; }
      runIdeaAI({files:urls.map(function(u){ return {fileBase64:undefined,data:u.split(',')[1],mimeType:'image/jpeg'}; })},
        urls.length>1?'Reading your '+urls.length+' screenshots…':'Reading your screenshot…',urls[0],urls.length);
    });
  };
});
function runIdeaAI(input,msg,preview,count){
  var token=Math.random(); S.busyToken=token;
  openSheet('<div class="thinking">'+(preview?'<div class="shots"><img src="'+preview+'" alt="Your screenshot">'+(count>1?'<span>+'+(count-1)+'</span>':'')+'</div>':'')+'<div class="dots"><i></i><i></i><i></i></div>'+
    '<h3 style="margin:0 0 6px">'+esc(msg)+'</h3><p class="muted">Usually takes 3 to 10 seconds.</p><div style="margin-top:18px"><button class="btn soft" data-close>Cancel</button></div></div>');
  input.me=S.me;
  write(function(p){ return call('parseIdeas',S.tripId,input,p); }).then(function(r){
    if(S.busyToken!==token) return;
    var cards=Array.isArray(r)?r:(r.cards||[]), seen=r&&r.seen;
    if(!cards.length){
      openSheet('<div class="head"><h3>No places found</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
        '<p style="margin-top:0">Split-it couldn\'t find specific places in that. Instagram links can\'t be read, so copy the caption text or add screenshots. For screenshots, make sure the place names are visible and not too small.</p>'+
        (seen?'<p class="muted">What the AI could read: “'+esc(seen)+'”</p>':'')+
        '<div class="two"><button class="btn soft" id="nfPaste">Paste again</button><button class="btn" id="nfManual">Add one myself</button></div>');
      $('nfPaste').onclick=openIdeaPaste; $('nfManual').onclick=function(){ openIdea(null); };
      return;
    }
    openPicker(cards);
    if(r.tiktok) toast('Read the TikTok caption',2500);
  }).catch(function(e){
    if(S.busyToken!==token) return; if(e.cancelled) return closeSheet();
    openSheet('<div class="head"><h3>Couldn\'t read that</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
      '<div class="err" style="margin-top:0">'+esc(e.message)+'</div><div class="two" style="margin-top:16px"><button class="btn soft" id="eAgain">Try again</button><button class="btn" id="eManual">Add one myself</button></div>');
    $('eAgain').onclick=function(){ runIdeaAI(input,msg,preview,count); };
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
          (c.vibe?'<span class="vb">'+esc(c.vibe)+'</span>':'')+
          (c.sameAs?'<span class="dup">Already an idea as '+esc(c.sameAsName)+'. Your vote will be added.</span>':'')+
          (!c.city?'<span class="dup">Add a city so it shows up in the right place.</span>':'')+
          '<span class="pedit hidden"><input class="input" data-f="name" value="'+esc(c.name)+'" aria-label="Name">'+cityField('pc'+k,c.city,cities,'City').replace('id="pc'+k+'"','id="pc'+k+'" data-f="city" aria-label="City"')+''+
          '<input class="input" data-f="neighbourhood" value="'+esc(c.neighbourhood)+'" placeholder="Neighbourhood" aria-label="Neighbourhood"></span></span>'+
          '<button class="btn sm soft pe">Edit</button></div>';
      }).join('')+'</div>'+
      '<div class="actions"><button class="btn mango" id="pkGo"'+(n?'':' disabled')+'>Add '+n+' idea'+(n===1?'':'s')+'</button></div>');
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
      closeSheet(); showPending(chosen); toast('Adding '+chosen.length+' idea'+(chosen.length===1?'':'s')+'…',2000);
      write(function(p){ return call('addIdeas',S.tripId,chosen,S.me,p); }).then(function(r){
        mergeData(r.data); if(S.tab==='ideas') render(); if(r.added.length) locateSoon();
        var msg=(r.added.length?'Added '+r.added.length:'')+(r.added.length&&r.merged.length?'. ':'')+
          (r.merged.length?'Your vote was added to '+(r.merged.length===1?r.merged[0]:r.merged.length+' existing ideas'):'');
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
  var f={ name:x?x.name:'', city:x?x.city:(S.newIdeaCity||tripCities()[0]||''), neighbourhood:x?x.neighbourhood:'',
    category:x?x.category:'food', timeOfDay:x?x.timeOfDay:'any', rainy:x?x.rainy:false, vibe:x?(x.vibe||''):'', mins:x?(x.mins||0):0, removeNotes:[] };
  var cities=tripCities();
  var notes=x?x.notes.map(function(n,k){ n._k=k; return n; }).filter(function(n){ return n.text||n.link; }):[];
  openSheet('<div class="head"><h3>'+(x?esc(x.name):'Add an idea')+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    (x?'<div class="ivotes"><button class="vote big" id="dVote" aria-pressed="'+(x.voters.indexOf(S.me)>=0)+'"><span class="up" aria-hidden="true">'+ic('up')+'</span>'+(x.voters.indexOf(S.me)>=0?'Upvoted':'Upvote')+' <b>'+x.voters.length+'</b></button>'+
      '<span class="muted">'+(x.voters.length?'Voted by '+esc(x.voters.join(', ')):'No votes yet')+(x.addedBy?'. Added by '+esc(x.addedBy):'')+'</span></div>':'')+
    '<datalist id="cityList">'+cities.map(function(c){ return '<option value="'+esc(c)+'">'; }).join('')+'</datalist>'+
    '<div class="field"><label for="dName">Place</label><input class="input" id="dName" value="'+esc(f.name)+'" placeholder="e.g. Tsukiji Outer Market" autocomplete="off"></div>'+
    '<div class="two"><div class="field"><label for="dCity">City</label>'+cityField('dCity',f.city,cities)+'</div>'+
    '<div class="field"><label for="dArea">Neighbourhood</label><input class="input" id="dArea" value="'+esc(f.neighbourhood)+'" autocomplete="off"></div></div>'+
    '<div class="field"><label for="dVibe">Why go</label><input class="input" id="dVibe" value="'+esc(f.vibe)+'" maxlength="120" placeholder="One line, e.g. Candlelit omakase, eight seats" autocomplete="off"></div>'+
    '<div class="field"><label for="dMins">Time needed</label><select class="input" id="dMins">'+minsOptions(f.mins,f.category)+'</select></div>'+
    '<div class="field"><span class="lab">Category</span><div class="pick" id="dCat"></div></div>'+
    '<div class="field"><span class="lab">Best time</span><div class="pick" id="dTod"></div></div>'+
    '<div class="field"><button class="opt" id="dRain" aria-pressed="'+f.rainy+'"><span class="em">'+ic('rain')+'</span>Rainy-day friendly</button></div>'+
    (notes.length?'<div class="field"><span class="lab">Notes and sources</span>'+notes.map(function(n){
      var h=safeHref(n.link);
      return '<div class="note" data-k="'+n._k+'"><span>'+(n.text?esc(n.text):'')+(h?' <a href="'+esc(h)+'" target="_blank" rel="noopener noreferrer">'+esc(linkLabel(h))+' ↗</a>':'')+
        (n.by?'<small> '+esc(n.by)+'</small>':'')+'</span><button class="ix" aria-label="Remove note">✕</button></div>'; }).join('')+'</div>':'')+
    '<div class="field"><label for="dNote">'+(x?'Add a note':'Note')+'</label><input class="input" id="dNote" placeholder="e.g. Cash only, order the truffle ramen" autocomplete="off"></div>'+
    '<div class="field"><label for="dLink">Link (optional)</label><input class="input" id="dLink" inputmode="url" placeholder="https://…" autocomplete="off"></div>'+
    (x?'<div class="field"><button class="btn soft" id="dPlan">'+(x.dayDate?'Planned for '+esc(fmtDay(x.dayDate,{weekday:'short',day:'numeric',month:'short'}))+(x.time?', '+esc(niceTime(x.time)):'')+'. Change':'Add to a day in the itinerary')+'</button></div>'+
      '<div class="field" style="margin-top:8px"><a class="btn soft" id="dMaps" target="_blank" rel="noopener noreferrer" href="'+esc(mapsUrl(x.name,x.neighbourhood,x.city))+'">Open in Google Maps</a></div>':'')+
    '<div id="dErr"></div><div class="actions">'+(x?'<button class="btn danger" id="dDel" style="width:auto;padding:0 18px">Delete</button>':'')+'<button class="btn mango" id="dSave">'+(x?'Save':'Add idea')+'</button></div>');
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
      timeOfDay:f.timeOfDay, rainy:f.rainy, vibe:$('dVibe').value.trim(), mins:+$('dMins').value||'', newNote:$('dNote').value, newLink:$('dLink').value, removeNotes:f.removeNotes };
    if($('dLink').value&&!safeHref($('dLink').value.trim())){ $('dErr').innerHTML='<div class="err">Links must start with https://</div>'; return; }
    if(!body.name.trim()||!body.city.trim()){ $('dErr').innerHTML='<div class="err">Enter the place and the city.</div>'; return; }
    closeSheet();
    if(x){ Object.assign(x,{ name:body.name.trim(), city:body.city.trim(), neighbourhood:body.neighbourhood.trim(), category:body.category, timeOfDay:body.timeOfDay, rainy:body.rainy, vibe:body.vibe, mins:body.mins||x.mins, _saving:true }); }
    else showPending([body]);
    S.tab='ideas'; render();
    write(function(p){ return call('saveIdea',S.tripId,body,S.me,p); }).then(function(r){
      mergeData(r.data); render();
      if(r.merged) toastAction('Already an idea. Your vote was added to '+r.merged,'Undo',function(){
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
      timeOfDay:c.timeOfDay||'any', rainy:!!c.rainy, vibe:c.vibe||'', notes:[], addedBy:S.me, voters:S.me?[S.me]:[], createdAt:Date.now(), dayDate:'', _saving:true });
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

/* ---------- sharing into Split-it ----------
   Android's Share menu and the iPhone Shortcut open Split-it with ?url=… (and/or ?text=, ?title=).
   The shared link is kept for this visit, the right trip opens, and Split-it reads it straight away. */
function captureShare(){
  var p=new URLSearchParams(location.search), parts=[p.get('title'),p.get('text'),p.get('url')].filter(function(x){ return x&&x.trim(); });
  if(!parts.length) return false;
  var uniq=[]; parts.forEach(function(x){ if(!uniq.some(function(u){ return u.indexOf(x)>=0||x.indexOf(u)>=0; })) uniq.push(x.trim()); });
  try{ sessionStorage.setItem('ara_share',uniq.join('\n').slice(0,4000)); }catch(e){}
  var trip=p.get('trip'); history.replaceState(null,'',location.pathname+(trip?'?trip='+encodeURIComponent(trip):''));
  return true;
}
function pendingShare(){ try{ return sessionStorage.getItem('ara_share')||''; }catch(e){ return ''; } }
function consumeShare(){
  var t=pendingShare(); if(!t||!S.data||!S.me) return;
  try{ sessionStorage.removeItem('ara_share'); }catch(e){}
  S.tab='ideas'; setTimeout(function(){ render(); ensureUnlocked().then(function(){ runIdeaAI({text:t},'Finding places…'); }).catch(noop); },50);
}
/* Shared without a trip link: go to the only trip, or ask which one */
function routeShare(){
  var recent=JSON.parse(store('splitit_recent')||'[]');
  if(recent.length===1){ location.replace(location.pathname+'?trip='+encodeURIComponent(recent[0].id)); return; }
  if(!recent.length){ renderHome(); toast('Open or start a trip first, then share again.',5000); try{ sessionStorage.removeItem('ara_share'); }catch(e){} return; }
  $('bottombar').classList.add('hidden');
  $('app').innerHTML='<div class="topbar"><div class="wordmark">'+WORDMARK+'</div></div><h1 class="hero-h" style="font-size:36px">Add to which trip?</h1>'+
    '<p class="hero-p">'+esc(pendingShare().slice(0,90))+'</p>'+
    recent.map(function(r){ return '<button class="tripcard" data-id="'+esc(r.id)+'"><span class="code">'+esc(tripCode(r.name))+'</span><span><b>'+esc(r.name)+'</b><small>Add here</small></span></button>'; }).join('')+
    '<div style="margin-top:14px"><button class="btn soft" id="shCancel">Cancel</button></div>';
  Array.prototype.forEach.call(document.querySelectorAll('.tripcard'),function(b){ b.onclick=function(){ location.href=location.pathname+'?trip='+encodeURIComponent(b.dataset.id); }; });
  $('shCancel').onclick=function(){ try{ sessionStorage.removeItem('ara_share'); }catch(e){} renderHome(); };
}

/* Cities can be folded away to get to the next one quickly (remembered on this phone) */
function folds(){ try{ return JSON.parse(store('splitit_fold_'+S.tripId)||'[]'); }catch(e){ return []; } }
function isFolded(c){ return folds().indexOf(normCityC(c))>=0; }
function toggleFold(c){ var f=folds(), k=normCityC(c), i=f.indexOf(k); if(i>=0) f.splice(i,1); else f.push(k); store('splitit_fold_'+S.tripId,JSON.stringify(f)); }
/* Time needed options */
function minsOptions(v,cat){
  var opts=[[30,'30 min'],[45,'45 min'],[60,'1 hour'],[90,'1.5 hours'],[120,'2 hours'],[180,'3 hours'],[240,'Half a day (4 hours)'],[360,'Most of a day (6 hours)']];
  var def={food:75,cafe:45,sightseeing:90,shopping:90,nightlife:120,activity:120,other:60}[cat]||60;
  if(v&&!opts.some(function(o){ return o[0]===v; })) opts.push([v,fmtMinsI(v)]);
  opts.sort(function(a,b){ return a[0]-b[0]; });
  return '<option value=""'+(v?'':' selected')+'>Not sure (about '+fmtMinsI(def)+')</option>'+opts.map(function(o){ return '<option value="'+o[0]+'"'+(v===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('');
}
function fmtMinsI(m){ var h=Math.floor(m/60), r=m%60; return h?(h+' h'+(r?' '+r+' min':'')):r+' min'; }
/* Find new places on the map quietly in the background, so building days is quicker later */
var locateT=null;
function locateSoon(){ clearTimeout(locateT); locateT=setTimeout(function(){ if(S.offline||!S.tripId) return; call('locateIdeas',S.tripId,pin()).then(function(d){ mergeData(d); if(S.tab==='plan') render(); }).catch(function(){}); },1500); }
