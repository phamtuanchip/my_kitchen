'use strict';
const el=id=>document.getElementById(id);
const data=[
 {name:'Trái cây',icon:'🍓',tint:'#ffd7cb',list:[['xoai','Xoài','🥭','mango'],['dau','Dâu tây','🍓','fruit'],['vietquat','Việt quất','🫐','pop'],['dua','Dưa hấu','🍉','melon'],['nho','Nho tím','🍇','grape']]},
 {name:'Đồ ngọt',icon:'🍮',tint:'#ffebaa',list:[['flan','Bánh flan','🍮','soft'],['mochi','Mochi','🍡','soft'],['kem','Kem vani','🍦','soft'],['banh','Bánh kem','🍰','soft'],['biscuit','Bánh quy','🍪','crunch']]},
 {name:'Món mặn',icon:'🥟',tint:'#d9efd4',list:[['sushi','Sushi','🍣','soft'],['hacao','Há cảo','🥟','soft'],['com','Cơm nắm','🍙','soft'],['tempura','Tôm tempura','🍤','crunch'],['khoai','Khoai tây chiên','🍟','crunch']]},
 {name:'Đồ uống',icon:'🧋',tint:'#e8d9fa',list:[['taro','Trà sữa','🧋','sip'],['sinh','Sinh tố dâu','🥤','sip'],['mat','Trà xanh','🍵','sip'],['sua','Sữa tươi','🥛','sip'],['dua2','Nước dừa','🥥','sip']]}
];
const key='bepmay.book.v1'; const volKey='bepmay.audio.v1'; const musicKey='bepmay.music.v1'; const handKey='bepmay.hand.v1'; const voiceKey='bepmay.voice.v1';
const all=data.flatMap(g=>g.list.map(f=>({f,tint:g.tint})));
let seen=new Set(), enabled=true, musicOn=true, hand='right', voiceOn=true;
try{const raw=JSON.parse(localStorage.getItem(key)||'[]'); if(Array.isArray(raw))seen=new Set(raw.filter(k=>all.some(a=>a.f[0]===k))); enabled=localStorage.getItem(volKey)!=='off'; musicOn=localStorage.getItem(musicKey)!=='off'; hand=localStorage.getItem(handKey)==='left'?'left':'right'; voiceOn=localStorage.getItem(voiceKey)!=='off'}catch(_){}
function save(k,v){try{localStorage.setItem(k,v)}catch(_){}}
const track=el('musictrack');
track.volume=.26;
let interacted=false;
function syncMusic(){
 el('music').setAttribute('aria-pressed',String(musicOn));
 el('music').textContent=musicOn?'♫':'♫̸';
 el('music').title=musicOn?'Tắt nhạc nền':'Bật nhạc nền';
 if(musicOn&&interacted&&!document.hidden){ if(track.paused)track.play().catch(()=>{}); }
 else track.pause();
}
function musicGesture(e){
 if(e.target.closest&&e.target.closest('#music'))return;
 if(!interacted||(musicOn&&track.paused)){interacted=true;syncMusic();}
}
document.addEventListener('pointerup',musicGesture);
document.addEventListener('click',musicGesture);
document.addEventListener('keydown',musicGesture);
document.addEventListener('visibilitychange',syncMusic);
el('music').onclick=()=>{interacted=true;musicOn=!musicOn;save(musicKey,musicOn?'on':'off');syncMusic()};
syncMusic();
let category=0; const picks=[0,0,0,0]; let plate=[]; let drag=null; let ctx=null, fxBus=null;
let tasting=null;
// [time offset, duration, noise centre, noise level, bell start, bell end, bell level, resonance].
const FX={
 tab:[[0,.10,730,.045,710,430,.028,1.2]],
 scoop:[[0,.11,2050,.10,1330,850,.075,3],[.05,.22,1120,.09,0,0,0,1],[.23,.07,1700,.057,0,0,0,1.4]],
 dropSoft:[[0,.14,480,.11,210,111,.055,1],[.065,.11,860,.045,1500,1090,.063,4]],
 dropCrisp:[[0,.06,3200,.14,1630,1200,.046,2],[.043,.083,2250,.10,1050,780,.053,3],[.122,.075,1870,.05,0,0,0,1]],
 dropJuicy:[[0,.13,1550,.11,420,170,.054,2],[.065,.09,2390,.079,1530,990,.045,3]],
 dropDrink:[[0,.11,1650,.07,1860,1510,.05,5],[.07,.18,1160,.11,620,395,.035,2],[.19,.09,760,.08,500,291,.031,2]],
 soft:[[0,.19,660,.12,214,133,.035,1],[.38,.17,550,.10,0,0,0,1],[.79,.19,710,.10,235,155,.030,1],[1.18,.14,610,.10,0,0,0,1],[1.60,.15,660,.09,200,143,.028,1]],
 fruit:[[0,.065,3650,.20,830,490,.04,2],[.075,.12,1680,.14,380,260,.033,1.4],[.43,.067,3430,.18,720,435,.038,2],[.50,.09,1520,.11,320,210,.037,1.3],[.90,.085,2850,.17,650,475,.032,2],[1.31,.05,3700,.15,530,330,.028,2],[1.38,.12,1250,.12,310,185,.032,1.2],[1.76,.10,1980,.10,318,220,.027,1.4]],
 // Mango: soft pressure and pulp, no high-frequency crack.
 mango:[[0,.16,670,.15,250,160,.047,1.1],[.10,.15,1080,.068,328,217,.024,1.6],[.52,.18,620,.118,221,143,.034,1.2],[.96,.23,880,.081,285,168,.029,1.4],[1.39,.17,580,.081,195,121,.029,1.2]],
 // Watermelon: one crisp break, then lower, wetter pulses that soften.
 melon:[[0,.05,3940,.25,970,650,.044,1.3],[.036,.116,2280,.16,450,239,.044,2],[.112,.16,1290,.11,620,331,.025,4],[.46,.075,3160,.17,0,0,0,1.45],[.502,.17,1210,.13,440,259,.033,3],[.98,.08,2640,.13,0,0,0,1.6],[1.04,.17,1120,.12,400,240,.03,3],[1.51,.092,1990,.09,0,0,0,1.4],[1.56,.20,710,.08,334,192,.03,2.4]],
 // Grape: taut skin pops once; the rest is mostly juice and soft chewing.
 grape:[[0,.038,3170,.17,1430,500,.104,3.4],[.033,.090,1600,.13,645,238,.062,4.8],[.16,.15,1120,.094,321,180,.033,2],[.53,.21,860,.10,274,168,.03,1.8],[.99,.18,690,.084,279,151,.028,1.6],[1.40,.16,750,.07,230,124,.023,1.5]],
 pop:[[0,.08,2880,.15,950,470,.056,2],[.11,.12,1360,.12,430,250,.039,2],[.49,.073,2830,.14,880,401,.046,2],[.90,.09,1995,.12,775,353,.040,2],[1.37,.065,2450,.15,780,370,.041,2],[1.49,.14,1100,.09,330,160,.035,1.6]],
 crunch:[[0,.105,4620,.25,0,0,0,1.4],[.064,.07,2770,.17,0,0,0,1.2],[.39,.094,4300,.23,0,0,0,1.6],[.51,.072,2300,.16,0,0,0,1.1],[.85,.115,4000,.21,0,0,0,1.5],[1.22,.10,3180,.19,0,0,0,1.5],[1.61,.077,4220,.17,0,0,0,1.5],[1.74,.08,2120,.12,0,0,0,1.1]],
 sip:[[0,.46,1530,.14,540,285,.06,5],[.31,.17,950,.11,459,328,.048,3],[.65,.49,1310,.15,511,250,.055,4],[.91,.11,780,.11,440,221,.054,5],[1.15,.51,1640,.14,490,275,.057,4],[1.55,.105,890,.12,510,260,.065,5]]
};
const TASTE_MS={soft:1840,mango:1690,fruit:2030,melon:2030,grape:1700,pop:1890,crunch:2050,sip:1770};
function audio(type){
 if(!enabled)return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!ctx){ctx=new AC();fxBus=ctx.createGain();fxBus.gain.value=.85;fxBus.connect(ctx.destination);}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const now=ctx.currentTime+.018;
  for(const [offset,duration,centre,noiseGain,f0,f1,toneGain,q] of FX[type]||FX.tab){
   const t=now+offset,r=ctx.sampleRate;
   const noise=ctx.createBuffer(1,Math.ceil(r*duration),r), samples=noise.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1;
   const src=ctx.createBufferSource();src.buffer=noise;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=centre;filter.Q.value=q;
   if(type==='sip'||((type==='grape'||type==='melon')&&centre<1800))filter.frequency.exponentialRampToValueAtTime(centre*.66,t+duration);
   const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,t);
   gain.gain.linearRampToValueAtTime(noiseGain,t+Math.min(.024,duration*.24));
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   src.connect(filter);filter.connect(gain);gain.connect(fxBus);src.start(t);src.stop(t+duration);
   if(toneGain){
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type==='sip'?'triangle':'sine';
    o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(toneGain,t+.008);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(fxBus);o.start(t);o.stop(t+duration);
   }
  }
 }catch(_){}
}
function animateOnce(node,cl){
 node.classList.remove(cl);void node.offsetWidth;node.classList.add(cl);
}
function isCrisp(type){return type==='crunch';}
function isJuicy(type){return ['fruit','pop','melon','grape'].includes(type);}
function updateHand(){
 document.querySelector('main').dataset.hand=hand;
 el('handed').textContent=hand==='left'?'Tay trái':'Tay phải';
 el('handed').title=hand==='left'?'Đổi sang tay phải':'Đổi sang tay trái';
}
el('handed').onclick=()=>{
 if(drag)return;
 hand=hand==='left'?'right':'left';
 save(handKey,hand);updateHand();
 setHint('Giữ cán thìa, đưa đầu thìa vào tô rồi thả món lên đĩa.');
};
updateHand();
const voicePlayer=el('mayvoice'), caption=el('voice-caption');
const voiceBank=window.BEP_VOICE||{};
const bags=new Map(), lastClips=new Map();
let activeVoice=null, capTimer;
function pickVoice(key){
 const clips=voiceBank[key]; if(!clips||clips.length===0)return null;
 let bag=bags.get(key);
 if(!bag||bag.length===0){
  bag=[...clips];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(bag.length>1&&bag[bag.length-1]===lastClips.get(key)) [bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];
  bags.set(key,bag);
 }
 const clip=bag.pop();lastClips.set(key,clip);return clip;
}
function updateVoice(){
 el('voice').setAttribute('aria-pressed',String(voiceOn));
 el('voice').textContent=voiceOn?'🗨':'🗨̸';
 el('voice').title=voiceOn?'Tắt giọng Mây':'Bật giọng Mây';
}
function endVoice(q){
 if(activeVoice!==q)return;
 activeVoice=null;clearTimeout(q.timer);cancelAnimationFrame(q.frame);
 voicePlayer.onloadedmetadata=null;voicePlayer.onseeked=null;voicePlayer.onerror=null;
 voicePlayer.pause();track.volume=.26;renderActions();
}
function speakFood(clip){
 if(!clip)return;
 const [bank,start,duration,text]=clip;
 clearTimeout(capTimer);caption.textContent=text;caption.hidden=false;
 capTimer=setTimeout(()=>caption.hidden=true,Math.max(2000,1000*duration+610));
 if(!voiceOn)return;
 const q={frame:0,timer:0};activeVoice=q;renderActions();
 q.timer=setTimeout(()=>endVoice(q),Math.max(5500,1000*duration+2400));
 voicePlayer.onerror=()=>endVoice(q);
 const stopAt=start+duration;
 const playing=()=>{
  if(activeVoice!==q)return;
  track.volume=.12;
  voicePlayer.play().then(()=>{
   if(activeVoice!==q)return;
   const tick=()=>{
    if(activeVoice!==q)return;
    if(voicePlayer.currentTime>=stopAt||voicePlayer.ended){endVoice(q);return;}
    q.frame=requestAnimationFrame(tick);
   };q.frame=requestAnimationFrame(tick);
  }).catch(()=>endVoice(q));
 };
 const seek=()=>{
  if(activeVoice!==q)return;
  if(Math.abs(voicePlayer.currentTime-start)<.015){playing();return;}
  voicePlayer.onseeked=()=>{voicePlayer.onseeked=null;playing()};
  try{voicePlayer.currentTime=start}catch(_){endVoice(q)}
 };
 if(voicePlayer.dataset.bank!==String(bank)){
  voicePlayer.dataset.bank=String(bank);
  voicePlayer.onloadedmetadata=()=>{voicePlayer.onloadedmetadata=null;seek()};
  voicePlayer.src='voice/may-'+bank+'.ogg';
  voicePlayer.load();
 }else if(voicePlayer.readyState>=1){seek();}
 else{voicePlayer.onloadedmetadata=()=>{voicePlayer.onloadedmetadata=null;seek()};voicePlayer.load();}
}
el('voice').onclick=()=>{
 voiceOn=!voiceOn;save(voiceKey,voiceOn?'on':'off');updateVoice();
 if(!voiceOn&&activeVoice)endVoice(activeVoice);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&activeVoice)endVoice(activeVoice)});
updateVoice();
function food(f){const s=document.createElement('span');s.className='food';s.textContent=f[2];s.title=f[1];return s;}
function renderBowl(){
 const list=data[category].list;el('foods').replaceChildren(...Array.from({length:8},(_,i)=>{
  const s=food(list[(picks[category]+i)%list.length]);s.style.transform='rotate('+([-13,11,4,-9,5,-14,8,-3][i])+'deg)';return s;
 }));
}
function setHint(s){el('hint').textContent=s;}
function renderActions(){
 el('taste').disabled=!plate.length||!!activeVoice||!!tasting;
 el('taste').textContent=tasting?(tasting.type==='sip'?'Mây đang uống…':'Mây đang nhai…'):(plate[0]?.[3]==='sip'?'Uống thử':'Nếm thử');
 const served=el('served');served.replaceChildren(...plate.map((f,i)=>{
  const s=food(f);s.dataset.index=String(i);return s;
 }));
 el('categories').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===category)));
 el('audio').setAttribute('aria-pressed',String(enabled));el('audio').textContent=enabled?'🔊':'🔇';el('audio').title=enabled?'Tắt tiếng ASMR':'Bật tiếng ASMR';
}
function catchFood(){const list=data[category].list;return list[picks[category]++%list.length];}
function add(f){
 if(plate.length>=5){setHint('Đĩa đầy rồi, cho Mây nếm nhé!');return;}
 plate.push(f);
 audio(f[3]==='sip'?'dropDrink':isJuicy(f[3])?'dropJuicy':isCrisp(f[3])?'dropCrisp':'dropSoft');
 renderActions();animateOnce(el('plate'),'landing');setHint(f[3]==='sip'?'Đã rót xong. Cho Mây uống thử nhé!':'Kéo món về phía Mây hoặc bấm Nếm thử.');
}
function stopTasting(q, speak){
 if(tasting!==q)return;
 tasting=null;clearTimeout(q.timer);
 const cat=el('cat');
 cat.classList.remove('chew','sip');el('taste-food').textContent='';
 track.volume=.26;
 if(!speak){renderActions();return;}
 animateOnce(cat,'happy');
 setHint('Mây vừa '+(q.type==='sip'?'uống ':'nếm ')+q.food[1].toLocaleLowerCase('vi')+'! '+(q.clip?q.clip[3]:'Múc thêm cho Mây nhé!'));
 renderActions();speakFood(q.clip);
}
function taste(i){
 if(i<0||i>=plate.length||activeVoice||tasting)return;
 const [f]=plate.splice(i,1), clip=pickVoice(f[0]), type=f[3], ms=TASTE_MS[type]||1900;
 seen.add(f[0]);save(key,JSON.stringify([...seen]));
 const cat=el('cat'), action=type==='sip'?'hút ':'nhai ';
 tasting={type,food:f,clip,timer:0};
 const q=tasting;el('taste-food').textContent=f[2];animateOnce(el('taste-food'),'morsel');
 cat.style.setProperty('--taste-time',ms+'ms');
 caption.hidden=true;clearTimeout(capTimer);cat.classList.remove('happy','chew','sip');
 animateOnce(cat,type==='sip'?'sip':'chew');
 setHint('Mây đang '+action+f[1].toLocaleLowerCase('vi')+'…');
 if(enabled)track.volume=.17;
 audio(type);renderActions();
 q.timer=setTimeout(()=>stopTasting(q,true),ms);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tasting)stopTasting(tasting,false)});
function inside(e,target){const b=target.getBoundingClientRect();return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;}
function start(e,source,i=-1){
 if(drag || (e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();
 drag={id:e.pointerId,source,i,startX:e.clientX,startY:e.clientY,fromBowl:false,loaded:null};
 e.currentTarget.setPointerCapture(e.pointerId);
 if(source==='plate'){
  const s=food(plate[i]); s.classList.add('ghost'); document.body.appendChild(s); drag.ghost=s;
 }else {
  const s=el('spoon'), box=s.getBoundingClientRect();
  drag.offX=(box.left+box.right)/2-e.clientX;
  drag.offY=(box.top+box.bottom)/2-e.clientY;
  s.classList.add('dragging');
 }
 move(e);
}
function tipInside(target){
 const b=el('spoon-tip').getBoundingClientRect();
 return inside({clientX:(b.left+b.right)/2,clientY:(b.top+b.bottom)/2},target);
}
function loadScoop(){
 if(!drag||drag.loaded||drag.source!=='bowl') return;
 drag.fromBowl=true;const list=data[category].list;drag.loaded=list[picks[category]%list.length];
 const s=el('spoon');s.classList.add('loaded');const m=food(drag.loaded);m.classList.add('scoop-pop');s.append(m);audio('scoop');
 el('plate').classList.add('ready');
}
function move(e){
 if(!drag||e.pointerId!==drag.id)return;
 if(drag.source==='bowl'){
  const s=el('spoon');s.style.left=(e.clientX+drag.offX)+'px';s.style.top=(e.clientY+drag.offY)+'px';
  if(tipInside(el('bowl')))loadScoop();
 }else {
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
 }
}
function end(e,cancel=false){
 if(!drag||e.pointerId!==drag.id)return;
 if(!cancel&&drag.source==='bowl')move(e);
 const d=drag;drag=null;
 const moved=Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>15;
 if(d.source==='bowl'){
  const overPlate=tipInside(el('plate'));
  const s=el('spoon');s.removeAttribute('style');s.classList.remove('dragging','loaded');s.querySelectorAll('.food').forEach(n=>n.remove());
  el('plate').classList.remove('ready');
  if(!cancel&&d.fromBowl&&overPlate){
   if(plate.length<5){add(catchFood());renderBowl()}else setHint('Đĩa đầy rồi, cho Mây nếm nhé!');
  }
 }else{
  d.ghost.remove();
  if(!cancel&&(!moved||inside(e,el('cat'))))taste(d.i);
 }
}
const grip=el('spoon-grip');
grip.addEventListener('pointerdown',e=>start(e,'bowl'));
grip.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(plate.length<5){audio('scoop');add(catchFood());renderBowl()}}});
el('plate').addEventListener('pointerdown',e=>{if(!plate.length||activeVoice||tasting)return; const i=Number(e.target.closest('[data-index]')?.dataset.index??0);start(e,'plate',i);});
for(const id of ['spoon-grip','plate']){
 el(id).addEventListener('pointermove',move);el(id).addEventListener('pointerup',e=>end(e));
 el(id).addEventListener('pointercancel',e=>end(e,true));el(id).addEventListener('lostpointercapture',e=>end(e,true));
}
el('taste').onclick=()=>taste(0);
el('audio').onclick=()=>{enabled=!enabled;save(volKey,enabled?'on':'off');if(fxBus)fxBus.gain.value=enabled?.85:0;renderActions();audio('tab');};
data.forEach((g,i)=>{
 const b=document.createElement('button');b.style.setProperty('--tint',g.tint);
 const icon=document.createElement('span');icon.className='ico';icon.setAttribute('aria-hidden','true');icon.textContent=g.icon;
 const label=document.createElement('span');label.textContent=g.name;b.append(icon,label);
 b.onclick=()=>{category=i;audio('tab');renderBowl();renderActions();setHint('Múc '+g.name.toLocaleLowerCase('vi')+' vào đĩa bằng cán thìa.');};
 el('categories').append(b);
});
const book=el('book');
function openBook(){
 el('count').textContent=seen.size+'/'+all.length+' món đã nếm';
 el('entries').replaceChildren(...all.map(({f,tint})=>{
  const got=seen.has(f[0]);const card=document.createElement('div');card.className='card'+(got?'':' locked');card.style.setProperty('--tint',tint);
  const ico=document.createElement('span');ico.textContent=got?f[2]:'·';card.append(ico,got?f[1]:'Chưa nếm');return card;
 }));
 if(book.showModal)book.showModal();else book.setAttribute('open','');
 audio('tab');
}
function closeBook(){if(book.close)book.close();else book.removeAttribute('open');}
el('openbook').onclick=openBook;el('closebook').onclick=closeBook;
book.addEventListener('click',e=>{if(e.target===book){const b=book.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeBook();}});
renderBowl();renderActions();
