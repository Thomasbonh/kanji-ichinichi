const $=s=>document.querySelector(s);
const MIN=60000,DAY=86400000;
/* Ladder SRS : intervalle (en jours) applique APRES un rappel reussi, index = nouvelle boite.
   boite 0 = en apprentissage (meme journee), boite >= MASTER = acquis. */
const LADDER=[0,1,3,7,16,35,75],MASTER=3;
const dayKey=d=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};

let state={v:2,cards:{},answers:0,days:{},goal:20,autoplay:false};
function load(){try{const s=JSON.parse(localStorage.getItem('ichinichi-v1'));if(!s||!s.cards||typeof s.cards!=='object')return;state.answers=Number(s.answers)||0;state.days=(s.days&&typeof s.days==='object')?s.days:{};state.goal=Number(s.goal)||20;state.autoplay=!!s.autoplay;for(const[id,c]of Object.entries(s.cards)){if(!c||typeof c!=='object')continue;state.cards[id]={seen:!!c.seen,box:Math.max(0,Math.min(LADDER.length-1,Number(c.box??c.score)||0)),due:Number(c.due)||0,lapses:Number(c.lapses)||0,ctx:Number(c.ctx??c.contextScore)||0,reps:Number(c.reps)||0};}}catch{}}
load();

let queue=[],index=0,flipped=false,mode='new',completed=0,undoStack=[],filter='all';
const record=k=>state.cards[k.id]||{seen:false,box:0,due:0,lapses:0,ctx:0,reps:0};
const boxOf=k=>record(k).box;
const mastered=k=>record(k).seen&&boxOf(k)>=MASTER;
const isDue=k=>record(k).seen&&record(k).due<=Date.now();
const ctxOf=k=>contexts[k.char]||null;
const dueCards=()=>kanji.filter(isDue);
const todayStats=()=>state.days[dayKey()]||{a:0,n:0};

/* ---------- persistance ---------- */
function writeLocal(){
  try{
    const out={...state,cards:{}};
    /* on ecrit aussi `score` pour rester lisible par l ancienne version du site */
    for(const[id,c]of Object.entries(state.cards))out.cards[id]={...c,score:c.box};
    localStorage.setItem('ichinichi-v1',JSON.stringify(out));
    $('#save-status').textContent='sauvegardée ✓';
  }catch{$('#save-status').textContent='sauvegarde indisponible';}
}
let rev=0; /* incremente a chaque modification locale : sert a detecter les reponses donnees pendant un envoi */
function persist(){rev++;writeLocal();queuePush();stats();}

/* ---------- serie et delais ---------- */
function streak(){let n=0,d=new Date();if(!(state.days[dayKey(d)]&&state.days[dayKey(d)].a>0))d.setDate(d.getDate()-1);while(state.days[dayKey(d)]&&state.days[dayKey(d)].a>0){n++;d.setDate(d.getDate()-1);}return n;}
function humanDelay(ms){if(ms<=0)return'maintenant';if(ms<60*MIN)return'dans '+Math.max(1,Math.round(ms/MIN))+' min';if(ms<DAY)return'dans '+Math.round(ms/(60*MIN))+' h';const d=Math.round(ms/DAY);return'dans '+d+(d>1?' jours':' jour');}
function nextDue(){const t=kanji.filter(k=>record(k).seen&&record(k).due>Date.now()).map(k=>record(k).due);return t.length?Math.min.apply(null,t):0;}

/* ---------- compteurs ---------- */
function stats(){
  const seen=kanji.filter(k=>record(k).seen).length,mast=kanji.filter(mastered).length,due=dueCards().length,t=todayStats(),st=streak();
  $('#mastered').textContent=mast;$('#seen').textContent=seen;$('#answers').textContent=state.answers;
  $('#progress').style.width=mast/kanji.length*100+'%';
  document.querySelectorAll('.total').forEach(x=>x.textContent=kanji.length);
  $('#review-count').textContent=due?due+(due>1?' cartes à revoir':' carte à revoir'):'Rien à revoir pour le moment';
  $('#today-count').textContent=t.a;$('#today-goal').textContent=state.goal;
  $('#today-bar').style.width=Math.min(100,t.a/state.goal*100)+'%';
  $('#streak').textContent=st;$('#streak-unit').textContent=st>1?'jours de suite':'jour';
  const nd=nextDue();
  $('#next-due').textContent=due?due+(due>1?' cartes à revoir':' carte à revoir')+' maintenant':nd?'Prochaine révision '+humanDelay(nd-Date.now()):'Fais une série pour programmer tes révisions';
  $('#stat-learning').textContent=seen-mast;$('#stat-mastered').textContent=mast;$('#stat-new').textContent=kanji.length-seen;
  $('#stat-streak').textContent=st;
}

/* ---------- audio ---------- */
let jaVoice=null;
function pickVoice(){
  if(!('speechSynthesis'in window))return;
  const v=speechSynthesis.getVoices().filter(x=>/^ja/i.test(x.lang));
  jaVoice=v.filter(x=>/nanami|kyoko|otoya|google/i.test(x.name))[0]||v[0]||null;
  document.body.classList.toggle('no-audio',!jaVoice);
}
if('speechSynthesis'in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}
function say(text){if(!jaVoice||!text)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=jaVoice;u.lang=jaVoice.lang;u.rate=.85;speechSynthesis.speak(u);}catch{}}

/* ---------- navigation ---------- */
function view(v){document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==v);document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.view===v));if(v==='collection')collection();}
function shuffle(a){return a.map(x=>({x,r:Math.random()})).sort((a,b)=>a.r-b.r).map(v=>v.x);}

/* ---------- session ---------- */
function pool(m){
  if(m==='new')return kanji.filter(k=>!record(k).seen);
  if(m==='review')return dueCards().sort((a,b)=>record(a).due-record(b).due);
  const seenNotDue=kanji.filter(k=>record(k).seen&&!isDue(k));
  return [].concat(shuffle(dueCards()),shuffle(seenNotDue),shuffle(kanji.filter(k=>!record(k).seen)));
}
function start(m,single){
  mode=single?'single':m;completed=0;index=0;undoStack=[];
  queue=single?[single]:pool(m).slice(0,m==='all'?20:10);
  if(m==='all')queue=shuffle(queue);
  document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('selected',!single&&x.dataset.mode===m));
  $('#session-title').textContent=single?'CARTE CIBLÉE':{new:'SESSION DÉCOUVERTE',review:'SESSION RÉVISION',all:'SESSION MÉLANGÉE'}[m];
  $('#session-end').hidden=true;render();
}
function sentenceHTML(k){const c=ctxOf(k);return c?c.text.replace(/\[([^\]]+)\]/g,'<mark>$1</mark>'):k.word;}

function render(){
  flipped=false;$('#ratings').hidden=true;$('#reveal-wrap').hidden=false;$('#flashcard').hidden=false;$('#audio-bar').hidden=true;
  const k=queue[index];if(!k){finish();return;}
  $('#front').hidden=false;$('#back').hidden=true;
  $('#card-tag').textContent='PRENDS LE TEMPS D’OBSERVER';$('#card-footer').textContent='↻  Clique pour révéler';
  const contextual=$('#context-mode').checked,rev=$('#reverse').checked;
  $('#character').innerHTML=contextual?sentenceHTML(k):rev?k.meaning:k.char;
  $('#character').classList.toggle('reverse-text',rev);$('#character').classList.toggle('sentence-front',contextual);
  $('#prompt').textContent=contextual?'Lis le mot surligné et retrouve son sens.':rev?'Quel kanji se cache ici ?':'Quel est son sens ?';
  $('#session-progress').textContent=String(index+1).padStart(2,'0')+' / '+String(queue.length).padStart(2,'0');
  $('#card-state').textContent=!record(k).seen?'NOUVEAU':mastered(k)?'ACQUIS':'ÉTAPE '+boxOf(k)+'/'+MASTER;
  $('#undo').hidden=!undoStack.length;
  $('#dots').replaceChildren(...queue.map((_,i)=>{const el=document.createElement('i');el.className=i<index?'done':i===index?'current':'';return el;}));
  $('#live').textContent=(contextual?'Phrase':rev?'Sens':'Kanji')+' : '+$('#character').textContent;
}

function reveal(){
  if(!queue[index])return;
  flipped=!flipped;
  $('#front').hidden=flipped;$('#back').hidden=!flipped;$('#ratings').hidden=!flipped;$('#reveal-wrap').hidden=flipped;
  $('#audio-bar').hidden=!flipped;
  $('#card-tag').textContent=flipped?'UNE NOUVELLE CONNEXION':'PRENDS LE TEMPS D’OBSERVER';
  $('#card-footer').textContent=flipped?'↻  Revoir le recto':'↻  Clique pour révéler';
  if(!flipped)return;
  const k=queue[index],c=ctxOf(k);
  $('#back').innerHTML='<span class="mini-char">'+k.char+'</span><h3>'+k.meaning+'</h3>'
   +'<div class="readings"><div><small>ON · LECTURE SINO-JAPONAISE</small>'+k.on+'</div><div><small>KUN · LECTURE JAPONAISE</small>'+k.kun+'</div></div>'
   +'<p class="example">'+k.word+' · '+k.reading+'<small>'+k.translation+'</small></p>'
   +(c?'<div class="context-example"><small>EN CONTEXTE · LIS AVANT DE VÉRIFIER</small><p lang="ja">'+sentenceHTML(k)+'</p><p class="sentence-reading" lang="ja">'+c.kana+'</p><p class="sentence-translation">'+c.fr+'</p></div>':'')
   +'<p class="hint">'+(hints[k.char]||'Image mentale : imagine « '+k.meaning+' », puis dessine le caractère dans l’air en prononçant « '+k.reading+' ».')+'</p>'
   +'<p class="sched">'+(record(k).seen?'Vu '+record(k).reps+' fois · étape '+boxOf(k)+'/'+MASTER+(record(k).lapses?' · '+record(k).lapses+' oubli(s)':''):'Première rencontre')+'</p>';
  $('#say-word').dataset.say=k.reading;
  $('#say-sentence').dataset.say=c?c.kana:k.reading;
  $('#say-sentence').hidden=!c;
  $('#live').textContent=k.char+' : '+k.meaning+'. Lecture '+k.reading+'.';
  if(state.autoplay)say(k.reading);
}

/* ---------- notation SRS ---------- */
function schedule(prev,r){
  const c={...prev,seen:true,reps:(prev.reps||0)+1};
  if(r===2){c.box=Math.min(LADDER.length-1,(prev.box||0)+1);c.due=Date.now()+(c.box<=0?10*MIN:LADDER[c.box]*DAY);}
  else if(r===1){c.box=prev.box||0;c.due=Date.now()+(c.box<=0?10*MIN:LADDER[c.box]*DAY*.5);}
  else{c.box=0;c.lapses=(prev.lapses||0)+1;c.due=Date.now()+10*MIN;}
  return c;
}
function rate(r){
  if(!flipped||!queue[index])return;
  const k=queue[index],prev=record(k),contextual=$('#context-mode').checked,d=dayKey();
  const next=contextual?{...prev,seen:true,ctx:r===2?(prev.ctx||0)+1:0}:schedule(prev,r);
  undoStack.push({id:k.id,prev:state.cards[k.id]?{...state.cards[k.id]}:null,index,day:d,requeued:r<2,wasNew:!prev.seen});
  if(undoStack.length>30)undoStack.shift();
  state.cards[k.id]=next;state.answers++;
  state.days[d]=state.days[d]||{a:0,n:0};state.days[d].a++;if(!prev.seen)state.days[d].n++;
  if(r<2)queue.splice(Math.min(index+4,queue.length),0,k);
  completed++;index++;persist();
  const t=todayStats();
  if(t.a===state.goal)$('#live').textContent='Objectif du jour atteint.';
  render();
}
function undo(){
  const u=undoStack.pop();if(!u)return;
  if(u.prev)state.cards[u.id]=u.prev;else delete state.cards[u.id];
  if(u.requeued){const i=queue.findIndex((x,n)=>n>u.index&&x.id===u.id);if(i>-1)queue.splice(i,1);}
  state.answers=Math.max(0,state.answers-1);
  if(state.days[u.day]){state.days[u.day].a=Math.max(0,state.days[u.day].a-1);if(u.wasNew)state.days[u.day].n=Math.max(0,state.days[u.day].n-1);}
  index=u.index;completed=Math.max(0,completed-1);
  $('#session-end').hidden=true;persist();render();
  $('#live').textContent='Dernière réponse annulée.';
}

function finish(){
  $('#flashcard').hidden=true;$('#ratings').hidden=true;$('#reveal-wrap').hidden=true;$('#audio-bar').hidden=true;$('#session-end').hidden=false;
  $('#session-progress').textContent=queue.length?'TERMINÉ':'AUCUNE CARTE';
  const restNew=kanji.some(k=>!record(k).seen),nd=nextDue(),due=dueCards().length,t=todayStats();
  const sub=due?due+(due>1?' cartes sont encore à revoir.':' carte est encore à revoir.'):nd?'Prochaine révision '+humanDelay(nd-Date.now())+'.':'Rien de programmé pour le moment.';
  const next=due?'review':mode==='new'&&restNew?'new':'all';
  $('#session-end').innerHTML='<div style="font-size:35px">'+(queue.length?'✦':'☀')+'</div>'
   +'<h3>'+(queue.length?'Une série de plus. Bien joué.':mode==='new'?'Toute la collection a été découverte !':'Aucune carte à revoir pour le moment.')+'</h3>'
   +'<p>'+completed+' rappels dans cette session · '+t.a+' aujourd’hui.<br>'+sub+'</p>'
   +'<button class="primary" id="next-session">'+(due?'Enchaîner les révisions ↗':next==='new'?'Les 10 suivantes ↗':'Tout mélanger ↗')+'</button>';
  $('#next-session').onclick=()=>start(next);
}

/* ---------- collection ---------- */
function matchFilter(k){const r=record(k);if(filter==='new')return!r.seen;if(filter==='learning')return r.seen&&!mastered(k);if(filter==='due')return isDue(k);if(filter==='mastered')return mastered(k);return true;}
function collection(){
  const term=$('#search').value.trim().toLowerCase();
  const list=kanji.filter(matchFilter).filter(k=>[k.char,k.meaning,k.on,k.kun,k.word,k.reading].some(v=>(v||'').toLowerCase().includes(term)));
  $('#grid').replaceChildren(...list.map(k=>{
    const r=record(k),b=document.createElement('button');
    b.className='tile '+(mastered(k)?'acquired':r.seen?'learning':'')+(isDue(k)?' due':'');
    const a=document.createElement('strong');a.textContent=k.char;
    const s=document.createElement('span');s.textContent=k.meaning;
    b.append(a,s);
    b.title=!r.seen?'Pas encore vu':(mastered(k)?'Acquis':'Étape '+r.box+'/'+MASTER)+' · '+(isDue(k)?'à revoir maintenant':'révision '+humanDelay(r.due-Date.now()))+(r.lapses?' · '+r.lapses+' oubli(s)':'');
    b.onclick=()=>{view('study');start(null,k);};
    return b;}));
  if(!list.length)$('#grid').textContent='Aucun kanji trouvé.';
  $('#grid-count').textContent=list.length+(list.length>1?' kanji affichés':' kanji affiché')+' sur '+kanji.length;
}

/* ---------- export / import ---------- */
function exportProgress(){
  const blob=new Blob([JSON.stringify({app:'ichinichi',exported:new Date().toISOString(),state:state},null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ichinichi-progression-'+dayKey()+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function importProgress(file){
  const fr=new FileReader();
  fr.onload=()=>{
    try{
      const d=JSON.parse(fr.result),s=d.state||d;
      if(!s||!s.cards||typeof s.cards!=='object')throw new Error('format');
      if(!confirm('Remplacer la progression actuelle par celle du fichier ?'))return;
      localStorage.setItem('ichinichi-v1',JSON.stringify(s));location.reload();
    }catch{alert('Fichier illisible : ce n’est pas un export ichinichi.');}
  };
  fr.readAsText(file);
}

/* ---------- synchronisation entre appareils ----------
   Un code = un carnet de progression partage. L'appareil envoie son etat,
   le serveur fusionne avec ce qu'il a deja et renvoie le resultat : aucun
   appareil ne peut effacer le travail fait sur l'autre. */
const SYNC_KEY='ichinichi-sync';
let sync={code:null,at:0},pushTimer=null,syncing=false;
try{const v=JSON.parse(localStorage.getItem(SYNC_KEY));if(v&&typeof v.code==='string')sync={code:v.code,at:Number(v.at)||0};}catch{}
function saveSync(){try{localStorage.setItem(SYNC_KEY,JSON.stringify(sync));}catch{}}
function newCode(){
  const alphabet='abcdefghijkmnpqrstuvwxyz23456789',b=new Uint8Array(12);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(b);
  else for(let i=0;i<b.length;i++)b[i]=Math.floor(Math.random()*256);
  return Array.from(b).map(x=>alphabet[x%alphabet.length]).join('');
}
function syncLink(){return location.origin+location.pathname+'#sync='+sync.code;}
function syncSay(msg,cls){const el=$('#sync-status');if(el){el.textContent=msg||'';el.className='sync-status'+(cls?' '+cls:'');}}
function queuePush(){if(!sync.code)return;clearTimeout(pushTimer);pushTimer=setTimeout(()=>doSync(true),4000);}

/* Meme regle que le serveur : pour chaque kanji, la version la plus travaillee gagne. */
function mergeInto(base,local){
  const cards={...base.cards};
  for(const[id,c]of Object.entries(local.cards||{})){
    const a=cards[id];
    if(!a||(c.reps||0)>(a.reps||0)||((c.reps||0)===(a.reps||0)&&(c.due||0)>(a.due||0)))cards[id]=c;
  }
  const days={...(base.days||{})};
  for(const[d,v]of Object.entries(local.days||{})){const a=days[d];days[d]=a?{a:Math.max(a.a||0,v.a||0),n:Math.max(a.n||0,v.n||0)}:v;}
  return{v:2,cards,days,answers:Math.max(Number(base.answers)||0,Number(local.answers)||0),goal:local.goal,autoplay:local.autoplay};
}
/* empreinte de la progression : change des qu'un appareil a revise quelque chose */
function fingerprint(s){let t=0,n=0;for(const c of Object.values(s.cards||{})){t+=c.reps||0;n++;}return t+'/'+n+'/'+(s.answers||0);}

async function doSync(quiet,restart){
  if(!sync.code||syncing)return;
  syncing=true;clearTimeout(pushTimer);
  if(!quiet)syncSay('Synchronisation en cours…');
  const sentRev=rev,before=fingerprint(state);
  try{
    const r=await fetch('api/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:sync.code,state})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error||('erreur '+r.status));
    if(d.state&&d.state.cards){
      /* on fusionne au lieu de remplacer : une reponse donnee pendant l'envoi n'est jamais perdue */
      state=mergeInto(d.state,state);
      writeLocal();
      $('#goal').value=state.goal;$('#autoplay').checked=state.autoplay;
    }
    sync.at=Date.now();saveSync();
    stats();renderSync();
    syncSay('Progression synchronisée.','ok');
    if(rev!==sentRev)queuePush(); /* des reponses sont arrivees pendant l'envoi : on les envoie a leur tour */
    /* on ne touche a la carte affichee que si l'autre appareil a apporte du nouveau */
    if(restart&&fingerprint(state)!==before&&!flipped)start(dueCards().length?'review':'new');
  }catch(err){
    renderSync();
    syncSay('Synchronisation impossible ('+err.message+'). Ta progression reste enregistrée sur cet appareil et repartira au prochain essai.','warn');
  }finally{syncing=false;}
}

function renderSync(){
  const on=!!sync.code;
  $('#sync-off').hidden=on;$('#sync-on').hidden=!on;
  if(!on)return;
  $('#sync-code').textContent=sync.code;
  $('#sync-link').value=syncLink();
  $('#sync-last').textContent=sync.at?'Dernière synchronisation '+new Date(sync.at).toLocaleString('fr-FR'):'Pas encore synchronisé.';
}
function enableSync(code){
  sync={code:code||newCode(),at:0};saveSync();renderSync();
  doSync(false,true);
}
function unlinkSync(){sync={code:null,at:0};try{localStorage.removeItem(SYNC_KEY);}catch{}renderSync();syncSay('Cet appareil n’est plus synchronisé. Sa progression est conservée ici.');}

/* ---------- branchements ---------- */
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode));
document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{view('study');start(b.dataset.start);});
document.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>rate(Number(b.dataset.rate)));
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('on',x===b));collection();});
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>say(b.dataset.say));
$('#flashcard').onclick=reveal;$('#reveal').onclick=reveal;$('#undo').onclick=undo;
$('#autoplay').checked=state.autoplay;
$('#autoplay').onchange=()=>{state.autoplay=$('#autoplay').checked;persist();if(state.autoplay&&flipped&&queue[index])say(queue[index].reading);};
$('#goal').value=state.goal;
$('#goal').onchange=()=>{state.goal=Math.max(5,Math.min(200,Number($('#goal').value)||20));$('#goal').value=state.goal;persist();};
$('#export').onclick=exportProgress;
$('#import').onclick=()=>$('#import-file').click();
$('#import-file').onchange=e=>{if(e.target.files[0])importProgress(e.target.files[0]);e.target.value='';};
$('#reset').onclick=()=>{
  const msg=sync.code?'Effacer toute la progression de cet appareil et le dissocier de la synchronisation ? Cette action est définitive.':'Effacer toute la progression ? Cette action est définitive.';
  if(!confirm(msg))return;
  try{localStorage.removeItem('ichinichi-v1');localStorage.removeItem(SYNC_KEY);}catch{}
  location.reload();
};
$('#sync-enable').onclick=()=>enableSync();
$('#sync-join').onclick=()=>{
  const v=$('#sync-code-input').value.trim().toLowerCase();
  if(!/^[a-z0-9]{12}$/.test(v)){syncSay('Un code de synchronisation fait 12 caractères (lettres et chiffres).','warn');return;}
  enableSync(v);
};
$('#sync-now').onclick=()=>doSync(false,true);
$('#sync-unlink').onclick=()=>{if(confirm('Dissocier cet appareil ? Sa progression restera enregistrée ici, mais ne sera plus partagée.'))unlinkSync();};
$('#sync-copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(syncLink());syncSay('Lien copié. Ouvre-le sur ton autre appareil.','ok');}
  catch{$('#sync-link').select();syncSay('Copie automatique refusée par le navigateur : le lien est sélectionné, copie-le à la main.','warn');}
};
$('#reverse').onchange=()=>{if($('#reverse').checked)$('#context-mode').checked=false;formatHelp();render();};
$('#context-mode').onchange=()=>{if($('#context-mode').checked)$('#reverse').checked=false;formatHelp();render();};
function formatHelp(){$('#format-help').textContent=$('#context-mode').checked?'Retrouve la lecture ET le sens du mot surligné. Les rappels en contexte ne font pas avancer la programmation des révisions.':$('#reverse').checked?'Dessine le kanji de mémoire, puis vérifie la réponse.':'D’abord le kanji seul, puis sa phrase au verso.';}
$('#search').oninput=collection;
document.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;
  if($('#study').hidden)return;
  if(e.code==='Space'||e.code==='Enter'){e.preventDefault();reveal();return;}
  if(['1','2','3'].indexOf(e.key)>-1){e.preventDefault();rate(Number(e.key)-1);return;}
  if(e.key==='z'||e.key==='Z'){e.preventDefault();undo();return;}
  if(e.key==='s'||e.key==='S'){e.preventDefault();const k=queue[index];if(flipped&&k)say(ctxOf(k)?ctxOf(k).kana:k.reading);}
});
if('serviceWorker'in navigator&&location.protocol.indexOf('http')===0)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* un lien #sync=... ouvert sur un autre appareil le rattache au meme carnet */
const fromLink=location.hash.match(/sync=([a-z0-9]{12})/i);
if(fromLink){sync={code:fromLink[1].toLowerCase(),at:0};saveSync();history.replaceState(null,'',location.pathname);}

/* Quand on quitte l'app : on envoie tout de suite ce qui n'est pas encore parti.
   Sur iPhone, `visibilitychange` est le seul signal fiable (pagehide ne se declenche
   souvent pas quand on revient a l'ecran d'accueil). */
function flush(){
  if(!sync.code||!navigator.sendBeacon)return;
  clearTimeout(pushTimer);
  try{navigator.sendBeacon('api/sync',new Blob([JSON.stringify({code:sync.code,state})],{type:'application/json'}));}catch{}
}
addEventListener('pagehide',flush);
/* Quand on revient sur l'app sans qu'elle se recharge (iPhone qui la garde en memoire,
   onglet laisse ouvert sur le PC) : on recupere ce que l'autre appareil a fait entre-temps. */
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){flush();return;}
  if(sync.code&&Date.now()-sync.at>20000)doSync(true,true);
});

formatHelp();stats();renderSync();start(dueCards().length?'review':'new');
if(sync.code)doSync(true,true);
