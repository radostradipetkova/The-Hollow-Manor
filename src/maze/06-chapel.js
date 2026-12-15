/* ===== Make It Harder: The Weight of Sin (the chapel, m4). Four weights, four hooks, one level beam ===== */
const BW=[2,3,5,7];                       /* the weights, by index */
const BPED=[[150,2],[230,0],[410,3],[490,1]]; /* pedestal x and the weight it holds */
const BHD=[-2,-1,1,2];                    /* hook distances: left outer, left inner, right inner, right outer */
const bHooks=()=>T.hk=Array.isArray(T.hk)&&T.hk.length===4?T.hk:[-1,-1,-1,-1];
const bGot=()=>T.cw4=Array.isArray(T.cw4)&&T.cw4.length===4?T.cw4:[0,0,0,0];
/* left and right moments: what hangs times how far it hangs */
function bMoments(h){h=h||bHooks();const v=i=>h[i]>=0?BW[h[i]]:0;return[v(0)*2+v(1),v(2)+v(3)*2]}
function bSolved(h){h=h||bHooks();if(h.some(x=>x<0)||new Set(h).size!==4)return false;const[m,n]=bMoments(h);return m===n}
const bLocked=()=>!!(T.bal||T.p4);
let ALTT=0;const ADUST=[];

/* ---------- the room ---------- */
{const R=ROOMS.m4;
 R.objs=R.objs.filter(o=>o.label!=='Take the stone weight'&&o.label!=='Place or remove a stone weight');
 BPED.forEach(([x,w],k)=>R.objs.push({x,y:200,w:36,h:30,solid:true,
   label:()=>bGot()[w]||T.p4?'An empty pedestal':'Take the stone weight',
   act:()=>{if(bGot()[w]||T.p4){say('Only a ring of dust where the weight stood.',2);return}
     bGot()[w]=1;sfx.pick();noise(.18,.12,400);tone(70,.25,'sine',.12,-10);
     say('You lift the stone marked '+BW[w]+'. It drags at your arms. '+bGot().filter(Boolean).length+' of 4.',4)},
   draw:(c,o)=>{rect(c,o.x,o.y+8,36,22,'#6d6a72');rect(c,o.x-1,o.y+5,38,5,'#85828a');if(!bGot()[w]&&!T.p4){rect(c,o.x+10,o.y-6,16,12,'#57534f');txt(c,String(BW[w]),o.x+18,o.y+2,8,'#d8d0c0',F_OLD)}}}));
 const pl=R.objs.find(o=>o.label==='Read the plinth');
 pl.label=()=>bLocked()&&!T.p4&&!(time-ALTT<1.7)?'Take the spring':'Read the altar';
 pl.act=()=>{
   if(bLocked()&&!T.p4){if(time-ALTT<1.7)return;T.p4=1;sfx.pick();givePart(3);return}
   showNote('Engraved on the altar','IT IS NOT THE WEIGHT OF YOUR SINS, BUT HOW FAR YOU CARRY THEM.\n\nBeneath it, smaller: the four stones of the offering must all be hung, and the beam must rest.')};
 const sc=R.objs.find(o=>o.label==='Study the scales');
 sc.act=()=>{if(bLocked()){say('The beam is locked level, its four stones hanging still.',3);return}openBalance()};
 sc.draw=(c,o)=>{const[m,n]=bMoments(),a=bLocked()?0:clamp((n-m)*.025,-.2,.2);c.save();c.translate(o.x+50,o.y-4);c.rotate(a);line(c,[[-44,0],[44,0]],'#cfa856',2.6);c.restore();rect(c,o.x+48,o.y-4,4,50,'#8a6a35')};
 R.objs.push({x:482,y:8,w:36,h:52,label:'Study the engraving',act:openDiagram});
 const L=R.lights;R.lights=()=>[...L(),{x:450,y:96,r:56,a:.28,col:'255,200,140'},{x:500,y:34,r:40,a:.3}];
}
function chapelUpdate(dt){
  if(T.wt||T.pan){delete T.wt;delete T.pan} /* old three-weight saves: the new stones are all still on their pedestals */
  for(const d of ADUST){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=30*dt;d.l-=dt}for(let i=ADUST.length-1;i>=0;i--)if(ADUST[i].l<=0)ADUST.splice(i,1);
}
function altarReveal(){
  ALTT=time;say('Across the chapel the stone woman on the altar lowers her hands and looks at you.',5);
  setTimeout(()=>{noise(1.1,.18,150);tone(48,1.2,'sine',.25,-8)},500);
  setTimeout(()=>{noise(.5,.28,700);sfx.door();if(!OPT.calm){shake=.25;for(let i=0;i<26;i++)ADUST.push({x:110+(Math.random()-.5)*34,y:150+Math.random()*8,vx:(Math.random()-.5)*20,vy:-Math.random()*8,l:.7+Math.random()*.8})}
    say('The panels of the altar grind apart. Something brass glints in the hollow beneath her.',5)},1700);
}
PSTATE.m4={};
BPED.forEach(([,w],k)=>PSTATE.m4['w'+k]=()=>!bGot()[w]&&!T.p4);
PSTATE.m4.tl=()=>{if(bLocked())return false;const[m,n]=bMoments();return n>m};
PSTATE.m4.tr=()=>{if(bLocked())return false;const[m,n]=bMoments();return m>n};
PSTATE.m4.dA=()=>bLocked()&&T.bal!=='B';
PSTATE.m4.dB=()=>bLocked()&&T.bal==='B';
PSTATE.m4.aH=()=>!!T.bal&&!T.p4&&time-ALTT<1.7&&ALTT>0;
PSTATE.m4.a1=()=>bLocked()&&!T.p4&&!(ALTT>0&&time-ALTT<1.7);
PSTATE.m4.a2=()=>!!T.p4;
PMORE.m4={
  back(c,k){
    BPED.forEach(([x,w])=>letters(c,k,String(BW[w]),x+18,222.4,7.5,'#1d150b',F_OLD,.8));
    /* the teaching drawing, scratched into the slate */
    c.save();c.globalAlpha=k?.75:.35;const x=500,y=34;
    line(c,[[x-15,y],[x+15,y]],'#b8b0a0',.7);poly(c,[[x-2,y+1],[x+2,y+1],[x,y-1.5]],'#b8b0a0');
    for(const d of[-14,-7,7,14])line(c,[[x+d,y],[x+d,y+4]],'#b8b0a0',.4);
    rect(c,x-15.5,y+4,3,3,'#b8b0a0');rect(c,x+5,y+4,5,4.5,'#b8b0a0');c.restore()},
  over(c){if(ADUST.length)for(const d of ADUST){c.fillStyle='rgba(180,170,160,'+Math.min(.6,d.l*.7).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}}
};
MZP[3][2]='A chapel with a four-hook balance. Find the four stone weights and hang every one of them so the beam rests level, then pull the lever.';

/* ---------- the engraving, up close ---------- */
function openDiagram(){
  let el=$('blDiag');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='blDiag';
    el.innerHTML='<div class="card" style="max-width:760px"><h2>A drawing scratched into slate</h2><canvas id="bdCv" class="bench" role="img" aria-label="A balance beam on a central pivot. Each side has an inner hook one mark from the pivot and an outer hook two marks away. A stone marked 2 hangs from the left outer hook, a stone marked 4 from the right inner hook, and the beam is level." style="aspect-ratio:520/280;--ar:1.857"></canvas><p class="sub" style="margin-top:8px">Two, carried twice as far, weighs as four.</p><div class="row"><button class="btn" id="bdX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);el.querySelector('#bdX').onclick=closeModal;
    const cv=el.querySelector('#bdCv'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=520*dpr;cv.height=280*dpr;
    const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
    const g=c.createRadialGradient(260,130,40,260,140,320);g.addColorStop(0,'#33343a');g.addColorStop(1,'#141518');c.fillStyle=g;c.fillRect(0,0,520,280);
    for(let i=0;i<900;i++){c.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'200,200,210')+','+(Math.random()*.06).toFixed(3)+')';c.fillRect(Math.random()*520,Math.random()*280,1+Math.random()*2,1)}
    const ink='rgba(214,206,190,.85)',sc=(pts,w)=>{c.strokeStyle=ink;c.lineWidth=w;c.lineCap='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0]+Math.random()*.6,p[1]+Math.random()*.6):c.moveTo(p[0],p[1]));c.stroke()};
    sc([[60,110],[460,110]],3);sc([[245,250],[260,112],[275,250]],2.2);sc([[230,250],[290,250]],2.2);
    c.font='15px '+F_OLD;c.fillStyle=ink;c.textAlign='center';
    [[100,'II'],[180,'I'],[340,'I'],[420,'II']].forEach(([x,t])=>{sc([[x,104],[x,118]],2);c.fillText(t,x,96)});
    sc([[260,84],[260,74]],1.2);c.fillText('the pivot',260,66);
    sc([[100,118],[100,160]],1.2);sc([[340,118],[340,150]],1.2);
    const stone=(x,y,w,h,n)=>{c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(x-w/2,y,w,h);c.font='20px '+F_OLD;c.fillText(n,x,y+h/2+7)};
    stone(100,160,34,30,'2');stone(340,150,48,40,'4');
    c.font='13px '+F_OLD;c.fillText('one mark',220,140);c.fillText('two marks',140,140);sc([[182,130],[258,130]],.8);sc([[102,148],[178,148]],.8);
  }
  openModal('blDiag',code=>{if(code==='Escape'||code==='Enter'||code==='KeyE')closeModal()});
}

/* ---------- the balance, up close ---------- */
const BL={held:null,from:null,px:0,py:0,th:0,thv:0,sw:[0,0,0,0],swv:[0,0,0,0],lev:0,anim:null,last:0,raf:0,drag:false},BLW=600,BLH=380,BLP=[300,112],BLTRAY=[150,250,350,450],BLTY=330;
const blSize=w=>[30+w*7,24+w*7];
function blHook(i){const d=BHD[i]*110,a=BL.th;return[BLP[0]+d*Math.cos(a),BLP[1]+d*Math.sin(a)]}
function blStoneAt(i){const[x,y]=blHook(i),s=BL.sw[i],L=46;return[x+Math.sin(s)*L,y+Math.cos(s)*L]}
function blMsg(t){const o=$('blOut');if(o)o.textContent=t;blAria()}
function blAria(){if(!BL.cv)return;const h=bHooks(),n=['left outer','left inner','right inner','right outer'];
  BL.cv.setAttribute('aria-label','Balance beam with four hooks. '+n.map((s,i)=>s+' hook: '+(h[i]>=0?'stone '+BW[h[i]]:'empty')).join(', ')+'. In the tray: '+(BW.filter((v,i)=>bGot()[i]&&!h.includes(i)).join(', ')||'nothing')+'.'+(BL.th>.01?' The right side hangs low.':BL.th<-.01?' The left side hangs low.':' The beam is level.'))}
function blPick(w){
  if(!bGot()[w]){blMsg('You have not found the stone marked '+BW[w]+' yet.');return}
  const h=bHooks(),i=h.indexOf(w);BL.held=w;BL.from=i;if(i>=0){h[i]=-1;tone(900,.08,'triangle',.04,-200);noise(.08,.05,3000)}
  noise(.1,.06,500);
}
function blPlace(i){
  if(BL.held===null)return;const h=bHooks(),w=BL.held,o=h[i];
  if(o>=0&&BL.from>=0)h[BL.from]=o; /* a swap: the stone that was there goes where yours came from */
  h[i]=w;BL.held=null;BL.sw[i]+=(Math.random()-.5)*.3;BL.thv+=(i<2?-1:1)*.6;
  noise(.12,.16,350);tone(110,.18,'sine',.12,-30);setTimeout(()=>noise(.15,.04,4200),60);
  blMsg('The stone marked '+BW[w]+' hangs from the '+['left outer','left inner','right inner','right outer'][i]+' hook.'+(o>=0?' The stone marked '+BW[o]+' comes off '+(BL.from>=0?'and takes its place.':'into the tray.'):''));
}
function blToTray(){if(BL.held===null)return;const w=BL.held;BL.held=null;noise(.1,.05,900);blMsg('The stone marked '+BW[w]+' goes back into the tray.')}
function blDropHeld(){if(BL.held!==null){if(BL.from>=0&&bHooks()[BL.from]<0)bHooks()[BL.from]=BL.held;BL.held=null}}
function blPull(){
  if(BL.anim)return;blDropHeld();
  const ok=bSolved();BL.anim={k:ok?'lock':'no',t0:performance.now()/1000,d:ok?1.6:.8};
  tone(160,.15,'square',.05,-60);noise(.12,.12,1200);
  if(!ok){setTimeout(()=>{noise(.1,.2,2600);tone(220,.12,'square',.05,-120)},280);blMsg('The lever catches halfway with a dry clack. The offering is not balanced.')}
  else{setTimeout(()=>{noise(.4,.2,180);tone(55,.8,'sine',.25,-6)},300);setTimeout(()=>{noise(.12,.3,1600);tone(90,.2,'square',.08,-20)},1000);blMsg('Bolts slide through the pivot. The beam locks level with a heavy click.')}
}
let BLART=null;
function blArt(){
  if(BLART)return BLART;const v=mkCv(BLW*2,BLH*2),c=v.getContext('2d');c.scale(2,2);
  let g=c.createLinearGradient(0,0,0,BLH);g.addColorStop(0,'#17151a');g.addColorStop(1,'#0b0a0c');c.fillStyle=g;c.fillRect(0,0,BLW,BLH);
  /* a stone arch behind the beam */
  c.fillStyle='#211f25';c.beginPath();c.moveTo(40,BLH);c.lineTo(40,150);c.arc(300,150,260,Math.PI,0);c.lineTo(560,BLH);c.fill();
  for(let i=0;i<1400;i++){c.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'190,180,200')+','+(Math.random()*.05).toFixed(3)+')';c.fillRect(Math.random()*BLW,Math.random()*BLH,1+Math.random()*3,1)}
  for(let y=170;y<BLH;y+=34)for(let x=(y/34%2)*30+40;x<560;x+=60){c.strokeStyle='rgba(0,0,0,.35)';c.strokeRect(x,y,60,34)}
  /* candles either side */
  /* candlelight from somewhere above */
  for(const x of[150,450])rglow(c,x,40,120,'255,170,90',.12);
  /* the pillar and its foot */
  g=c.createLinearGradient(284,0,316,0);g.addColorStop(0,'#5d4a2c');g.addColorStop(.5,'#b89a5a');g.addColorStop(1,'#4a3a20');c.fillStyle=g;c.fillRect(292,116,16,190);
  rect(c,262,300,76,10,'#6b6760');rect(c,252,308,96,12,'#57534f');
  /* the tray */
  g=c.createLinearGradient(0,BLTY-14,0,BLTY+44);g.addColorStop(0,'#2a1d16');g.addColorStop(1,'#120b08');c.fillStyle=g;rr(c,90,BLTY-14,420,56,6);c.fill();
  c.strokeStyle='rgba(201,162,74,.35)';c.lineWidth=1;rr(c,90,BLTY-14,420,56,6);c.stroke();
  BLTRAY.forEach((x,i)=>{c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(x,BLTY+30,30,6,0,0,TAU);c.fill();txt(c,String(i+1),x-38,BLTY+34,9,'rgba(201,162,74,.5)',F_OLD)});
  /* the lever housing */
  rect(c,562,262,22,64,'#1b1715');c.strokeStyle='#5d4a2c';c.strokeRect(562,262,22,64);rect(c,569,268,8,52,'#060505');
  return BLART=v;
}
function blStone(c,x,y,w,a,lift){
  const[W,H]=blSize(BW.indexOf(BW[w])),s=w;
  c.save();c.translate(x,y);c.rotate(a||0);
  if(lift){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(4,H+14,W*.55,5,0,0,TAU);c.fill()}
  c.strokeStyle='#2a2826';c.lineWidth=2;c.beginPath();c.ellipse(0,-2,6,5,0,0,TAU);c.stroke();
  const g=c.createLinearGradient(-W/2,0,W/2,H);g.addColorStop(0,['#8a857c','#7c776f','#716c66','#65615c'][s]);g.addColorStop(1,'#2f2d2a');
  c.fillStyle=g;rr(c,-W/2,3,W,H,5+s);c.fill();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=1;rr(c,-W/2,3,W,H,5+s);c.stroke();
  c.fillStyle='rgba(255,255,255,.07)';c.fillRect(-W/2+3,5,W-6,3);
  c.font=(13+s*3)+'px '+F_OLD;c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(0,0,0,.6)';c.fillText(String(BW[w]),.8,3+H/2+1.2);c.fillStyle='#d8cfbc';c.fillText(String(BW[w]),0,3+H/2);
  c.restore();
}
function blDraw(){
  const c=BL.cx,now=performance.now()/1000;c.drawImage(blArt(),0,0,BLW,BLH);
  const h=bHooks();
  /* the beam */
  const[lx,ly]=[BLP[0]-230*Math.cos(BL.th),BLP[1]-230*Math.sin(BL.th)],[rx,ry]=[BLP[0]+230*Math.cos(BL.th),BLP[1]+230*Math.sin(BL.th)];
  c.save();c.lineCap='round';c.strokeStyle='#3a2a12';c.lineWidth=9;c.beginPath();c.moveTo(lx,ly+1);c.lineTo(rx,ry+1);c.stroke();
  const g=c.createLinearGradient(0,BLP[1]-6,0,BLP[1]+6);g.addColorStop(0,'#e0c27a');g.addColorStop(.5,'#a98443');g.addColorStop(1,'#5d4a2c');c.strokeStyle=g;c.lineWidth=6;c.beginPath();c.moveTo(lx,ly);c.lineTo(rx,ry);c.stroke();
  /* candlelight sliding along the brass */
  const gx=BLP[0]+Math.sin(now*.7)*120;c.fillStyle='rgba(255,220,160,.25)';c.beginPath();c.ellipse(gx,BLP[1]-2+(gx-BLP[0])*Math.tan(BL.th),12,2,BL.th,0,TAU);c.fill();
  /* engraved marks: one and two from the pivot */
  [-2,-1,1,2].forEach(d=>{const x=BLP[0]+d*110*Math.cos(BL.th),y=BLP[1]+d*110*Math.sin(BL.th);c.save();c.translate(x,y);c.rotate(BL.th);txt(c,Math.abs(d)===2?'II':'I',0,-10,10,'#c9a24a',F_OLD);c.restore()});
  c.restore();
  /* the knife edge and the catch that aligns when the beam rests level */
  poly(c,[[BLP[0]-9,BLP[1]+9],[BLP[0]+9,BLP[1]+9],[BLP[0],BLP[1]-2]],'#2a2622');
  const lvl=Math.abs(BL.th)<.004&&Math.abs(BL.thv)<.01;
  c.save();c.translate(BLP[0],BLP[1]);c.rotate(BL.th);rect(c,-1.2,-20,2.4,10,lvl?'#e8cf86':'#8a6a35');c.restore();rect(c,BLP[0]-1.2,BLP[1]+12,2.4,8,lvl?'#e8cf86':'#5d4a2c');
  if(BL.anim&&BL.anim.k==='lock'){const p=Math.min(1,(now-BL.anim.t0)/.9);for(const s of[-1,1])rect(c,BLP[0]+s*(26-p*14)-4,BLP[1]-4,8,8,'#6f6a62')}
  else if(bLocked())for(const s of[-1,1])rect(c,BLP[0]+s*12-4,BLP[1]-4,8,8,'#6f6a62');
  /* hooks, chains and what hangs on them */
  for(let i=0;i<4;i++){const[x,y]=blHook(i),[sx,sy]=blStoneAt(i);
    c.strokeStyle='#2c2a28';c.lineWidth=2;c.beginPath();c.moveTo(x,y+2);c.quadraticCurveTo(x+4,y+8,x,y+12);c.stroke();
    if(h[i]>=0){c.strokeStyle='#4a4642';c.lineWidth=1.2;c.setLineDash([2.5,1.5]);c.beginPath();c.moveTo(x,y+12);c.lineTo(sx,sy-6);c.stroke();c.setLineDash([]);blStone(c,sx,sy,h[i],BL.sw[i])}
    else{c.strokeStyle='rgba(201,162,74,.25)';c.setLineDash([3,4]);c.beginPath();c.arc(x,y+46,16,0,TAU);c.stroke();c.setLineDash([]);
      if(BL.held!==null){const near=Math.hypot(BL.px-x,BL.py-(y+46))<44;c.strokeStyle=near?'rgba(232,207,134,.8)':'rgba(201,162,74,.4)';c.lineWidth=near?2:1;c.beginPath();c.arc(x,y+46,18,0,TAU);c.stroke()}}
    txt(c,String(i+1),x,y-22,9,'rgba(201,162,74,.55)',F_OLD)}
  /* the tray: only stones you carry, and only those not hanging */
  BW.forEach((v,w)=>{if(!bGot()[w]||h.includes(w)||BL.held===w)return;blStone(c,BLTRAY[w],BLTY-8,w,0)});
  /* the lever */
  const la=.18-BL.lev*.9;c.save();c.translate(573,318);c.rotate(la);line(c,[[0,0],[0,-78]],'#6b5a3a',6);line(c,[[0,0],[0,-78]],'#a98443',3);circ(c,0,-81,8,'#3a1612');circ(c,-2,-83,2.6,'rgba(255,180,160,.3)');c.restore();
  txt(c,'LEVER',573,346,8,'rgba(201,162,74,.6)',F_OLD);
  if(BL.held!==null)blStone(c,BL.px,BL.py-18,BL.held,Math.sin(now*3)*.05,1);
}
function blLoop(){
  if(!modal||modal.id!=='balance'){BL.raf=0;blDropHeld();return}
  const now=performance.now()/1000,dt=Math.min(.05,now-(BL.last||now));BL.last=now;
  const[m,n]=bMoments(),target=bLocked()?0:clamp((n-m)*.025,-.2,.2),acc=(target-BL.th)*28-BL.thv*6.5;
  BL.thv+=acc*dt;BL.th+=BL.thv*dt;
  for(let i=0;i<4;i++){const a=-BL.sw[i]*20-BL.swv[i]*(OPT.calm?5:2.2)-acc*.05*BHD[i];BL.swv[i]+=a*dt;BL.sw[i]=clamp(BL.sw[i]+BL.swv[i]*dt,-.35,.35)}
  if(Math.abs(acc)>2&&Math.random()<dt*3)noise(.1,.025,2400);
  const a=BL.anim;
  if(a){const p=(now-a.t0)/a.d;
    if(a.k==='no'){BL.lev=p<.3?p/.3*.5:.5*(1-(p-.3)/.7);if(p>=1){BL.anim=null;BL.lev=0}}
    else{BL.lev=Math.min(1,p*2.5);if(p>=1){BL.anim=null;const h=bHooks();T.bal=BW[h[0]]===2?'A':'B';const f=BL.ok;closeModal();setTimeout(f,250)}}}
  blDraw();BL.raf=requestAnimationFrame(blLoop);
}
function openBalance(){
  let el=$('balance');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='balance';
    el.innerHTML='<div class="card" style="max-width:900px"><h2>The Weight of Sin</h2><canvas id="blCv" class="bench" role="img" style="aspect-ratio:600/380;--ar:1.579"></canvas><div id="blOut" class="out" role="status" aria-live="polite"></div><p class="small">Drag a stone onto a hook, or tap a stone and then a hook. Drag it back to the tray to take it off. Pull the lever when you are ready. Keys: 1–4 picks up the stone marked 2, 3, 5 or 7, then 1–4 hangs it on a hook from left to right; 0 returns it; L pulls the lever.</p><div class="row"><button class="btn" id="blX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const cv=BL.cv=el.querySelector('#blCv'),dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=BLW*dpr;cv.height=BLH*dpr;BL.cx=cv.getContext('2d');BL.cx.setTransform(dpr,0,0,dpr,0,0);
    el.querySelector('#blX').onclick=closeModal;
    const pos=e=>{const r=cv.getBoundingClientRect();BL.px=(e.clientX-r.left)*BLW/r.width;BL.py=(e.clientY-r.top)*BLH/r.height};
    const hookAt=()=>{for(let i=0;i<4;i++){const[x,y]=blHook(i);if(Math.hypot(BL.px-x,BL.py-(y+46))<44)return i}return -1};
    const stoneAt=()=>{const h=bHooks();for(let i=0;i<4;i++)if(h[i]>=0){const[x,y]=blStoneAt(i);if(Math.abs(BL.px-x)<34&&BL.py>y-14&&BL.py<y+64)return h[i]}
      for(let w=0;w<4;w++)if(bGot()[w]&&!h.includes(w)&&Math.abs(BL.px-BLTRAY[w])<36&&Math.abs(BL.py-(BLTY+14))<36)return w;return -1};
    const drop=()=>{const i=hookAt();if(i>=0)blPlace(i);else if(BL.py>BLTY-30)blToTray();else{blDropHeld();blMsg('The stone swings back to where it was.')}};
    cv.addEventListener('pointerdown',e=>{
      if(e.button!==0||BL.anim||bLocked())return;pos(e);
      if(BL.px>540&&BL.py>200&&BL.py<340&&!(BL.held!==null&&BL.py<250)){blPull();return}
      if(BL.held!==null){drop();return}
      const w=stoneAt();if(w<0)return;blPick(w);BL.drag=true;BL.moved=false;BL.sx=BL.px;BL.sy=BL.py;cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove',e=>{pos(e);if(BL.drag&&Math.hypot(BL.px-BL.sx,BL.py-BL.sy)>8)BL.moved=true});
    cv.addEventListener('pointerup',e=>{if(!BL.drag)return;BL.drag=false;pos(e);if(BL.moved)drop()});
    cv.addEventListener('pointercancel',()=>{BL.drag=false;blDropHeld()});
  }
  BL.ok=()=>{heal();altarReveal()};BL.held=null;BL.anim=null;BL.drag=false;BL.lev=0;BL.last=0;
  const[m,n]=bMoments();BL.th=clamp((n-m)*.025,-.2,.2);BL.thv=0;
  const got=bGot().filter(Boolean).length;
  blMsg(got?got+' of 4 stones are in your tray or on the hooks.':'Four empty hooks. You have no stones to hang yet: the pedestals in the chapel hold them.');
  openModal('balance',code=>{
    if(BL.anim)return;
    if(code==='Escape'){closeModal();return}
    if(code==='KeyL'||code==='Enter'){blPull();return}
    if(code==='Digit0'||code==='Numpad0'||code==='Backspace'){blToTray();return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m)return;const i=+m[1]-1;
    if(BL.held===null){blPick(i);const h=bHooks();BL.px=BL.from>=0?blHook(BL.from)[0]:BLTRAY[i];BL.py=BL.from>=0?blHook(BL.from)[1]+40:BLTY}
    else blPlace(i);
  });
  if(!BL.raf)BL.raf=requestAnimationFrame(blLoop);
}
