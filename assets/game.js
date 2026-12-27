'use strict';
const el=id=>document.getElementById(id);
const data=[
 {name:'Trái cây',icon:'🍓',tint:'#ffd7cb',list:[['xoai','Xoài','🥭','mango'],['dau','Dâu tây','🍓','fruit'],['vietquat','Việt quất','🫐','pop'],['dua','Dưa hấu','🍉','melon'],['nho','Nho tím','🍇','grape']]},
 {name:'Đồ ngọt',icon:'🍮',tint:'#ffebaa',list:[['flan','Bánh flan','🍮','soft'],['mochi','Mochi','🍡','soft'],['kem','Kem vani','🍦','soft'],['banh','Bánh kem','🍰','soft'],['biscuit','Bánh quy','🍪','crunch']]},
 {name:'Món mặn',icon:'🥟',tint:'#d9efd4',list:[['sushi','Sushi','🍣','soft'],['hacao','Há cảo','🥟','soft'],['com','Cơm nắm','🍙','soft'],['tempura','Tôm tempura','🍤','crunch'],['khoai','Khoai tây chiên','🍟','crunch']]},
 {name:'Đồ uống',icon:'🧋',tint:'#e8d9fa',list:[['taro','Trà sữa','🧋','sip'],['sinh','Sinh tố dâu','🥤','sip'],['mat','Trà xanh','🍵','sip'],['sua','Sữa tươi','🥛','sip'],['dua2','Nước dừa','🥥','sip']]}
];
// UI labels follow the device until the player chooses a language.
const languageKey='bepmay.language.v1';
let english=/^en(?:-|$)/i.test(navigator.language);
try {
 const saved=localStorage.getItem(languageKey);
 if(saved==='vi'||saved==='en')english=saved==='en';
} catch (_) {}
const tr=(vi,en)=>english?en:vi;
const kitchenCopy={
 'Bếp Mây':'Little Kitchen Studio','Chọn bạn thú':'Choose a friend',
 'Đổi tay cầm thìa':'Switch spoon hand','Nhạc nền':'Music','Giọng bạn thú':'Voice',
 'Âm thanh ASMR':'Sound effects','Sổ món đã nếm':'Food book','Sổ món':'Food book',
 'Gian bếp':'Kitchen','Cán thìa: giữ để nhấc và kéo':'Hold and drag the spoon handle',
 'Cầm vào cán thìa':'Hold the handle','Đĩa đã múc':'Serving plate','Gợi ý món':'Suggest',
 'Bỏ vào đĩa':'Add to plate','Nhóm món':'Food groups','Đóng':'Close',
 'Đóng sổ':'Close book','Sổ món của bạn thú':'My food book','Lọc sổ món':'Filter dishes',
 'Tất cả':'All','★ Yêu thích':'★ Favourites',
 'Chưa có món yêu thích. Sau khi nếm, bấm ☆ vào món bé thích nhé!':'After tasting a dish, tap ☆ to add it here!',
 'Giữ cán thìa, đưa đầu thìa vào tô rồi đưa tới miệng hoặc đĩa.':'Drag the spoon into the bowl, then to the mouth or plate.'
};
const staticCopy=[];
const texts=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(texts.nextNode()){
 const node=texts.currentNode, vi=node.data.trim();
 if(Object.prototype.hasOwnProperty.call(kitchenCopy,vi))staticCopy.push(()=>node.data=tr(vi,kitchenCopy[vi]));
}
for(const item of document.querySelectorAll('[aria-label],[title]')){
 for(const attr of ['aria-label','title']){
  const vi=item.getAttribute(attr);
  if(vi && Object.prototype.hasOwnProperty.call(kitchenCopy,vi))staticCopy.push(()=>item.setAttribute(attr,tr(vi,kitchenCopy[vi])));
 }
}
const key='bepmay.book.v1'; const volKey='bepmay.audio.v1'; const musicKey='bepmay.music.v1'; const handKey='bepmay.hand.v1'; const voiceKey='bepmay.voice.v1';
const all=data.flatMap(g=>g.list.map(f=>({f,tint:g.tint})));
let seen=new Set(), enabled=true, musicOn=true, hand='right', voiceOn=true;
try{const raw=JSON.parse(localStorage.getItem(key)||'[]'); if(Array.isArray(raw))seen=new Set(raw.filter(k=>all.some(a=>a.f[0]===k))); enabled=localStorage.getItem(volKey)!=='off'; musicOn=localStorage.getItem(musicKey)!=='off'; hand=localStorage.getItem(handKey)==='left'?'left':'right'; voiceOn=localStorage.getItem(voiceKey)!=='off'}catch(_){}
const favoriteKey='bepmay.favorites.v1', bookFilterKey='bepmay.bookFilter.v1';
let favoriteOnly=false, favorites=new Set();
try{
 const raw=JSON.parse(localStorage.getItem(favoriteKey)||'[]');
 if(Array.isArray(raw))favorites=new Set(raw.filter(id=>seen.has(id)));
}catch(_){}
try{favoriteOnly=localStorage.getItem(bookFilterKey)==='favorites';}catch(_){}
function save(k,v){try{localStorage.setItem(k,v)}catch(_){}}
const track=el('musictrack');
track.volume=.26;
let interacted=false;
function syncMusic(){
 el('music').setAttribute('aria-pressed',String(musicOn));
 el('music').textContent=musicOn?'♫':'♫̸';
 el('music').title=musicOn?tr('Tắt nhạc nền','Mute music'):tr('Bật nhạc nền','Play music');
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
let category=0; let suggestion=null, lastSuggestion=null; let plate=[]; let drag=null; let dragFrame=0;
const bowlSlots=data.map(group=>Array.from({length:8},(_,i)=>group.list[i%group.list.length]));
const nextSlot=data.map(group=>8%group.list.length); let ctx=null, fxBus=null;
let tasting=null;
const TASTE_MS={soft:1840,mango:1690,fruit:2030,melon:2030,grape:1700,pop:1890,crunch:2050,sip:1770};
let fxBuffer=null,fxLoading=false,queuedFx=null;
function warmFx(){
 if(!enabled||fxLoading||fxBuffer||!window.BEP_FX)return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!ctx){ctx=new AC();fxBus=ctx.createGain();fxBus.gain.value=enabled?.93:0;fxBus.connect(ctx.destination);}
  fxLoading=true;
  const packed=atob(window.BEP_FX.ogg),bytes=new Uint8Array(packed.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=packed.charCodeAt(i);
  ctx.decodeAudioData(bytes.buffer).then(buffer=>{
   fxBuffer=buffer;delete window.BEP_FX.ogg;const q=queuedFx;queuedFx=null;
   if(q&&performance.now()-q.time<220)audio(q.type);
  }).catch(()=>{}).finally(()=>{fxLoading=false});
 }catch(_){fxLoading=false;}
}
if('requestIdleCallback' in window)requestIdleCallback(warmFx,{timeout:650});else setTimeout(warmFx,120);
function audio(type){
 if(!enabled)return;
 if(!ctx||!fxBuffer){queuedFx={type,time:performance.now()};warmFx();return;}
 try{
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const cue=window.BEP_FX.clips[type];if(!cue)return;
  const source=ctx.createBufferSource();source.buffer=fxBuffer;
  if(tasting?.type===type)source.playbackRate.value={cat:1,dog:1.1,bear:.91}[pal];
  source.connect(fxBus);source.start(0,cue[0],cue[1]);
 }catch(_){}
}
function animateOnce(node,cl){
 node.classList.remove(cl);void node.offsetWidth;node.classList.add(cl);
}
function isCrisp(type){return type==='crunch';}
function isJuicy(type){return ['fruit','pop','melon','grape'].includes(type);}
function updateHand(){
 document.querySelector('main').dataset.hand=hand;
 el('handed').textContent=hand==='left'?tr('Tay trái','Left'):tr('Tay phải','Right');
 el('handed').title=hand==='left'?tr('Đổi sang tay phải','Switch to right hand'):tr('Đổi sang tay trái','Switch to left hand');
}
el('handed').onclick=()=>{
 if(drag)return;
 hand=hand==='left'?'right':'left';
 save(handKey,hand);updateHand();
 setHint('Giữ cán thìa, đưa đầu thìa vào tô rồi đưa tới miệng hoặc đĩa.');
};
updateHand();
const voicePlayer=el('mayvoice'), caption=el('voice-caption');
const voiceBank=window.BEP_VOICE||{};
const bags=new Map(), lastClips=new Map();
let activeVoice=null, capTimer;
function pickVoice(key){
 const clips=(english?window.BEP_VOICE_EN:voiceBank)[key]?.filter(c=>!/\bMây\b/i.test(c[3])); if(!clips||clips.length===0)return null;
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
 el('voice').title=voiceOn?tr('Tắt giọng bạn thú','Mute voice'):tr('Bật giọng bạn thú','Turn on voice');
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
   // Rendering may stall while the decoder continues into the next line.
   clearTimeout(q.timer);
   const remaining=Math.min(duration,Math.max(0,stopAt-voicePlayer.currentTime));
   q.timer=setTimeout(()=>endVoice(q),Math.ceil(remaining*1000)+25);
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
  voicePlayer.src=tr('voice/may-','voice/en-')+bank+'.ogg';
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
 el('foods').replaceChildren(...bowlSlots[category].map((f,i)=>{
  const node=food(f);node.dataset.slot=String(i);node.dataset.foodId=f[0];
  if(f[0]===suggestion)node.classList.add('suggested');
  node.style.transform='rotate('+([-13,11,4,-9,5,-14,8,-3][i])+'deg)';return node;
 }));
}
function refillSlot(cat,slot){
 const slots=bowlSlots[cat],list=data[cat].list,old=slots[slot];
 const seenNow=new Set(slots.filter((_,i)=>i!==slot).map(f=>f[0]));
 // Keep each flavour present in the bowl while replenishing the piece that moved.
 let next=list.find(f=>!seenNow.has(f[0]))||list[nextSlot[cat]++%list.length];
 if(next===old&&seenNow.size===list.length)next=list[nextSlot[cat]++%list.length];
 slots[slot]=next;
}
const pals={cat:['Mèo','🐱'],dog:['Chó','🐶'],bear:['Gấu bông','🧸']};
const palKey='bepmay.pal.v1';
let pal='cat';
try{
 const saved=localStorage.getItem(palKey);
 if(Object.keys(pals).includes(saved))pal=saved;
}catch(_){}
function showPal(){
 const [name,icon]=pals[pal];
 el('cat').dataset.pal=pal;
 el('cat').setAttribute('aria-label',tr(name+' đầu bếp','Chef '+name));
 el('friends').textContent=icon;
 el('friends').title=tr('Chọn bạn thú · ','Choose a friend · ')+name;
 for(const b of el('portraits').children)b.setAttribute('aria-pressed',String(b.dataset.pal===pal));
}
for(const [id,[name]] of Object.entries(pals)){
 const b=document.createElement('button'),svg=el('cat').querySelector('svg').cloneNode(true);
 svg.querySelectorAll('defs,.bite,.sip-straw').forEach(node=>node.remove());
 b.dataset.pal=id;b.append(svg,name);
 b.onclick=()=>{
  if(drag||tasting||activeVoice)return;
  pal=id;save(palKey,id);showPal();el('chooser').close();
  setHint(english?'Scoop something for '+friendName()+'!':'Múc món cho '+friendName()+' nhé!');audio('tab');
 };
 el('portraits').append(b);
}
showPal();
// A captured touch drag can suppress the next compatibility click.
function onTap(button, run) {
 let lastTouch=-Infinity;
 button.onpointerup=e=>{
  if(e.pointerType!=='touch'||!e.isPrimary||drag||
     !button.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
  lastTouch=e.timeStamp;
  run();
 };
 button.onclick=e=>{if(e.detail===0||e.timeStamp-lastTouch>450)run();};
}
onTap(el('friends'),()=>{
 if(!drag&&!tasting&&!activeVoice)el('chooser').showModal();
});
function friendName(){return english?pals[pal][0]:'bạn '+pals[pal][0].toLowerCase();}
function setHint(s){el('hint').textContent=english&&kitchenCopy[s]||s;}
function renderActions(){
 const pick=el('suggest-pick');
 pick.hidden=!suggestion;
 pick.disabled=plate.length>=5;
 el('taste').disabled=!plate.length||!!activeVoice||!!tasting;
 el('taste').textContent=tasting?(pals[pal][0]+' ')+(tasting.type==='sip'? tr('đang uống…','is drinking…'):tr('đang nhai…','is chewing…')):(plate[0]?.[3]==='sip'?tr('Uống thử','Drink'):tr('Nếm thử','Taste'));
 const served=el('served');served.replaceChildren(...plate.map((f,i)=>{
  const s=food(f);s.dataset.index=String(i);s.dataset.foodId=f[0];return s;
 }));
 el('categories').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===category)));
 el('audio').setAttribute('aria-pressed',String(enabled));el('audio').textContent=enabled?'🔊':'🔇';el('audio').title=enabled?tr('Tắt tiếng ASMR','Mute effects'):tr('Bật tiếng ASMR','Turn on effects');
}

function add(f){
 if(plate.length>=5){setHint(english? 'The plate is full. Time to taste!':'Đĩa đầy rồi, cho '+friendName()+' nếm nhé!');return;}
 if(suggestion===f[0]){suggestion=null;renderBowl();}
 plate.push(f);
 audio(f[3]==='sip'?'dropDrink':isJuicy(f[3])?'dropJuicy':isCrisp(f[3])?'dropCrisp':'dropSoft');
 renderActions();animateOnce(el('plate'),'landing');setHint(english?(f[3]==='sip'?'Tap Drink to take a sip.':'Drag food to '+friendName()+' or tap Taste.'):f[3]==='sip'?'Đã rót xong. Cho '+friendName()+' uống thử nhé!':'Kéo món về phía '+friendName()+' hoặc bấm Nếm thử.');
}
function stopTasting(q, speak){
 if(tasting!==q)return;
 tasting=null;clearTimeout(q.timer);
 const cat=el('cat');
 cat.classList.remove('chew','sip');el('taste-food').textContent='';
 track.volume=.26;
 if(!speak){renderActions();return;}
 animateOnce(cat,'happy');
 setHint(english?friendName()+' tried '+q.food[1].toLowerCase()+'! '+(q.clip?q.clip[3]:'Scoop more!'):'Bạn '+pals[pal][0].toLowerCase()+' vừa '+(q.type==='sip'?'uống ':'nếm ')+q.food[1].toLocaleLowerCase('vi')+'! '+(q.clip?q.clip[3]:'Múc thêm nhé!'));
 renderActions();speakFood(q.clip);
}
function taste(i){
 if(drag||i<0||i>=plate.length||activeVoice||tasting)return;
 serve(plate.splice(i,1)[0]);
}
function serve(f){
 const clip=pickVoice(f[0]), type=f[3], ms=TASTE_MS[type]||1900;
 seen.add(f[0]);save(key,JSON.stringify([...seen]));
 const cat=el('cat'), action=type==='sip'?'hút ':'nhai ';
 tasting={type,food:f,clip,timer:0};
 const q=tasting;el('taste-food').textContent=f[2];animateOnce(el('taste-food'),'morsel');
 cat.style.setProperty('--taste-time',ms+'ms');
 caption.hidden=true;clearTimeout(capTimer);cat.classList.remove('happy','chew','sip');
 animateOnce(cat,type==='sip'?'sip':'chew');
 setHint(english?friendName()+(type==='sip'?' is drinking ':' is chewing ')+f[1].toLowerCase()+'…':'Bạn '+pals[pal][0].toLowerCase()+' đang '+action+f[1].toLocaleLowerCase('vi')+'…');
 if(enabled)track.volume=.17;
 audio(type);renderActions();
 q.timer=setTimeout(()=>stopTasting(q,true),ms);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tasting)stopTasting(tasting,false)});
function insidePoint(x,y,r,slop=0){return x>=r.left-slop&&x<=r.right+slop&&y>=r.top-slop&&y<=r.bottom+slop;}
function centerOf(b){return {x:(b.left+b.right)/2,y:(b.top+b.bottom)/2};}
function firstHit(sx,sy,x,y,items){
 let best=null,bestT=Infinity,bestDist=Infinity;
 const dx=x-sx,dy=y-sy,len=dx*dx+dy*dy;
 for(const item of items){
  const ax=sx-item.x,ay=sy-item.y,r=item.radius;
  const initial=ax*ax+ay*ay-r*r;
  let t=0;
  if(initial>0){
   if(!len)continue;
   const halfB=ax*dx+ay*dy, disc=halfB*halfB-len*initial;
   if(disc<0)continue;
   t=(-halfB-Math.sqrt(disc))/len;
   if(t<0||t>1)continue;
  }
  const dist=(sx+dx*t-item.x)**2+(sy+dy*t-item.y)**2;
  if(t<bestT-1e-5||(Math.abs(t-bestT)<=1e-5&&dist<bestDist)){best=item;bestT=t;bestDist=dist;}
 }
 return best;
}
function start(e,source,i=-1){
 if(drag||(e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();
 try{if(e.currentTarget.setPointerCapture)e.currentTarget.setPointerCapture(e.pointerId);}catch(_){return;}
 const x=e.clientX,y=e.clientY;
 const d={id:e.pointerId,source,i,x,y,lastX:x,lastY:y,startX:x,startY:y,samples:[]};
 if(source==='plate'){
  d.catBox=el('cat').getBoundingClientRect();
  const g=food(plate[i]);g.classList.add('ghost');document.body.appendChild(g);d.ghost=g;
 }else{
  const spoon=el('spoon'), tip=centerOf(el('spoon-tip').getBoundingClientRect()),c=centerOf(spoon.getBoundingClientRect());
  d.tipX=tip.x-x;d.tipY=tip.y-y;d.offX=c.x-x;d.offY=c.y-y;d.spoon=spoon;d.cat=category;
  const face=el('cat').querySelector('svg').getBoundingClientRect();
  const scale=Math.min(face.width/326,face.height/242);
  d.mouth={x:face.left+face.width/2+scale,y:face.top+face.height/2+42*scale,r:Math.max(36,55*scale)};
  d.plateBox=el('plate').getBoundingClientRect();
  d.items=[...el('foods').children].map((node,i)=>{
   const r=node.getBoundingClientRect(),c=centerOf(r);
   return {node,slot:i,x:c.x,y:c.y,radius:Math.max(12,.43*Math.min(r.width,r.height)),entry:bowlSlots[d.cat][i]};
  });
  d.orient=hand==='left'?'rotate(24deg) scaleX(-1)':'rotate(-24deg)';
  spoon.classList.add('dragging');document.querySelector('main').classList.add('drag-active');
 }
 drag=d;paintDrag(d);
}
function grabFood(d,item){
 if(d.grab)return;
 d.grab=item;item.node.classList.add('picked');
 d.spoon.classList.add('loaded');
 const m=food(item.entry);m.classList.add('scoop-pop');m.dataset.foodId=item.entry[0];d.spoon.append(m);
 el('plate').classList.add('ready');
 // Input processing does not synthesize audio or force layout.
 audio('scoop');
}
function atMouth(d){
 return d.grab&&!tasting&&!activeVoice&&Math.hypot(d.x+d.tipX-d.mouth.x,d.y+d.tipY-d.mouth.y)<=d.mouth.r;
}
function paintDrag(d){
 const {x,y}=d;
 if(d.source==='bowl'){
  d.spoon.style.transform='translate3d('+(x+d.offX)+'px,'+(y+d.offY)+'px,0) translate(-50%,-50%) '+d.orient;
  if(!d.grab){
   let px=d.lastX,py=d.lastY;
   for(const [sx,sy] of [...d.samples,[x,y]]){
    const picked=firstHit(px+d.tipX,py+d.tipY,sx+d.tipX,sy+d.tipY,d.items);
    if(picked){grabFood(d,picked);break;}
    px=sx;py=sy;
   }
  }
  d.samples.length=0;
  el('cat').classList.toggle('inviting',!!atMouth(d));
 }else{d.ghost.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)';}
 d.lastX=x;d.lastY=y;
}
function move(e){
 const d=drag;if(!d||e.pointerId!==d.id)return;
 d.x=e.clientX;d.y=e.clientY;
 if(d.source==='bowl'&&!d.grab){
  const points=e.getCoalescedEvents?.()||[];
  for(const sub of points)d.samples.push([sub.clientX,sub.clientY]);
  d.samples.push([d.x,d.y]);
  if(d.samples.length>16)d.samples.splice(1,d.samples.length-16);
 }
 if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;if(drag===d)paintDrag(d)});
}
function end(e,cancel=false){
 const d=drag;if(!d||e.pointerId!==d.id)return;
 if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0;}
 if(!cancel&&e.clientX!=null){d.x=e.clientX;d.y=e.clientY;paintDrag(d);}
 drag=null;
 if(d.source==='bowl'){
  const overPlate=insidePoint(d.x+d.tipX,d.y+d.tipY,d.plateBox,8);
  d.spoon.removeAttribute('style');d.spoon.classList.remove('dragging','loaded');
  d.spoon.querySelectorAll('.food').forEach(n=>n.remove());el('plate').classList.remove('ready');
  document.querySelector('main').classList.remove('drag-active');
  if(d.grab)d.grab.node.classList.remove('picked');
  el('cat').classList.remove('inviting');
  if(!cancel&&atMouth(d)){
   if(suggestion===d.grab.entry[0])suggestion=null;
   refillSlot(d.cat,d.grab.slot);renderBowl();serve(d.grab.entry);
  }else if(!cancel&&d.grab&&overPlate){
   if(plate.length<5){add(d.grab.entry);refillSlot(d.cat,d.grab.slot);renderBowl();}
   else setHint(english? 'The plate is full. Time to taste!':'Đĩa đầy rồi, cho '+friendName()+' nếm nhé!');
  }
 }else{
  d.ghost.remove();
  const moved=Math.hypot(d.x-d.startX,d.y-d.startY)>15;
  if(!cancel&&(!moved||insidePoint(d.x,d.y,d.catBox,5)))taste(d.i);
 }
}
const grip=el('spoon-grip');
grip.addEventListener('pointerdown',e=>start(e,'bowl'));
grip.addEventListener('keydown',e=>{
 if(e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(drag||plate.length>=5)return;
 const slot=nextSlot[category]%bowlSlots[category].length;audio('scoop');add(bowlSlots[category][slot]);refillSlot(category,slot);renderBowl();
});
el('plate').addEventListener('pointerdown',e=>{if(!plate.length||activeVoice||tasting)return;const i=Number(e.target.closest('[data-index]')?.dataset.index??0);start(e,'plate',i);});
for(const id of ['spoon-grip','plate']){
 el(id).addEventListener('pointermove',move);el(id).addEventListener('pointerup',e=>end(e));
 el(id).addEventListener('pointercancel',e=>end(e,true));el(id).addEventListener('lostpointercapture',e=>end(e,true));
}
function cancelDrag(){if(drag)end({pointerId:drag.id},true);}
window.addEventListener('resize',cancelDrag);
window.addEventListener('blur',cancelDrag);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag();});
el('taste').onclick=()=>taste(0);
el('audio').onclick=()=>{enabled=!enabled;save(volKey,enabled?'on':'off');if(fxBus)fxBus.gain.value=enabled?.93:0;renderActions();audio('tab');};
data.forEach((g,i)=>{
 const b=document.createElement('button');b.style.setProperty('--tint',g.tint);
 const icon=document.createElement('span');icon.className='ico';icon.setAttribute('aria-hidden','true');icon.textContent=g.icon;
 const label=document.createElement('span');label.textContent=g.name;b.append(icon,label);
 onTap(b,()=>{if(drag)return;suggestion=null;category=i;audio('tab');renderBowl();renderActions();setHint(english?'Scoop '+g.name.toLowerCase()+', then serve or feed.':'Múc '+g.name.toLocaleLowerCase('vi')+', đưa tới miệng hoặc đĩa.');});
 el('categories').append(b);
});
el('suggest').onclick=()=>{
 if(drag)return;
 const choices=all.filter(({f})=>f[0]!==lastSuggestion);
 const {f}=choices[Math.floor(Math.random()*choices.length)];
 suggestion=lastSuggestion=f[0];
 category=data.findIndex(g=>g.list.includes(f));
 renderBowl();renderActions();
 setHint(english?friendName()+' suggests '+f[2]+' '+f[1]+'!':'Bạn '+pals[pal][0].toLowerCase()+' gợi ý '+f[2]+' '+f[1]+'!');
};
el('suggest-pick').onclick=()=>{
 if(drag||!suggestion||plate.length>=5)return;
 const slot=bowlSlots[category].findIndex(f=>f[0]===suggestion);
 if(slot===-1)return;
 const f=bowlSlots[category][slot];
 refillSlot(category,slot);
 audio('scoop');add(f);
};
const book=el('book');
function setFavoriteLabel(star,f){
 const selected=favorites.has(f[0]);
 star.textContent=selected?'★':'☆';
 star.setAttribute('aria-pressed',String(selected));
 star.setAttribute('aria-label',(selected?tr('Bỏ yêu thích: ','Remove favourite: '):tr('Yêu thích: ','Favourite: '))+f[1]);
}
let bookState='';
function renderBook(){
 // Reuse cards on reopen. The favorite buttons update in place in the full list.
 const state=JSON.stringify([favoriteOnly,[...seen],favoriteOnly?[...favorites]:[]]);
 if(state===bookState)return;
 bookState=state;
 el('count').textContent=seen.size+'/'+all.length+tr(' món đã nếm',' dishes tasted');
 el('book-all').setAttribute('aria-pressed',String(!favoriteOnly));
 el('book-favorites').setAttribute('aria-pressed',String(favoriteOnly));
 const entries=all.filter(({f})=>!favoriteOnly||favorites.has(f[0]));
 el('book-empty').hidden=entries.length>0;
 el('entries').replaceChildren(...entries.map(({f,tint})=>{
  const got=seen.has(f[0]);
  const card=document.createElement('div');card.className='card'+(got?'':' locked');card.style.setProperty('--tint',tint);
  const ico=document.createElement('span');ico.textContent=got?f[2]:'·';ico.setAttribute('aria-hidden','true');
  card.append(ico,got?f[1]:tr('Chưa nếm','Not tasted'));
  if(got){
   const star=document.createElement('button');star.className='favorite';
   setFavoriteLabel(star,f);
   star.onclick=()=>{
    if(favorites.has(f[0]))favorites.delete(f[0]);else favorites.add(f[0]);
    save(favoriteKey,JSON.stringify([...favorites]));
    if(favoriteOnly){renderBook();(el('entries').querySelector('.favorite')||el('book-favorites')).focus();}
    else setFavoriteLabel(star,f);
   };
   card.append(star);
  }
  return card;
 }));
}
function setBookFilter(on){
 favoriteOnly=on;save(bookFilterKey,on?'favorites':'all');renderBook();
}
el('book-all').onclick=()=>setBookFilter(false);
el('book-favorites').onclick=()=>setBookFilter(true);
function openBook(){
 if(drag||book.open)return;
 renderBook();
 if(book.showModal)book.showModal();else book.setAttribute('open','');
 audio('tab');
}
function closeBook(){if(book.close)book.close();else book.removeAttribute('open');}
el('openbook').onclick=openBook;el('closebook').onclick=closeBook;
book.addEventListener('click',e=>{if(e.target===book){const b=book.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeBook();}});
renderBowl();renderActions();

const groupsEn=['Fruit','Treats','Savoury','Drinks'];
const dishEn=[
 ['Mango','Strawberry','Blueberry','Watermelon','Purple grapes'],
 ['Caramel pudding','Mochi','Vanilla ice cream','Cake','Cookie'],
 ['Sushi','Dumpling','Rice ball','Tempura shrimp','Fries'],
 ['Bubble tea','Strawberry smoothie','Green tea','Milk','Coconut water']
];
const groupsVi=data.map(g=>g.name), dishesVi=data.map(g=>g.list.map(f=>f[1]));
function applyLanguage(){
 document.documentElement.lang=english?'en':'vi';
 document.title=tr('Bếp Mây','Little Kitchen Studio');
 for(const update of staticCopy)update();
 data.forEach((g,i)=>{
  g.name=tr(groupsVi[i],groupsEn[i]);
  el('categories').children[i].lastElementChild.textContent=g.name;
  g.list.forEach((food,j)=>food[1]=tr(dishesVi[i][j],dishEn[i][j]));
 });
 for(const [id,name] of Object.entries({cat:tr('Mèo','Cat'),dog:tr('Chó','Dog'),bear:tr('Gấu bông','Teddy')})){
  pals[id][0]=name;
  el('portraits').querySelector('[data-pal="'+id+'"]').lastChild.textContent=name;
 }
 el('language').textContent=tr('English','Tiếng Việt');
 el('language').lang=english?'vi':'en';
 bags.clear();lastClips.clear();bookState='';
 caption.hidden=true;clearTimeout(capTimer);
 showPal();updateHand();syncMusic();updateVoice();renderBowl();renderActions();
}
el('language').onclick=()=>{
 if(drag||tasting||activeVoice)return;
 english=!english;save(languageKey,english?'en':'vi');
 delete voicePlayer.dataset.bank;
 suggestion=null;applyLanguage();
 setHint(plate.length
  ?tr('Chạm để mời bạn nếm món trên đĩa.','Tap to serve the food on the plate.')
  :'Giữ cán thìa, đưa đầu thìa vào tô rồi đưa tới miệng hoặc đĩa.');
 el('chooser').close();
};
applyLanguage();
