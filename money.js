/* Split-It: Expenses and Balances */
function renderActivity(){
  var d=S.data, xs=d.expenses;
  if(!xs.length){ $('body').innerHTML='<div class="empty"><b>No expenses yet</b>Tap the yellow + to add the first one. A receipt photo is quickest.</div>'; return; }
  var present={}; xs.forEach(function(x){ present[x.category]=1; });
  var chips='<div class="chips" role="toolbar" aria-label="Filter by category"><button class="chip" data-f="all" aria-pressed="'+(S.filter==='all')+'">All</button>'+
    Object.keys(CATS).filter(function(k){return present[k];}).map(function(k){ return '<button class="chip" data-f="'+k+'" aria-pressed="'+(S.filter===k)+'">'+CATS[k].e+' '+CATS[k].l+'</button>'; }).join('')+'</div>';
  var shown=xs.filter(function(x){ return S.filter==='all'||x.category===S.filter; });
  var groups={}, order=[];
  shown.forEach(function(x){ if(!groups[x.date]){groups[x.date]=[];order.push(x.date);} groups[x.date].push(x); });
  var hint=store('splitit_swiped')?'':'<p class="swipehint">Swipe left to delete, right to edit, or press and hold for options.</p>';
  var html=chips+hint+order.map(function(day){
    return '<div class="day">'+esc(dayLabel(day))+'</div><div class="rows">'+groups[day].map(rowHtml).join('')+'</div>';
  }).join('');
  $('body').innerHTML=html;
  Array.prototype.forEach.call(document.querySelectorAll('.chip'),function(c){ c.onclick=function(){ S.filter=c.dataset.f; renderActivity(); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.swipe'),bindSwipe);
}
function rowHtml(x){
  return '<div class="swipe" data-id="'+esc(x.expenseId)+'"><div class="sw-bg" aria-hidden="true"><span class="sw-edit">✎ Edit</span><span class="sw-del">Delete</span></div>'+rowInner(x)+'</div>';
}
function rowInner(x){
  var cat=CATS[x.category]||CATS.other, who=Object.keys(x.split);
  if(x.type==='payment'){
    return '<button class="row" data-id="'+esc(x.expenseId)+'"><span class="tile" style="background:'+cat.c+'">'+cat.e+'</span>'+
      '<span class="mid"><div class="t">'+esc(x.paidBy)+' paid '+esc(who[0])+'</div><div class="s">Settle-up payment</div></span>'+
      '<span class="r"><div class="amt">'+cents(x.baseCents)+'</div></span></button>';
  }
  var mine=myShare(x);
  var you=mine>0?'<div class="you pos">you lent '+cents(mine)+'</div>':mine<0?'<div class="you neg">you owe '+cents(-mine)+'</div>':'<div class="you">'+(x.split[S.me]!=null?'settled':'not involved')+'</div>';
  var sub=(x.paidBy===S.me?'You':esc(x.paidBy))+' paid '+(x.currency!==base()?money(x.amount,x.currency):cents(x.baseCents))+(x.items?', by item':'');
  return '<button class="row" data-id="'+esc(x.expenseId)+'"><span class="tile" style="background:'+cat.c+'">'+cat.e+'</span>'+
    '<span class="mid"><div class="t">'+esc(x.description)+'</div><div class="s">'+sub+'</div></span>'+
    '<span class="r">'+you+'<div class="amt">'+cents(x.baseCents)+'</div></span></button>';
}

/* ---------- swipe left = delete, swipe right = edit, press and hold = menu ---------- */
var SWIPE_AT=70, FLING=0.45; // px to commit, or a quick flick (px per ms)
function bindSwipe(el){
  var row=el.querySelector('.row'), id=el.dataset.id, sx=null, sy=0, dx=0, drag=false, moved=false, lp=null, lastX=0, lastT=0, vel=0;
  function reset(){ row.style.transition=''; row.style.transform=''; el.classList.remove('l','r','go'); }
  row.addEventListener('pointerdown',function(e){
    if(e.button>0) return; sx=e.clientX; sy=e.clientY; dx=0; drag=false; moved=false;
    clearTimeout(lp); lp=setTimeout(function(){ moved=true; sx=null; if(navigator.vibrate) navigator.vibrate(12); openRowMenu(id); },550);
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
        setTimeout(function(){ el.style.height='0px'; },120); setTimeout(function(){ removeExpense(id); },300); }
      else if(dx>SWIPE_AT||flickR){ reset(); editGuarded(id); }
      else reset();
    }
    sx=null; drag=false; lastT=0; vel=0;
  }
  row.addEventListener('pointerup',end);
  row.addEventListener('pointercancel',function(){ clearTimeout(lp); sx=null; drag=false; reset(); });
  row.addEventListener('click',function(e){ if(moved){ e.preventDefault(); moved=false; return; } editGuarded(id); });
  row.addEventListener('contextmenu',function(e){ e.preventDefault(); clearTimeout(lp); openRowMenu(id); });
}
function editGuarded(id){ ensureUnlocked().then(function(){ openExpense(id); }).catch(noop); }
var menuAt=0;
function openRowMenu(id){
  if(Date.now()-menuAt<800) return; menuAt=Date.now();
  var x=S.data.expenses.filter(function(e){ return e.expenseId===id; })[0]; if(!x) return;
  var cat=CATS[x.category]||CATS.other, pay=x.type==='payment';
  openSheet('<div class="menuhead"><span class="tile" style="background:'+cat.c+'">'+cat.e+'</span><span><b>'+esc(pay?x.paidBy+' paid '+Object.keys(x.split)[0]:x.description)+'</b><span class="muted">'+cents(x.baseCents)+', '+esc(dayLabel(x.date))+'</span></span></div>'+
    '<div class="stack">'+(pay?'':'<button class="btn" id="mEdit">Edit</button>')+'<button class="btn danger" id="mDel">Delete'+(pay?' payment':'')+'</button><button class="btn soft" data-close>Cancel</button></div>');
  if($('mEdit')) $('mEdit').onclick=function(){ editGuarded(id); };
  $('mDel').onclick=function(){ closeSheet(); removeExpense(id); };
}
/* Delete straight away, with Undo. The screen updates at once; the server catches up in the background. */
function removeExpense(id){
  var i=-1; S.data.expenses.forEach(function(e,k){ if(e.expenseId===id) i=k; }); if(i<0) return;
  var x=S.data.expenses[i], name=x.type==='payment'?'Payment':x.description, undone=false;
  S.data.expenses.splice(i,1); render();
  var job=write(function(p){ return call('deleteExpense',S.tripId,id,p); });
  job.then(function(d){ if(!undone) setData(d); })
     .catch(function(e){ if(undone) return; S.data.expenses.splice(i,0,x); render(); if(!e.cancelled) toast(e.message,5000); });
  toastAction('Deleted "'+name+'"','Undo',function(){
    undone=true; S.data.expenses.splice(i,0,x); render();
    job.then(function(){ return write(function(p){ return call('restoreExpense',S.tripId,id,p); }); },function(){ return null; })
      .then(function(d){ if(d) setData(d); toast('Restored'); })
      .catch(function(e){ if(!e.cancelled) toast(e.message,5000); loadTrip(); });
  });
}

function renderBalances(){
  var d=S.data, t=d.trip, max=1;
  t.members.forEach(function(m){ max=Math.max(max,Math.abs(d.balances[m]||0)); });
  var bal='<div class="rows">'+t.members.map(function(m){
    var v=d.balances[m]||0, w=Math.abs(v)/max*50;
    var bar=v>0?'<i style="left:50%;width:'+w+'%;background:var(--pos)"></i>':v<0?'<i style="right:50%;width:'+w+'%;background:var(--neg)"></i>':'';
    return '<div class="bal">'+av(m)+'<div class="who"><span>'+esc(m)+(m===S.me?' (you)':'')+'</span><span style="color:'+(v>0?'var(--pos)':v<0?'var(--neg)':'var(--muted)')+'">'+(v?'<button class="copyamt" data-c="'+Math.abs(v)+'" aria-label="Copy '+cents(Math.abs(v))+'">'+(v>0?'+':'−')+cents(Math.abs(v))+COPY_ICON+'</button>':cents(0))+'</span></div><div class="bar">'+bar+'</div></div>';
  }).join('')+'</div>';
  var pays=d.settlements.length?'<div class="rows">'+d.settlements.map(function(s,i){
    return '<div class="pay">'+av(s.from)+'<span class="arrow">→</span>'+av(s.to)+'<div class="mid"><button class="copyamt" data-c="'+s.cents+'" aria-label="Copy '+cents(s.cents)+'"><b>'+cents(s.cents)+'</b>'+COPY_ICON+'</button>'+esc(s.from===S.me?'You':s.from)+' pay'+(s.from===S.me?'':'s')+' '+esc(s.to===S.me?'you':s.to)+'</div><button class="btn sm soft" data-i="'+i+'">Mark paid</button></div>';
  }).join('')+'</div>':'<div class="rows"><div class="empty" style="padding:24px"><b>Everyone\'s square</b>Nothing to settle right now.</div></div>';
  var cats={}, total=0;
  d.expenses.forEach(function(x){ if(x.type!=='payment'){ cats[x.category]=(cats[x.category]||0)+x.baseCents; total+=x.baseCents; } });
  var ck=Object.keys(cats).sort(function(a,b){return cats[b]-cats[a];});
  var where=ck.length?'<h2>Where the money went</h2><div class="rows">'+ck.map(function(k){ var c=CATS[k]||CATS.other;
    return '<div class="cat"><span>'+c.e+'</span><span class="lbl">'+c.l+'</span><span class="v">'+cents(cats[k])+'</span><div class="meter"><i style="width:'+(cats[k]/total*100).toFixed(1)+'%"></i></div></div>'; }).join('')+'</div>':'';
  $('body').innerHTML='<h2 style="margin-top:4px">Settle up in '+d.settlements.length+' payment'+(d.settlements.length===1?'':'s')+'</h2>'+pays+
    (d.settlements.length?'<p class="muted" style="margin:8px 4px 0">Tap an amount to copy it for your banking app.</p>':'')+'<h2>Balances</h2>'+bal+where;
  Array.prototype.forEach.call(document.querySelectorAll('.copyamt'),function(b){ b.onclick=function(){ var v=plainAmount(+b.dataset.c); copyText(v,'Copied '+v); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.pay button[data-i]'),function(b){ b.onclick=function(){ markPaid(d.settlements[+b.dataset.i]); }; });
}
function markPaid(s){
  if(!confirm(s.from+' paid '+s.to+' '+cents(s.cents)+'?')) return;
  var ex={}; ex[s.to]=s.cents/100;
  write(function(p){ return call('saveExpense',S.tripId,{type:'payment',description:'Payment',amount:s.cents/100,currency:base(),date:today(),paidBy:s.from,splitMode:'exact',exact:ex,addedBy:S.me},p); })
    .then(function(d){ setData(d); toast('Payment recorded'); }).catch(function(e){ if(!e.cancelled) toast(e.message,5000); });
}

/* =========================================================
   ADD: choose a way
   ========================================================= */
$('fab').onclick=function(){ ensureUnlocked().then(S.tab==='ideas'?openAddIdea:S.tab==='plan'?function(){ openStayForm(null); }:openAdd).catch(noop); };
function openAdd(){
  openSheet('<div class="head"><h3>Add an expense</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<div class="ways">'+
      '<button class="way primary" id="wScan"><span class="e">📷</span><span><b>Scan a receipt</b><small>Photo of the bill</small></span></button>'+
      '<button class="way" id="wSay"><span class="e">🎙️</span><span><b>Say it</b><small>“Taxi 450 baht, I paid”</small></span></button>'+
      '<button class="way" id="wType"><span class="e">💬</span><span><b>Type it</b><small>One line, any language</small></span></button>'+
      '<button class="way" id="wManual"><span class="e">✍️</span><span><b>Enter it myself</b><small>Fill in the form</small></span></button>'+
    '</div><p class="muted" style="text-align:center;margin:14px 0 2px"><button style="color:var(--ink);font-weight:600;text-decoration:underline" id="wGal">Choose a receipt from photos</button></p>');
  $('wScan').onclick=function(){ $('camInput').click(); };
  $('wGal').onclick=function(){ $('galInput').click(); };
  $('wSay').onclick=function(){ openRecorder(); };
  $('wType').onclick=openTyper;
  $('wManual').onclick=function(){ openForm(null); };
}

/* ---------- type it ---------- */
function openTyper(){
  openSheet('<div class="head"><h3>Type it</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<textarea class="input" id="qText" placeholder="Dinner at Jimbaran 1.2m rupiah, Priya paid, everyone except Sam"></textarea>'+
    '<p class="muted">Say what it was, how much, who paid and who it\'s for. Skip anything that\'s obvious.</p>'+
    '<button class="btn mango" id="qGo">Fill in the details</button>');
  setTimeout(function(){ $('qText').focus(); },300);
  $('qGo').onclick=function(){ var t=$('qText').value.trim(); if(!t) return toast('Type something first'); runAI({text:t},'Reading your note…'); };
}

/* ---------- photo ---------- */
function onPhoto(){
  var file=this.files[0]; this.value=''; if(!file) return;
  var url=URL.createObjectURL(file), img=new Image();
  img.onload=function(){
    var max=1280, s=Math.min(1,max/Math.max(img.width,img.height));
    var c=document.createElement('canvas'); c.width=Math.round(img.width*s); c.height=Math.round(img.height*s);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    var data=c.toDataURL('image/jpeg',0.75);
    runAI({fileBase64:data.split(',')[1],mimeType:'image/jpeg'},'Reading your receipt…',data);
    URL.revokeObjectURL(url);
  };
  img.onerror=function(){ toast('That photo couldn\'t be opened. Try another.'); };
  img.src=url;
}
$('camInput').onchange=onPhoto; $('galInput').onchange=onPhoto;

/* ---------- say it: record audio, send to AI ---------- */
var REC=null;
var REC_DONE=null; /* who gets the finished recording: expenses (default) or ideas */
function openRecorder(onWav,hintText){ REC_DONE=onWav||null;
  openSheet('<div class="head"><h3>Say it</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<div class="rec"><button class="mic" id="micBtn" aria-label="Stop recording"><svg viewBox="0 0 24 24" fill="none" stroke="#1B2140" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>'+
    '<div class="timer" id="recT">0:00</div><p class="hint" id="recH">Starting the microphone…</p>'+
    '<div class="two"><button class="btn soft" data-close>Cancel</button><button class="btn" id="recDone" disabled>Done</button></div></div>');
  if(!navigator.mediaDevices||!window.MediaRecorder){ return recFail('This browser can\'t record audio. Use “Type it” instead.'); }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    var mime=['audio/mp4','audio/webm;codecs=opus','audio/webm',''].filter(function(m){ return !m||MediaRecorder.isTypeSupported(m); })[0];
    var mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined), chunks=[], t0=Date.now();
    REC={mr:mr,stream:stream,cancelled:false};
    mr.ondataavailable=function(e){ if(e.data&&e.data.size) chunks.push(e.data); };
    mr.onstop=function(){
      stream.getTracks().forEach(function(t){t.stop();});
      clearInterval(REC.tick); var cancelled=REC.cancelled; REC=null;
      if(cancelled) return;
      if(Date.now()-t0<800) return recFail('That was too short. Tap the mic and try again.');
      toWav(new Blob(chunks,{type:mr.mimeType||'audio/mp4'})).then(function(b64){
        if(REC_DONE) REC_DONE(b64); else runAI({fileBase64:b64,mimeType:'audio/wav'},'Listening to your note…');
      }).catch(function(){ recFail('Couldn\'t process that recording. Try again, or use “Type it”.'); });
    };
    mr.start();
    $('micBtn').classList.add('live'); $('recDone').disabled=false;
    $('recH').textContent=hintText||'Say what it was, how much, who paid and who it’s for. Tap Done when finished.';
    REC.tick=setInterval(function(){ var s=Math.floor((Date.now()-t0)/1000); var el=$('recT'); if(el) el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); if(s>=45) stopRecorder(false); },250);
    $('micBtn').onclick=$('recDone').onclick=function(){ stopRecorder(false); };
  }).catch(function(e){
    recFail(e&&e.name==='NotAllowedError'
      ? 'Microphone access is off. Allow it in your browser settings (on iPhone: Settings, Safari, Microphone), or use “Type it”.'
      : 'Couldn\'t start the microphone. Use “Type it” instead.');
  });
}
function stopRecorder(cancel){
  if(!REC) return; REC.cancelled=cancel;
  try{ if(REC.mr.state!=='inactive') REC.mr.stop(); else { REC.stream.getTracks().forEach(function(t){t.stop();}); clearInterval(REC.tick); REC=null; } }catch(e){ REC=null; }
}
function recFail(msg){
  var h=$('recH'); if(!h) return toast(msg,5000);
  $('micBtn').classList.remove('live'); $('recT').textContent='';
  h.innerHTML='<span style="color:var(--neg)">'+esc(msg)+'</span>';
  var d=$('recDone'); d.disabled=false; d.textContent='Type it instead'; d.onclick=REC_DONE?function(){ openIdeaPaste(); }:openTyper;
}
/* convert any recording to a small 16 kHz mono WAV that the AI always understands */
function toWav(blob){
  return blob.arrayBuffer().then(function(buf){
    var AC=window.AudioContext||window.webkitAudioContext, ac=new AC();
    return new Promise(function(ok,fail){ ac.decodeAudioData(buf,ok,fail); }).then(function(audio){
      try{ ac.close(); }catch(e){}
      var rate=16000, len=Math.ceil(audio.duration*rate);
      var off=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,len,rate);
      var src=off.createBufferSource(); src.buffer=audio; src.connect(off.destination); src.start();
      return off.startRendering();
    });
  }).then(function(r){
    var d=r.getChannelData(0), n=d.length, out=new DataView(new ArrayBuffer(44+n*2));
    function w(o,s){ for(var i=0;i<s.length;i++) out.setUint8(o+i,s.charCodeAt(i)); }
    w(0,'RIFF'); out.setUint32(4,36+n*2,true); w(8,'WAVE'); w(12,'fmt '); out.setUint32(16,16,true); out.setUint16(20,1,true);
    out.setUint16(22,1,true); out.setUint32(24,16000,true); out.setUint32(28,32000,true); out.setUint16(32,2,true); out.setUint16(34,16,true);
    w(36,'data'); out.setUint32(40,n*2,true);
    for(var i=0;i<n;i++){ var s=Math.max(-1,Math.min(1,d[i])); out.setInt16(44+i*2,s<0?s*0x8000:s*0x7FFF,true); }
    var bytes=new Uint8Array(out.buffer), bin='';
    for(var j=0;j<bytes.length;j+=0x8000) bin+=String.fromCharCode.apply(null,bytes.subarray(j,j+0x8000));
    return btoa(bin);
  });
}

/* ---------- AI step ---------- */
function runAI(input,msg,preview){
  var token=Math.random(); S.busyToken=token;
  openSheet('<div class="thinking">'+(preview?'<img src="'+preview+'" alt="Your receipt">':'')+'<div class="dots"><i></i><i></i><i></i></div>'+
    '<h3 style="margin:0 0 6px">'+esc(msg)+'</h3><p class="muted" id="aiSlow">Usually takes 3 to 8 seconds.</p>'+
    '<div style="margin-top:18px"><button class="btn soft" id="aiCancel">Cancel</button></div></div>');
  $('aiCancel').onclick=closeSheet;
  var slow=setTimeout(function(){ var s=$('aiSlow'); if(s) s.textContent='Still working. The free AI is busy, hang on…'; },10000);
  var t=S.data.trip;
  write(function(pn){ return call('parseExpense',Object.assign({members:t.members,baseCurrency:t.baseCurrency,me:S.me,tripId:S.tripId,pin:pn},input)); }).then(function(p){
    clearTimeout(slow); if(S.busyToken!==token) return;
    openForm(null,p);
  }).catch(function(e){
    clearTimeout(slow); if(S.busyToken!==token) return;
    if(e.cancelled) return closeSheet();
    openSheet('<div class="head"><h3>Couldn\'t read that</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
      '<div class="err" style="margin-top:0">'+esc(e.message)+'</div><div class="two" style="margin-top:16px"><button class="btn soft" id="eAgain">Try again</button><button class="btn" id="eManual">Enter it myself</button></div>');
    $('eAgain').onclick=function(){ runAI(input,msg,preview); };
    $('eManual').onclick=function(){ openForm(null); };
  });
}

/* =========================================================
   REVIEW / EDIT FORM
   ========================================================= */
function openExpense(id){
  var x=S.data.expenses.filter(function(e){return e.expenseId===id;})[0]; if(!x) return;
  if(x.type==='payment'){
    openSheet('<div class="head"><h3>Payment</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
      '<p>'+esc(x.paidBy)+' paid '+esc(Object.keys(x.split)[0])+' <b>'+cents(x.baseCents)+'</b> on '+esc(dayLabel(x.date))+'.</p>'+
      '<button class="btn danger" id="pDel">Delete payment</button>');
    $('pDel').onclick=function(){ del(id); }; return;
  }
  openForm(x);
}
function openForm(x,ai){
  var t=S.data.trip;
  var f=S.form={
    id:x?x.expenseId:null, desc:x?x.description:(ai&&ai.description)||'', amount:x?x.amount:(ai&&ai.amount)||'',
    currency:x?x.currency:(ai&&ai.currency)||store('splitit_cur_'+S.tripId)||t.baseCurrency,
    date:x?x.date:(ai&&ai.date)||today(), paidBy:x?x.paidBy:(ai&&ai.paidBy)||S.me,
    category:x?x.category:(ai&&ai.category)||null, rate:x&&x.currency!==t.baseCurrency?x.rate:'',
    people:x?Object.keys(x.split):(ai&&ai.people)||t.members.slice(), mode:'equal', exact:{},
    items:x&&x.items?x.items.map(function(i){ return {name:i.name,amount:Number(i.amount).toFixed(2),people:i.people.slice()}; })
         :(ai&&ai.items||[]).map(function(i){ return {name:i.name,amount:Number(i.amount).toFixed(2),people:[]}; }),
    charges:(ai&&ai.charges)||[]
  };
  if(x&&x.items) f.mode='items';
  else if(!x&&f.items.length>=2) f.mode='items';
  if(x&&!x.items){ var vals=f.people.map(function(p){return x.split[p];});
    if(Math.max.apply(null,vals)-Math.min.apply(null,vals)>1){ f.mode='exact'; f.people.forEach(function(p){ f.exact[p]=Math.round(x.split[p]/x.baseCents*x.amount*100)/100; }); } }
  if(!/^[A-Z]{3}$/.test(f.currency)) f.currency=t.baseCurrency;
  if(CURRENCIES.indexOf(f.currency)<0) CURRENCIES.push(f.currency);

  openSheet('<div class="head"><h3>'+(x?'Edit expense':ai?'Check and save':'New expense')+'</h3><button class="close" aria-label="Close" data-close>✕</button></div>'+
    '<div class="amountbox"><input id="fAmt" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00" aria-label="Amount" value="'+esc(f.amount)+'">'+
      '<select id="fCur" aria-label="Currency">'+CURRENCIES.map(function(c){return '<option'+(c===f.currency?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select></div>'+
    '<div class="conv" id="fConv"></div>'+
    '<div class="field"><label for="fDesc">What was it?</label><input class="input" id="fDesc" placeholder="Dinner, taxi, villa…" value="'+esc(f.desc)+'" autocomplete="off"></div>'+
    '<div class="field"><span class="lab">Category</span><div class="pick" id="fCat"></div></div>'+
    '<div class="field"><span class="lab">Paid by</span><div class="pick" id="fPaid"></div></div>'+
    '<div class="field"><span class="lab">Split between</span><div class="seg three"><button id="mEq">Equally</button><button id="mIt">By item</button><button id="mEx">Exact</button></div><div id="fSplit"></div><div class="left" id="fLeft"></div></div>'+
    '<div class="field"><label for="fDate">Date</label><input class="input" id="fDate" type="date" value="'+esc(f.date)+'"></div>'+
    '<details><summary>Exchange rate</summary><div class="field" style="margin-top:8px"><label for="fRate">1 '+'<span id="rCur">'+esc(f.currency)+'</span> = ? '+esc(t.baseCurrency)+' (leave blank for the market rate)</label><input class="input" id="fRate" type="number" step="any" value="'+esc(f.rate)+'"></div></details>'+
    '<div id="fErr"></div>'+
    '<div class="actions">'+(x?'<button class="btn danger" id="fDel" style="width:auto;padding:0 18px">Delete</button>':'')+'<button class="btn mango" id="fSave">'+(x?'Save changes':'Save expense')+'</button></div>');

  drawCats(); drawPaid(); drawSplit(); conv();
  $('fAmt').oninput=function(){ f.amount=this.value; if(f.mode==='items') drawItemSum(); else drawSplit(); conv(); };
  $('mIt').onclick=function(){ f.mode='items'; if(!f.items.length) f.items=[{name:'',amount:'',people:[]}]; drawSplit(); };
  $('fCur').onchange=function(){ f.currency=this.value; $('rCur').textContent=f.currency; store('splitit_cur_'+S.tripId,f.currency); conv(); };
  $('fDesc').oninput=function(){ f.desc=this.value; if(!f.catTouched){ var g=guessCat(f.desc); if(g&&g!==f.category){ f.category=g; drawCats(); } } };
  $('fDate').onchange=function(){ f.date=this.value; conv(); };
  $('fRate').oninput=function(){ f.rate=this.value; conv(); };
  $('mEq').onclick=function(){ f.mode='equal'; drawSplit(); };
  $('mEx').onclick=function(){
    if(f.mode!=='exact'&&!Object.keys(f.exact).some(function(k){return f.exact[k]!=='';})){
      var amt=Number(f.amount)||0, n=f.people.length; f.exact={};
      if(amt&&n){ var each=Math.floor(amt/n*100)/100, rest=Math.round((amt-each*n)*100)/100;
        f.people.forEach(function(p,i){ f.exact[p]=(i===0?Math.round((each+rest)*100)/100:each).toFixed(2); }); }
    }
    f.mode='exact'; drawSplit(); };
  $('fSave').onclick=save;
  if(x) $('fDel').onclick=function(){ del(x.expenseId); };
  if(!x&&!ai) setTimeout(function(){ $('fAmt').focus(); },300);
}
function drawCats(){
  var f=S.form;
  $('fCat').innerHTML=Object.keys(CATS).filter(function(k){return k!=='payment';}).map(function(k){
    return '<button class="opt" data-k="'+k+'" aria-pressed="'+(f.category===k)+'"><span class="em" style="background:'+CATS[k].c+'">'+CATS[k].e+'</span>'+CATS[k].l+'</button>'; }).join('');
  Array.prototype.forEach.call($('fCat').children,function(b){ b.onclick=function(){ f.category=b.dataset.k; f.catTouched=true; drawCats(); }; });
  var on=$('fCat').querySelector('[aria-pressed=true]'); if(on) on.scrollIntoView({inline:'center',block:'nearest'});
}
function drawPaid(){
  var f=S.form;
  $('fPaid').innerHTML=S.data.trip.members.map(function(m){ return '<button class="opt" data-m="'+esc(m)+'" aria-pressed="'+(f.paidBy===m)+'">'+av(m)+esc(m===S.me?m+' (you)':m)+'</button>'; }).join('');
  Array.prototype.forEach.call($('fPaid').children,function(b){ b.onclick=function(){ f.paidBy=b.dataset.m; drawPaid(); }; });
}
function drawSplit(){
  var f=S.form, ms=S.data.trip.members, amt=Number(f.amount)||0;
  $('mEq').setAttribute('aria-pressed',String(f.mode==='equal')); $('mEx').setAttribute('aria-pressed',String(f.mode==='exact'));
  $('mIt').setAttribute('aria-pressed',String(f.mode==='items'));
  if(f.mode==='items'){ $('fLeft').textContent=''; $('fLeft').className='left'; return drawItems(); }
  if(f.mode==='equal'){
    var n=f.people.length, each=n?amt/n:0;
    $('fSplit').innerHTML=ms.map(function(m){ var on=f.people.indexOf(m)>=0;
      return '<div class="splitrow"><span class="check" role="checkbox" tabindex="0" aria-checked="'+on+'" data-m="'+esc(m)+'">'+(on?'✓':'')+'</span>'+av(m)+'<span class="nm">'+esc(m)+'</span><span class="share">'+(on&&amt?money(each,f.currency):'')+'</span></div>'; }).join('');
    Array.prototype.forEach.call($('fSplit').querySelectorAll('.check'),function(c){ c.onclick=c.onkeydown=function(e){
      if(e.type==='keydown'&&e.key!==' '&&e.key!=='Enter') return; if(e.preventDefault) e.preventDefault();
      var m=c.dataset.m, i=f.people.indexOf(m); if(i>=0) f.people.splice(i,1); else f.people.push(m); drawSplit(); }; });
    $('fLeft').textContent=''; $('fLeft').className='left';
  } else {
    $('fSplit').innerHTML=ms.map(function(m){ return '<div class="splitrow">'+av(m)+'<span class="nm">'+esc(m)+'</span><input class="input" type="number" inputmode="decimal" step="0.01" min="0" data-m="'+esc(m)+'" value="'+(f.exact[m]!=null?f.exact[m]:'')+'" placeholder="0.00" aria-label="'+esc(m)+' share"></div>'; }).join('');
    Array.prototype.forEach.call($('fSplit').querySelectorAll('input'),function(i){ i.oninput=function(){ f.exact[i.dataset.m]=i.value; left(); }; });
    left();
  }
}
/* ---------- split by item ---------- */
function drawItems(){
  var f=S.form, ms=S.data.trip.members;
  $('fSplit').innerHTML='<p class="muted" style="margin:0 0 10px">Tap who had each item. Shared dishes: tap everyone who shared, or All. Tax and service charge are shared in proportion to what each person had.</p>'+
    f.items.map(function(it,i){
      var all=it.people.length===ms.length;
      return '<div class="item'+(it.people.length?'':' need')+'" data-i="'+i+'"><div class="itop">'+
        '<input class="input iname" value="'+esc(it.name)+'" placeholder="Item" aria-label="Item name" autocomplete="off">'+
        '<input class="input iamt" type="number" inputmode="decimal" step="0.01" min="0" value="'+esc(it.amount)+'" placeholder="0.00" aria-label="Price">'+
        '<button class="ix" aria-label="Remove item">✕</button></div><div class="iwho">'+
        ms.map(function(m){ return '<button class="tog" data-m="'+esc(m)+'" aria-pressed="'+(it.people.indexOf(m)>=0)+'" style="--c:'+color(m)+'" aria-label="'+esc(m)+'" title="'+esc(m)+'">'+esc(initials(m))+'</button>'; }).join('')+
        '<button class="tog all" aria-pressed="'+all+'">All</button>'+(it.people.length?'':'<span class="needtag">Who had this?</span>')+'</div></div>';
    }).join('')+'<button class="additem" id="iAdd">+ Add item</button><div id="iSum"></div>';
  Array.prototype.forEach.call($('fSplit').querySelectorAll('.item'),function(el){
    var it=f.items[+el.dataset.i];
    el.querySelector('.iname').oninput=function(){ it.name=this.value; };
    el.querySelector('.iamt').oninput=function(){ it.amount=this.value; drawItemSum(); };
    el.querySelector('.ix').onclick=function(){ f.items.splice(+el.dataset.i,1); drawItems(); };
    Array.prototype.forEach.call(el.querySelectorAll('.tog'),function(b){ b.onclick=function(){
      if(b.classList.contains('all')) it.people=it.people.length===ms.length?[]:ms.slice();
      else { var k=it.people.indexOf(b.dataset.m); if(k>=0) it.people.splice(k,1); else it.people.push(b.dataset.m); }
      drawItems(); }; });
  });
  $('iAdd').onclick=function(){ f.items.push({name:'',amount:'',people:[]}); drawItems(); var n=$('fSplit').querySelectorAll('.iname'); n[n.length-1].focus(); };
  drawItemSum();
}
/* Each person pays: (their items) + (charges x their items / all items). Same maths as the server. */
function itemMaths(){
  var f=S.form, w={}, sum=0, need=0;
  f.items.forEach(function(it){ var a=Number(it.amount)||0; if(!a) return; sum+=a;
    if(!it.people.length){ need++; return; } it.people.forEach(function(p){ w[p]=(w[p]||0)+a/it.people.length; }); });
  sum=Math.round(sum*100)/100;
  var total=Number(f.amount)||sum, assigned=0; Object.keys(w).forEach(function(p){ assigned+=w[p]; });
  var tc=Math.round(total*100), names=Object.keys(w), out={}, given=0;
  if(assigned>0){
    var rem=names.map(function(n){ var ex=tc*w[n]/assigned, fl=Math.floor(ex); out[n]=fl; given+=fl; return {n:n,r:ex-fl}; });
    rem.sort(function(a,b){ return b.r-a.r; }); for(var i=0;given<tc;i++,given++) out[rem[i%rem.length].n]++;
  }
  return {weights:w, itemsSum:sum, total:total, charges:Math.round((total-sum)*100)/100, need:need, shares:out};
}
function drawItemSum(){
  var f=S.form, m=itemMaths(), cur=f.currency, el=$('iSum'); if(!el) return;
  var chNames=f.charges.map(function(c){ return c.name; }).filter(Boolean).join(', ');
  var h='<div class="isum"><div class="ln"><span>Items</span><span>'+money(m.itemsSum,cur)+'</span></div>'+
    '<div class="ln"><span>'+(m.charges<0?'Discounts':'Tax, service and other charges')+'</span><span>'+(m.charges<0?'−':'+')+money(Math.abs(m.charges),cur)+'</span></div>'+
    (chNames?'<div class="note">On the receipt: '+esc(chNames)+'</div>':'')+
    (!Number(f.amount)?'<div class="note">Enter the receipt total at the top to include tax and service charge.</div>':'')+
    '<div class="ln tot"><span>Receipt total</span><span>'+money(m.total,cur)+'</span></div>';
  var names=Object.keys(m.weights);
  if(names.length){
    h+='<div class="pps">'+S.data.trip.members.filter(function(p){ return m.weights[p]; }).map(function(p){
      var mine=m.weights[p], share=m.shares[p]/100, extra=share-mine;
      return '<div class="pp">'+av(p)+'<span class="nm">'+esc(p)+'<span class="calc">'+money(mine,cur)+' items '+(extra<0?'−':'+')+' '+money(Math.abs(extra),cur)+(extra<0?' discount':' charges')+'</span></span><b>'+money(share,cur)+'</b></div>';
    }).join('')+'</div>';
  }
  h+='</div>';
  if(m.need) h+='<div class="left bad">'+m.need+' item'+(m.need>1?'s':'')+' still need'+(m.need>1?'':'s')+' people. Shares update once every item is assigned.</div>';
  if(m.total<m.itemsSum*0.5&&Number(f.amount)) h+='<div class="left bad">The total is much lower than the items. Check the amount at the top.</div>';
  el.innerHTML=h;
}
function left(){
  var f=S.form, used=0; Object.keys(f.exact).forEach(function(k){ used+=Number(f.exact[k])||0; });
  var l=Math.round(((Number(f.amount)||0)-used)*100)/100, el=$('fLeft');
  el.className='left '+(l===0?'ok':'bad'); el.textContent=l===0?'Adds up':(l>0?money(l,f.currency)+' left to assign':money(-l,f.currency)+' too much');
}
var FX={}, FXV={};
function fxKey(f){ return f.currency+'>'+base()+'@'+(f.date||today()); }
function getFx(f){ // one server call per currency and date, then cached
  var k=fxKey(f); if(FXV[k]) return Promise.resolve(FXV[k]);
  if(!FX[k]) FX[k]=call('previewRate',f.currency,base(),f.date).then(function(r){ FXV[k]=r; return r; },function(e){ delete FX[k]; throw e; });
  return FX[k];
}
function conv(){
  var f=S.form, b=base(), amt=Number(f.amount), el=$('fConv'); if(!el) return;
  if(f.currency===b){ el.textContent=''; return; }
  var manual=Number(f.rate);
  if(manual>0){ el.textContent=amt?'≈ '+money(amt*manual,b)+' at your rate':''; return; }
  var k=fxKey(f);
  function show(r){ if(S.form!==f||!$('fConv')||fxKey(f)!==k) return; $('fConv').textContent=Number(f.amount)?'≈ '+money(Number(f.amount)*r,b)+' (1 '+f.currency+' = '+r.toPrecision(4)+' '+b+')':'1 '+f.currency+' = '+r.toPrecision(4)+' '+b; }
  if(FXV[k]) return show(FXV[k]);
  el.textContent='Getting the exchange rate…';
  getFx(f).then(show).catch(function(e){ if($('fConv')&&S.form===f) $('fConv').textContent=e.message; });
}
function save(){
  var f=S.form, btn=$('fSave');
  var exact={}; Object.keys(f.exact).forEach(function(k){ if(f.exact[k]!=='') exact[k]=f.exact[k]; });
  if(f.mode==='items'){
    var im=itemMaths();
    if(!im.itemsSum){ $('fErr').innerHTML='<div class="err">Add at least one item with a price.</div>'; return; }
    if(im.need){ $('fErr').innerHTML='<div class="err">Choose who had every item first ('+im.need+' left).</div>'; return; }
    if(!Number(f.amount)) f.amount=im.itemsSum;
  }
  var body={expenseId:f.id,type:'expense',description:f.desc,amount:f.amount,currency:f.currency,date:f.date,rate:Number(f.rate)>0?f.rate:(f.currency!==base()&&FXV[fxKey(f)])||'',
    paidBy:f.paidBy,splitMode:f.mode,people:f.people,exact:exact,category:f.category||guessCat(f.desc)||'other',addedBy:S.me,
    items:f.mode==='items'?f.items.filter(function(i){ return Number(i.amount); }).map(function(i){ return {name:i.name||'Item',amount:Number(i.amount),people:i.people}; }):null};
  btn.disabled=true; btn.textContent='Saving…';
  write(function(p){ return call('saveExpense',S.tripId,body,p); }).then(function(d){
    setData(d); closeSheet(); S.tab='activity'; S.filter='all'; render(); toast(f.id?'Changes saved':'Expense saved');
  }).catch(function(e){ btn.disabled=false; if(e.cancelled){ btn.textContent=f.id?'Save changes':'Save expense'; return; } btn.textContent=f.id?'Save changes':'Save expense'; $('fErr').innerHTML='<div class="err">'+esc(e.message)+'</div>'; });
}
function del(id){ closeSheet(); removeExpense(id); }

