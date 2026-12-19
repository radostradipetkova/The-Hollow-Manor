/* ===== Make It Harder: the three seals of the Vault (m8) =====
   Three lockboxes, three skills: a brass dial of three rings (alignment), an iron box of three tumblers (timing)
   and a banded box of eight sliding plates (order). Each gives one seal. The seals open the vault door. */
const VSEAL=['crescent','star','eye'],VBOX=['brass','iron','banded'];
const VREC=[1,0,2];                     /* the door's hollows, left to right: star, crescent, eye */
const VR0=[5,2,7];                      /* the brass dial's scrambled rings, inner to outer (eighths of a turn) */
const VPS=[0,1,2,5,4,3,6,7];            /* the cell each sliding plate belongs in, along the groove */
const VPMOV='ULULDRDLUR';               /* the moves of the gap that scramble the plates */
function vpScramble(){const d={U:-3,D:3,L:-1,R:1},c=Array(9).fill(-1);let e=8;VPS.forEach((cell,p)=>c[cell]=p);VPMOV.split('').forEach(m=>{const n=e+d[m];c[e]=c[n];c[n]=-1;e=n});return c}
/* the bolt follows whatever groove the plates make: in from the housing on the left of the first cell, out into the
   catch in the last cell, which must stand empty. Plates that look alike are alike; only the groove is checked. */
function vpTrace(c){
  if(c[8]!==-1)return null;const step={L:-1,R:1,T:-3,B:3},opp={L:'R',R:'L',T:'B',B:'T'},out=[];let cell=0,inn='L';
  for(let n=0;n<8;n++){const p=c[cell];if(p==null||p<0)return null;const sd=vpPath(p);if(!sd.includes(inn))return null;const ex=sd[0]===inn?sd[1]:sd[0];out.push(cell);
    const q=cell%3,nx=cell+step[ex];if((ex==='L'&&q===0)||(ex==='R'&&q===2)||nx<0||nx>8)return null;if(nx===8)return out;if(out.includes(nx))return null;cell=nx;inn=opp[ex]}
  return null}
const vpSolved=c=>!!vpTrace(c);
const vState=()=>{if(!Array.isArray(T.vb)||T.vb.length!==3)T.vb=[0,0,0];if(!Array.isArray(T.vr)||T.vr.length!==3)T.vr=VR0.slice();
  if(!Array.isArray(T.vp)||T.vp.length!==9)T.vp=vpScramble();if(!Array.isArray(T.vs)||T.vs.length!==3)T.vs=[-1,-1,-1];return T};
const vHave=k=>vState().vb[k]===2&&!T.vs.includes(k);
const el$=id=>$(id);
let VOPENT=0;const VDUST=[];

/* ---------- shared close-up frame ---------- */
function vxPanel(id,title,help,W,H,btns){
  let el=$(id);if(el)return el;
  el=document.createElement('div');el.className='screen';el.id=id;
  el.innerHTML='<div class="card" style="max-width:860px"><h2>'+title+'</h2><canvas class="bench" role="img" style="aspect-ratio:'+W+'/'+H+';--ar:'+(W/H).toFixed(3)+'"></canvas><div class="out" role="status" aria-live="polite"></div><p class="small">'+help+'</p><div class="row">'+(btns||'')+'<button class="btn" data-x type="button">Step back</button></div></div>';
  $('view').appendChild(el);
  const cv=el.querySelector('canvas'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;
  el.cv=cv;el.cx=cv.getContext('2d');el.cx.setTransform(dpr,0,0,dpr,0,0);el.W=W;el.H=H;el.out=el.querySelector('.out');
  el.querySelector('[data-x]').onclick=closeModal;
  el.pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
  return el;
}
function vxLoop(id,st,step){
  const f=()=>{if(!modal||modal.id!==id){st.raf=0;st.stop&&st.stop();return}
    const now=performance.now()/1000,dt=Math.min(.05,now-(st.last||now));st.last=now;step(dt,now);st.raf=requestAnimationFrame(f)};
  st.last=0;if(!st.raf)st.raf=requestAnimationFrame(f);
}
function vxGrain(c,W,H,n,a){const r=rng(n);for(let i=0;i<n;i++){c.fillStyle='rgba('+(r()<.5?'0,0,0':'220,210,190')+','+(r()*a).toFixed(3)+')';c.fillRect(r()*W,r()*H,1+r()*3,1)}}
function vxBack(c,W,H,col,seed){const g=c.createRadialGradient(W/2,H/2,40,W/2,H/2,W*.7);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.fillRect(0,0,W,H);vxGrain(c,W,H,seed,.05)}

/* the three seal shapes, drawn as reliefs */
function sealShape(c,k,x,y,r,col,hi){
  c.save();c.translate(x,y);c.beginPath();
  if(k===0){c.arc(0,0,r,-Math.PI*.5,Math.PI*1.5);c.arc(r*.42,-r*.18,r*.8,Math.PI*1.5,-Math.PI*.5,true)}
  else if(k===1){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;i?c.lineTo(Math.cos(a)*q,Math.sin(a)*q):c.moveTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath()}
  else{c.moveTo(-r,0);c.quadraticCurveTo(0,-r*1.05,r,0);c.quadraticCurveTo(0,r*1.05,-r,0)}
  c.fillStyle=col;c.fill();if(hi){c.strokeStyle=hi;c.lineWidth=1.4;c.stroke()}
  if(k===2){circ(c,0,0,r*.32,'rgba(0,0,0,.55)');circ(c,-r*.1,-r*.1,r*.1,'rgba(255,240,210,.35)')}
  c.restore();
}
function sealDisc(c,k,x,y,r,a){
  c.save();c.translate(x,y);c.rotate(a||0);
  oval(c,3,r*.9,r*1.02,r*.28,'rgba(0,0,0,.35)');
  const m=[['#c9a45a','#6a4d1e'],['#7d8288','#2c3034'],['#a86b3c','#4a2a14']][k],g=c.createRadialGradient(-r*.35,-r*.35,2,0,0,r);g.addColorStop(0,m[0]);g.addColorStop(1,m[1]);
  circ(c,0,0,r,g);ring(c,0,0,r-2,r-2,'rgba(0,0,0,.4)',1.5);ring(c,0,0,r-4,r-4,'rgba(255,240,200,.15)',1);
  sealShape(c,k,0,0,r*.6,'rgba(0,0,0,.45)');sealShape(c,k,-.8,-.8,r*.6,m[0],'rgba(255,240,210,.35)');
  c.restore();
}

/* ---------- Box I: the brass dial ---------- */
const VRR=[[34,64],[64,96],[96,128]],VRC=[300,186];
const VD={sel:0,ang:[0,0,0],drag:-1,da:0,a0:0,anim:null};
function vrDesign(c,s){ /* one engraved design; asymmetric so it has a single alignment */
  c.save();c.scale(s,s);c.lineCap='round';c.lineJoin='round';
  const P=(r,d)=>[Math.cos(d*Math.PI/180)*r,Math.sin(d*Math.PI/180)*r];
  const path=pts=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()};
  path([[0,-6],[0,-116]]);path([P(116,-90),P(124,-84),P(116,-78)]);
  c.beginPath();c.arc(0,0,50,150*Math.PI/180,250*Math.PI/180);c.stroke();path([P(50,250),P(118,250)]);
  c.beginPath();c.arc(...P(92,-28),18,Math.PI*.15,Math.PI*1.65);c.stroke();c.beginPath();c.arc(...P(98,-22),14,Math.PI*.35,Math.PI*1.45);c.stroke();
  c.beginPath();for(let i=0;i<=24;i++){const t=i/24,r=14+t*62,d=t*70;i?c.lineTo(...P(r,d)):c.moveTo(...P(r,d))}c.stroke();
  [[106,108],[112,118],[100,122]].forEach(([r,d])=>{c.beginPath();c.arc(...P(r,d),3.2,0,TAU);c.stroke()});
  path([P(30,200),P(78,186),P(108,200)]);
  c.restore();
}
function vrGroove(c,s){c.strokeStyle='rgba(30,18,6,.85)';c.lineWidth=4.2;vrDesign(c,s);c.save();c.translate(-.8,-.8);c.strokeStyle='rgba(255,230,170,.35)';c.lineWidth=1.2;vrDesign(c,s);c.restore()}
let VRART=null;
function vrArt(){
  if(VRART)return VRART;const W=520,H=360,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#3a2c1a','#120c07'],1200);
  /* the lid, tarnished brass with a hammered border */
  let g=c.createLinearGradient(0,20,0,H-20);g.addColorStop(0,'#6b5328');g.addColorStop(1,'#3a2a12');c.fillStyle=g;rr(c,20,16,W-40,H-32,14);c.fill();
  vxGrain(c,W,H,900,.08);c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=2;rr(c,30,26,W-60,H-52,10);c.stroke();
  for(let i=0;i<40;i++){const a=i/40*TAU;circ(c,W/2+Math.cos(a)*(W/2-34),H/2+Math.sin(a)*(H/2-34),1.6,'rgba(20,12,4,.5)')}
  /* the small intact engraving that shows how the dial should read */
  c.save();c.translate(100,112);circ(c,0,0,60,'rgba(0,0,0,.22)');ring(c,0,0,58,58,'rgba(255,220,150,.25)',1);vrGroove(c,.44);c.restore();
  txt(c,'as it was made',100,196,11,'rgba(255,220,150,.45)',F_OLD);
  /* the bezel and its single reference notch */
  g=c.createRadialGradient(VRC[0]-40,VRC[1]-40,20,VRC[0],VRC[1],150);g.addColorStop(0,'#a9884a');g.addColorStop(1,'#4d3814');circ(c,VRC[0],VRC[1],148,g);
  ring(c,VRC[0],VRC[1],147,147,'rgba(0,0,0,.5)',2);ring(c,VRC[0],VRC[1],130,130,'rgba(0,0,0,.6)',3);
  poly(c,[[VRC[0]-7,VRC[1]-146],[VRC[0]+7,VRC[1]-146],[VRC[0],VRC[1]-132]],'#2a1a08');poly(c,[[VRC[0]-5,VRC[1]-145],[VRC[0]+5,VRC[1]-145],[VRC[0],VRC[1]-135]],'#e8cf86');
  /* the latch on the right */
  rr(c,456,170,40,30,4,'#2a1d0c');rr(c,460,176,30,18,3,'#6b5328');
  return VRART=v;
}
function vrDraw(el,now){
  const c=el.cx,[X,Y]=VRC;c.drawImage(vrArt(),0,0,el.W,el.H);
  const fill=(r0,r1,a,k)=>{c.save();c.beginPath();c.arc(X,Y,r1,0,TAU);c.arc(X,Y,r0,0,TAU,true);c.clip();c.translate(X,Y);c.rotate(a);
    const g=c.createRadialGradient(-40,-50,10,0,0,r1);g.addColorStop(0,['#d6b56c','#c7a35c','#b8964e','#caa862'][k]);g.addColorStop(1,'#5d4419');c.fillStyle=g;c.fillRect(-r1,-r1,r1*2,r1*2);
    if(k<3)for(let i=0;i<48;i++){const q=i/48*TAU;line(c,[[Math.cos(q)*(r1-3),Math.sin(q)*(r1-3)],[Math.cos(q)*r1,Math.sin(q)*r1]],'rgba(40,24,6,.5)',1)}
    vrGroove(c,1);c.restore();ring(c,X,Y,r1,r1,'rgba(20,10,2,.85)',2.2);ring(c,X,Y,r1-1.5,r1-1.5,'rgba(255,230,170,.18)',1)};
  fill(0,34,0,3);
  for(let i=0;i<3;i++)fill(VRR[i][0],VRR[i][1],VD.ang[i],i);
  circ(c,X,Y,7,'#3a2a12');circ(c,X-1.5,Y-1.5,3,'#e8cf86');
  /* a soft shadow on the selected ring's rim, and the glint of the lamp sliding round */
  const r=VRR[VD.sel];c.save();c.strokeStyle='rgba(255,226,160,'+(.35+.15*Math.sin(now*3)).toFixed(2)+')';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath();c.arc(X,Y,r[1]+.5,0,TAU);c.stroke();c.restore();
  const a=VD.anim;
  if(a&&a.k==='open'){const p=Math.min(1,(now-a.t0)/1.4);rr(c,460+p*26,176,30,18,3,'#8b6b30');c.fillStyle='rgba(0,0,0,'+Math.max(0,p-.5)*1.6+')';c.fillRect(0,0,el.W,el.H)}
}
function vrStep(i,d){
  if(VD.anim)return;T.vr[i]=((T.vr[i]+d)%8+8)%8;tone(1500+i*200,.05,'triangle',.05,-400);noise(.07,.06,3600);
  el$('vrBox').out.textContent=['The inner ring','The middle ring','The outer ring'][i]+' turns with a small click.';vrCheck();
}
function vrCheck(){
  if(T.vr.some(v=>v))return;VD.anim={k:'open',t0:performance.now()/1000};
  setTimeout(()=>{noise(.25,.14,900);tone(240,.2,'square',.04,-80)},250);setTimeout(()=>{tone(180,.9,'sawtooth',.015,-60);noise(.6,.06,500)},700);
  el$('vrBox').out.textContent='The engraving runs unbroken from rim to centre. A small latch slides free.';
  setTimeout(()=>{T.vb[0]=1;VD.anim=null;closeModal();say('The brass lid lifts with a creak. A crescent-marked seal lies inside.',5)},1500);
}
function openRings(){
  vState();
  const el=vxPanel('vrBox','The brass lockbox','Drag a ring to turn it, or choose a ring and use the turn buttons. Keys: Up and Down choose a ring, Left and Right turn it.',520,360,
    '<button class="btn" data-l type="button" aria-label="Turn the chosen ring left">Turn left</button><button class="btn" data-n type="button">Next ring</button><button class="btn" data-r type="button" aria-label="Turn the chosen ring right">Turn right</button>');
  if(!el.wired){el.wired=1;
    el.querySelector('[data-l]').onclick=()=>vrStep(VD.sel,-1);el.querySelector('[data-r]').onclick=()=>vrStep(VD.sel,1);el.querySelector('[data-n]').onclick=()=>{VD.sel=(VD.sel+1)%3};
    const ringAt=([x,y])=>{const d=Math.hypot(x-VRC[0],y-VRC[1]);return VRR.findIndex(r=>d>=r[0]&&d<r[1])};
    el.cv.addEventListener('pointerdown',e=>{if(VD.anim)return;const p=el.pos(e),i=ringAt(p);if(i<0)return;VD.sel=i;VD.drag=i;VD.a0=Math.atan2(p[1]-VRC[1],p[0]-VRC[0]);VD.da=0;el.cv.setPointerCapture(e.pointerId)});
    el.cv.addEventListener('pointermove',e=>{if(VD.drag<0)return;const p=el.pos(e),a=Math.atan2(p[1]-VRC[1],p[0]-VRC[0]);let d=a-VD.a0;d=Math.atan2(Math.sin(d),Math.cos(d));VD.a0=a;VD.da+=d;
      while(VD.da>Math.PI/8){VD.da-=Math.PI/4;vrStep(VD.drag,1)}while(VD.da<-Math.PI/8){VD.da+=Math.PI/4;vrStep(VD.drag,-1)}});
    const up=()=>{VD.drag=-1;VD.da=0};el.cv.addEventListener('pointerup',up);el.cv.addEventListener('pointercancel',up);
  }
  for(let i=0;i<3;i++)VD.ang[i]=T.vr[i]*Math.PI/4;VD.anim=null;VD.drag=-1;
  el.out.textContent='Three brass rings, each engraved with a broken piece of one design.';
  el.cv.setAttribute('aria-label','A brass dial of three rings with a notch at the top of the bezel. A small engraving on the lid shows the design whole.');
  openModal('vrBox',code=>{if(code==='Escape'){closeModal();return}
    if(code==='ArrowUp'||code==='KeyW')VD.sel=Math.min(2,VD.sel+1);else if(code==='ArrowDown'||code==='KeyS')VD.sel=Math.max(0,VD.sel-1);
    else if(code==='ArrowLeft'||code==='KeyA')vrStep(VD.sel,-1);else if(code==='ArrowRight'||code==='KeyD')vrStep(VD.sel,1);
    else{const m=/^(?:Digit|Numpad)([1-3])$/.exec(code);if(m)VD.sel=+m[1]-1}});
  vxLoop('vrBox',VD,(dt,now)=>{for(let i=0;i<3;i++){const t=T.vr[i]*Math.PI/4+(VD.drag===i?VD.da:0);let d=t-VD.ang[i];d=Math.atan2(Math.sin(d),Math.cos(d));VD.ang[i]+=d*Math.min(1,dt*14)}vrDraw(el,now)});
}

/* ---------- Box II: the iron tumblers ---------- */
const VLX=[124,280,436],VLY=176,VLWIN=[.36,.3,.26],VL={st:0,a:[0,0,0],lock:0,anim:null,tick:[0,0,0],jam:0,raf:0};
let VLART=null;
function vlArt(){
  if(VLART)return VLART;const W=560,H=320,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#25272a','#0c0d0e'],1300);
  let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#33363a');g.addColorStop(1,'#16181a');c.fillStyle=g;rr(c,24,30,W-48,H-60,8);c.fill();vxGrain(c,W,H,1100,.1);
  for(const x of[40,W-40])for(const y of[46,H-46]){circ(c,x,y,5,'#0d0e0f');circ(c,x-1,y-1,3,'#5a5e62')}
  VLX.forEach((x,i)=>{circ(c,x,VLY,72,'#08090a');ring(c,x,VLY,72,72,'#4a4e52',2);
    /* the alignment jaws above each wheel */
    const w=VLWIN[i];c.save();c.translate(x,VLY);for(const s of[-1,1]){c.save();c.rotate(-Math.PI/2+s*w);rect(c,60,-2,22,4,'#8a6a35');c.restore()}
    c.strokeStyle='rgba(201,162,74,.35)';c.lineWidth=10;c.beginPath();c.arc(0,0,76,-Math.PI/2-w,-Math.PI/2+w);c.stroke();c.restore();
    rr(c,x-12,VLY-118,24,16,3,'#111');ring(c,x,VLY-110,7,7,'#3a3d40',2);
    txt(c,['I','II','III'][i],x,VLY+100,14,'rgba(201,162,74,.6)',F_OLD)});
  return VLART=v;
}
function vlDraw(el,now){
  const c=el.cx;c.drawImage(vlArt(),0,0,el.W,el.H);
  VLX.forEach((x,i)=>{const a=VL.a[i],done=i<VL.st,act=i===VL.st&&!VL.anim;
    c.save();c.translate(x,VLY);c.rotate(a);
    const g=c.createRadialGradient(-18,-18,4,0,0,64);g.addColorStop(0,'#6b7076');g.addColorStop(1,'#202326');
    c.beginPath();for(let t=0;t<28;t++){const q=t/28*TAU,r=t%2?60:64;c.lineTo(Math.cos(q)*r,Math.sin(q)*r)}c.closePath();c.fillStyle=g;c.fill();
    ring(c,0,0,44,44,'rgba(0,0,0,.5)',2);for(let s=0;s<5;s++){c.save();c.rotate(s*TAU/5+.3);rr(c,10,-5,26,10,4,'rgba(0,0,0,.45)');c.restore()}
    /* the pointer: a bright engraved notch with a white pin, readable without colour */
    poly(c,[[-6,-62],[6,-62],[0,-46]],'#0a0b0c');rect(c,-1.6,-60,3.2,16,'#ece4d0');circ(c,0,-40,4,'#ece4d0');
    circ(c,0,0,10,'#2a2d30');circ(c,-2,-2,4,'#8a8e92');c.restore();
    if(done){rect(c,x-4,VLY-96,8,26,'#c9a24a');rect(c,x-6,VLY-100,12,6,'#e8cf86')}
    /* the lamp above: glows as the pointer nears the jaws */
    let d=a+Math.PI/2;d=Math.atan2(Math.sin(d),Math.cos(d));const near=done?1:act?Math.max(0,1-Math.abs(d)/(VLWIN[i]*3)):0,inw=act&&Math.abs(d)<=VLWIN[i];
    circ(c,x,VLY-110,5,inw?'#f2d89a':'rgba(242,216,154,'+(.08+near*.5).toFixed(2)+')');if(inw||done)rglow(c,x,VLY-110,26,'255,210,140',done?.25:.5);
    if(act){c.strokeStyle='rgba(232,207,134,.5)';c.setLineDash([4,5]);ring(c,x,VLY,80,80,'rgba(232,207,134,.4)',1.2);c.setLineDash([])}
  });
  if(VL.jam>0){c.fillStyle='rgba(120,20,10,'+(VL.jam*.25).toFixed(2)+')';c.fillRect(0,0,el.W,el.H)}
  if(VL.anim){const p=Math.min(1,(performance.now()/1000-VL.anim)/1.5);c.fillStyle='rgba(0,0,0,'+Math.max(0,p-.45)*1.8+')';c.fillRect(0,0,el.W,el.H)}
}
function vlPress(){
  if(VL.anim||VL.jam>0)return;const i=VL.st;let d=VL.a[i]+Math.PI/2;d=Math.atan2(Math.sin(d),Math.cos(d));
  if(Math.abs(d)<=VLWIN[i]){VL.st++;VL.a[i]=-Math.PI/2;noise(.08,.25,2200);tone(320,.12,'square',.06,-120);setTimeout(()=>tone(90,.2,'sine',.18,-20),50);
    if(VL.st===3){VL.anim=performance.now()/1000;el$('vlBox').out.textContent='The third pin drops. A spring lets go somewhere inside the iron.';
      setTimeout(()=>{tone(600,.5,'sawtooth',.02,-500);noise(.3,.12,1400)},300);setTimeout(()=>{noise(.5,.18,400);tone(70,.4,'sine',.2,-10)},800);
      setTimeout(()=>{T.vb[1]=1;VL.anim=null;closeModal();say('Bolts slide back and the iron lid opens slowly. A star-marked seal lies inside.',5)},1600)}
    else el$('vlBox').out.textContent=['The first pin drops into its notch.','The second pin drops. The third wheel starts with a ratchet.'][i]}
  else{VL.jam=.7;VL.a[i]+=.7;noise(.25,.2,700);tone(120,.25,'sawtooth',.05,-40);
    if(VL.st>0){VL.st--;el$('vlBox').out.textContent='The wheel slips, and the pin of the last tumbler jumps free.'}
    else el$('vlBox').out.textContent='The wheel slips and spins on.'}
}
function openTumblers(){
  vState();
  const el=vxPanel('vlBox','The iron lockbox','Three wheels turn one after another. Press Engage while the white pointer sits between the brass jaws at the top. The lamp above each wheel brightens as the pointer comes near, and the clicks quicken. A miss drops the last pin you set. Keys: Space, Enter or E.',560,320,'<button class="btn" data-g type="button">Engage</button>');
  if(!el.wired){el.wired=1;el.querySelector('[data-g]').onclick=vlPress;el.cv.addEventListener('pointerdown',e=>{if(e.button===0)vlPress()})}
  VL.st=0;VL.a=[Math.PI*.6,Math.PI*.2,Math.PI*.9];VL.anim=null;VL.jam=0;VL.tick=[0,0,0];
  el.out.textContent='Three iron wheels behind inspection windows. A pin waits above each one.';
  el.cv.setAttribute('aria-label','Three iron tumbler wheels. Each has a white pointer that must stop between brass jaws at the top. A lamp above each wheel brightens as its pointer nears.');
  openModal('vlBox',code=>{if(code==='Escape'){closeModal();return}if(code==='Space'||code==='Enter'||code==='KeyE')vlPress()});
  vxLoop('vlBox',VL,(dt,now)=>{
    VL.jam=Math.max(0,VL.jam-dt);
    if(!VL.anim&&VL.st<3){const i=VL.st;let s;
      if(i===2){const ph=(now*4.2)%1;s=ph<.28?(TAU/14)/(.28/4.2):0}else s=i?-2.4:1.9;
      const a0=VL.a[i];VL.a[i]+=s*dt;
      const tooth=TAU/12,k0=Math.floor(a0/tooth),k1=Math.floor(VL.a[i]/tooth);
      if(k0!==k1){let d=VL.a[i]+Math.PI/2;d=Math.atan2(Math.sin(d),Math.cos(d));const n=Math.abs(d)<VLWIN[i]*3;tone(n?1900:1200,.03,'square',n?.04:.012,-300)}}
    vlDraw(el,now)});
}

/* ---------- Box III: the sliding plates ---------- */
const VPX=200,VPY=56,VPC=88,VP={anim:null,slide:null,raf:0};
const vpSide=(a,b)=>b===a-3?'T':b===a+3?'B':b===a-1?'L':'R';
function vpPath(p){const cell=VPS[p],from=p?VPS[p-1]:-1,to=p<7?VPS[p+1]:8;return[from<0?'L':vpSide(cell,from),vpSide(cell,to)]}
const VPPT={L:[0,44],R:[88,44],T:[44,0],B:[44,88]},vpW=p=>10;
function vpPlate(c,p,x,y,small){
  const s=small?small/VPC:1;c.save();c.translate(x,y);c.scale(s,s);
  const g=c.createLinearGradient(0,0,VPC,VPC);g.addColorStop(0,'#a97a45');g.addColorStop(1,'#5a3a1c');rr(c,2,2,VPC-4,VPC-4,6,g);
  if(!small){c.strokeStyle='rgba(255,220,170,.25)';c.lineWidth=1;rr(c,3,3,VPC-6,VPC-6,5);c.stroke();rr(c,2,2,VPC-4,VPC-4,6);c.strokeStyle='rgba(0,0,0,.6)';c.stroke()}
  const[a,b]=vpPath(p),A=VPPT[a],B=VPPT[b],w0=vpW(p),w1=vpW(p+1),M=[(A[0]+44)/2,(A[1]+44)/2],N=[(B[0]+44)/2,(B[1]+44)/2];
  c.lineCap='round';
  const seg=(P0,P1,w,col,dx)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(P0[0]+dx,P0[1]+dx);c.quadraticCurveTo(44+dx,44+dx,P1[0]+dx,P1[1]+dx);c.stroke()};
  c.lineCap='butt';seg(A,B,(w0+w1)/2+3,'rgba(40,22,8,.9)',0);
  c.strokeStyle='#1c0f05';c.lineWidth=w0;c.beginPath();c.moveTo(...A);c.lineTo(...M);c.stroke();c.lineWidth=w1;c.beginPath();c.moveTo(...N);c.lineTo(...B);c.stroke();
  c.lineWidth=(w0+w1)/2;c.beginPath();c.moveTo(...M);c.quadraticCurveTo(44,44,...N);c.stroke();
  c.lineCap='round';c.lineWidth=(w0+w1)/2;c.beginPath();c.moveTo(...M);c.quadraticCurveTo(44,44,...N);c.stroke();
  for(const[q,r]of[[10,10],[78,10],[10,78],[78,78]])circ(c,q,r,2.4,'rgba(30,16,6,.7)');
  c.restore();
}
let VPART=null;
function vpArt(){
  if(VPART)return VPART;const W=520,H=380,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#2e2116','#0e0905'],1400);
  /* oak lid with iron bands */
  let g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#4a2f1a');g.addColorStop(.5,'#5a3a20');g.addColorStop(1,'#3a2414');c.fillStyle=g;rr(c,16,20,W-32,H-40,10);c.fill();
  for(let i=0;i<34;i++){c.strokeStyle='rgba(20,10,4,'+(.1+Math.random()*.15).toFixed(2)+')';c.lineWidth=1;c.beginPath();const y=24+i*10;c.moveTo(18,y);c.bezierCurveTo(160,y+4,320,y-4,W-18,y+2);c.stroke()}
  for(const y of[40,H-40]){rect(c,16,y-8,W-32,16,'#2b2a28');for(let x=30;x<W-20;x+=36){circ(c,x,y,3,'#111');circ(c,x-.8,y-.8,1.4,'#6b6660')}}
  /* the recessed frame and its track */
  rr(c,VPX-12,VPY-12,VPC*3+24,VPC*3+24,8,'#1b1612');rr(c,VPX-4,VPY-4,VPC*3+8,VPC*3+8,4,'#0a0705');
  /* the bolt housing on the left, the catch beneath the last cell */
  rr(c,VPX-40,VPY+28,30,32,4,'#2b2a28');rect(c,VPX-14,VPY+38,14,12,'#0a0705');
  /* the schematic: the groove as it should run */
  rr(c,34,96,128,150,6,'rgba(0,0,0,.35)');c.save();c.translate(42,112);
  for(let p=0;p<8;p++){const cell=VPS[p];c.strokeStyle='rgba(255,220,160,.18)';c.strokeRect((cell%3)*36,(cell/3|0)*36,36,36)}
  c.strokeStyle='rgba(255,225,180,.55)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(-8,18);VPS.forEach(cell=>c.lineTo((cell%3)*36+18,(cell/3|0)*36+18));c.lineTo(2*36+18,2*36+18);c.stroke();
  circ(c,2*36+18,2*36+18,5,'rgba(255,225,180,.55)');c.restore();
  txt(c,'the bolt’s road',98,272,11,'rgba(255,220,150,.5)',F_OLD);
  return VPART=v;
}
function vpDraw(el,now){
  const c=el.cx;c.drawImage(vpArt(),0,0,el.W,el.H);
  const e=T.vp.indexOf(-1),cx=i=>VPX+(i%3)*VPC,cy=i=>VPY+(i/3|0)*VPC;
  rr(c,cx(e)+4,cy(e)+4,VPC-8,VPC-8,4,'#050302');
  if(e===8){circ(c,cx(8)+44,cy(8)+44,10,'#2b2a28');circ(c,cx(8)+44,cy(8)+44,6,'#0a0705')}
  const sl=VP.slide,ps=sl?Math.min(1,(now-sl.t0)/.2):1;
  T.vp.forEach((p,i)=>{if(p<0)return;let x=cx(i),y=cy(i);if(sl&&sl.to===i){const e2=1-Math.pow(1-ps,3);x=cx(sl.from)+(x-cx(sl.from))*e2;y=cy(sl.from)+(y-cy(sl.from))*e2}
    c.fillStyle='rgba(0,0,0,.5)';c.fillRect(x+5,y+7,VPC-6,VPC-6);vpPlate(c,p,x,y)});
  if(sl&&ps>=1)VP.slide=null;
  const a=VP.anim;
  if(a){const p=clamp((now-a)/2.2,0,1),pts=[[VPX-26,VPY+44],...(vpTrace(T.vp)||VPS).map(cell=>[cx(cell)+44,cy(cell)+44]),[cx(8)+44,cy(8)+44]],L=pts.length-1,f=Math.min(1,p/.8)*L,k=Math.min(L-1,Math.floor(f)),t=f-k;
    const bx=pts[k][0]+(pts[k+1][0]-pts[k][0])*t,by=pts[k][1]+(pts[k+1][1]-pts[k][1])*t;
    c.strokeStyle='rgba(232,207,134,.35)';c.lineWidth=4;c.lineCap='round';c.beginPath();pts.slice(0,k+1).forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.lineTo(bx,by);c.stroke();
    circ(c,bx,by,8,'#8a6a35');circ(c,bx-2,by-2,4,'#e8cf86');
    if(p>.85){c.fillStyle='rgba(0,0,0,'+((p-.85)/.15).toFixed(2)+')';c.fillRect(0,0,el.W,el.H)}}
}
function vpMove(i){
  if(VP.anim||VP.slide)return;const e=T.vp.indexOf(-1),r=i/3|0,q=i%3,er=e/3|0,eq=e%3;
  if(Math.abs(r-er)+Math.abs(q-eq)!==1){noise(.05,.05,900);return}
  T.vp[e]=T.vp[i];T.vp[i]=-1;VP.slide={from:i,to:e,t0:performance.now()/1000};
  noise(.18,.1,260);tone(70,.15,'sawtooth',.03,-10);setTimeout(()=>{noise(.05,.16,1500);tone(140,.08,'square',.04,-40)},190);
  if(vpSolved(T.vp)){VP.anim=performance.now()/1000+.25;el$('vpBox').out.textContent='The groove runs unbroken. A brass bolt starts to travel along it.';
    for(let k=0;k<6;k++)setTimeout(()=>noise(.1,.06,700+k*90),400+k*250);setTimeout(()=>{noise(.12,.25,2400);tone(110,.3,'sine',.18,-20)},2100);
    setTimeout(()=>{T.vb[2]=1;VP.anim=null;closeModal();say('A catch releases and the banded lid swings up. An eye-marked seal lies inside.',5)},2550)}
}
function openPlates(){
  vState();
  const el=vxPanel('vpBox','The banded lockbox','Slide a plate into the gap beside it by tapping or clicking it. Keys: the arrow keys slide the plate next to the gap in that direction. The schematic on the left shows the road the bolt must travel.',520,380,'<button class="btn" data-z type="button">Reset the plates</button>');
  if(!el.wired){el.wired=1;
    el.querySelector('[data-z]').onclick=()=>{if(VP.anim)return;T.vp=vpScramble();noise(.4,.1,300);el.out.textContent='You drag every plate back to where you found them.'};
    el.cv.addEventListener('pointerdown',e=>{const[x,y]=el.pos(e),q=Math.floor((x-VPX)/VPC),r=Math.floor((y-VPY)/VPC);if(q<0||q>2||r<0||r>2)return;vpMove(r*3+q)});}
  VP.anim=null;VP.slide=null;
  el.out.textContent='Eight bronze plates in an iron frame, each etched with a piece of a groove. One square is empty.';
  el.cv.setAttribute('aria-label','A three by three frame holding eight bronze plates, each etched with a straight or a bent piece of groove, with one gap. The schematic shows the groove running in from the bolt housing on the left, along the top row left to right, back along the middle row, then along the bottom row to the catch in the bottom right corner, which must stand empty.');
  openModal('vpBox',code=>{if(code==='Escape'){closeModal();return}const e=T.vp.indexOf(-1),r=e/3|0,q=e%3;
    if(code==='ArrowUp'&&r<2)vpMove(e+3);else if(code==='ArrowDown'&&r>0)vpMove(e-3);else if(code==='ArrowLeft'&&q<2)vpMove(e+1);else if(code==='ArrowRight'&&q>0)vpMove(e-1)});
  vxLoop('vpBox',VP,(dt,now)=>vpDraw(el,now));
}

/* ---------- the vault door ---------- */
const VMC=[250,190],VMR=150,VMH=[[175,250],[250,100],[325,250]],VMT=[[480,100],[480,190],[480,280]];
const VM={held:-1,px:0,py:0,turn:0,wv:0,drag:false,a0:0,anim:null,jamT:0,hold:0,said:0,raf:0};
const vmOk=i=>T.vs[i]===VREC[i];
let VMART=null;
function vmArt(){
  if(VMART)return VMART;const W=560,H=380,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#2a2620','#0b0a08'],1500);
  /* the frame the door sits in */
  rect(c,40,20,420,340,'#1b1915');vxGrain(c,W,H,600,.06);
  /* the tray */
  rr(c,446,56,68,268,8,'#1d150e');c.strokeStyle='rgba(201,162,74,.3)';rr(c,446,56,68,268,8);c.stroke();
  VMT.forEach(([x,y])=>{circ(c,x,y,28,'#0d0906');ring(c,x,y,28,28,'rgba(0,0,0,.6)',2)});
  return VMART=v;
}
function vmDraw(el,now){
  const c=el.cx,[X,Y]=VMC,a=VM.anim,op=a&&a.k==='open'?Math.min(1,(now-a.t0)/2.4):T.vopen?1:0;
  c.drawImage(vmArt(),0,0,el.W,el.H);
  /* the deadbolts: thrown into the frame, primed by a seated seal, drawn back by the wheel */
  const wb=Math.min(1,VM.turn/(3*Math.PI));
  [[-1,0],[0,-1],[1,0]].forEach(([dx,dy],i)=>{const pr=vmOk(i)?.35:0,bo=Math.max(pr,wb>.15*(i+1)?Math.min(1,(wb-.15*(i+1))/.3):0),out=VMR+26-bo*34;
    c.save();c.translate(X,Y);c.rotate(Math.atan2(dy,dx));rect(c,VMR-22,-11,out-VMR+22,22,'#55524a');rect(c,VMR-22,-11,out-VMR+22,4,'#7b776c');rect(c,out-4,-11,4,22,'#2a2824');c.restore()});
  if(op<1){
    c.save();if(op>0){c.translate(X+VMR,Y);c.scale(1-op*.82,1);c.translate(-(X+VMR),-Y)}
    const g=c.createRadialGradient(X-50,Y-60,30,X,Y,VMR);g.addColorStop(0,'#86827a');g.addColorStop(1,'#34322d');circ(c,X,Y,VMR,g);
    ring(c,X,Y,VMR-2,VMR-2,'rgba(0,0,0,.6)',3);ring(c,X,Y,VMR-16,VMR-16,'rgba(0,0,0,.35)',2);
    for(let i=0;i<24;i++){const q=i/24*TAU;circ(c,X+Math.cos(q)*(VMR-9),Y+Math.sin(q)*(VMR-9),3,'#24221e');circ(c,X+Math.cos(q)*(VMR-9)-1,Y+Math.sin(q)*(VMR-9)-1,1.4,'#9a958a')}
    line(c,[[X,Y-VMR+18],[X,Y+VMR-18]],'rgba(0,0,0,.45)',2);
    txt(c,'Nº 7',X,Y+VMR-34,12,'rgba(230,220,200,.35)',F_OLD);
    /* the three hollows */
    VMH.forEach(([x,y],i)=>{circ(c,x,y,30,'#1a1916');ring(c,x,y,30,30,'#8a6a35',2.5);sealShape(c,VREC[i],x,y,18,'#0b0a09','rgba(201,162,74,.45)');
      const s=T.vs[i];if(s>=0)sealDisc(c,s,x,y,25,vmOk(i)?0:.35);});
    /* the wheel */
    c.save();c.translate(X,Y);c.rotate(VM.turn+(VM.jamT>0?Math.sin(VM.jamT*40)*.05*VM.jamT:0));
    for(let s=0;s<6;s++){c.save();c.rotate(s*TAU/6);rect(c,-4,-50,8,46,'#5d4a2c');rect(c,-2.5,-50,3,46,'#c9a24a');circ(c,0,-52,7,'#3a2a12');circ(c,-1,-53,3,'#e8cf86');c.restore()}
    ring(c,0,0,46,46,'#3a2a12',8);ring(c,0,0,46,46,'#b8964e',4);circ(c,0,0,14,'#3a2a12');circ(c,-3,-3,6,'#d8b86c');c.restore();
    c.restore();
  }
  if(op>0){c.save();c.beginPath();c.arc(X,Y,VMR-4,0,TAU);c.clip();c.fillStyle='rgba(0,0,0,'+(op*.92).toFixed(2)+')';c.fillRect(X-VMR,Y-VMR,VMR*2*(1-op*.82),VMR*2);c.restore()}
  /* the tray of seals you carry */
  for(let k=0;k<3;k++)if(vHave(k)&&VM.held!==k)sealDisc(c,k,VMT[k][0],VMT[k][1],24,0);
  if(VM.held>=0)sealDisc(c,VM.held,VM.px,VM.py-10,26,Math.sin(now*3)*.05);
  if(VM.held>=0)VMH.forEach(([x,y])=>{if(Math.hypot(VM.px-x,VM.py-y)<40)ring(c,x,y,33,33,'rgba(232,207,134,.8)',2)});
}
function vmMsg(t){el$('vmBox').out.textContent=t}
function vmPick(k){
  if(VM.anim||T.vopen)return;if(T.vb[k]!==2){vmMsg('You have not found the '+VSEAL[k]+' seal.');return}
  const i=T.vs.indexOf(k);if(i>=0){T.vs[i]=-1;noise(.1,.1,1800);tone(300,.1,'triangle',.05,-100)}VM.held=k;
}
function vmPlace(i){
  if(VM.held<0)return;const k=VM.held,o=T.vs[i];T.vs[i]=k;VM.held=-1;
  if(vmOk(i)){noise(.15,.25,300);tone(80,.3,'sine',.25,-20);setTimeout(()=>{noise(.1,.2,1600);tone(200,.1,'square',.05,-80)},140);vmMsg('The '+VSEAL[k]+' seal seats with a deep clunk. One deadbolt lifts in its channel.')}
  else{noise(.08,.12,1100);tone(260,.12,'triangle',.05,-60);vmMsg('The '+VSEAL[k]+' seal sits crooked in a hollow that is not its shape.')}
  if(o>=0&&o!==k)vmMsg(el$('vmBox').out.textContent+' The '+VSEAL[o]+' seal goes back into the tray.');
}
function vmTurn(d){
  if(VM.anim||T.vopen)return;
  if(!T.vs.every((s,i)=>vmOk(i))){VM.turn=clamp(VM.turn+d,-.25,.25);if(Math.abs(VM.turn)>=.24&&VM.jamT<=0){VM.jamT=.5;noise(.2,.2,500);tone(60,.25,'sine',.2,-10);
      const n=[0,1,2].filter(i=>!vmOk(i)).length;vmMsg('The wheel moves a finger’s width and jams. '+(n===1?'One deadbolt still holds.':n+' deadbolts still hold.'))}return}
  const before=VM.turn;VM.turn=Math.max(0,VM.turn+Math.max(0,d));
  if(Math.floor(before/(Math.PI/3))!==Math.floor(VM.turn/(Math.PI/3))){noise(.08,.1,900);tone(110,.08,'square',.03,-20)}
  if(VM.turn>=3*Math.PI){VM.turn=3*Math.PI;VM.anim={k:'open',t0:performance.now()/1000+.3};vmMsg('The last bolt draws back. The door begins to swing.');
    noise(1.4,.2,140);tone(45,1.8,'sine',.3,-6);setTimeout(()=>{tone(220,1.4,'sawtooth',.02,-120);noise(.6,.08,2200)},600);
    setTimeout(()=>{T.vopen=1;VM.anim=null;closeModal();vaultOpened()},2900)}
}
function vaultOpened(){
  VOPENT=time;sfx.door();if(!OPT.calm){shake=.2;for(let i=0;i<30;i++)VDUST.push({x:350+Math.random()*100,y:30+Math.random()*30,vx:(Math.random()-.5)*16,vy:Math.random()*10,l:.8+Math.random()*.9})}
  say('The vault door swings wide. On a worn cloth inside lies a steel axle.',5);
}
function openVaultDoor(){
  vState();
  const el=vxPanel('vmBox','The vault door','Drag a seal from the tray into a hollow; tap a seated seal to lift it out again. Then turn the wheel: drag it round, or hold Turn the wheel. Keys: 1, 2 or 3 picks the crescent, star or eye seal, then 1, 2 or 3 picks a hollow from left to right; 0 returns it; hold Right to turn.',560,380,'<button class="btn" data-t type="button">Turn the wheel</button>');
  if(!el.wired){el.wired=1;
    const tb=el.querySelector('[data-t]');let iv=0;const stop=()=>{clearInterval(iv);iv=0};
    tb.addEventListener('pointerdown',e=>{e.preventDefault();stop();vmTurn(.12);iv=setInterval(()=>{if(!modal||modal.id!=='vmBox'){stop();return}vmTurn(.12)},50)});
    ['pointerup','pointerleave','pointercancel'].forEach(t=>tb.addEventListener(t,stop));tb.onclick=()=>{if(!iv)vmTurn(.12)};
    const holeAt=(x,y)=>VMH.findIndex(([a,b])=>Math.hypot(x-a,y-b)<40),trayAt=(x,y)=>VMT.findIndex(([a,b])=>Math.hypot(x-a,y-b)<34);
    el.cv.addEventListener('pointerdown',e=>{if(VM.anim||T.vopen)return;const[x,y]=el.pos(e);VM.px=x;VM.py=y;
      if(VM.held>=0){const i=holeAt(x,y);if(i>=0)vmPlace(i);else{VM.held=-1;vmMsg('You put the seal back in the tray.')}return}
      const h=holeAt(x,y);if(h>=0&&T.vs[h]>=0){vmPick(T.vs[h]);VM.drag=true;el.cv.setPointerCapture(e.pointerId);return}
      const t=trayAt(x,y);if(t>=0&&vHave(t)){vmPick(t);VM.drag=true;VM.sx=x;VM.sy=y;el.cv.setPointerCapture(e.pointerId);return}
      if(Math.hypot(x-VMC[0],y-VMC[1])<60){VM.wdrag=true;VM.a0=Math.atan2(y-VMC[1],x-VMC[0]);el.cv.setPointerCapture(e.pointerId)}});
    el.cv.addEventListener('pointermove',e=>{const[x,y]=el.pos(e);VM.px=x;VM.py=y;
      if(VM.wdrag){const a=Math.atan2(y-VMC[1],x-VMC[0]);let d=a-VM.a0;d=Math.atan2(Math.sin(d),Math.cos(d));VM.a0=a;vmTurn(d)}});
    const up=e=>{if(VM.wdrag){VM.wdrag=false;return}if(!VM.drag)return;VM.drag=false;const[x,y]=el.pos(e);if(Math.hypot(x-(VM.sx||-99),y-(VM.sy||-99))<8)return;const i=holeAt(x,y);if(i>=0)vmPlace(i)};
    el.cv.addEventListener('pointerup',up);el.cv.addEventListener('pointercancel',()=>{VM.drag=false;VM.wdrag=false});
  }
  VM.held=-1;VM.anim=null;VM.turn=0;VM.jamT=0;VM.drag=false;VM.wdrag=false;
  const n=[0,1,2].filter(k=>T.vb[k]===2).length;
  vmMsg(n===3?'Three hollows in the steel, and three seals in your hands.':n?'Three seals hold the vault closed. You carry '+n+' of them.':'Three seals hold the vault closed. Three shaped hollows in its face are empty.');
  el.cv.setAttribute('aria-label','A round steel vault door with a six-spoked wheel and three shaped hollows: a star on the left, a crescent at the top, an eye on the right. '+(T.vs.some(s=>s>=0)?'Seated: '+T.vs.map((s,i)=>s>=0?VSEAL[s]+' seal in the '+['left','top','right'][i]+' hollow':'').filter(Boolean).join(', ')+'.':''));
  openModal('vmBox',code=>{if(code==='Escape'){closeModal();return}
    if(code==='ArrowRight'||code==='KeyD'||code==='KeyL'){vmTurn(.18);return}
    if(code==='Digit0'||code==='Numpad0'){VM.held=-1;return}
    const m=/^(?:Digit|Numpad)([1-3])$/.exec(code);if(!m)return;const i=+m[1]-1;
    if(VM.held<0){vmPick(i);if(VM.held>=0){VM.px=VMT[i][0];VM.py=VMT[i][1]-30}}else vmPlace(i)});
  vxLoop('vmBox',VM,(dt,now)=>{VM.jamT=Math.max(0,VM.jamT-dt);if(!T.vs.every((s,i)=>vmOk(i))&&VM.jamT<=0&&!VM.wdrag)VM.turn*=Math.max(0,1-dt*8);vmDraw(el,now)});
}

/* ---------- the room ---------- */
{const R=ROOMS.m8;
 const v=R.objs.find(o=>o.label==='Pick the vault lock');
 Object.assign(v,{x:344,y:8,w:100,h:62,
   label:()=>T.p8?'The empty vault':T.vopen?(time-VOPENT<1.2?'The vault door swings open':'Take the steel axle'):'Study the vault door',
   act:()=>{vState();if(T.p8){say('The vault stands open and empty.',3);return}
     if(T.vopen){if(time-VOPENT<1.2)return;T.p8=1;sfx.pick();givePart(7);return}
     openVaultDoor()}});
 R.objs.filter(o=>o.label==='Open the lockbox').forEach((o,k)=>Object.assign(o,{
   label:()=>{const s=vState().vb[k];return s===0?'Study the '+VBOX[k]+' lockbox':s===1?'Take the '+VSEAL[k]+' seal':'An empty '+VBOX[k]+' lockbox'},
   act:()=>{const s=vState().vb[k];
     if(s===0){[openRings,openTumblers,openPlates][k]();return}
     if(s===1){T.vb[k]=2;sfx.pick();tone(200,.2,'sine',.1,-20);const n=T.vb.filter(v=>v===2).length;say('You take the '+VSEAL[k]+' seal. It is heavier than it looks. '+(n<3?n+' of 3.':'All three seals.'),4);return}
     say(['Only the brass dial and an empty velvet bed.','Only the iron wheels, still now.','Only the plates and the bolt that ran through them.'][k],3)},
   draw:(c,o)=>{const s=vState().vb[k];rect(c,o.x,o.y+8,44,22,['#7a6233','#3d4144','#5a3a20'][k]);
     if(s===0)rect(c,o.x-1,o.y+4,46,8,['#9a7c42','#55595c','#6b4a2c'][k]);else{rect(c,o.x,o.y-6,44,10,['#9a7c42','#55595c','#6b4a2c'][k]);rect(c,o.x+4,o.y+10,36,14,'#120c08');if(s===1)sealShape(c,k,o.x+22,o.y+17,6,'#d8b86c')}}}));
 const L=R.lights;R.lights=()=>{const s=vState().vb,a=[...L()];s.forEach((v,k)=>{if(v===1)a.push({x:112+k*60,y:84,r:34,a:.35,col:'255,210,140'})});
   if(T.vopen&&!T.p8)a.push({x:394,y:40,r:50,a:.4,col:'230,220,200'});a.push({x:394,y:44,r:46,a:.18});return a};
}
function vaultUpdate(dt){
  vState();
  if(T.p8&&!T.vopen){T.vopen=1;T.vb=[2,2,2];T.vs=VREC.slice()} /* finished before the seals existed */
  for(const d of VDUST){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=28*dt;d.l-=dt}for(let i=VDUST.length-1;i>=0;i--)if(VDUST[i].l<=0)VDUST.splice(i,1);
}
PSTATE.m8={open:()=>!!(T.vopen||T.p8),axle:()=>!!T.vopen&&!T.p8,down:()=>(T.parts||[]).filter(Boolean).length>=10};
[0,1,2].forEach(k=>{PSTATE.m8['c'+k]=()=>!(T.vb&&T.vb[k]);PSTATE.m8['o'+k]=()=>!!T.vb&&T.vb[k]===1;PSTATE.m8['e'+k]=()=>!!T.vb&&T.vb[k]===2});
PMORE.m8={over(c){if(VDUST.length)for(const d of VDUST){c.fillStyle='rgba(150,110,80,'+Math.min(.6,d.l*.7).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}}};
MZP[7][2]='A vault with three locked boxes along the wall: a brass dial, three iron tumblers, eight sliding plates. Each gives one seal; the three seals open the vault door.';
