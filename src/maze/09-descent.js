/* ===== Make It Harder: the last staircase, a crumbling descent (mstairs to base) =====
   She walks down on her own; you steer her between three lines of tread. Holes are fixed, cracked treads
   give way with a warning, and stones fall where a shadow first grows. Two landings are checkpoints. */
const DSL=[200,280,360],DSW=80,DSLAT=250,DSHOLE=[6,34];  /* lanes, lane width, steering speed, the part of a hole that catches you */
const DSROWS=[
  {y:330,h:'0'},{y:470,h:'2'},{y:600,h:'0'},{y:730,h:'2'},{y:860,h:'0'},
  {y:1040,h:'01'},{y:1190,h:'12'},{y:1300,c:'0'},{y:1400,s:'1'},{y:1510,h:'01'},{y:1630,h:'0',c:'2'},{y:1740,h:'12'},{y:1850,s:'0'},
  {y:2000,h:'02'},{y:2110,h:'12'},{y:2220,h:'2',c:'0'},{y:2330,h:'01'},{y:2440,h:'0',s:'2'},{y:2550,h:'12'}];
const DSCP=[0,900,1880],DSEND=2760,DSHY=110;
const dsSpeed=d=>d<900?80:d<1900?92:d<2620?100:Math.max(42,100-(d-2620)*.42);
const dsBad=r=>(r.h||'')+(r.c||'')+(r.s||'');           /* the lanes a row takes away, once it has fallen */
/* can a player who reacts in time always find a way? (checked by tools/puzzles.test.mjs) */
function dsReach(rows,lat,margin,cp){
  let R=new Set([1]),prevEnd=DSCP[cp|0]+12;
  for(const r of rows){if(r.y+DSHOLE[0]<=prevEnd)continue;const gap=(r.y+DSHOLE[0]-prevEnd)/dsSpeed(r.y),bad=dsBad(r),N=new Set();
    for(const l of[0,1,2])if(!bad.includes(l))for(const p of R)if(Math.abs(l-p)*DSW/lat<=gap-margin)N.add(l);
    if(!N.size)return false;R=N;prevEnd=r.y+DSHOLE[1]}
  return true;
}
const DS={d:0,x:320,vx:0,keys:{l:0,r:0},rows:[],fall:0,fade:0,end:0,raf:0,last:0,step:0,frag:[],dust:[],next:0,murm:4,behind:0,cp:0};
const dsLane=x=>Math.max(0,Math.min(2,Math.floor((x-200)/DSW)));
function dsReset(cp){
  DS.cp=cp;DS.d=DSCP[cp];DS.x=320;DS.vx=0;DS.fall=0;DS.fade=1;DS.end=0;DS.frag=[];DS.dust=[];DS.next=0;
  DS.rows=DSROWS.map(r=>({...r,cr:r.y<DS.d+12&&r.c?1:0,st:r.y<DS.d+12&&r.s?1:-1}));
}
function dsHoleAt(r,l){return (r.h||'').includes(l)||r.cr>=1&&(r.c||'').includes(l)||r.st>=1&&(r.s||'').includes(l)}
let DSART=null;
function dsTread(c,y0,y1,dy){ /* a run of worn stone treads, drawn between screen y0 and y1 */
  const t0=Math.floor((y0+DS.d-DSHY)/26)-1,t1=Math.ceil((y1+DS.d-DSHY)/26)+1;
  for(let t=t0;t<=t1;t++){const y=t*26-DS.d+DSHY,r=rng(t*7919+13),sh=44+r()*12|0;
    c.fillStyle='rgb('+sh+','+(sh-3)+','+(sh-8)+')';c.fillRect(200,y,240,26);grain(c,'stone',200,y,240,26,1,t*53,y+t*37);
    /* the nosing, rounded and polished by feet in the middle, chipped at the ends */
    c.fillStyle='rgba(225,210,190,.09)';c.fillRect(230,y+22,180,3);c.fillStyle='rgba(225,210,190,.05)';c.fillRect(205,y+22,230,3);
    if(r()<.5){c.fillStyle='rgba(0,0,0,.6)';const cx=r()<.5?200:428;c.beginPath();c.moveTo(cx,y+26);c.lineTo(cx+12,y+26);c.lineTo(cx+(cx<300?0:12),y+17);c.fill()}
    const g=c.createLinearGradient(0,y,0,y+26);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.18,'rgba(0,0,0,.12)');g.addColorStop(.9,'rgba(255,240,220,.04)');g.addColorStop(1,'rgba(255,240,220,.1)');c.fillStyle=g;c.fillRect(200,y,240,26);
    c.fillStyle='rgba(0,0,0,.55)';c.fillRect(200,y,240,2);
    for(let k=0;k<3;k++){const x=200+r()*240;c.strokeStyle='rgba(20,16,12,'+(.25+r()*.3).toFixed(2)+')';c.lineWidth=.8;c.beginPath();c.moveTo(x,y+4+r()*18);c.lineTo(x+(r()-.5)*30,y+4+r()*18);c.stroke()}
    if(r()<.3){c.fillStyle='rgba(40,50,30,.25)';c.beginPath();c.ellipse(200+r()*240,y+r()*26,6+r()*10,3,0,0,TAU);c.fill()}}
}
function dsWalls(c){
  const pinch=clamp((DS.d-1900)/700,0,1)*8;
  for(const s of[-1,1]){const x0=s<0?140:440+0,w=60;
    c.fillStyle='#1a1816';c.fillRect(s<0?0:440-pinch*0,0,s<0?200:200,384);grain(c,'stone',s<0?140:440,0,60,384,1,s*90,-DS.d);
    const t0=Math.floor((DS.d-DSHY)/40)-1;for(let t=t0;t<t0+12;t++){const y=t*40-DS.d+DSHY,r=rng(t*31+(s<0?1:2));
      for(let k=0;k<2;k++){const bx=(s<0?200-w:440)+k*30+(t%2)*8-4;c.fillStyle='rgb('+(30+r()*14|0)+','+(28+r()*12|0)+','+(26+r()*10|0)+')';c.fillRect(bx,y+1,29,38)}}
    const g=c.createLinearGradient(s<0?140:500,0,s<0?200:440,0);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,.15)');c.fillStyle=g;c.fillRect(s<0?140:440,0,60,384);
    if(pinch>0){c.fillStyle='rgba(10,9,8,.9)';c.fillRect(s<0?200:440-pinch,0,pinch,384)}
    c.fillStyle='rgba(0,0,0,.6)';c.fillRect(s<0?196:440,0,4,384);
    /* an iron handrail on squat posts, rusted, running down beside the treads */
    const hx=s<0?192:448,p0=Math.floor((DS.d-DSHY)/52)-1;for(let t=p0;t<p0+10;t++){const y=t*52-DS.d+DSHY;c.fillStyle='rgba(0,0,0,.5)';c.fillRect(hx-2,y+3,7,7);c.fillStyle='#2e2b27';c.fillRect(hx-3,y,6,6);c.fillStyle='rgba(200,185,160,.15)';c.fillRect(hx-3,y,6,1.4)}
    c.fillStyle='#24211e';c.fillRect(hx-1.5,0,3,384);c.fillStyle='rgba(190,170,140,.12)';c.fillRect(hx-1.5,0,1,384);kRust(c,hx-3,0,6,384,2201+s,.6)}
  c.fillStyle='#000';c.fillRect(0,0,140,384);c.fillRect(500,0,140,384);
}
function dsHole(c,r,l,y,k){ /* a missing piece of tread: black depth, broken lip, a little light on the far edge */
  const x=DSL[l],rr0=rng(r.y*13+l*7),w=DSW;c.save();
  c.beginPath();c.moveTo(x+2,y+2);for(let i=1;i<=8;i++)c.lineTo(x+i*w/8,y+2+rr0()*7);for(let i=1;i<=6;i++)c.lineTo(x+w-rr0()*7,y+i*7);
  for(let i=7;i>=0;i--)c.lineTo(x+i*w/8,y+40-rr0()*6);for(let i=5;i>=1;i--)c.lineTo(x+rr0()*7,y+i*7);c.closePath();
  const g=c.createLinearGradient(0,y,0,y+42);g.addColorStop(0,'#000');g.addColorStop(1,'#0b0907');c.fillStyle=g;c.fill();
  c.strokeStyle='rgba(150,130,110,'+(.25*k+.25).toFixed(2)+')';c.lineWidth=1.2;c.stroke();
  c.fillStyle='rgba(0,0,0,.4)';c.fillRect(x+4,y+38,w-8,4);c.restore();
}
function dsDraw(el,now){
  const c=el.cx;c.fillStyle='#000';c.fillRect(0,0,640,384);
  const sk=DS.fall>0&&!OPT.calm?(Math.random()-.5)*4:0;c.save();c.translate(sk,0);
  dsTread(c,0,384);
  /* the landings: a wide flat slab every checkpoint, and the last one */
  for(const y of[...DSCP.slice(1),DSEND+20]){const sy=y-DS.d+DSHY;if(sy>-80&&sy<440){c.fillStyle='#4a4744';c.fillRect(200,sy-18,240,52);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(200,sy-18,240,3)}}
  for(const r of DS.rows){const y=r.y-DS.d+DSHY;if(y<-60||y>420)continue;
    for(const l of[0,1,2]){
      if(dsHoleAt(r,l))dsHole(c,r,l,y,1);
      else if((r.c||'').includes(l)){ /* a cracked tread, seen from far: fractures spread as she nears */
        const p=clamp(1-(r.y-DS.d-12)/260,0,1),q=rng(r.y+l);c.strokeStyle='rgba(15,12,10,.85)';c.lineWidth=1.1;
        for(let i=0;i<4+p*8;i++){const x=DSL[l]+10+q()*60,yy=y+4+q()*34;c.beginPath();c.moveTo(x,yy);c.lineTo(x+(q()-.5)*26,yy+(q()-.5)*14);c.stroke()}
        if(p>.5&&!OPT.calm){c.save();c.translate((Math.random()-.5)*p*2,0);c.strokeStyle='rgba(200,190,170,.2)';c.strokeRect(DSL[l]+3,y+2,74,38);c.restore()}}
      else if((r.s||'').includes(l)&&r.st<1){ /* a shadow growing where a stone will land */
        const p=clamp(1-(r.y-DS.d-12)/300,0,1);if(p>0){c.fillStyle='rgba(0,0,0,'+(.2+p*.5).toFixed(2)+')';c.beginPath();c.ellipse(DSL[l]+40,y+20,10+p*26,4+p*10,0,0,TAU);c.fill()}
        if(r.st>=0){const f=r.st;const sy=y+20-(1-f)*260;c.fillStyle='#3d3a36';c.beginPath();c.ellipse(DSL[l]+40,sy,18,14,f*3,0,TAU);c.fill()}}
      if((r.s||'').includes(l)&&r.st>=1){const q=rng(r.y*3+l);for(let i=0;i<7;i++){c.fillStyle=['#3d3a36','#4a4642','#2e2b28'][i%3];c.beginPath();c.ellipse(DSL[l]+14+q()*52,y+6+q()*30,6+q()*8,4+q()*6,q()*3,0,TAU);c.fill()}}
    }}
  dsWalls(c);
  for(const d of DS.dust){c.fillStyle='rgba(170,160,145,'+(Math.min(.5,d.l*.5)).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}
  for(const f of DS.frag){c.fillStyle='#4a4642';c.fillRect(f.x,f.y,f.s,f.s)}
  /* the heroine: stepping down, lantern swinging; a stumble drops her and dims her */
  const fy=DS.fall>0?Math.min(1,(.9-DS.fall)/.5)*10:0;
  c.save();c.globalAlpha=DS.fall>0?Math.max(.3,DS.fall):1;herShade(c,DS.x,DSHY+12+fy);heroine(c,'heroine-lamp',DS.x,DSHY+12+fy,'down',DS.step,DS.fall<=0&&!DS.end);c.restore();
  c.restore();
  /* the dark: a lantern pool that tightens as she goes down, and the cold light of the basement rising at the end */
  const L=el.lc;L.globalCompositeOperation='source-over';L.fillStyle='rgba(0,0,0,'+(.5+clamp(DS.d/DSEND,0,1)*.18).toFixed(2)+')';L.fillRect(0,0,640,384);
  L.globalCompositeOperation='destination-out';const lr=1-clamp(DS.d/DSEND,0,1)*.15+(OPT.calm?0:Math.sin(now*7)*.012),lx=DS.x+(DS.vx>0?4:DS.vx<0?-4:0);
  /* the lantern throws its light down the stairs ahead of her, a long pool rather than a ring */
  L.save();L.translate((lx+320)/2,DSHY+96);L.scale(1.25*lr,1.9*lr);const g=L.createRadialGradient((lx-320)/2/(1.25*lr),-40,4,0,0,130);
  g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=g;L.fillRect(-300,-200,600,400);L.restore();
  const near=clamp((DS.d-(DSEND-420))/420,0,1);if(near>0){const b=L.createLinearGradient(0,DSEND+40-DS.d+DSHY,0,DSEND-260-DS.d+DSHY);b.addColorStop(0,'rgba(0,0,0,'+near+')');b.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=b;L.fillRect(0,0,640,384)}
  c.drawImage(el.lv,0,0,640,384);
  c.save();c.globalCompositeOperation='lighter';rglow(c,lx,DSHY,60,'255,180,100',.1);if(near>0)rglow(c,320,DSEND+60-DS.d+DSHY,260,'60,190,180',.18*near);c.restore();
  if(DS.fade>0){c.fillStyle='rgba(0,0,0,'+DS.fade.toFixed(2)+')';c.fillRect(0,0,640,384)}
}
function dsFall(){
  DS.fall=.9;noise(.35,.3,300);tone(70,.4,'sine',.22,-25);sfx.scare();
  for(let i=0;i<16;i++)DS.frag.push({x:DS.x+(Math.random()-.5)*30,y:DSHY+10,vx:(Math.random()-.5)*40,vy:20+Math.random()*40,s:1.5+Math.random()*2.5,l:1});
  const last=hearts<=1;if(!last){hearts--;updateHUD()}
  DS.back=last?0:DS.cp;
  $('dsOut').textContent=last?'She slips, and catches herself on the edge. She climbs back to the top of the stairs to try again.':'Stone gives under her foot. She falls hard, and climbs back to the last landing.';
}
function dsStep(dt,now){
  if(DS.fade>0&&!DS.end&&DS.fall<=0)DS.fade=Math.max(0,DS.fade-dt*2);
  if(DS.fall>0){DS.fall-=dt;for(const f of DS.frag){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=200*dt}
    if(DS.fall<=0){dsReset(DS.back);T.dcp=DS.back;$('dsOut').textContent+=' ';}return}
  if(DS.end){DS.fade=Math.min(1,DS.fade+dt*.8);if(DS.fade>=1&&!DS.done){DS.done=1;T.dsc=2;delete T.dcp;closeModal();changeRoom('base',320,310);say('The stairs go down, and down, and down. At the bottom, the air hums.',6)}return}
  if(DS.fade>.2)return;
  const v=dsSpeed(DS.d),dir=(DS.keys.r?1:0)-(DS.keys.l?1:0);
  DS.vx+=(dir*DSLAT-DS.vx)*Math.min(1,dt*14);DS.x=clamp(DS.x+DS.vx*dt,214,426);
  const d0=DS.d;DS.d+=v*dt;DS.step+=v*dt/14;
  if(Math.floor(d0/26)!==Math.floor(DS.d/26))noise(.05,.035+Math.random()*.02,500+Math.random()*200);
  /* checkpoints */
  for(let i=DSCP.length-1;i>0;i--)if(DS.d>=DSCP[i]&&DS.cp<i){DS.cp=i;T.dcp=i;saveGame();$('dsOut').textContent='A landing. She pauses for breath before the next flight.';break}
  /* cracks give way, stones fall */
  for(const r of DS.rows){const ahead=r.y-DS.d-12;
    if(r.c&&!r.cr&&ahead<120){r.cr=1;noise(.25,.25,260);tone(60,.3,'sine',.18,-20);for(const l of r.c)for(let i=0;i<10;i++)DS.dust.push({x:DSL[+l]+10+Math.random()*60,y:r.y-DS.d+DSHY+10+Math.random()*20,vx:(Math.random()-.5)*10,vy:-Math.random()*8,l:1})}
    if(r.c&&!r.cr&&ahead<260&&Math.random()<dt*3)noise(.04,.05,1800);
    if(r.s&&r.st<0&&ahead<300){r.st=0;noise(.4,.05,1200)}
    if(r.s&&r.st>=0&&r.st<1){if(ahead<200)r.st=Math.min(1,r.st+dt*2.4);if(r.st>=1){noise(.3,.3,200);tone(55,.3,'sine',.2,-15);if(!OPT.calm)for(let i=0;i<12;i++)DS.dust.push({x:DSL[+r.s]+40+(Math.random()-.5)*40,y:r.y-DS.d+DSHY+20,vx:(Math.random()-.5)*30,vy:-Math.random()*20,l:1})}}
    /* does the tread beneath her hold? */
    const fy=DS.d+12;if(fy>r.y+DSHOLE[0]&&fy<r.y+DSHOLE[1]){const l=dsLane(DS.x),off=DS.x-(DSL[l]+40),nb=l+(off<0?-1:1);if(dsHoleAt(r,l)&&(Math.abs(off)<30||nb>=0&&nb<3&&dsHoleAt(r,nb))){dsFall();return}}}
  for(const d of DS.dust){d.x+=d.vx*dt;d.y+=d.vy*dt-v*dt;d.l-=dt*.6}DS.dust=DS.dust.filter(d=>d.l>0);
  /* the house around her: drips, wind, and something on the stairs behind, falling away at the end */
  DS.next-=dt;if(DS.next<=0){DS.next=1.2+Math.random()*2.4;const k=Math.random();
    if(k<.4)tone(1400+Math.random()*600,.08,'sine',.03,-500);else if(k<.7)noise(1.2,.04,180);else if(DS.d<DSEND-500){for(let i=0;i<3;i++)setTimeout(()=>noise(.06,.03*(1-DS.d/DSEND),400),i*380)}else tone(110,1.5,'sine',.02,-10)}
  if(DS.d>=DSEND){DS.end=1;$('dsOut').textContent='The last step. The basement’s cold light opens below her.'}
}
function openDescent(){
  let el=$('descent');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='descent';
    el.innerHTML='<div class="desc"><canvas role="img" aria-label="A long, broken stone staircase seen from above. The heroine walks down it with her lantern."></canvas><div id="dsOut" class="out" role="status" aria-live="polite"></div><div class="row"><button class="btn dsb" data-l type="button" aria-label="Steer left">Left</button><p class="small">She walks down on her own. Steer her around the missing steps: A and D, or the arrow keys. Esc steps away.</p><button class="btn dsb" data-r type="button" aria-label="Steer right">Right</button></div></div>';
    $('view').appendChild(el);
    const cv=el.querySelector('canvas'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=640*dpr;cv.height=384*dpr;el.cx=cv.getContext('2d');el.cx.setTransform(dpr,0,0,dpr,0,0);
    el.lv=mkCv(640,384);el.lc=el.lv.getContext('2d');
    for(const[k,s]of[['l','[data-l]'],['r','[data-r]']]){const b=el.querySelector(s),on=e=>{e.preventDefault();DS.keys[k]=1},off=()=>DS.keys[k]=0;
      b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,off))}
    const kd=e=>{if(!modal||modal.id!=='descent')return;const k=e.code;if(k==='ArrowLeft'||k==='KeyA')DS.keys.l=1;if(k==='ArrowRight'||k==='KeyD')DS.keys.r=1},
      ku=e=>{const k=e.code;if(k==='ArrowLeft'||k==='KeyA')DS.keys.l=0;if(k==='ArrowRight'||k==='KeyD')DS.keys.r=0};
    window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',()=>{DS.keys.l=DS.keys.r=0});
  }
  T.dsc=1;const cp=Math.max(0,Math.min(DSCP.length-1,T.dcp|0));dsReset(cp);DS.done=0;DS.keys={l:0,r:0};DS.step=0;
  $('dsOut').textContent=cp?'Back on the landing where she last caught her breath.':'The steps go down into the dark. Some of them are missing.';
  openModal('descent',code=>{if(code==='Escape'){closeModal();say('She climbs back up to catch her breath. The descent will start again from the last landing.',5)}});
  vxLoop('descent',DS,(dt,now)=>{dsStep(dt,now);dsDraw(el,now)});
  saveGame();
}
{const s=ROOMS.mstairs.objs.find(o=>o.label==='Go down the staircase');
 s.act=()=>{if(T.dsc===2||T.asm){changeRoom('base',320,310);say('The stairs go down, and down, and down. At the bottom, the air hums.',6);return}
   say(T.dsc===1?'You start down again.':'You set your foot on the first step. The stone shifts under it.',3);setTimeout(()=>{if(mode==='play'&&roomId==='mstairs')openDescent()},700)};}
