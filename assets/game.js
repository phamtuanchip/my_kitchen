'use strict';
const el=id=>document.getElementById(id);
const data=[
 {name:'Trái cây',icon:'🍓',tint:'#ffd7cb',list:[['xoai','Xoài','🥭','soft'],['dau','Dâu tây','🍓','soft'],['vietquat','Việt quất','🫐','pop'],['dua','Dưa hấu','🍉','crunch'],['nho','Nho tím','🍇','pop']]},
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
let category=0; const picks=[0,0,0,0]; let plate=[]; let drag=null; let timer; let ctx=null;
function audio(type){
 if(!enabled)return;
 try {
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  ctx ||= new AC(); if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const p={
   scoop:[.13,670,.10,1], drop:[.21,400,.14,1], pop:[.17,820,.15,2],
   soft:[.23,510,.13,2],crunch:[.20,2050,.14,3],sip:[.36,940,.10,4],
   tab:[.09,730,.085,1]
  }[type]||[.1,600,.08,1];
  const now=ctx.currentTime;
  for(let j=0;j<p[3];j++){
   const duration=p[0]/(p[3]>1?1.6:1), t=now+j*.065;
   const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*duration),ctx.sampleRate);
   const data=noise.getChannelData(0);let smooth=0;
   for(let i=0;i<data.length;i++){smooth=.58*smooth+.42*(2*Math.random()-1);data[i]=smooth*Math.exp(-4*i/data.length);}
   const src=ctx.createBufferSource();src.buffer=noise;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=p[1]+j*120;filter.Q.value=type==='sip'?2.2:.8;
   const gain=ctx.createGain();gain.gain.setValueAtTime(p[2],t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
   src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(t);src.stop(t+duration);
   if(type==='drop'||type==='pop'||type==='tab'){
    const o=ctx.createOscillator(), g=ctx.createGain();o.frequency.setValueAtTime(p[1],t);o.frequency.exponentialRampToValueAtTime(p[1]*.61,t+duration);
    g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+duration);
   }
  }
 }catch(_){}
}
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
 el('taste').disabled=!plate.length||!!activeVoice;
 const served=el('served');served.replaceChildren(...plate.map((f,i)=>{
  const s=food(f);s.dataset.index=String(i);return s;
 }));
 el('categories').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===category)));
 el('audio').setAttribute('aria-pressed',String(enabled));el('audio').textContent=enabled?'🔊':'🔇';el('audio').title=enabled?'Tắt tiếng ASMR':'Bật tiếng ASMR';
}
function catchFood(){const list=data[category].list;return list[picks[category]++%list.length];}
function add(f){
 if(plate.length>=5){setHint('Đĩa đầy rồi, cho Mây nếm nhé!');return;}
 plate.push(f);audio('drop');renderActions();setHint('Kéo món về phía Mây hoặc bấm Nếm thử.');
}
function taste(i){
 if(i<0||i>=plate.length||activeVoice)return;
 const [f]=plate.splice(i,1); const clip=pickVoice(f[0]); seen.add(f[0]); save(key,JSON.stringify([...seen]));
 audio(f[3]);renderActions();el('cat').classList.remove('chew');void el('cat').offsetWidth;
 el('cat').classList.add('chew');clearTimeout(timer);timer=setTimeout(()=>el('cat').classList.remove('chew'),650);
 setHint('Mây vừa nếm '+f[1].toLocaleLowerCase('vi')+'! '+(clip?clip[3]:(plate.length?'Nếm tiếp hoặc múc thêm.':'Chọn nhóm món hoặc múc thêm.')));
 speakFood(clip);
}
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
 const s=el('spoon');s.classList.add('loaded'); s.append(food(drag.loaded));audio('scoop');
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
el('plate').addEventListener('pointerdown',e=>{if(!plate.length||activeVoice)return; const i=Number(e.target.closest('[data-index]')?.dataset.index??0);start(e,'plate',i);});
for(const id of ['spoon-grip','plate']){
 el(id).addEventListener('pointermove',move);el(id).addEventListener('pointerup',e=>end(e));
 el(id).addEventListener('pointercancel',e=>end(e,true));el(id).addEventListener('lostpointercapture',e=>end(e,true));
}
el('taste').onclick=()=>taste(0);
el('audio').onclick=()=>{enabled=!enabled;save(volKey,enabled?'on':'off');renderActions();audio('tab');};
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
