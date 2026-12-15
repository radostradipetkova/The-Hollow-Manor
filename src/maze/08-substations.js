/* ===== Make It Harder: the Dead Switchboard (m1). Four substations, sixteen wires, one master circuit =====
   Each exchange board on the north wall is a substation that needs its own four conductors. You can carry
   four ordinary wires at a time. A repair is all or nothing: a wrong batch, a wrong socket or walking away
   sends every wire of the attempt back to where it lay. Each repaired substation gives one heavy master
   cable; the four master cables, set on the right bus terminals, wake the master cabinet. */
const SWW=[
  ['B2','blue','#41679c'],['N5','navy','#1e2a4c'],['Y8','pale yellow','#cfc48c'],['V3','violet','#61427c'],
  ['W7','white','#d9d3c4'],['R1','rust red','#91442b'],['U4','burgundy','#5a1d2a'],['G6','dark green','#24442e'],
  ['S9','sage','#7e9170'],['T3','teal','#2c6b68'],['O2','ochre','#a77c2d'],['C8','charcoal','#353537'],
  ['L5','lavender','#9585aa'],['K7','copper brown','#7b4b2c'],['A4','amber','#b5781e'],['E1','slate grey','#57616b']];
const SWSPOT=[[196,100],[456,108],[126,200],[316,196],[516,206],[226,306],[446,316],[90,143],[560,143],[250,243],[390,243],[70,100],[570,104],[210,200],[90,300],[560,300]];
const SWAT=[0,10,14,6,12,2,9,15,1,11,5,13,7,4,8,3];        /* where each wire lies */
const SWPATCH=[[176,84,4.2,1.4,0],[436,92,3.6,1.2,1.1],[106,184,4.8,1.6,2.3],[296,180,3.9,1.3,.6],[496,190,4.4,1.5,1.9],[206,290,3.4,1.1,2.8],[426,300,5,1.7,.3]];
const SBX=[44,140,388,486],SBN=['I','II','III','IV'];
/* the four sockets of each substation, left to right and top to bottom: which of its four wires each one is tagged for */
const SBSOCK=[[2,0,3,1],[1,3,0,2],[3,1,2,0],[0,2,1,3]];
const MBUS=[2,0,3,1];                                       /* the master bus terminals, left to right: III, I, IV, II */
/* the plates are fed by the dead circuits: once the master breaker is home they are dead for good, drawn or not */
const swHaz=()=>T.mopen||T.p1?[]:[{x:34,y:128,w:572,h:30,a:pulse(2.6,1.0,0)},{x:34,y:228,w:572,h:30,a:pulse(2.6,1.0,1.3)},...SWPATCH.map(([x,y,p,o,f])=>({x,y,w:40,h:32,a:pulse(p,o,f),patch:1}))];
const swS=()=>{if(!Array.isArray(T.wf)||T.wf.length!==16)T.wf=Array(16).fill(0);if(!Array.isArray(T.ss)||T.ss.length!==4)T.ss=[0,0,0,0];
  if(!Array.isArray(T.mc)||T.mc.length!==4)T.mc=[0,0,0,0];if(!Array.isArray(T.mb)||T.mb.length!==4)T.mb=[-1,-1,-1,-1];return T};
const swCarry=()=>swS().wf.map((v,i)=>v===1?i:-1).filter(i=>i>=0);
const swHazAt=i=>{const[x,y]=SWSPOT[SWAT[i]];return swHaz().find(h=>x>h.x&&x<h.x+h.w&&y>h.y&&y<h.y+h.h)};
const swOnHaz=h=>player.x+9>h.x&&player.x-9<h.x+h.w&&player.y>h.y&&player.y-12<h.y+h.h;
const swNeed=k=>[0,1,2,3].map(j=>k*4+j);
let SWMOPEN=0,SWHUD='',SWBZ=0;const SWSPK=[],SWLAST=[];
/* every live plate in three states the eye can tell apart in the dark: dead (no arcs, dark lamps), warning
   (amber pulses and small sparks for the last 0.7 s) and live (blue-white arcs that light the floor round it).
   It reads the same swHaz() as the damage and the wire pickup, so what you see is what bites. */
function swHazDraw(c){
  const calm=OPT.calm,rnd=calm?rng(Math.floor(time*3)+7):Math.random;
  swHaz().forEach((h,n)=>{const on=h.a===2,warn=h.a===1,cy=h.y+h.h/2,ends=h.patch?[[h.x+4,h.y+4],[h.x+h.w-4,h.y+4],[h.x+4,h.y+h.h-4],[h.x+h.w-4,h.y+h.h-4]]:[[h.x+6,h.y+6],[h.x+6,h.y+h.h-6],[h.x+h.w-6,h.y+6],[h.x+h.w-6,h.y+h.h-6]];
    c.save();
    /* the indicator lamps at the plate's corners: always there, so a dead plate still shows where it is */
    const blink=calm?1:.6+.4*Math.sin(time*TAU*4);
    for(const[x,y]of ends){circ(c,x,y,2.2,'#0b0a09');circ(c,x,y,1.5,on?'#e6eeff':warn?'rgba(255,184,80,'+blink.toFixed(2)+')':'#3a2a1e')}
    c.globalCompositeOperation='lighter';
    if(warn){const a=(calm?.7:.45+.55*Math.abs(Math.sin(time*TAU*3)));
      c.strokeStyle='rgba(255,170,70,'+(a*.7).toFixed(2)+')';c.lineWidth=1.4;c.strokeRect(h.x+1,h.y+1,h.w-2,h.h-2);
      rect(c,h.x,h.y,h.w,h.h,'rgba(255,150,50,'+(a*.12).toFixed(3)+')');
      for(const[x,y]of ends)rglow(c,x,y,h.patch?14:22,'255,170,70',.45*a);
      const sp=h.patch?2:6;for(let i=0;i<sp;i++){const x=h.x+6+rnd()*(h.w-12),y=h.y+4+rnd()*(h.h-8);line(c,[[x,y],[x+rnd()*6-3,y-2-rnd()*4]],'rgba(255,214,150,.9)',.8);rglow(c,x,y,6,'255,190,110',.35)}}
    if(on){vgrad(c,h.x,h.y-14,h.w,h.h+28,[[0,'rgba(110,150,230,0)'],[.5,'rgba(140,175,240,.32)'],[1,'rgba(110,150,230,0)']]);
      c.strokeStyle='rgba(190,215,255,.75)';c.lineWidth=1.2;c.strokeRect(h.x+1,h.y+1,h.w-2,h.h-2);
      const arcs=h.patch?2:3,step=h.patch?7:11;
      for(let q=0;q<arcs;q++){const p=[];for(let x=h.x+4;x<=h.x+h.w-4;x+=step)p.push([x,cy+(rnd()-.5)*h.h*.85]);p.push([h.x+h.w-4,cy+(rnd()-.5)*h.h*.6]);
        line(c,p,'rgba(120,160,240,.45)',4.5);line(c,p,'rgba(236,244,255,.95)',1.1)}
      for(const[x,y]of ends)rglow(c,x,y,h.patch?18:26,'190,215,255',.55)}
    c.restore();SWLAST[n]=h.a});
}

/* ---------- drawing helpers shared by the room and the close-ups ---------- */
function swCoil(c,i,x,y,s){
  const col=SWW[i][2];c.save();c.translate(x,y);c.scale(s,s);
  oval(c,1,3,11,6,'rgba(0,0,0,.45)');
  for(let r=0;r<3;r++){c.strokeStyle=wgShade(col,-.45);c.lineWidth=3.6;c.beginPath();c.ellipse(0,-r*.8,9-r*1.6,5-r*.9,0,0,TAU);c.stroke();
    c.strokeStyle=col;c.lineWidth=2.2;c.beginPath();c.ellipse(0,-r*.8-.3,9-r*1.6,5-r*.9,0,0,TAU);c.stroke()}
  c.strokeStyle=col;c.lineWidth=2.2;c.beginPath();c.moveTo(8,0);c.quadraticCurveTo(13,2,15,-2);c.stroke();rect(c,14,-4,4,4,'#b48a3e');
  /* the paper tag with its code */
  rect(c,-16,-10,13,8,'#d8ccaa');txt(c,SWW[i][0],-9.5,-3.6,6.2,'#2a1c10',F_TYPE);
  c.restore();
}
function wgShade(hex,f){const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,m=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return 'rgb('+m(r)+','+m(g)+','+m(b)+')'}
function swCable(c,col,x0,y0,x1,y1,w,sag){
  const p=()=>{c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0,y0+sag,x1,y1+sag,x1,y1)};c.lineCap='round';
  p();c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=w+4;c.stroke();p();c.strokeStyle=wgShade(col,-.45);c.lineWidth=w+1.5;c.stroke();
  p();c.strokeStyle=col;c.lineWidth=w;c.stroke();c.save();c.setLineDash([2,3]);p();c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=w*.6;c.stroke();c.restore();
}

/* ---------- the substation close-up ---------- */
const SB={k:0,mode:'look',held:-1,end:-1,conn:{},anim:null,px:0,py:0,raf:0,spk:[],batch:[]},SBW=600,SBH=400,SBJ=[290,182];
const sbT=t=>[[170,116],[410,116],[170,248],[410,248]][t];
const sbCode=(k,t)=>SBSOCK[k][t],sbSock=(k,j)=>SBSOCK[k].indexOf(j);
const SBTRAY=[150,250,350,450],SBTY=350;
let SBART=[];
function sbArt(k){
  if(SBART[k])return SBART[k];const v=mkCv(SBW*2,SBH*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,SBW,SBH,['#22201c','#090807'],1600+k);
  /* walnut door frame, Bakelite face */
  kShadow(c,16,12,SBW-32,300,14,.9);kSlab(c,16,12,SBW-32,300,10,'#3a2416','wood',1);kSlab(c,28,22,SBW-56,280,6,'#171312','metal',.35);kRust(c,28,22,SBW-56,280,1611+k,.25);
  for(const[x,y]of[[40,34],[SBW-40,34],[40,290],[SBW-40,290]])kScrew(c,x,y,4,x*.05+k);
  /* the enamel plaque: which conductors this substation wants */
  kShadow(c,110,28,360,34,5,.7);c.save();rr(c,110,28,360,34,3);c.clip();c.fillStyle='#d4cab0';c.fillRect(110,28,360,34);grain(c,'paper',110,28,360,34,.6);vgrad(c,110,28,360,34,[[0,'rgba(255,255,255,.18)'],[1,'rgba(80,60,30,.25)']]);c.restore();
  c.strokeStyle='#6a5a3a';c.lineWidth=1;rr(c,113,31,354,28,2);c.stroke();kScrew(c,118,45,2.4,.3);kScrew(c,462,45,2.4,1.2);
  txt(c,'SUBSTATION '+SBN[k],290,44,12,'#2a1c10',F_OLD);txt(c,swNeed(k).map(i=>SWW[i][0]+' '+SWW[i][1]).join(',  '),290,56,8.5,'#3a2a18',F_OLD);
  /* the engraved circuit: every socket to the porcelain junction */
  for(let t=0;t<4;t++){const[x,y]=sbT(t);c.strokeStyle='rgba(200,170,110,.22)';c.lineWidth=1.4;c.setLineDash([5,4]);c.beginPath();c.moveTo(x,y);c.lineTo(...SBJ);c.stroke();c.setLineDash([])}
  let g=c.createRadialGradient(SBJ[0]-8,SBJ[1]-8,2,...SBJ,30);g.addColorStop(0,'#efe8d8');g.addColorStop(1,'#8f8676');circ(c,SBJ[0]+2,SBJ[1]+4,29,'rgba(0,0,0,.5)');circ(c,...SBJ,28,g);
  c.save();c.beginPath();c.arc(...SBJ,28,0,TAU);c.clip();const q=rng(91+k);c.strokeStyle='rgba(90,80,60,.22)';c.lineWidth=.5;for(let i=0;i<8;i++){c.beginPath();let px=SBJ[0]+(q()-.5)*50,py=SBJ[1]+(q()-.5)*50;c.moveTo(px,py);for(let n=0;n<3;n++){px+=(q()-.5)*14;py+=(q()-.5)*14;c.lineTo(px,py)}c.stroke()}c.restore();
  ring(c,...SBJ,28,28,'rgba(0,0,0,.4)',1.5);ring(c,...SBJ,18,18,'rgba(0,0,0,.25)',1);for(let i=0;i<4;i++){const a=i*TAU/4+.78;kScrew(c,SBJ[0]+Math.cos(a)*22,SBJ[1]+Math.sin(a)*22,2.2,a)}kGlass(c,...SBJ,28);
  for(let t=0;t<4;t++){const[x,y]=sbT(t),j=sbCode(k,t),w=swNeed(k)[j];
    circ(c,x+1,y+2,17,'rgba(0,0,0,.5)');circ(c,x,y,15,'#0b0a09');g=c.createRadialGradient(x-4,y-4,1,x,y,13);g.addColorStop(0,'#e6c47e');g.addColorStop(1,'#4a3412');circ(c,x,y,12,g);kBezel(c,x,y,14,3);circ(c,x,y,4.5,'#120c05');ring(c,x,y,4.5,4.5,'rgba(255,230,180,.2)',.8);
    /* the tag: a band of the conductor's colour and its code, readable without the colour */
    const ty=y<SBJ[1]?y-30:y+20;kShadow(c,x-20,ty,40,14,3,.6);rr(c,x-20,ty,40,14,2,'#d4cab0');rect(c,x-20,ty,7,14,SWW[w][2]);txt(c,SWW[w][0],x+4,ty+10.5,9,'#2a1c10',F_TYPE);
    txt(c,String(t+1),x+(x<SBJ[0]?-24:24),y+4,9,'rgba(200,170,110,.5)',F_OLD)}
  /* the pilot lamp and the master-cable compartment */
  circ(c,534,58,11,'#0b0a09');kBezel(c,534,58,11,3);txt(c,'PILOT',534,80,7,'rgba(220,190,130,.6)',F_OLD);
  kShadow(c,502,120,60,140,8,.8);kSlab(c,502,120,60,140,4,'#211f1c');kBolt(c,508,126,2.2);kBolt(c,556,254,2.2);
  /* the tray beneath */
  kShadow(c,90,318,420,72,10,.9);kSlab(c,90,318,420,72,6,'#3a2616','wood',1);c.save();rr(c,100,326,400,56,4);c.clip();c.fillStyle='#20150e';c.fillRect(100,326,400,56);grain(c,'cloth',100,326,400,56,.8);vgrad(c,100,326,400,56,[[0,'rgba(0,0,0,.5)'],[.3,'rgba(0,0,0,0)']]);c.restore();
  kLantern(c,SBW,SBH,300,460,440,.1);
  SBTRAY.forEach((x,i)=>{oval(c,x,SBTY+10,32,8,'rgba(0,0,0,.4)');txt(c,String(i+1),x-40,SBTY+14,9,'rgba(201,162,74,.5)',F_OLD)});
  return SBART[k]=v;
}
function sbDraw(el,now){
  const c=el.cx,k=SB.k,done=swS().ss[k];c.drawImage(sbArt(k),0,0,SBW,SBH);
  const fix=SB.mode==='fix',tray=fix?SB.batch.filter(i=>SB.conn[i]==null&&i!==SB.held):swCarry();
  /* wires already plugged in (or the finished repair): each runs from its socket into the junction */
  const conn=done?Object.fromEntries(swNeed(k).map((w,j)=>[w,sbSock(k,j)])):SB.conn;
  for(const w in conn){const A=sbT(conn[w]);swCable(c,SWW[w][2],A[0],A[1],SBJ[0]+(A[0]<SBJ[0]?-20:20),SBJ[1]+(A[1]<SBJ[1]?-10:10),4,26);circ(c,A[0],A[1],7.5,'#120c06');c.fillStyle=kBrass(c,A[0]-6,A[1]-6,A[0]+6,A[1]+6);c.beginPath();c.arc(A[0],A[1],6,0,TAU);c.fill();circ(c,A[0]-1.5,A[1]-1.5,1.6,'rgba(255,240,200,.5)')}
  /* the wire in hand, and the socket it would go into */
  if(SB.held>=0){swCoil(c,SB.held,SB.px,SB.py,2.2);
    for(let t=0;t<4;t++){const[x,y]=sbT(t);if(Math.hypot(SB.px-x,SB.py-y)<30)ring(c,x,y,18,18,'rgba(232,207,134,.8)',2)}}
  tray.forEach(i=>{const s=fix?SB.batch.indexOf(i):swCarry().indexOf(i);swCoil(c,i,SBTRAY[s],SBTY,2.2)});
  if(!tray.length&&!fix&&!done)txt(c,'You carry no wires.',300,SBTY+6,11,'rgba(200,180,150,.5)',F_OLD);
  /* pilot: dim green when the substation lives */
  const lit=done||(SB.anim&&now-SB.anim.t0>.9);if(lit){circ(c,534,58,8,'#5f8f5a');rglow(c,534,58,30,'120,200,120',.22)}else circ(c,534,58,8,'#1c241b');kGlass(c,534,58,8);
  /* the compartment: clicks open on success and shows the heavy cable */
  const op=done&&!SB.anim?1:SB.anim?clamp((now-SB.anim.t0-1.1)/.5,0,1):0;
  if(op>0){rr(c,506,124,52,132,3,'#050505');if(!(done&&swS().mc[k]&&!SB.anim)||SB.anim){for(let r=0;r<3;r++)ring(c,532,200,20-r*5,11-r*3,'#4a3a2a',5);rect(c,525,160,16,11,'#b48a3e');txt(c,SBN[k],533,168.5,7.5,'#2a1c10',F_OLD)}
    c.save();c.translate(502,120);c.scale(1-op*.85,1);kSlab(c,0,0,60,140,4,'#3a3630');c.restore()}
  else{kSlab(c,506,124,52,132,3,'#3a3630');circ(c,548,190,4.5,'#141210');circ(c,547,189,1.6,'#8a867b');kRivet(c,512,130,1.6);kRivet(c,552,250,1.6)}
  for(const s of SB.spk){c.strokeStyle='rgba(255,'+(170+Math.random()*80|0)+',90,'+Math.min(1,s.l*2).toFixed(2)+')';c.lineWidth=1.4;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.03,s.y-s.vy*.03);c.stroke()}
  if(SB.anim){const p=now-SB.anim.t0;if(p<.4){c.fillStyle='rgba(255,240,200,'+((.4-p)*.3).toFixed(2)+')';c.fillRect(0,0,SBW,SBH)}}
}
function sbMsg(t){el$('sbBox').out.textContent=t}
function sbSparks(x,y,n){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=100+Math.random()*240;SB.spk.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-100,l:.3+Math.random()*.4})}}
function sbReturn(msg){ /* the whole batch goes back where it lay, and the panel forgets the attempt */
  const ws=SB.mode==='fix'?SB.batch:swCarry();ws.forEach(i=>T.wf[i]=0);SB.mode='look';SB.batch=[];SB.conn={};SB.held=-1;if(msg)sbMsg(msg);sbButtons()}
function sbBegin(){
  if(SB.anim)return;const k=SB.k,s=swS();if(s.ss[k]){sbMsg('Substation '+SBN[k]+' already lives.');return}if(SB.mode==='fix')return;
  const c=swCarry();if(c.length!==4){sbMsg('A repair needs four conductors in hand. You carry '+c.length+'.');sfx.bad();return}
  const need=swNeed(k);if(!need.every(i=>c.includes(i))){sbSparks(...SBJ,26);noise(.25,.22,2600);tone(90,.25,'sawtooth',.06,-30);sbReturn('The circuit rejects the mismatched conductors. They spring away, back to where they lay.');return}
  SB.mode='fix';SB.batch=c.slice();SB.batch.forEach(i=>T.wf[i]=3);SB.conn={};noise(.1,.08,1200);
  sbMsg('The four conductors are right. Plug each one into the socket tagged with its code, then energize.');sbButtons();
}
function sbTerm(t){
  if(SB.mode!=='fix'||SB.anim)return;
  const occ=Object.keys(SB.conn).find(w=>SB.conn[w]===t);
  if(SB.held<0){if(occ!=null){delete SB.conn[occ];noise(.06,.08,2000);sbMsg('You pull the '+SWW[occ][1]+' wire out of socket '+(t+1)+'.')}return}
  let o='';if(occ!=null){delete SB.conn[occ];o=' The '+SWW[occ][1]+' wire comes out to make room.'}
  SB.conn[SB.held]=t;noise(.08,.16,1800);tone(180,.1,'square',.05,-60);sbMsg('The '+SWW[SB.held][1]+' wire plugs into socket '+(t+1)+'.'+o);SB.held=-1;
}
function sbPick(i){if(SB.mode!=='fix'||SB.anim||SB.conn[i]!=null||!SB.batch.includes(i))return;SB.held=i;noise(.08,.05,600)}
function sbEnergize(){
  if(SB.mode!=='fix'||SB.anim)return;const k=SB.k;SB.held=-1;
  const ok=[0,1,2,3].every(j=>SB.conn[k*4+j]===sbSock(k,j));
  tone(140,.12,'square',.05,-40);noise(.1,.1,900);
  if(!ok){const n=Object.keys(SB.conn).length;sbSparks(...SBJ,34);setTimeout(()=>{noise(.3,.25,3000);tone(70,.3,'sawtooth',.07,-20)},120);
    sbReturn((n<4?(n?['','Only one of the four is plugged in. ','Only two of the four are plugged in. ','Only three of the four are plugged in. '][n]:'Nothing is plugged in. '):'')+'Sparks leap the junction and every conductor springs loose, back to where it lay.');return}
  SB.anim={t0:performance.now()/1000};swNeed(k).forEach(i=>T.wf[i]=2);T.ss[k]=1;SB.mode='look';
  setTimeout(()=>{noise(.08,.3,2200);tone(260,.08,'square',.06,-90)},350);setTimeout(()=>{tone(60,1.2,'sine',.1,0);tone(120,1.2,'sine',.03,0)},900);
  setTimeout(()=>{noise(.15,.22,1400);tone(330,.1,'square',.05,-60)},1200);
  sbMsg('The relay snaps over. The pilot glows a dim green, and a small door in the cabinet clicks open.');
  setTimeout(()=>{T.mc[k]=1;SB.anim=null;sbMsg('A heavy cloth-bound cable, tagged '+SBN[k]+', lies coiled in the compartment. You take it. '+T.mc.filter(Boolean).length+' of 4 master cables.');sfx.pick();sbButtons()},2300);
  sbButtons();
}
function sbButtons(){const el=$('sbBox');if(!el)return;const fix=SB.mode==='fix',done=swS().ss[SB.k];
  el.querySelector('[data-b]').hidden=fix||!!done;el.querySelector('[data-e]').hidden=!fix;}
function openSubstation(k){
  swS();
  const el=vxPanel('sbBox','Substation','Look as long as you like: looking moves nothing. Begin the repair with exactly four wires in hand. Then pick each wire and plug it into the socket tagged with its code, and energize. A wrong or unfinished repair, or stepping back, sends all four wires back where they lay. Keys: B begins; 1–4 picks a wire, then 1–4 a socket; 0 lets go; Enter energizes.',SBW,SBH,
    '<button class="btn" data-b type="button">Begin repair</button><button class="btn" data-e type="button">Energize</button>');
  if(!el.wired){el.wired=1;
    el.querySelector('[data-b]').onclick=sbBegin;el.querySelector('[data-e]').onclick=sbEnergize;
    el.querySelector('[data-x]').onclick=()=>closeModal();
    el.cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;const[x,y]=el.pos(e);SB.px=x;SB.py=y;if(SB.mode!=='fix'||SB.anim)return;
      for(let t=0;t<4;t++){const[a,b]=sbT(t);if(Math.hypot(x-a,y-b)<26){sbTerm(t);return}}
      if(y>SBTY-30){const s=SBTRAY.findIndex(q=>Math.abs(x-q)<40),i=SB.batch[s];if(s>=0&&i!=null&&SB.conn[i]==null){sbPick(i);return}}
      if(SB.held>=0)SB.held=-1});
    el.cv.addEventListener('pointermove',e=>{const[x,y]=el.pos(e);SB.px=x;SB.py=y});
  }
  SB.k=k;SB.mode='look';SB.batch=[];SB.conn={};SB.held=-1;SB.anim=null;SB.spk=[];
  el.querySelector('h2').textContent='Substation '+SBN[k];
  const s=swS();sbMsg(s.ss[k]?'Substation '+SBN[k]+' hums. Its pilot glows a dim green.':'Dead. Four brass sockets around a porcelain junction, each one tagged.');sbButtons();
  el.cv.setAttribute('aria-label','Substation '+SBN[k]+'. Its plaque asks for '+swNeed(k).map(i=>SWW[i][1]+' '+SWW[i][0]).join(', ')+'. Sockets: '+[0,1,2,3].map(t=>(t+1)+' '+SWW[k*4+sbCode(k,t)][0]).join(', ')+'.');
  openModal('sbBox',code=>{if(SB.anim)return;
    if(code==='Escape'){closeModal();return}if(code==='KeyB'){sbBegin();return}if(code==='Enter'||code==='KeyL'){sbEnergize();return}
    if(code==='Digit0'||code==='Numpad0'){SB.held=-1;return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m||SB.mode!=='fix')return;const n=+m[1]-1;
    if(SB.held<0){if(SB.batch[n]!=null){sbPick(SB.batch[n]);SB.px=SBTRAY[n];SB.py=SBTY-30}}else{sbTerm(n);const P=sbT(n);SB.px=P[0];SB.py=P[1]+30}});
  SB.sig='';vxLoop('sbBox',SB,(dt,now)=>{for(const s of SB.spk){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=500*dt;s.l-=dt}SB.spk=SB.spk.filter(s=>s.l>0);
    /* draw only when something on the panel has changed */
    const g=SB.anim||SB.spk.length?'':[SB.k,SB.mode,SB.held,JSON.stringify(SB.conn),SB.batch.join(),T.wf.join(),T.ss.join(),T.mc.join(),SB.held>=0?Math.round(SB.px)+','+Math.round(SB.py):''].join('|');
    if(g&&g===SB.sig)return;SB.sig=g;sbDraw(el,now)});
  SB.stop=()=>{if(SB.mode==='fix'){sbReturn();say('Left unfinished, the circuit throws off its conductors. They lie back where you found them.',5);noise(.2,.1,2000)}};
}

/* ---------- the master cabinet ---------- */
const MB={held:-1,px:0,py:0,anim:null,raf:0,lev:0},MBW=640,MBH=400,MBX=[150,260,380,490],MBY=170,MBTRAY=[170,270,370,470],MBTY=346;
let MBART=null;
function mbArt(){
  if(MBART)return MBART;const v=mkCv(MBW*2,MBH*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,MBW,MBH,['#24211c','#080706'],1700);
  kShadow(c,14,10,MBW-28,304,14,.9);kSlab(c,14,10,MBW-28,304,10,'#2e2b27','metal',1);kRust(c,14,10,MBW-28,304,1717,.45);kSlab(c,26,20,MBW-52,284,6,'#151413','stone',.6);
  for(let x=40;x<MBW-30;x+=40)for(const y of[30,294])kRivet(c,x,y,2.6);
  kShadow(c,230,28,180,22,4,.6);rr(c,230,28,180,22,3,'#d4cab0');grain(c,'paper',230,28,180,22,.5);txt(c,'MASTER CIRCUIT',320,43,12,'#2a1c10',F_OLD);
  /* two gauges, and four bus bars running to the breaker */
  for(const[x,lab]of[[110,'VOLTS'],[530,'LOAD']]){circ(c,x+1,87,36,'rgba(0,0,0,.5)');circ(c,x,84,34,'#0b0a09');kEnamel(c,x,84,30,x);kBezel(c,x,84,32,4);for(let i=0;i<=10;i++){const a=Math.PI*.8+i/10*Math.PI*1.4;line(c,[[x+Math.cos(a)*24,84+Math.sin(a)*24],[x+Math.cos(a)*29,84+Math.sin(a)*29]],'#3a2a18',i%5?1:2)}
    c.strokeStyle='#8a2a20';c.lineWidth=3;c.beginPath();c.arc(x,84,26,Math.PI*1.95,Math.PI*2.2);c.stroke();txt(c,lab,x,108,7,'#3a2a18',F_OLD)}
  MBX.forEach((x,t)=>{kShadow(c,x-5,MBY+30,10,94,4,.6);c.fillStyle=kBrass(c,x-5,0,x+5,0,.1);c.fillRect(x-5,MBY+30,10,94);
    circ(c,x+1,MBY+3,31,'rgba(0,0,0,.5)');circ(c,x,MBY,30,'#0b0a09');kPorcelainRing(c,x,MBY,30);
    kShadow(c,x-18,MBY-58,36,20,3,.6);rr(c,x-18,MBY-58,36,20,3,'#d4cab0');txt(c,SBN[MBUS[t]],x,MBY-43,14,'#2a1c10',F_OLD)});
  kShadow(c,120,MBY+120,400,10,4,.6);c.fillStyle=kBrass(c,0,MBY+120,0,MBY+130,.1);c.fillRect(120,MBY+120,400,10);for(const x of MBX)kBolt(c,x,MBY+125,3);
  /* the breaker housing */
  kShadow(c,556,150,52,150,8,.8);kSlab(c,556,150,52,150,4,'#2c2f31','stone',1);for(const y of[170,280]){c.fillStyle=kBrass(c,566,y,598,y+6);c.fillRect(566,y,32,6)}kBolt(c,562,156,2.2);kBolt(c,602,294,2.2);
  /* the tray */
  kShadow(c,110,318,420,72,10,.9);kSlab(c,110,318,420,72,6,'#3a2616','wood',1);c.save();rr(c,120,326,400,56,4);c.clip();c.fillStyle='#20150e';c.fillRect(120,326,400,56);grain(c,'cloth',120,326,400,56,.8);c.restore();
  kLantern(c,MBW,MBH,320,460,460,.1);
  return MBART=v;
}
function mbCable(c,i,x,y,coil){
  if(coil){for(let r=0;r<4;r++){ring(c,x,y-r*1.6,26-r*4,10-r*1.4,'#2a2018',7);ring(c,x,y-r*1.6-.6,26-r*4,10-r*1.4,'#5a4a36',4.5)}}
  rr(c,x+(coil?20:-12),y-(coil?20:0)-10,24,20,3,'#b48a3e');rr(c,x+(coil?22:-10),y-(coil?20:0)-8,20,16,2,'#6a4d1e');txt(c,SBN[i],x+(coil?32:0),y-(coil?20:0)+4,10,'#f0d79a',F_OLD);
}
function mbDraw(el,now){
  const c=el.cx,ok=T.mb.every((v,t)=>v===MBUS[t]),a=MB.anim,p=a?clamp((now-a.t0)/2.4,0,1):T.mopen?1:0;c.drawImage(mbArt(),0,0,MBW,MBH);
  /* gauge needles: asleep, then rising with the breaker */
  for(const[x,f]of[[110,.62],[530,.48]]){const n=Math.PI*.8+(.03+p*f+(p>0?Math.sin(now*9)*.01:0))*Math.PI*1.4;line(c,[[x,84],[x+Math.cos(n)*25,84+Math.sin(n)*25]],'#2a120a',1.8);circ(c,x,84,3,'#9a7a46');kGlass(c,x,84,30)}
  /* the four auxiliary lamps: one for each substation that lives */
  for(let k=0;k<4;k++){const x=250+k*46;circ(c,x,70,7,'#0b0a09');if(T.ss[k]){circ(c,x,70,5,'#5f8f5a');rglow(c,x,70,16,'120,200,120',.18)}txt(c,SBN[k],x,90,8,'rgba(200,170,110,.6)',F_OLD)}
  /* the bus terminals and whatever is seated on them */
  MBX.forEach((x,t)=>{const g=c.createRadialGradient(x-6,MBY-6,2,x,MBY,26);g.addColorStop(0,'#f0d08a');g.addColorStop(1,'#5a4016');circ(c,x,MBY,24,g);circ(c,x,MBY,9,'#1a1208');
    const i=T.mb[t];if(i>=0){swCable(c,'#4a3a2a',x,MBY+14,x+(i-1.5)*10,MBY+120,9,20);mbCable(c,i,x,MBY+6,0)}
    if(MB.held>=0&&Math.hypot(MB.px-x,MB.py-MBY)<40)ring(c,x,MBY,32,32,'rgba(232,207,134,.8)',2);
    if(p>0){const q=clamp(p*1.6-t*.15,0,1);c.fillStyle='rgba(255,220,150,'+(q*.35).toFixed(2)+')';c.fillRect(x-2,MBY+30,4,94*q)}});
  if(p>.4){c.fillStyle='rgba(255,220,150,'+((p-.4)*.4).toFixed(2)+')';c.fillRect(120,MBY+121,400*(p-.4)/.6,3)}
  for(let i=0;i<4;i++)if(T.mc[i]&&!T.mb.includes(i)&&MB.held!==i)mbCable(c,i,MBTRAY[i],MBTY,1);
  if(MB.held>=0)mbCable(c,MB.held,MB.px,MB.py+10,1);
  /* the breaker: a knife switch on a long handle */
  const L=a?Math.min(1,(now-a.t0)/.5):T.mopen?1:MB.lev;c.save();c.translate(582,280);c.rotate(-.9+L*1.2);rect(c,-4,-110,8,110,'#3a2a12');rect(c,-2,-110,3,110,'#c9a24a');rr(c,-12,-130,24,24,4,'#2a1612');c.restore();
  txt(c,'BREAKER',582,316,8,'rgba(201,162,74,.6)',F_OLD);
  if(p>=1&&!a&&ok)rglow(c,320,180,240,'255,210,140',.05);
}
function mbPick(i){if(MB.anim||T.mopen)return;if(!T.mc[i])return;const t=T.mb.indexOf(i);if(t>=0){T.mb[t]=-1;noise(.1,.08,1400)}MB.held=i}
function mbPlace(t){
  if(MB.held<0)return;const i=MB.held,o=T.mb[t];T.mb[t]=i;MB.held=-1;noise(.15,.2,500);tone(90,.2,'sine',.16,-20);
  el$('mbBox').out.textContent='Cable '+SBN[i]+' is bolted onto the '+['first','second','third','fourth'][t]+' bus terminal.'+(o>=0&&o!==i?' Cable '+SBN[o]+' comes off into the tray.':'');
}
function mbThrow(){
  if(MB.anim||T.mopen)return;MB.held=-1;const ok=T.mb.every((v,t)=>v===MBUS[t]);
  if(!ok){MB.lev=.35;setTimeout(()=>MB.lev=0,260);noise(.2,.25,800);tone(70,.25,'square',.06,-30);
    el$('mbBox').out.textContent=T.mb.includes(-1)?'The breaker kicks back. A bus terminal stands empty.':'The breaker kicks back with a bang. A bus terminal is carrying the wrong circuit.';return}
  MB.anim={t0:performance.now()/1000};noise(.2,.3,1200);tone(110,.3,'square',.08,-40);
  setTimeout(()=>{tone(55,2.2,'sine',.16,0);tone(110,2.2,'sine',.05,0)},400);for(let r=0;r<4;r++)setTimeout(()=>{noise(.07,.22,2600);tone(300+r*40,.08,'square',.04,-80)},700+r*260);
  el$('mbBox').out.textContent='The breaker drives home. Needles climb, relays lock one after another, and the old hum comes back into the walls.';
  setTimeout(()=>{T.mopen=1;MB.anim=null;closeModal();masterOpened()},2700);
}
function masterOpened(){
  SWMOPEN=time;sfx.light();noise(.3,.3,2400);setTimeout(()=>{noise(.2,.22,700);tone(150,.2,'square',.05,-50)},300);
  if(!OPT.calm){shake=.15;for(let i=0;i<24;i++)SWSPK.push({x:320+(Math.random()-.5)*40,y:66,vx:(Math.random()-.5)*90,vy:-Math.random()*60,l:.4+Math.random()*.4})}
  say('Below the master cabinet a steel compartment cracks open. Inside lies a brass casing.',5);
}
function openMaster(){
  swS();
  const el=vxPanel('mbBox','The master cabinet','Set each heavy cable on the bus terminal marked with its numeral: drag it, or tap the cable and then the terminal. Tap a seated cable to lift it off. Then throw the breaker. Keys: 1–4 picks cable I–IV, then 1–4 a terminal from left to right; 0 lets go; L or Enter throws the breaker.',MBW,MBH,'<button class="btn" data-k type="button">Throw the breaker</button>');
  if(!el.wired){el.wired=1;el.querySelector('[data-k]').onclick=mbThrow;
    const termAt=(x,y)=>MBX.findIndex(a=>Math.hypot(x-a,y-MBY)<40),trayAt=(x,y)=>MBTRAY.findIndex(a=>Math.abs(x-a)<44&&Math.abs(y-MBTY)<34);
    el.cv.addEventListener('pointerdown',e=>{if(e.button!==0||MB.anim||T.mopen)return;const[x,y]=el.pos(e);MB.px=x;MB.py=y;
      if(x>550&&y>140&&y<310){mbThrow();return}
      if(MB.held>=0){const t=termAt(x,y);if(t>=0)mbPlace(t);else MB.held=-1;return}
      const t=termAt(x,y);if(t>=0&&T.mb[t]>=0){mbPick(T.mb[t]);MB.drag=1;el.cv.setPointerCapture(e.pointerId);return}
      const i=trayAt(x,y);if(i>=0&&T.mc[i]&&!T.mb.includes(i)){mbPick(i);MB.drag=1;MB.sx=x;MB.sy=y;el.cv.setPointerCapture(e.pointerId)}});
    el.cv.addEventListener('pointermove',e=>{const[x,y]=el.pos(e);MB.px=x;MB.py=y});
    el.cv.addEventListener('pointerup',e=>{if(!MB.drag)return;MB.drag=0;const[x,y]=el.pos(e);if(Math.hypot(x-(MB.sx||-99),y-(MB.sy||-99))<8)return;const t=termAt(x,y);if(t>=0)mbPlace(t)});
  }
  MB.held=-1;MB.anim=null;MB.lev=0;MB.drag=0;
  el.out.textContent='Four bus terminals, each engraved with a numeral. Four heavy cables in the tray.';
  el.cv.setAttribute('aria-label','The master cabinet. Bus terminals from left to right are marked '+MBUS.map(i=>SBN[i]).join(', ')+'. A breaker handle on the right.');
  openModal('mbBox',code=>{if(MB.anim)return;if(code==='Escape'){closeModal();return}if(code==='KeyL'||code==='Enter'){mbThrow();return}
    if(code==='Digit0'||code==='Numpad0'){MB.held=-1;return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m)return;const n=+m[1]-1;
    if(MB.held<0){mbPick(n);MB.px=MBTRAY[n];MB.py=MBTY-40}else mbPlace(n)});
  MB.sig='';vxLoop('mbBox',MB,(dt,now)=>{const g=MB.anim||T.mopen?'':[MB.held,MB.lev,T.mb.join(),T.mc.join(),T.ss.join(),MB.held>=0?Math.round(MB.px)+','+Math.round(MB.py):''].join('|');if(g&&g===MB.sig)return;MB.sig=g;mbDraw(el,now)});
}

/* ---------- the room ---------- */
{const R=ROOMS.m1;HAZ.m1=swHaz;
 const m=R.objs.find(o=>o.label==='Fix the panel');
 Object.assign(m,{y:8,h:60,
   label:()=>{const s=swS();return T.p1?'The master cabinet hums':T.mopen?(time-SWMOPEN<1.2?'The compartment opens':'Take the brass casing'):s.ss.every(Boolean)?'Open the master cabinet':'Study the master cabinet'},
   act:()=>{const s=swS();
     if(T.p1){say('The master cabinet hums, whole again.',3);return}
     if(T.mopen){if(time-SWMOPEN<1.2)return;T.p1=1;sfx.pick();givePart(0);return}
     const n=s.ss.filter(Boolean).length;
     if(n<4){noise(.12,.1,500);say('The master cabinet is latched shut. Four lamps on its face, one for each auxiliary circuit: '+(n?n+' of them glow.':'all dark.'),5);return}
     if(!T.mlatch){T.mlatch=1;noise(.2,.3,600);tone(80,.3,'square',.08,-20);say('With all four circuits alive, the cover’s latch lets go with a heavy relay click.',4);setTimeout(()=>{if(mode==='play'&&roomId==='m1')openMaster()},900);return}
     openMaster()}});
 SBX.forEach((x,k)=>R.objs.push({x,y:8,w:84,h:58,label:()=>'Open substation '+SBN[k],act:()=>openSubstation(k),
   draw:(c,o)=>{const on=swS().ss[k];circ(c,o.x+42,o.y+50,3,on?'#5f8f5a':'#1c241b');if(on)rglow(c,o.x+42,o.y+50,12,'120,200,120',.25)}}));
 SWW.forEach((w,i)=>{const[x,y]=SWSPOT[SWAT[i]];R.objs.push({x:x-13,y:y-9,w:26,h:18,when:()=>swS().wf[i]===0&&!T.mopen,
   label:()=>'Take the '+w[1]+' wire, '+w[0],
   act:()=>{const s=swS(),h=swHazAt(i);
     if(swCarry().length>=4){sfx.bad();say('Your hands are full. Four wires is all you can carry.',3);return}
     if(h){if(!swOnHaz(h)){say('The '+w[1]+' wire lies out on the live plate. You will have to step onto it while it is dead.',4);return}
       if(h.a===2){sfx.bad();say('Sparks crawl over the wire. Not now.',2);return}}
     s.wf[i]=1;sfx.pick();say('You take the '+w[1]+' wire, '+w[0]+'. '+swCarry().length+' of 4 in hand.',3)},
   draw:(c,o)=>swCoil(c,i,o.x+13,o.y+10,1)})});
 R.objs.push({x:40,y:178,w:34,h:30,solid:true,label:()=>swCarry().length?'Lay the wires back where they lay':'A cable drum',
   act:()=>{const c=swCarry();if(!c.length){say('An empty cable drum, wound with nothing.',2);return}c.forEach(i=>T.wf[i]=0);noise(.2,.08,500);say('You lay '+(c.length===1?'the wire':'all '+c.length+' wires')+' back where you found '+(c.length===1?'it':'them')+'.',4)},
   draw:(c,o)=>{oval(c,o.x+17,o.y+28,17,5,'rgba(0,0,0,.5)');circ(c,o.x+17,o.y+14,15,'#4a3422');circ(c,o.x+17,o.y+14,6,'#1a120c')}});
 const L=R.lights;R.lights=()=>{const a=[...L()],s=swS();s.ss.forEach((v,k)=>{if(v)a.push({x:SBX[k]+42,y:56,r:30,a:.22,col:'140,210,140'})});
   if(T.mopen&&!T.p1)a.push({x:320,y:70,r:44,a:.4,col:'255,210,140'});
   if(!T.mopen)for(const h of swHaz()){if(h.a===2){if(h.patch)a.push({x:h.x+h.w/2,y:h.y+h.h/2,r:46,a:.32,col:'150,185,255'});else for(let x=h.x+50;x<h.x+h.w;x+=110)a.push({x,y:h.y+h.h/2,r:64,a:.3,col:'150,185,255'})}
     else if(h.a===1){if(h.patch)a.push({x:h.x+h.w/2,y:h.y+h.h/2,r:26,a:.16,col:'255,170,80'});else for(const x of[h.x+10,h.x+h.w-10])a.push({x,y:h.y+h.h/2,r:34,a:.18,col:'255,170,80'})}}
   return a};
 /* without the paintings, the same three states */
 const ph=R.objs[0];if(ph&&ph.w===0)ph.draw=c=>{if(T.mopen)return;for(const h of swHaz()){rect(c,h.x,h.y,h.w,h.h,'#23272a');c.strokeStyle='#3c4246';c.lineWidth=1;c.strokeRect(h.x+.5,h.y+.5,h.w-1,h.h-1)}swHazDraw(c)};
}
function swUpdate(dt){
  const s=swS();
  if(T.p1&&!T.mopen){T.mopen=1;T.mlatch=1;T.ss=[1,1,1,1];T.mc=[1,1,1,1];T.mb=MBUS.slice();T.wf=Array(16).fill(2)} /* finished before the substations */
  if(T.cab||T.wire||T.wireOrd){delete T.cab;delete T.wire;delete T.wireOrd}
  if(!(modal&&modal.id==='sbBox'))s.wf.forEach((v,i)=>{if(v===3)s.wf[i]=0}); /* an attempt cut short by a reload */
  for(const p of SWSPK){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.l-=dt}for(let i=SWSPK.length-1;i>=0;i--)if(SWSPK[i].l<=0)SWSPK.splice(i,1);
  /* the buzz of a live plate, louder the nearer you stand; a crack as each one wakes */
  SWBZ-=dt;let d=1e9,wake=0;swHaz().forEach((h,n)=>{if(h.a!==2)return;const dx=Math.max(h.x-player.x,0,player.x-h.x-h.w),dy=Math.max(h.y-player.y,0,player.y-h.y-h.h);d=Math.min(d,Math.hypot(dx,dy));if(SWLAST[n]!==2&&SWLAST[n]!=null)wake=1});
  if(d<220){const v=1-d/220;if(wake)noise(.12,.12*v+.02,4200);if(SWBZ<=0){SWBZ=.12;tone(100,.14,'sawtooth',.035*v,0);noise(.1,.05*v,3000)}}
}
PSTATE.m1={mopen:()=>!!T.mopen&&!T.p1,mempty:()=>!!T.p1};
for(let i=0;i<4;i++){PSTATE.m1['cab'+i]=()=>false;PSTATE.m1['lit'+i]=()=>!!(T.ss&&T.ss[i])}
PMORE.m1={
  back(c,k){SBX.forEach((x,i)=>letters(c,k,SBN[i],x+42,62,7,'#c9a24a',F_OLD,.6));
    for(const[x,y]of SWPATCH)for(const yy of[y+10,y+22])line(c,[[x+5,yy],[x+35,yy]],k?'rgba(214,150,80,.55)':'rgba(176,120,60,.35)',1.2)},
  figs(){if(T.mopen)return[];const s=swS(),f=[];
    SWW.forEach((w,i)=>{if(s.wf[i]!==0)return;const[x,y]=SWSPOT[SWAT[i]];f.push([y+9,x,c=>swCoil(c,i,x,y+1,1)])});
    s.ss.forEach((v,k)=>{if(v)f.push([66,SBX[k]+42,c=>{circ(c,SBX[k]+42,58,2.6,'#6f9f68');rglow(c,SBX[k]+42,58,12,'120,200,120',.3)}])});return f},
  over(c){if(!T.mopen&&!T.p1)swHazDraw(c);
    for(const p of SWSPK){c.fillStyle='rgba(255,'+(190+Math.random()*60|0)+',120,'+Math.min(1,p.l*2).toFixed(2)+')';c.fillRect(p.x,p.y,1.6,1.6)}}
};
MZP[0][2]='The switchboard: four dead substations on the wall, sixteen wires across a live floor. Read a substation, carry its four wires to it, wire it, then wake the master cabinet with the four heavy cables.';
HUDX.push(()=>{if(!(chapter===8&&roomId==='m1'&&!T.p1&&Array.isArray(T.wf)))return '';const c=swCarry();
  return '<span class="chip key" title="Ordinary wires in hand, and master cables found">Wires '+(c.length?c.map(i=>SWW[i][0]).join(' '):'none')+' ('+c.length+'/4) \u00b7 Master cables '+T.mc.filter(Boolean).length+'/4</span>'});
function swHud(){const k=chapter===8&&roomId==='m1'&&!T.p1&&Array.isArray(T.wf)?T.wf.join()+T.mc.join():'';if(k!==SWHUD){SWHUD=k;updateHUD()}}
