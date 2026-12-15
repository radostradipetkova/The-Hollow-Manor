/* ===== Cycle 02: Reconstruct the Experiments, the identification panel at the base of the machine ===== */
/* slot descriptions by experiment, A to D; which slot shows which is shuffled per game and kept in T.tagSlots */
const NT_DESC=['She reached the sunlight. Yet she never left.','The machine was broken. What it contained was released.','She accepted the offer. The cycle began again.','She remembered. Another subject awakened.'];
const NTW=600,NTH=360,ntX=i=>86+i*118,NT_SLOT_Y=132,NT_TRAY_Y=304,NT_LEV={x:556,y:238};
const NT={el:null,cv:null,cx:null,raf:0,held:null,from:-1,px:0,py:0,sx:0,sy:0,drag:false,moved:false,anim:null,shk:0,flick:0,beatT:0,lev:0,dust:[],last:0};
const ntShuffle=a=>{for(let i=a.length-1;i>0;i--){const r=Math.random()*(i+1)|0;[a[i],a[r]]=[a[r],a[i]]}return a};
function ntSetup(){
  const ok=a=>Array.isArray(a)&&a.length===4&&[0,1,2,3].every(v=>a.includes(v));
  if(!ok(T.tagSlots))T.tagSlots=ntShuffle([0,1,2,3]);
  if(!ok(T.tagTray)){do T.tagTray=ntShuffle([0,1,2,3]);while(T.tagTray.every((v,i)=>v===T.tagSlots[i]))}
  if(!Array.isArray(T.tagPos)||T.tagPos.length!==4||T.tagPos.some(v=>!Number.isInteger(v)||v<-1||v>3)||new Set(T.tagPos.filter(v=>v>=0)).size!==T.tagPos.filter(v=>v>=0).length)T.tagPos=[-1,-1,-1,-1];
}
/* where a tag rests: in its slot, or at its own place in the tray */
const ntHome=k=>T.tagPos[k]>=0?[ntX(T.tagPos[k]),NT_SLOT_Y]:[ntX(T.tagTray.indexOf(k)),NT_TRAY_Y];
const ntInSlot=s=>T.tagPos.indexOf(s);
function ntGear(c,x,y,r,n,a,col){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.beginPath();
  for(let i=0;i<n*2;i++){const q=i/(n*2)*TAU,R=i%2?r:r*1.16,w=TAU/(n*4);c.lineTo(Math.cos(q-w)*R,Math.sin(q-w)*R);c.lineTo(Math.cos(q+w)*R,Math.sin(q+w)*R)}
  c.closePath();c.fill();c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(0,0,r*.62,0,TAU);c.fill();
  c.strokeStyle='rgba(255,226,160,.18)';c.lineWidth=1.2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(i*TAU/5)*r*.6,Math.sin(i*TAU/5)*r*.6);c.stroke()}
  c.fillStyle=col;c.beginPath();c.arc(0,0,r*.2,0,TAU);c.fill();c.restore();
}
function ntWrap(c,s,w){const out=[];let line='';for(const word of s.split(' ')){const t=line?line+' '+word:word;if(c.measureText(t).width>w&&line){out.push(line);line=word}else line=t}if(line)out.push(line);return out}
/* the static face of the panel, painted once */
const ntArt=()=>tile('tagpanel',()=>{
  const cv=mkCv(NTW*2,NTH*2),c=cv.getContext('2d');c.scale(2,2);
  cover(c,'iron',0,0,NTW,NTH,.7);rect(c,0,0,NTW,NTH,'rgba(6,8,9,.55)');stain(c,0,0,NTW,NTH,'#5a2e14',.55,31,1.1);stain(c,0,0,NTW,NTH,'#020304',.7,8,1.4);
  /* heavy brass frame */
  c.save();c.lineWidth=12;c.strokeStyle='#5b4320';c.strokeRect(6,6,NTW-12,NTH-12);c.lineWidth=2;c.strokeStyle='rgba(240,205,130,.28)';c.strokeRect(1.5,1.5,NTW-3,NTH-3);c.strokeStyle='rgba(0,0,0,.6)';c.strokeRect(12.5,12.5,NTW-25,NTH-25);c.restore();
  for(let x=24;x<NTW-10;x+=48)for(const y of[6,NTH-6])screw(c,x,y,2.4);
  for(let y=54;y<NTH-30;y+=48)for(const x of[6,NTW-6])screw(c,x,y,2.4);
  /* the gear window, behind glass */
  c.save();c.beginPath();c.roundRect(208,32,184,50,6);c.fillStyle='#050607';c.fill();c.restore();
  /* exposed wiring along the bottom of the slot rail */
  c.lineCap='round';for(let i=0;i<5;i++){c.strokeStyle=['#3b2a1c','#2c3330','#4a2a22','#26282c','#3a3424'][i];c.lineWidth=3;c.beginPath();c.moveTo(18,104+i*3);
    for(let x=18;x<=490;x+=30)c.quadraticCurveTo(x+15,108+i*3+Math.sin(x*.07+i)*5,x+30,104+i*3);c.stroke()}
  /* slot rail and the four recessed sockets */
  rr(c,26,110,476,52,4,'#1a1611');rr(c,28,112,472,48,4,'#26201a');
  for(let i=0;i<4;i++){const x=ntX(i);
    rr(c,x-46,NT_SLOT_Y-17,92,34,3,'#090807');rr(c,x-44,NT_SLOT_Y-15,88,30,2,'#14110d');
    c.fillStyle='rgba(255,226,160,.12)';c.fillRect(x-44,NT_SLOT_Y+13,88,1.2);
    for(const s of[-1,1])screw(c,x+s*40,NT_SLOT_Y-11,1.8);
    /* engraved numeral above each socket */
    txt(c,['I','II','III','IV'][i],x-12,99,11,'rgba(214,180,110,.6)',F_OLD);
    /* aged description plate */
    c.save();c.beginPath();c.roundRect(x-52,172,104,74,3);c.clip();cover(c,'brass',x-52,172,104,74,.55);rect(c,x-52,172,104,74,'rgba(40,24,8,.22)');stain(c,x-52,172,104,74,'#2b1a08',.7,11+i,1.2);c.restore();
    c.strokeStyle='rgba(20,12,4,.8)';c.lineWidth=1.2;c.strokeRect(x-51.5,172.5,103,73);
    for(const[a,b]of[[-47,177],[47,177],[-47,241],[47,241]])screw(c,x+a,b,1.6);
  }
  /* tray: a felt-lined steel drawer */
  rr(c,26,272,476,64,5,'#0b0a09');c.save();c.beginPath();c.roundRect(30,276,468,56,4);c.clip();cover(c,'leather',30,276,468,56,.45);rect(c,30,276,468,56,'rgba(0,0,0,.35)');c.restore();
  for(let i=0;i<4;i++)txt(c,String(i+1),ntX(i)-40,331,9,'rgba(200,170,110,.45)',F_OLD);
  /* lever housing */
  rr(c,522,198,68,140,6,'#15120e');rr(c,526,202,60,132,5,'#211b14');c.save();c.beginPath();c.roundRect(551,210,10,118,4);c.fillStyle='#050505';c.fill();c.restore();
  plate(c,528,312,56,14,'ENGAGE',7,'#8a6a32','#1c1206');
  plate(c,214,15,172,13,'IDENTIFICATION. SUBJECT 07',7,'#9a7638','#1d1306');
  pool1(c,NTW,NTH,NTW/2,NTH*.42,420);return cv;
});
function ntTag(c,k,x,y,lift,sel){
  c.save();c.translate(x,y);
  if(lift){c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=16;c.shadowOffsetY=9}
  const g=c.createLinearGradient(0,-13,0,13);g.addColorStop(0,'#b9bcb6');g.addColorStop(.45,'#8d918d');g.addColorStop(1,'#565b5a');
  c.fillStyle=g;c.beginPath();c.roundRect(-40,-13,80,26,4);c.fill();c.shadowColor='transparent';
  c.strokeStyle='rgba(20,22,22,.75)';c.lineWidth=1.2;c.stroke();
  c.strokeStyle='rgba(255,255,255,.12)';for(let i=0;i<7;i++){c.beginPath();c.moveTo(-36+i*11,-11);c.lineTo(-30+i*11,11);c.stroke()}
  c.fillStyle='#1b1d1d';for(const s of[-1,1]){c.beginPath();c.arc(s*35,0,2.4,0,TAU);c.fill()}
  c.textAlign='center';c.textBaseline='middle';
  for(const[o,col]of[[.6,'rgba(255,255,255,.35)'],[0,'#16191a']]){c.fillStyle=col;c.font='bold 6.5px '+F_TYPE;c.fillText('SUBJECT',o,-6+o);c.font='bold 12px '+F_TYPE;c.fillText('07-'+'ABCD'[k],o,4.5+o)}c.textBaseline='alphabetic';
  if(sel){c.strokeStyle='rgba(255,226,150,.95)';c.lineWidth=2;c.beginPath();c.roundRect(-43,-16,86,32,5);c.stroke()}
  c.restore();
}
function ntDraw(){
  const c=NT.cx,t=performance.now()/1000,a=NT.anim,run=a&&a.k==='run',lock=a&&a.k==='lock'||T.placed,calm=OPT.calm;
  const ap=a?Math.min(1,(t-a.t0)/a.d):0;
  c.save();c.clearRect(0,0,NTW,NTH);
  if(NT.shk>0&&!calm)c.translate((Math.random()-.5)*NT.shk*8,(Math.random()-.5)*NT.shk*6);
  c.drawImage(ntArt(),0,0,NTW,NTH);
  /* gears turn while the machine weighs the answer */
  const spin=(NT.spin=(NT.spin||0)+(run?.09+ap*.18:lock?.004:0));
  c.save();c.beginPath();c.roundRect(208,32,184,50,6);c.clip();
  ntGear(c,250,58,26,12,spin,'#6b5530');ntGear(c,300,46,18,9,-spin*1.45+.2,'#7d6a46');ntGear(c,345,60,28,13,spin*.93+.1,'#5d4a29');
  /* heartbeat lamp in the middle of the window */
  const bp=run?1.1+ap*2.6:lock?.9:.75,beat=Math.max(0,Math.sin(t*TAU*bp))**8;
  rglow(c,300,58,40,'190,40,30',(.12+beat*.5)*(lock&&!run?.6:1));c.fillStyle='rgba(255,255,255,.05)';c.fillRect(208,32,184,8);c.restore();
  c.strokeStyle='rgba(240,205,130,.35)';c.lineWidth=1.5;c.beginPath();c.roundRect(208,32,184,50,6);c.stroke();
  /* engraved descriptions, legible whatever the light */
  c.font='italic 11px '+F_OLD;c.textAlign='center';
  for(let s=0;s<4;s++){const x=ntX(s),lines=ntWrap(c,NT_DESC[T.tagSlots[s]],90);
    lines.forEach((l,i)=>{const y=208-(lines.length-1)*6.5+i*13;c.fillStyle='rgba(255,236,190,.22)';c.fillText(l,x+.5,y+.6);c.fillStyle='#120902';c.fillText(l,x,y)})}
  /* indicator lamps above the slots */
  for(let s=0;s<4;s++){const x=ntX(s)-12+22,y=95,f=NT.flick>0&&!calm?Math.random():1;
    const on=lock?1:run?(.35+.65*Math.max(0,Math.sin(t*(9+s*3.1)+s))*f):ntInSlot(s)>=0?.45:.08;
    c.fillStyle='#0b0b0a';c.beginPath();c.arc(x,y,5.5,0,TAU);c.fill();
    c.save();c.globalAlpha=on;c.fillStyle=lock?'#e9c071':'#d98b3f';c.shadowColor=c.fillStyle;c.shadowBlur=14*on;c.beginPath();c.arc(x,y,3.8,0,TAU);c.fill();c.restore()}
  /* tags at rest, then the one in hand */
  for(let k=0;k<4;k++){if(NT.held===k)continue;const[x,y]=ntHome(k);ntTag(c,k,x,y,false,false)}
  /* locking bolts slide across each slot */
  if(lock){const p=T.placed&&!a?1:Math.min(1,ap*1.6);for(let s=0;s<4;s++){const x=ntX(s);for(const d of[-1,1]){const bx=x+d*(52-12*p);rr(c,bx-7,NT_SLOT_Y-4,14,8,2,'#7d6334');c.fillStyle='rgba(255,230,170,.4)';c.fillRect(bx-6,NT_SLOT_Y-3,12,1.5)}}}
  if(NT.held!==null)ntTag(c,NT.held,NT.px,NT.py,true,true);
  /* the lever: rest at -0.55 rad, thrown at +0.75 */
  const ly=238+NT.lev*68;
  c.fillStyle='rgba(0,0,0,.5)';c.fillRect(NT_LEV.x-22,ly+10,44,8);
  rr(c,NT_LEV.x-20,ly-6,40,12,3,'#4b3c22');c.fillStyle='rgba(255,230,170,.3)';c.fillRect(NT_LEV.x-18,ly-5,36,2);
  rr(c,NT_LEV.x-4,ly-22,8,20,2,'#3a3328');
  const kg=c.createRadialGradient(NT_LEV.x-3,ly-29,2,NT_LEV.x,ly-26,13);kg.addColorStop(0,'#4a2016');kg.addColorStop(.7,'#1c0c08');kg.addColorStop(1,'#080303');c.fillStyle=kg;c.beginPath();c.ellipse(NT_LEV.x,ly-26,15,10,0,0,TAU);c.fill();
  for(const sx of[-14,14])screw(c,NT_LEV.x+sx,ly,2);
  /* dust shaken loose */
  for(const d of NT.dust){c.fillStyle='rgba(190,170,140,'+Math.min(.6,d.l).toFixed(2)+')';c.fillRect(d.x,d.y,1.6,1.6)}
  if(NT.flick>0&&!calm){c.fillStyle='rgba(0,0,0,'+(.25+Math.random()*.45).toFixed(2)+')';c.fillRect(0,0,NTW,NTH)}
  else if(NT.flick>0){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,NTW,NTH)}
  c.restore();
}
function ntLoop(){
  if(!modal||modal.id!=='tagMachine'){NT.raf=0;ntDropHeld();return}
  const now=performance.now()/1000,dt=Math.min(.05,now-(NT.last||now));NT.last=now;
  NT.shk=Math.max(0,NT.shk-dt*2.2);NT.flick=Math.max(0,NT.flick-dt);
  for(const d of NT.dust){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=60*dt;d.l-=dt*.6}NT.dust=NT.dust.filter(d=>d.l>0&&d.y<NTH);
  const a=NT.anim;
  if(a){const p=(now-a.t0)/a.d;
    if(a.k==='run'){NT.lev=Math.min(1,NT.lev+dt*4);if(now>NT.beatT){sfx.beat();NT.beatT=now+Math.max(.28,.85-p*.6)}
      if(p>=1){if(T.tagSlots.every((e,s)=>ntInSlot(s)===e))ntAccept();else ntReject()}}
    else if(a.k==='lock'&&p>=1){NT.anim=null;const f=NT.ok;closeModal();if(f)setTimeout(f,250)}
    else if(a.k==='no'&&p>=1)NT.anim=null}
  else NT.lev=Math.max(0,NT.lev-dt*2.5);
  ntDraw();NT.raf=requestAnimationFrame(ntLoop);
}
function ntMsg(s){$('ntOut').textContent=s;ntList()}
/* the plates again as plain text, for small screens and screen readers */
function ntList(){const l=$('ntList');if(!l||!T.tagSlots)return;l.innerHTML='';T.tagSlots.forEach((e,s)=>{const li=document.createElement('li'),k=T.tagPos.indexOf(s);li.textContent=['I','II','III','IV'][s]+'. '+NT_DESC[e]+(k>=0?' (07-'+'ABCD'[k]+')':'');l.appendChild(li)})}
function ntClunk(){noise(.08,.18,700);tone(110,.18,'square',.05,-40)}
function ntPick(k){if(NT.anim||T.placed)return;NT.held=k;NT.from=T.tagPos[k];sfx.lift();ntMsg('You lift SUBJECT 07-'+'ABCD'[k]+'. Choose a slot for it.')}
/* put the held tag into slot s; a tag already there goes back where the held one came from */
function ntPlace(s){
  const k=NT.held;if(k===null)return;NT.held=null;
  const o=ntInSlot(s);if(o>=0&&o!==k)T.tagPos[o]=NT.from;
  T.tagPos[k]=s;ntClunk();
  const n=T.tagPos.filter(v=>v>=0).length;
  ntMsg(n<4?'The tag drops into slot '+['I','II','III','IV'][s]+' with a dull clank. '+n+' of 4 slots filled.':'Every slot holds a tag. The lever is waiting.');
}
function ntToTray(){const k=NT.held;if(k===null)return;NT.held=null;T.tagPos[k]=-1;sfx.lift();ntMsg('SUBJECT 07-'+'ABCD'[k]+' goes back into the tray.')}
function ntDropHeld(){if(NT.held!==null){NT.held=null}NT.drag=false}
function ntSlotAt(x,y){for(let s=0;s<4;s++)if(Math.abs(x-ntX(s))<54&&y>NT_SLOT_Y-30&&y<250)return s;return -1}
function ntTagAt(x,y){for(let k=3;k>=0;k--){const[hx,hy]=ntHome(k);if(Math.abs(x-hx)<44&&Math.abs(y-hy)<18)return k}return -1}
function ntPull(){
  if(NT.anim||T.placed)return;ntDropHeld();
  if(T.tagPos.some(v=>v<0)){NT.lev=.25;tone(90,.12,'square',.06,-20);noise(.1,.12,1200);ntMsg('The lever jerks against its catch. It will not move until every slot holds a tag.');return}
  NT.anim={k:'run',t0:performance.now()/1000,d:1.7};NT.beatT=0;ntMsg('You haul the lever down. Somewhere behind the panel, gears bite.');
  noise(.5,.2,500);tone(70,1.4,'sawtooth',.06,30);
}
function ntReject(){
  NT.anim={k:'no',t0:performance.now()/1000,d:.9};NT.shk=OPT.calm?0:1;NT.flick=OPT.calm?.25:.7;
  noise(.7,.32,260);tone(58,.7,'sawtooth',.14,-22);setTimeout(()=>tone(46,.5,'square',.05,-10),220);
  if(!OPT.calm)for(let i=0;i<26;i++)NT.dust.push({x:40+Math.random()*520,y:20+Math.random()*30,vx:(Math.random()-.5)*20,vy:Math.random()*20,l:.8+Math.random()*.6});
  ntMsg('The gears grind and stop. The lamps gutter. "You still do not remember."');
}
function ntAccept(){
  NT.anim={k:'lock',t0:performance.now()/1000,d:1.5};T.placed=true;
  [0,1,2,3].forEach(s=>setTimeout(ntClunk,120+s*140));setTimeout(()=>{tone(64,1.1,'sine',.25,-10);noise(.3,.15,400)},760);
  ntMsg('Bolts slide across the four tags and lock them in. The lamps steady. The machine falls silent, as if listening.');
}
function openTagMachine(ok){
  let el=$('tagMachine');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='tagMachine';
    el.innerHTML='<div class="card" style="max-width:900px"><h2>Reconstruct the experiments</h2><canvas id="ntCv" class="bench" role="img" style="aspect-ratio:600/360;--ar:1.667"></canvas><ol id="ntList" class="nt-list" aria-label="Slot descriptions"></ol><div id="ntOut" class="out" role="status" aria-live="polite"></div><p class="small">Drag each name tag into the slot whose description fits it, or tap a tag and then a slot. Then pull the lever. Keys: 1–4 picks up the tag at that place in the tray, 1–4 again puts it in a slot, 0 returns it, L pulls the lever.</p><div class="row"><button class="btn" id="ntX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const cv=NT.cv=el.querySelector('#ntCv'),dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=NTW*dpr;cv.height=NTH*dpr;NT.cx=cv.getContext('2d');NT.cx.setTransform(dpr,0,0,dpr,0,0);
    el.querySelector('#ntX').onclick=closeModal;
    const pos=e=>{const r=cv.getBoundingClientRect();NT.px=(e.clientX-r.left)*NTW/r.width;NT.py=(e.clientY-r.top)*NTH/r.height};
    cv.addEventListener('pointerdown',e=>{
      if(e.button!==0||NT.anim||T.placed)return;pos(e);
      if(NT.px>520&&NT.py>196&&NT.py<340){ntPull();return}
      if(NT.held!==null){const s=ntSlotAt(NT.px,NT.py);if(s>=0)ntPlace(s);else if(NT.py>262)ntToTray();return}
      const k=ntTagAt(NT.px,NT.py);if(k<0)return;
      ntPick(k);NT.drag=true;NT.moved=false;NT.sx=NT.px;NT.sy=NT.py;cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove',e=>{pos(e);if(NT.drag&&Math.hypot(NT.px-NT.sx,NT.py-NT.sy)>8)NT.moved=true});
    const up=e=>{if(!NT.drag)return;NT.drag=false;pos(e);if(!NT.moved)return;const s=ntSlotAt(NT.px,NT.py);if(s>=0)ntPlace(s);else if(NT.py>262)ntToTray();else{const k=NT.held;NT.held=null;T.tagPos[k]=NT.from;ntMsg('The tag slides back where it was.')}};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{NT.drag=false;if(NT.held!==null){T.tagPos[NT.held]=NT.from;NT.held=null}});
  }
  ntSetup();
  NT.cv.setAttribute('aria-label','Identification panel. '+T.tagSlots.map((e,s)=>'Slot '+(s+1)+': '+NT_DESC[e]+(ntInSlot(s)>=0?' Holds SUBJECT 07-'+'ABCD'[ntInSlot(s)]+'.':' Empty.')).join(' '));
  NT.ok=ok;NT.held=null;NT.anim=null;NT.drag=false;NT.dust=[];NT.shk=0;NT.flick=0;NT.lev=0;NT.last=0;
  const n=T.tagPos.filter(v=>v>=0).length;
  ntMsg(n?n+' of 4 slots still hold the tags you left in them.':'Four empty slots, four engraved plates, and four name tags in your own handwriting.');
  openModal('tagMachine',code=>{
    if(NT.anim)return;
    if(code==='Escape'){closeModal();return}
    if(code==='KeyL'||code==='Enter'){ntPull();return}
    if(code==='Digit0'||code==='Numpad0'||code==='Backspace'){ntToTray();return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m)return;const i=+m[1]-1;
    if(NT.held===null){const k=T.tagTray[i];ntPick(k);NT.px=ntX(i);NT.py=NT_TRAY_Y-34}else ntPlace(i);
  });
  if(!NT.raf)NT.raf=requestAnimationFrame(ntLoop);
}
{const tg=ROOMS.heart2.objs.find(o=>o.label==='Place the name tags');
 tg.act=()=>{
   if(T.placed){say('The four tags are bolted into their slots. The machine is listening.',4);return}
   if((T.tags||0)<4){say('Four slots, each shaped like a name tag. You are carrying '+(T.tags||0)+'. The cells hold the rest.',5);return}
   openTagMachine(()=>{heal();sfx.solve();say('The four name tags are locked into the machine. It falls silent, as if listening.',7)});
 }}
