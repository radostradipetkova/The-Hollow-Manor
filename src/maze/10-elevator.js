/* ===== Make It Harder: the elevator shaft (m9) =====
   Repair the lift, ride it blind to four floors (B1 to B4, each with one inspection seal), steer every ride
   with the brake, then bring it home on the failing ascent. Only then does the cabinet give up the winding key. */
const EZ=[0,900,1420,1940,2460],ERM=['m9','e1','e2','e3','e4'],EFN=['the upper landing','B1','B2','B3','B4'];
const ESP={m9:[399,96],e1:[320,104],e2:[320,104],e3:[320,104],e4:[399,96]};
const EBR=[300,640,1160,1690,2200];            /* breaches in the shaft wall, where stone comes through */
const EVM=150,EACC=220,EDEC=320,ECAGE=62,EBZ=30;   /* top speed, pull, brake, half the cage, half a breach (shaft units) */
function e9S(){
  const e=T.e9&&typeof T.e9==='object'?T.e9:(T.e9={rep:0,tok:[0,0,0,0],at:0,seen:[0,0,0,0,0],asc:0,aseg:0,trips:0});
  if(!Array.isArray(e.tok)||e.tok.length!==4)e.tok=[0,0,0,0];if(!Array.isArray(e.seen)||e.seen.length!==5)e.seen=[0,0,0,0,0];
  e.at=e.at>=0&&e.at<=4?e.at|0:0;e.aseg=Math.max(0,Math.min(2,e.aseg|0));e.trips=e.trips|0;
  if(T.p9&&!e.asc){e.rep=1;e.tok=[1,1,1,1];e.asc=1;e.at=0}   /* a save that finished the old lift */
  return e;
}
const eTok=()=>e9S().tok.filter(Boolean).length;
/* a breach's rhythm: it gets quicker and longer as you collect seals, but there is always time to cross */
function eBreach(i,n,trip){return{z:EBR[i],per:4.2-.2*n,live:1.2+.1*n,warn:.9,ph:((i*1.37+trip*.61)%1+1)%1}}
function eBState(b,t){const x=((t/b.per+b.ph)%1+1)%1*b.per;return x<b.live?2:x>b.per-b.warn?1:0}
/* from rest, just short of a breach, how long to get the whole cage through it (checked by tools/puzzles.test.mjs) */
function eCross(){const d=2*(ECAGE+EBZ)+20,ta=EVM/EACC,da=EVM*ta/2;return d<=da?Math.sqrt(2*d/EACC):ta+(d-da)/EVM}

/* ---------- the top landing ---------- */
{const R=ROOMS.m9,lift=R.objs.find(o=>o.label==='Run the lift');
 lift.x=356;lift.w=68;lift.h=58;
 lift.label=()=>{const e=e9S();return !e.rep?'Repair the lift':e.at!==0?'Call the lift':e.asc?'Look into the cage':'Step into the cage'};
 lift.act=()=>{const e=e9S();
   if(!e.rep){if(!T.cw||!T.fuse){say('The lift is dead. It needs '+(!T.cw&&!T.fuse?'a counterweight and a fuse':!T.cw?'a counterweight':'a fuse')+'.',4);return}openRepair();return}
   if(e.at!==0){e.at=0;sfx.door();noise(1.4,.12,160);say('You haul on the call chain. Far below, the cage starts up, and arrives with a long iron sigh.',5);saveGame();return}
   if(e.asc){say('The cage hangs still. It has done enough. So have you.',4);return}
   boardCage()};
 R.objs.push({x:426,y:40,w:36,h:26,label:()=>T.p9?'The compartment is empty':'Take the winding key',when:()=>e9S().asc&&!T.p9,
   act:()=>{if(T.p9)return;T.p9=1;sfx.pick();say('Behind the little iron door, on a bed of grease-black felt: the winding key.',4);setTimeout(()=>givePart(8),900)},
   draw:(c,o)=>{rect(c,o.x+2,o.y+2,32,22,'#26282a');rect(c,o.x+6,o.y+6,24,14,'#050505');if(!T.p9)rect(c,o.x+10,o.y+11,16,4,'#c9a24a')}});
 MZP[8][2]='An elevator shaft. Repair the lift, then ride it down blind to four floors, steering every trip. Each floor hides one inspection seal. With all four, the lift will try to bring you home.';
}

/* ---------- the repair: counterweight, fuse, relay, gate ---------- */
const ER={step:0,anim:0,raf:0,last:0};
function openRepair(){
  const el=vxPanel('erBox','The Lift Machinery','The machinery behind the gate, laid open. Do each job in turn: the button or Enter.',560,340,'<button class="btn" data-n type="button">Seat the counterweight</button>');
  if(!el.wired){el.wired=1;el.querySelector('[data-n]').onclick=()=>erNext()}
  ER.step=0;ER.anim=0;el.out.textContent='The counterweight cradle is empty, the fuse holder bare, the relay open.';erBtn();
  openModal('erBox',code=>{if(code==='Escape')closeModal();else if(code==='Enter'||code==='Space')erNext()});
  vxLoop('erBox',ER,(dt,now)=>{ER.anim=Math.min(1,ER.anim+dt*1.4);erDraw(el,now)});
}
const ERB=['Seat the counterweight','Close the fuse cover','Throw the relay'];
function erBtn(){const b=$('erBox').querySelector('[data-n]');b.textContent=ERB[ER.step]||'';b.style.display=ER.step<3?'':'none'}
function erNext(){if(ER.step>=3||ER.anim<1)return;const el=$('erBox');ER.step++;ER.anim=0;erBtn();
  if(ER.step===1){tone(60,.3,'sine',.25,-10);noise(.2,.2,300);el.out.textContent='The counterweight drops into its cradle with a sound you feel in your teeth.'}
  if(ER.step===2){tone(900,.05,'square',.06);noise(.1,.15,1200);el.out.textContent='The fuse seats. The cover swings shut and latches.'}
  if(ER.step===3){noise(.3,.3,2400);tone(120,.6,'sawtooth',.06,40);setTimeout(()=>{sfx.door();noise(1,.12,200)},500);
    const e=e9S();e.rep=1;e.at=0;saveGame();el.out.textContent='The relay snaps in. Somewhere above, a motor coughs and runs. The battered gate folds open.'}}
function erDraw(el,now){
  const c=el.cx,W=560,H=340,a=ER.anim,s=ER.step,ease=x=>1-(1-x)*(1-x);
  vxBack(c,W,H,['#24221f','#0b0a09'],21);
  /* the gate at the back: folding brass lattice */
  const open=s>=3?ease(a):0;c.save();c.globalAlpha=.9;
  for(let i=0;i<11;i++){const x=150+i*(26-open*20);line(c,[[x,40],[x,300]],'#8a6a3a',3);if(i<10)for(let j=0;j<5;j++){const y=60+j*48,q=26-open*20;line(c,[[x,y],[x+q,y+20]],'#5a4a2a',2);line(c,[[x,y+20],[x+q,y]],'#5a4a2a',2)}}
  c.restore();if(open>0){c.fillStyle='rgba(0,0,0,'+(.6*open).toFixed(2)+')';c.fillRect(150+10*6.2,40,420-10*6.2,260)}
  /* the counterweight cradle */
  rr(c,30,180,110,130,4,'#2a2c2c');rect(c,40,280,90,22,'#121313');
  const wy=s>=1?180+ease(s===1?a:1)*84:150;rr(c,48,wy,74,22,3,'#4a4c4e');rect(c,48,wy,74,4,'#6a6c6e');txt(c,'CW',85,wy+15,9,'#1a1a1a',F_TYPE);
  txt(c,'COUNTERWEIGHT',85,326,8,'#a89a7a',F_TYPE);
  /* the fuse box */
  rr(c,220,180,120,130,4,'#2b2a28');rect(c,250,210,60,70,'#0c0c0b');
  rect(c,262,228,36,30,'#d8d0c0');rect(c,262,226,36,4,'#b48a3e');rect(c,262,256,36,4,'#b48a3e');
  const cov=s>=2?ease(s===2?a:1):0;c.save();c.translate(250,210);c.scale(Math.max(.05,cov),1);rr(c,0,0,60,70,3,'#3a3936');rect(c,6,30,48,4,'#565450');c.restore();
  txt(c,'FUSE',280,326,8,'#a89a7a',F_TYPE);
  /* the relay */
  rr(c,410,180,120,130,4,'#2a2b2e');ring(c,470,240,26,26,'#6a5a3a',3);
  const ang=s>=3?-1.1+ease(a)*1.1:-1.1;line(c,[[470,240],[470+Math.sin(ang)*34,240-Math.cos(ang)*34]],'#c9a24a',5);
  if(s>=3&&a<.4&&!OPT.calm)rglow(c,470,206,30,'200,220,255',.6*(1-a/.4));
  circ(c,470,240,6,'#8a7a5a');circ(c,500,290,6,s>=3?'#5f8f5a':'#1a1d1a');txt(c,'RELAY',470,326,8,'#a89a7a',F_TYPE);
  /* which job is next */
  const nx=[85,280,470][s];if(nx){c.strokeStyle='rgba(220,200,150,'+(.35+.25*Math.sin(now*4)).toFixed(2)+')';c.lineWidth=2;rr(c,nx-64,174,128,142,6);c.stroke()}
}

/* ---------- boarding and the cage panel ---------- */
function boardCage(){
  const e=e9S(),sp=ESP[roomId];player.x=sp[0];player.y=Math.max(76,sp[1]-26);player.dir='up';sfx.door();  /* 76: the gate's sill, not inside the wall, or you could not walk out again */
  setTimeout(()=>{if(mode==='play')openPanel()},380);
}
const EP={raf:0,last:0};
function openPanel(){
  const el=vxPanel('esBox','The Cage','Five brass buttons, worn smooth. Nothing says what is on each floor. Keys: 1 to 4 for B1 to B4, U for the upper landing.',520,380,
    '<button class="btn" data-f="1" type="button">B1</button><button class="btn" data-f="2" type="button">B2</button><button class="btn" data-f="3" type="button">B3</button><button class="btn" data-f="4" type="button">B4</button><button class="btn" data-f="0" type="button">Upper landing</button>');
  if(!el.wired){el.wired=1;el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>ePick(+b.dataset.f))}
  const e=e9S();el.querySelectorAll('[data-f]').forEach(b=>{const f=+b.dataset.f,dis=f===e.at||(f===0&&eTok()<4);b.disabled=dis;
    b.setAttribute('aria-label',(f?'B'+f:'Upper landing')+(f===e.at?', you are here':f===0&&eTok()<4?', locked':'')+(f&&e.tok[f-1]?', seal taken':''))});
  el.out.textContent=eTok()>=4?'All four seals sit in their recesses. The upper landing button has come unlocked.':e.at?'The cage waits at '+EFN[e.at]+'.':'The cage waits at the upper landing. Below it, four floors, none of them marked.';
  openModal('esBox',code=>{if(code==='Escape')closeModal();else if(/^Digit[0-4]$/.test(code))ePick(+code[5]);else if(code==='KeyU')ePick(0)});
  vxLoop('esBox',EP,(dt,now)=>esDraw(el,now));
}
function ePick(f){const e=e9S(),el=$('esBox');
  if(f===e.at){el.out.textContent='You are already at '+EFN[f]+'.';return}
  if(f===0&&eTok()<4){el.out.textContent='The upper landing button is held down by a small iron plate with four empty recesses.';tone(150,.15,'square',.05);return}
  closeModal();sfx.door();setTimeout(()=>f===0?openTrip(e.at,0,true):openTrip(e.at,f,false),250)}
function esDraw(el,now){
  const c=el.cx,W=520,H=380,e=e9S();vxBack(c,W,H,['#2a2620','#0c0b0a'],33);
  rr(c,70,14,380,352,8,'#5a4a30');rr(c,78,22,364,336,6,'#3a3022');for(const[x,y]of[[90,34],[430,34],[90,346],[430,346]])circ(c,x,y,4,'#8a7a5a');
  /* the dial: where the cage is */
  c.save();c.translate(260,118);c.beginPath();c.arc(0,0,78,Math.PI,0);c.lineTo(0,0);c.closePath();c.fillStyle='#d8ceb2';c.fill();c.strokeStyle='#2a2216';c.lineWidth=2;c.stroke();
  for(let f=0;f<5;f++){const a=Math.PI+(f+.5)/5*Math.PI;txt(c,f?'B'+f:'L',Math.cos(a)*60,Math.sin(a)*60+4,10,'#2a1c10',F_OLD)}
  const na=Math.PI+(e.at+.5)/5*Math.PI+(OPT.calm?0:Math.sin(now*9)*.01);line(c,[[0,0],[Math.cos(na)*70,Math.sin(na)*70]],'#3a1a10',2.5);circ(c,0,0,5,'#6a5a3a');c.restore();
  /* the buttons */
  const bx=[[160,190],[230,190],[290,190],[360,190]];
  for(let f=1;f<=4;f++){const[x,y]=bx[f-1],here=f===e.at;circ(c,x,y,22,'#2a2218');circ(c,x,y,17,here?'#6a5a3a':'#b48a3e');ring(c,x,y,17,17,'#3a2a14',2);txt(c,'B'+f,x,y+4,11,'#2a1c10',F_OLD);
    circ(c,x,y+34,4,e.tok[f-1]?'#c9a24a':'#1a1612');if(e.tok[f-1]&&!OPT.calm)rglow(c,x,y+34,12,'220,170,90',.3);if(here)txt(c,'HERE',x,y-28,7,'#d8c8a0',F_TYPE)}
  /* the upper landing, held by a plate until four seals sit in it */
  const lock=eTok()<4;circ(c,260,262,24,'#2a2218');circ(c,260,262,19,e.at===0?'#6a5a3a':'#b48a3e');txt(c,'L',260,267,13,'#2a1c10',F_OLD);
  if(lock){rr(c,226,252,68,20,3,'#3a3836');line(c,[[226,262],[294,262]],'#1a1918',1)}
  rr(c,150,296,220,46,5,'#2a2218');
  for(let i=0;i<4;i++){const x=180+i*53;circ(c,x,319,15,'#120f0b');if(e.tok[i]){circ(c,x,319,13,'#a88a4a');ring(c,x,319,10,10,'#6a5a3a',1.5);txt(c,'B'+(i+1),x,322,8,'#2a1c10',F_OLD)}}
}

/* ---------- the shaft: every trip, and the climb home ---------- */
const ET={};
function openTrip(from,to,asc){
  const el=vxPanel('etBox',asc?'The Failing Ascent':'The Shaft',asc?'Keep the cage climbing. W or Up raises the drive lever, S or Down lowers it; hold Space to brake. Keep all three needles out of the hatched zones.':'Hold Space, S or Down, or the Brake button, to brake. Let go to travel. Watch the breaches in the shaft wall.',640,400,
    '<button class="btn" data-u type="button" aria-label="Raise the drive lever">Lever up</button><button class="btn" data-k type="button">Brake</button><button class="btn" data-d type="button" aria-label="Lower the drive lever">Lever down</button>');
  if(!el.wired){el.wired=1;
    const hold=(s,on)=>{const b=el.querySelector(s);b.addEventListener('pointerdown',e=>{e.preventDefault();on(1)});['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>on(0)))};
    hold('[data-k]',v=>ET.brk=v);el.querySelector('[data-u]').onclick=()=>eLever(1);el.querySelector('[data-d]').onclick=()=>eLever(-1);
    const xb=el.querySelector('[data-x]');xb.textContent='Stop';xb.onclick=()=>{if(!ET.dock)closeModal()};  /* once the bolts slide home, the trip is over */
    window.addEventListener('keydown',ev=>{if(!modal||modal.id!=='etBox')return;if(ev.code==='Space'||(!ET.asc&&(ev.code==='ArrowDown'||ev.code==='KeyS'))){ET.brk=1;ev.preventDefault()}});
    window.addEventListener('keyup',ev=>{if(ev.code==='Space'||ev.code==='ArrowDown'||ev.code==='KeyS')ET.brk=0});
    window.addEventListener('blur',()=>ET.brk=0)}
  el.querySelector('h2').textContent=asc?'The Failing Ascent':'The Shaft';el.querySelector('.small').textContent=asc?'Keep the cage climbing. W or Up raises the drive lever, S or Down lowers it; hold Space to brake. Keep all three needles out of the hatched zones.':'Hold Space, S or Down, or the Brake button, to brake. Let go to travel. Watch the breaches in the shaft wall.';
  el.querySelector('[data-u]').style.display=el.querySelector('[data-d]').style.display=asc?'':'none';
  const e=e9S();e.trips++;
  Object.assign(ET,{from,to,asc,z:EZ[from],v:0,brk:0,t:0,hit:0,dock:0,done:0,dark:0,heat:0,stop:null,frag:[],dust:[],msg:'',
    br:EBR.map((z,i)=>eBreach(i,eTok(),e.trips)).filter(b=>b.z>Math.min(EZ[from],EZ[to])&&b.z<Math.max(EZ[from],EZ[to])),shape:4+Math.random()*4});
  if(asc)eAscReset(e.aseg);
  ET.stop=()=>{if(!ET.done){if(ET.asc)say('You let the cage down to '+EFN[ET.from]+' again. The climb will start from the last stretch you made.',5);else say('The cage crawls back to '+EFN[ET.from]+'.',3)}};
  el.out.textContent=asc?'The doors slam and lock. The cage starts up.':'The gate rattles shut. The cage drops into the dark toward '+EFN[to]+'.';
  openModal('etBox',code=>{if(code==='Escape'&&!ET.dock)closeModal();else if(ET.asc&&(code==='ArrowUp'||code==='KeyW'))eLever(1);else if(ET.asc&&(code==='ArrowDown'||code==='KeyS'))eLever(-1)});
  const xb=el.querySelector('[data-x]');xb.disabled=false;
  vxLoop('etBox',ET,(dt,now)=>{ET.asc?eAscStep(dt,now):eTripStep(dt,now);xb.disabled=!!ET.dock;eTripDraw(el,now)});
  noise(.6,.12,140);
}
function eHit(soft){
  for(let i=0;i<18;i++)ET.frag.push({x:200+Math.random()*80-40,y:200-Math.random()*40,vx:(Math.random()-.5)*120,vy:-Math.random()*60,l:1});
  noise(.35,.35,240);tone(70,.3,'sine',.25,-20);if(!OPT.calm)shake=.4;
  if(soft)return;
  if(hearts>1){hearts--;updateHUD();sfx.scare();ET.hit=2;ET.v=0;$('etBox').out.textContent='Stone hammers the roof of the cage. It lurches and stops.'}
  else{ET.done=1;closeModal();say('Stone hammers the roof of the cage. It shudders to a stop, then crawls back to '+EFN[ET.from]+'. You hold on, shaking.',6)}
}
function eTripStep(dt,now){
  if(ET.done)return;ET.t+=dt;if(ET.hit>0)ET.hit-=dt;
  const dir=Math.sign(EZ[ET.to]-EZ[ET.from])||1,left=(EZ[ET.to]-ET.z)*dir;
  if(ET.dock){ET.dock+=dt;if(ET.dock>1.6){ET.done=1;eArrive(ET.to)}return}
  /* the lift lines itself up with the landing once it is close */
  const auto=left<ET.v*ET.v/(2*200)+6;
  if(auto)ET.v=Math.max(Math.min(ET.v,Math.sqrt(Math.max(0,2*200*left))),left>2?18:0);
  else if(ET.brk)ET.v=Math.max(0,ET.v-EDEC*dt);else ET.v=Math.min(EVM,ET.v+EACC*dt);
  ET.z+=dir*ET.v*dt;
  if(left<=2){ET.z=EZ[ET.to];ET.v=0;ET.dock=.01;tone(90,.2,'sine',.2,-10);setTimeout(()=>noise(.15,.25,700),300);setTimeout(()=>sfx.door(),700);$('etBox').out.textContent='The cage settles against '+EFN[ET.to]+'. Bolts slide home. The gate opens.';return}
  if(Math.floor(ET.t*6)!==Math.floor((ET.t-dt)*6)&&ET.v>20)noise(.05,.015+ET.v/EVM*.02,90);
  for(const b of ET.br){const st=eBState(b,ET.t),near=Math.abs(b.z-ET.z);
    if(st===1&&near<420&&Math.random()<dt*6)noise(.08,.04,1600);
    if(st===2&&ET.hit<=0&&near<ECAGE+EBZ){eHit(false);if(ET.done)return}}
}
function eArrive(f){const e=e9S(),first=!e.seen[f];e.at=f;e.seen[f]=1;closeModal();const sp=ESP[ERM[f]];changeRoom(ERM[f],sp[0],sp[1]);player.dir='down';T.sp=[sp[0],sp[1]];
  if(f===4&&!e.tok[3])say('The doors open on the upper landing. Except that the cage went down.',6);
  else if(!e.tok[f-1]&&f&&first)say(['','A cramped service landing. Somewhere ahead, a shutter rattles.','Water, ankle deep. Pipes drip, and something hisses.','A dark landing. The air feels used, as if something has been breathing it.',''][f],5);
  else say(EFN[f]+'. You have been here before.',3);
  saveGame()}

/* the climb home: speed, brake heat and cable strain */
const ESEG=[0,.3,.65,1];
function eAscReset(seg){Object.assign(ET,{p:ESEG[seg],seg,s:0,lev:2,heat:12,strain:14,red:0,ev:0,kind:-1,surT:3,stall:0,dark:0,fail:0,dock:0});ET.br=[.18,.42,.55,.76,.87].map((p,i)=>({p,per:4.1,live:1.3,warn:.9,ph:i*.37}))}
function eLever(d){if(!ET.asc||ET.dock)return;const n=Math.max(0,Math.min(4,ET.lev+d));if(n!==ET.lev){ET.lev=n;tone(300+n*60,.05,'square',.05);noise(.05,.08,900)}}
function eAscStep(dt,now){
  if(ET.done)return;ET.t+=dt;
  if(ET.fail>0){ET.fail-=dt;if(ET.fail<=0){eAscReset(ET.seg);$('etBox').out.textContent='The brakes catch. The cage hangs, swaying, at the start of the stretch. Try it again.'}return}
  if(ET.dock){ET.dock+=dt;ET.s=Math.max(0,ET.s-80*dt);if(ET.dock>2.2){ET.done=1;eHome()}return}
  /* the drive: the lever sets what it tries for; surges push it past that */
  const seg=ET.p<ESEG[1]?0:ET.p<ESEG[2]?1:2;if(seg!==ET.seg){ET.seg=seg;const e=e9S();e.aseg=seg;saveGame();$('etBox').out.textContent=seg===1?'Past the first stretch. The drive is failing: when it races, ease the lever down; when it fades, give it more.':'The lights inside the cage brown out. Keep climbing.'}
  if(seg>0){ET.surT-=dt;if(ET.surT<=0&&ET.ev<=0){ET.kind=-ET.kind;ET.ev=4.4;ET.surT=seg===1?6.6:5.4;
    if(ET.kind>0){tone(50,1.2,'sawtooth',.06,30);$('etBox').out.textContent='The drive groans and races. The speed needle shivers.'}else{tone(240,1.3,'sine',.05,-150);$('etBox').out.textContent='The drive whines and fades. The cage lamp dims.'}}}
  if(ET.ev>0)ET.ev-=dt;const push=ET.ev>0&&ET.ev<3.2?(ET.kind>0?(seg===1?62:74):(seg===1?-42:-52)):0;
  const want=ET.lev*30+push,s0=ET.s;ET.s+=Math.max(-55*dt,Math.min(55*dt,want-ET.s));
  if(ET.brk&&ET.s>0){ET.s=Math.max(0,ET.s-90*dt);ET.heat+=34*dt}else ET.heat-=15*dt;
  const acc=Math.abs(ET.s-s0)/dt;ET.strain+=(Math.max(0,acc-40)*.25+Math.max(0,ET.s-118)*.7)*dt;
  if(ET.s>=35&&ET.s<=110&&!ET.brk)ET.strain-=9*dt;
  ET.heat=clamp(ET.heat,0,100);ET.strain=clamp(ET.strain,0,100);
  ET.p+=ET.s/2400*dt;
  /* too slow and the drive cannot hold her: the cage slips back down the cable */
  if(ET.s<22&&!ET.brk){ET.stall+=dt;if(ET.stall>1.6){ET.stall=0;ET.p=Math.max(ESEG[ET.seg],ET.p-.025);ET.strain=Math.min(100,ET.strain+28);noise(.8,.3,150);if(!OPT.calm)shake=.4;$('etBox').out.textContent='The cage stalls, then slips back down the cable until it snaps taut.'}}else ET.stall=0;ET.dark=seg===2?Math.min(1,ET.dark+dt*.4):Math.max(0,ET.dark-dt);
  /* debris: it bruises the cable, not you */
  for(const b of ET.br){const st=eBState(b,ET.t),near=Math.abs(b.p-ET.p)*2400;if(st===2&&near<(ECAGE+EBZ)*.9&&(ET.hitT||0)<ET.t){ET.hitT=ET.t+1.6;ET.strain=Math.min(100,ET.strain+26);eHit(true);$('etBox').out.textContent='Stone glances off the roof. The cable sings.'}
    if(st===1&&near<400&&Math.random()<dt*6)noise(.08,.04,1600)}
  /* a needle in its hatched zone for too long, and the lift gives */
  const red=ET.s>132||ET.heat>84||ET.strain>84;ET.red=red?ET.red+dt:Math.max(0,ET.red-dt*2);
  if(red&&Math.floor(ET.t*4)!==Math.floor((ET.t-dt)*4))tone(880,.08,'square',.05);
  if(ET.red>1.5){const why=ET.s>132?'The cage overruns, the safety dogs bite, and it drops':ET.heat>84?'The brake shoes glaze and smoke, and the cage slides':'A strand of the cable parts with a crack, and the cage drops';
    ET.fail=2.4;ET.s=0;if(hearts>1){hearts--;updateHUD();sfx.scare()}if(!OPT.calm)shake=.6;noise(1.2,.35,180);
    $('etBox').out.textContent=why+' a long way before the brakes catch it.';return}
  if(Math.floor(ET.t*(2+ET.s/30))!==Math.floor((ET.t-dt)*(2+ET.s/30))&&ET.s>10)noise(.05,.02,90);
  if(ET.p>=1){ET.p=1;ET.dock=.01;noise(.5,.4,120);tone(55,.5,'sine',.3,-10);if(!OPT.calm)shake=.5;setTimeout(()=>{noise(.3,.2,900);sfx.door()},1200);$('etBox').out.textContent='The cage slams into the upper landing. The doors jam, then give. Silence.'}
}
function eHome(){const e=e9S();e.asc=1;e.at=0;e.aseg=0;closeModal();changeRoom('m9',399,96);player.dir='down';T.sp=[399,96];sfx.solve();
  say('The upper landing. Beside the lift, the cabinet’s lowest door has sprung open.',6);saveGame()}

/* the side view of the shaft, with the console beside it */
function eTripDraw(el,now){
  const c=el.cx,W=640,H=400,S=.8,cy=200,asc=ET.asc;
  const z=asc?EZ[ET.from]*(1-ET.p):ET.z,sk=(ET.hit>1.5||ET.fail>2||ET.dock&&ET.dock<.4)&&!OPT.calm?(Math.random()-.5)*5:0;
  c.fillStyle='#060505';c.fillRect(0,0,W,H);c.save();c.beginPath();c.rect(0,0,400,H);c.clip();c.translate(sk,0);
  const Y=wz=>cy+(wz-z)*S*(asc?2400/EZ[ET.from]/3:1);
  /* the shaft walls: courses of brick, guide rails, the odd pipe */
  const k=asc?2400/EZ[ET.from]/3:1,top=z-cy/(S*k),bot=z+(H-cy)/(S*k);
  for(const sx of[0,1]){const x0=sx?330:20,w=50;c.fillStyle='#1c1a17';c.fillRect(x0,0,w,H);
    for(let i=Math.floor(top/30)-1;i<bot/30+1;i++){const y=Y(i*30),v=rng(i*17+sx*3)();c.fillStyle='rgb('+(30+v*18|0)+','+(28+v*16|0)+','+(25+v*13|0)+')';c.fillRect(x0+(i%2)*10,y+1,w-10,28*S*k-2)}}
  c.fillStyle='rgba(0,0,0,.55)';c.fillRect(70,0,260,H);
  for(const x of[96,304]){rect(c,x,0,6,H,'#2e2c28');rect(c,x+1,0,2,H,'#4a4640')}
  /* landings as they pass */
  for(let f=0;f<5;f++){const y=Y(EZ[f]);if(y<-60||y>H+60)continue;rect(c,20,y+52,360,10,'#2a2620');rect(c,330,y-40,50,92,'#0b0a09');rect(c,336,y-34,38,80,'#18140f');letters(c,1,f?'B'+f:'L',356,y-46,9,'#b8a070',F_OLD,1)}
  /* breaches: a hole in the wall, dust first, then stone */
  for(const b of ET.br){const bz=asc?EZ[ET.from]*(1-b.p):b.z,y=Y(bz),st=eBState(b,ET.t);if(y<-80||y>H+80)continue;
    c.fillStyle='#000';c.beginPath();c.moveTo(20,y-28);c.lineTo(62,y-22);c.lineTo(70,y+4);c.lineTo(58,y+26);c.lineTo(20,y+30);c.fill();
    c.strokeStyle='rgba(200,190,170,.25)';c.stroke();
    /* the band the stone falls through: hatched, so it reads without colour */
    c.save();c.globalAlpha=st===2?.55:st===1?.3:.12;c.strokeStyle='#c8b890';c.lineWidth=1;for(let x=72;x<330;x+=14){c.beginPath();c.moveTo(x,y-EBZ*S*k);c.lineTo(x+12,y+EBZ*S*k);c.stroke()}c.restore();
    if(st>=1){const r=rng(Math.floor(ET.t*12)+b.z);for(let i=0;i<(st===2?14:6);i++){const x=72+r()*250,yy=y+(r()-.5)*EBZ*2*S*k;
      if(st===2){c.fillStyle='#4a4540';c.beginPath();c.ellipse(x,yy,4+r()*6,3+r()*5,r()*3,0,TAU);c.fill()}else{c.fillStyle='rgba(180,170,150,.5)';c.fillRect(x,yy,1.5,1.5)}}}}
  /* something stands on a landing, now and then, and is gone */
  if(!asc&&Math.sin(ET.t*.7+ET.shape)>.985){c.fillStyle='rgba(0,0,0,.8)';const y=Y(EZ[(ET.to+1)%5]);c.fillRect(348,y-26,10,40)}
  /* the cable and the cage */
  line(c,[[196,0],[196,cy-58]],'#5a5650',2);line(c,[[204,0],[204,cy-58]],'#5a5650',2);
  const sway=OPT.calm?0:Math.sin(now*1.7)*(1+ET.v/80||1)*.8;c.save();c.translate(200+sway,cy);
  rect(c,-62,-58,124,116,'#0e0d0c');c.strokeStyle='#4a4842';c.lineWidth=3;c.strokeRect(-62,-58,124,116);
  for(let x=-56;x<60;x+=8)line(c,[[x,-52],[x,52]],'rgba(90,86,78,.45)',1);for(let y=-52;y<56;y+=8)line(c,[[-58,y],[58,y]],'rgba(90,86,78,.3)',1);
  rect(c,-62,-62,124,8,'#3a3834');rect(c,-62,54,124,8,'#3a3834');for(const x of[-54,-18,18,54]){circ(c,x,-58,2,'#7a7468');circ(c,x,58,2,'#7a7468')}
  heroine(c,'heroine-lamp',0,40,'down',0,false);c.restore();
  if(!asc||ET.dark<1)rglow(c,200+sway,cy,90,'255,180,100',.12*(1-ET.dark*.6)*(asc&&ET.ev>0&&ET.kind<0?.5:1));
  if(asc&&ET.heat>60){const a=(ET.heat-60)/40;rglow(c,200,cy+64,40,'255,90,30',.25*a);if(!OPT.calm)for(let i=0;i<3;i++){c.fillStyle='rgba(120,110,100,'+(.2*a).toFixed(2)+')';c.beginPath();c.arc(170+Math.random()*60,cy+70+Math.random()*20,4+Math.random()*6,0,TAU);c.fill()}}
  for(const f of ET.frag){f.x+=f.vx/60;f.y+=f.vy/60;f.vy+=6;f.l-=.02;if(f.l>0){c.fillStyle='rgba(255,200,120,'+f.l.toFixed(2)+')';c.fillRect(f.x,f.y,2,2)}}ET.frag=ET.frag.filter(f=>f.l>0);
  if(asc&&ET.dark>0){c.fillStyle='rgba(0,0,0,'+(.45*ET.dark).toFixed(2)+')';c.fillRect(0,0,400,H)}
  c.restore();
  /* the console */
  rect(c,400,0,240,H,'#141210');rr(c,410,10,220,380,6,'#2a2620');
  if(!asc){
    txt(c,'GOING TO',520,40,9,'#a89a7a',F_TYPE);txt(c,EFN[ET.to]==='the upper landing'?'L':EFN[ET.to],520,74,26,'#d8c8a0',F_OLD);
    eDial(c,520,170,58,clamp(ET.v/EVM,0,1),[[.8,1]],'SPEED',ET.hit>0);
    const k2=ET.brk?1:0;rr(c,470,270,100,40,5,k2?'#6a3a2a':'#2a2420');txt(c,ET.brk?'BRAKE ON':'BRAKE OFF',520,295,10,k2?'#f0d8c0':'#a89a7a',F_TYPE);
    const pr=clamp(Math.abs(ET.z-EZ[ET.from])/Math.max(1,Math.abs(EZ[ET.to]-EZ[ET.from])),0,1);rect(c,440,340,160,6,'#0a0908');rect(c,440,340,160*pr,6,'#b48a3e');txt(c,EFN[ET.from]==='the upper landing'?'L':EFN[ET.from],436,362,8,'#a89a7a',F_TYPE);txt(c,EFN[ET.to]==='the upper landing'?'L':EFN[ET.to],604,362,8,'#a89a7a',F_TYPE);
  }else{
    const tr=OPT.calm?0:(ET.ev>3.2&&ET.kind>0?Math.sin(now*40)*.02:0);
    eDial(c,470,80,44,clamp(ET.s/160+tr,0,1),[[132/160,1]],'SPEED',ET.s>132,[[35/160,110/160]]);
    eDial(c,580,80,44,ET.heat/100,[[.84,1]],'BRAKE HEAT',ET.heat>84);
    eDial(c,470,200,44,ET.strain/100,[[.84,1]],'CABLE STRAIN',ET.strain>84);
    /* the drive lever, in five notches */
    rr(c,556,150,48,120,4,'#0e0c0a');for(let n=0;n<5;n++){const y=258-n*26;line(c,[[562,y],[598,y]],'#4a4030',1);txt(c,''+n,614,y+3,8,'#a89a7a',F_TYPE)}
    const ly=258-ET.lev*26;rect(c,566,ly-6,28,12,'#b48a3e');txt(c,'DRIVE',580,288,8,'#a89a7a',F_TYPE);
    rr(c,430,262,100,30,5,ET.brk?'#6a3a2a':'#2a2420');txt(c,ET.brk?'BRAKE ON':'BRAKE OFF',480,282,9,ET.brk?'#f0d8c0':'#a89a7a',F_TYPE);
    const pr=ET.p;rect(c,430,320,180,6,'#0a0908');rect(c,430,320,180*pr,6,'#b48a3e');for(const q of ESEG.slice(1,3))rect(c,430+180*q-1,316,2,14,'#d8c8a0');txt(c,'CLIMB',520,346,8,'#a89a7a',F_TYPE);
    if(ET.red>0){txt(c,'DANGER',520,372,11,'#e8c0a0',F_TYPE)}
  }
}
function eDial(c,x,y,r,v,red,lab,warn,green){
  c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,Math.PI*.75,Math.PI*2.25);c.lineTo(0,0);c.closePath();c.fillStyle='#d8ceb2';c.fill();c.strokeStyle='#2a2216';c.lineWidth=2;c.stroke();
  const A=t=>Math.PI*.75+t*Math.PI*1.5;
  for(const[a,b]of red){c.save();c.beginPath();c.arc(0,0,r-2,A(a),A(b));c.arc(0,0,r-12,A(b),A(a),true);c.closePath();c.clip();c.fillStyle='rgba(150,40,30,.35)';c.fillRect(-r,-r,2*r,2*r);c.strokeStyle='#5a1a10';c.lineWidth=1.2;for(let i=-r;i<r;i+=5){c.beginPath();c.moveTo(i,-r);c.lineTo(i+r,r);c.stroke()}c.restore()}
  if(green)for(const[a,b]of green){c.beginPath();c.arc(0,0,r-6,A(a),A(b));c.strokeStyle='rgba(40,70,40,.6)';c.lineWidth=4;c.stroke()}
  for(let i=0;i<=10;i++){const a=A(i/10);line(c,[[Math.cos(a)*(r-2),Math.sin(a)*(r-2)],[Math.cos(a)*(r-(i%5?6:10)),Math.sin(a)*(r-(i%5?6:10))]],'#2a2216',1)}
  const a=A(v);line(c,[[0,0],[Math.cos(a)*(r-8),Math.sin(a)*(r-8)]],'#3a1a10',2.5);circ(c,0,0,4,'#6a5a3a');c.restore();
  txt(c,lab,x,y+r*.72+12,8,warn?'#f0c0a0':'#a89a7a',F_TYPE);
}

/* ---------- the four floors ---------- */
const EFW={wall:{k:'brick',col:'#46483f',seed:131},floor:{k:'plate',col:'#4a4f4a',seed:133}};
PAINT.e1=c=>{shell(c,EFW)};PAINT.e2=c=>{shell(c,{wall:{k:'brick',col:'#3c4644',seed:141},floor:{k:'plate',col:'#33403f',seed:143}})};
PAINT.e3=c=>{shell(c,{wall:{k:'brick',col:'#393633',seed:151},floor:{k:'plate',col:'#3a3835',seed:153}})};PAINT.e4=PAINT.m9;
setTimeout(()=>{for(const id of['e1','e2','e3','e4']){MOOD[id]=MOOD.m9;BED[id]=BED.m9}BED.e2={...BED.m9,d:1}},0);  /* both tables are made later in the bundle */
const eBoard=(x,w)=>({x,y:8,w,h:58,label:'Board the lift',act:()=>boardCage()});
const eSeal=(f,x,y,open,lab)=>({x,y,w:40,h:26,label:()=>e9S().tok[f-1]?'':lab,when:()=>!e9S().tok[f-1]&&open(),
  act:()=>{const e=e9S();if(e.tok[f-1])return;e.tok[f-1]=1;sfx.pick();updateHUD();const n=eTok();
    say('A brass inspection seal, stamped B'+f+'. '+(n<4?n+' of 4. The cage panel has a recess for it.':'That is all four. The upper landing button will answer now.'),5);saveGame()}});
/* B1: the maintenance landing. Two shutters guard the cabinet; each drops on its own beat */
const E1SH=[{x:418,y:168,w:52,h:34,per:3.4,on:1.5,ph:0},{x:148,y:254,w:52,h:34,per:3,on:1.3,ph:1.1}];
mz('e1','B1: The Maintenance Landing',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(280,80),
  {x:32,y:176,w:386,h:20,solid:true},{x:470,y:176,w:138,h:20,solid:true},
  {x:32,y:262,w:116,h:20,solid:true},{x:200,y:262,w:408,h:20,solid:true},
  {x:56,y:298,w:52,h:44,solid:true,label:()=>e9S().e1?'':'Open the inspection cabinet',when:()=>!e9S().tok[0],act:()=>{const e=e9S();if(e.e1)return;e.e1=1;noise(.4,.15,500);tone(200,.2,'square',.04);say('The cabinet door scrapes open on rusted hinges.',3)}},
  eSeal(1,112,312,()=>!!e9S().e1,'Take the B1 inspection seal')
],{haz:()=>E1SH.map(s=>({x:s.x,y:s.y,w:s.w,h:s.h,a:pulse(s.per,s.on,s.ph)})),lights:()=>[{x:320,y:60,r:120,a:.5}]});
/* B2: the flooded corridor. Four rows of steam vents; one dry stone in each */
const E2ROW=[148,192,236,280],E2STONE=[1,3,1,0],E2X=[200,260,320,380];
const e2Live=r=>pulse(5,2.2,r%2?2.5:0);
mz('e2','B2: The Flooded Service Corridor',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(280,80),
  {x:32,y:140,w:168,h:180,solid:true},{x:440,y:140,w:168,h:180,solid:true},
  {x:300,y:330,w:40,h:18,label:()=>e9S().e2?'':'Open the wall compartment',when:()=>!e9S().tok[1],act:()=>{const e=e9S();if(e.e2)return;e.e2=1;noise(.3,.12,700);say('Behind the dripping plate, a dry compartment.',3)}},
  eSeal(2,340,326,()=>!!e9S().e2,'Take the B2 inspection seal')
],{haz:()=>{const o=[];E2ROW.forEach((y,r)=>{const a=e2Live(r);E2X.forEach((x,cI)=>{if(cI!==E2STONE[r])o.push({x,y,w:60,h:44,a})})});return o},lights:()=>[{x:320,y:60,r:120,a:.45,col:'150,190,200'}]});
/* B3: the abandoned landing. Something walks here; an alcove hides you, a loose pipe draws it off */
const E3={x:300,y:270,st:'walk',wp:0,t:0,lure:0,seen:0,a:0};
const E3WP=[[150,300],[300,300],[300,210],[150,220]],E3ALC={x:34,y:196,w:44,h:58};
mz('e3','B3: The Abandoned Landing',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(280,80),
  {x:200,y:150,w:60,h:34,solid:true},{x:420,y:240,w:70,h:40,solid:true},
  {x:36,y:200,w:40,h:50,label:'Stand in the alcove',act:()=>say('You press yourself into the alcove. Out here in the open, it would see you. In here, it cannot.',4)},
  {x:520,y:66,w:50,h:24,label:'Rattle the loose pipe',act:()=>{E3.lure=14;E3.st='lure';noise(1,.2,600);for(let i=0;i<5;i++)setTimeout(()=>tone(180+i*20,.12,'square',.05),i*150);say('The pipe clangs and clangs. Something turns toward the sound.',4)}},
  {x:76,y:322,w:48,h:24,label:()=>{const n=e9S().e3|0;return n<4?'Unscrew the inspection cover ('+n+' of 4)':''},when:()=>!e9S().tok[2]&&(e9S().e3|0)<4,
    act:()=>{const e=e9S();e.e3=(e.e3|0)+1;noise(.25,.1,1400);tone(600+e.e3*80,.06,'square',.04);say(e.e3<4?'A screw squeals loose. '+e.e3+' of 4.':'The last screw drops. The cover swings aside.',3);saveGame()}},
  eSeal(3,76,318,()=>(e9S().e3|0)>=4,'Take the B3 inspection seal')
],{lights:()=>[{x:320,y:60,r:100,a:.35}]});
function e3Hidden(){return player.x>E3ALC.x&&player.x<E3ALC.x+E3ALC.w&&player.y>E3ALC.y&&player.y<E3ALC.y+E3ALC.h+10||player.y<112&&Math.abs(player.x-320)<44}
function e3Update(dt){
  if(e9S().tok[2]&&E3.st!=='lure'){E3.a=Math.max(0,E3.a-dt);return}
  const dx=player.x-E3.x,dy=player.y-6-E3.y,d=Math.hypot(dx,dy),hid=e3Hidden();
  if(E3.lure>0){E3.lure-=dt;const g=[545,100];const gx=g[0]-E3.x,gy=g[1]-E3.y,gd=Math.hypot(gx,gy);if(gd>4){E3.x+=gx/gd*48*dt;E3.y+=gy/gd*48*dt}if(E3.lure<=0)E3.st='walk'}
  else if(E3.st==='chase'){if(hid||d>190){E3.st='walk';E3.t=0}else{E3.x+=dx/d*84*dt;E3.y+=dy/d*84*dt}}
  else{const w=E3WP[E3.wp],wx=w[0]-E3.x,wy=w[1]-E3.y,wd=Math.hypot(wx,wy);if(wd<4)E3.wp=(E3.wp+1)%E3WP.length;else{E3.x+=wx/wd*40*dt;E3.y+=wy/wd*40*dt}
    if(!hid&&d<120){E3.st='chase';noise(.6,.1,260);tone(70,.8,'sine',.08,-10)}}
  E3.a=E3.st==='chase'?Math.min(1,E3.a+dt*2):.35+.3*Math.sin(time*1.3);
  if(!hid&&d<16&&invuln<=0){E3.x=300;E3.y=270;E3.st='walk';E3.lure=0;hurt();say('Cold hands, and then the lift is in front of you again.',4)}
}
/* B4: the false landing. Everything is as it was upstairs, except one thing */
mz('e4','B4: The Upper Landing?',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(356,88),
  {x:292,y:64,w:56,h:20,label:'Open the door',act:()=>say('It opens onto brick. Someone has walled it up from the other side.',4)},
  {x:586,y:170,w:22,h:60,label:'Open the door',act:()=>say('The handle turns all the way round, and nothing happens. It is not a door. It is a picture of one.',5)},
  {x:446,y:20,w:30,h:44,label:'Look at the cabinet',act:()=>say('The fuse cabinet. Exactly as it was upstairs.',3)},
  {x:120,y:150,w:60,h:60,label:'Look at the fallen stone',act:()=>say('Rubble from the roof, in a line. Exactly as it was upstairs.',3)},
  {x:160,y:20,w:40,h:40,label:()=>e9S().e4?'':'Look at the service hatch',when:()=>!e9S().tok[3],act:()=>{const e=e9S();if(e.e4)return;
    e.e4=1;noise(.4,.12,900);say('There was no hatch here upstairs, only brick. Its screws are bright and new. It lifts away in your hands.',6);saveGame()}},
  eSeal(4,160,40,()=>!!e9S().e4,'Take the B4 inspection seal')
],{lights:()=>[{x:320,y:190,r:150,a:.4}]});
function eUpdate(dt){if(roomId==='e3')e3Update(dt)}
HUDX.push(()=>{if(chapter!==8||T.p9||!(/^e[1-4]$/.test(roomId)||roomId==='m9'&&e9S().rep))return '';const e=e9S();
  return '<span class="chip key" title="Inspection seals for the lift">Seals '+e.tok.map((t,i)=>t?'B'+(i+1):'·').join(' ')+' ('+eTok()+'/4)</span>'});
/* what moves on the floors: shutters, steam, the thing on B3. Drawn over the room, in both renderers */
const EFX={s1:[0,0],s2:[0,0,0,0]};
function eFx(c,fb){
  if(roomId==='e1')E1SH.forEach((s,i)=>{const a=pulse(s.per,s.on,s.ph);
    if(a===2&&EFX.s1[i]!==2){noise(.25,.3,200);tone(60,.25,'sine',.2,-15)}else if(a===1&&EFX.s1[i]===0)noise(.6,.06,1800);EFX.s1[i]=a;
    const sh=OPT.calm?0:a===1?Math.sin(time*50)*1.2:0;rect(c,s.x-4,s.y,4,s.h,'#2a2a28');rect(c,s.x+s.w,s.y,4,s.h,'#2a2a28');
    if(a===2){rect(c,s.x,s.y,s.w,s.h,'#2c2e2e');rect(c,s.x,s.y+s.h-5,s.w,5,'#151616');for(let k=0;k<4;k++)circ(c,s.x+7+k*13,s.y+6,1.6,'#6a6a64');rect(c,s.x,s.y+s.h,s.w,6,'rgba(0,0,0,.5)')}
    else{const d=a===1?.45:.12;rect(c,s.x+sh,s.y,s.w,s.h*d,'#2c2e2e');rect(c,s.x+sh,s.y+s.h*d-3,s.w,3,'#151616');c.fillStyle='rgba(0,0,0,'+(a===1?.45:.2)+')';c.fillRect(s.x,s.y+s.h*d,s.w,s.h*(1-d));
      if(a===1)for(let k=0;k<12;k++){const p=(time*1.4+k*.13)%1;circ(c,s.x+4+(k*11%(s.w-8)),s.y+s.h*d+p*s.h*(1-d),.8,'rgba(190,180,160,'+(1-p).toFixed(2)+')')}}});
  if(roomId==='e2'){E2ROW.forEach((y,r)=>{const a=e2Live(r);if(a===2&&EFX.s2[r]!==2)noise(1.6,.08,2600);EFX.s2[r]=a;
    E2X.forEach((x,ci)=>{if(ci===E2STONE[r]){if(!fb)return;rr(c,x+6,y+5,48,34,6,'rgba(120,116,104,.55)');line(c,[[x+10,y+9],[x+50,y+9]],'rgba(200,190,170,.25)',1);return}
      if(fb)for(let k=0;k<4;k++)rect(c,x+10,y+9+k*8,40,3,'rgba(8,10,10,.8)');
      hzSteam(c,{x:x+4,y:y+4,w:52,h:36},a,false);})})}
  if(roomId==='e3'&&E3.a>0){c.save();c.globalAlpha=E3.a*.9;const x=E3.x,y=E3.y;
    const g=c.createRadialGradient(x,y,2,x,y,24);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-26,y-40,52,60);
    poly(c,[[x-7,y+12],[x-9,y-14],[x-4,y-26],[x+4,y-26],[x+9,y-14],[x+7,y+12]],'rgba(2,2,3,.92)');circ(c,x,y-30,6,'rgba(2,2,3,.92)');
    if(E3.st==='chase'||Math.sin(time*2.3)>.6){circ(c,x-2.2,y-31,1,'rgba(220,226,230,.8)');circ(c,x+2.2,y-31,1,'rgba(220,226,230,.8)')}c.restore()}
}
for(const id of['e1','e2','e3']){const o=ROOMS[id].objs.find(q=>q.w===0&&q.h===0&&!q.label);if(o)o.draw=c=>eFx(c,1);else ROOMS[id].objs.unshift({x:0,y:0,w:0,h:0,draw:c=>eFx(c,1)});
  const m=PMORE[id]=PMORE[id]||{},f=m.over;m.over=c=>{if(f)f(c);eFx(c)}}
{const p=PSTATE.m9||{};PSTATE.m9={...p,gone:()=>e9S().at!==0,cw1:()=>!!T.cw||e9S().rep,fuse1:()=>!!T.fuse||e9S().rep}}
function hint9(){const e=e9S(),n=eTok();T.h9=(T.h9|0)+1;
  if(roomId==='m9'){if(!e.rep)return !T.cw||!T.fuse?'The lift needs a counterweight and a fuse. Both lie on this landing; time your steps between the falling stone.':'You have both. Repair the lift.';
    if(e.at!==0)return 'The cage is still down the shaft. Pull the call chain at the lift.';
    if(e.asc)return T.p9?'The lift is finished. The key is yours.':'The cabinet beside the lift has opened. Take the winding key.';
    return n?'Step into the cage and choose a floor you have not finished. '+n+' of 4 seals.':'Step into the cage and choose a floor. Nothing says what waits on each. In the shaft, hold the brake to wait out the falling stone.'}
  if(roomId==='e1')return e.tok[0]?'B1 is done. Back to the cage.':T.h9<2?'The cabinet is past two shutters. Watch each one: dust, a rattle, then it drops.':'Wait by each shutter until it has just lifted, then go through. They keep different beats.';
  if(roomId==='e2')return e.tok[1]?'B2 is done. Back to the cage.':T.h9<2?'Each row of grates breathes steam in turn. One plate in each row stays dry.':'Stand on the dry plate in each row and step on as the next row goes quiet. The compartment is beyond the last row.';
  if(roomId==='e3')return e.tok[2]?'B3 is done. Back to the cage.':T.h9<2?'Something walks near the inspection cover. It cannot see you in the alcove, or by the lift.':'Rattle the loose pipe to draw it away, then unscrew the cover while it is busy.';
  if(roomId==='e4')return e.tok[3]?'B4 is done. Back to the cage.':T.h9<2?'Compare this landing with the real one upstairs.':'Something on the back wall was never there upstairs.';
  return null}
/* the paintings: what is open, what is taken */
PSTATE.m9={...PSTATE.m9,gate:()=>{const e=e9S();return e.rep&&e.at===0},kopen:()=>e9S().asc&&!T.p9,kempty:()=>!!T.p9};
PSTATE.e1={copen:()=>!!e9S().e1&&!e9S().tok[0],cempty:()=>!!e9S().tok[0]};
PSTATE.e2={hopen:()=>!!e9S().e2&&!e9S().tok[1],hempty:()=>!!e9S().tok[1]};
PSTATE.e3={copen:()=>(e9S().e3|0)>=4&&!e9S().tok[2],cempty:()=>!!e9S().tok[2]};
PSTATE.e4={hopen:()=>!!e9S().e4&&!e9S().tok[3],hempty:()=>!!e9S().tok[3]};
['e1','e2','e3'].forEach((id,i)=>{const m=PMORE[id]=PMORE[id]||{},b=m.back;m.back=(c,k)=>{if(b)b(c,k);letters(c,k,'B'+(i+1),320,10,7,'#2a1c10',F_OLD,.5)}});
{const m=PMORE.e3,o=m.over;m.over=c=>{o(c);const n=e9S().e3|0;if(n<4)[[81,327],[119,327],[81,341],[119,341]].slice(n).forEach(([x,y])=>{circ(c,x,y,2.2,'#8a8478');circ(c,x-.5,y-.5,.9,'#d8d0c0')})}}
/* without the paintings, the bulkheads and crates still need to be seen */
for(const id of['e1','e2','e3'])for(const o of ROOMS[id].objs)if(o.solid&&!o.draw)o.draw=(c,q)=>{rect(c,q.x,q.y,q.w,q.h,id==='e2'?'#0a1212':'#2a2926');rect(c,q.x,q.y,q.w,3,'#3e3c38')};
/* a room's overlay may be replaced by a later puzzle; its floor hazards must still be drawn, every frame they can hurt */
for(const id in HAZ)if(id!=='m1'&&!/^e[1-4]$/.test(id))hzWrap(id);
/* the sound of a timed hazard, so it can be heard as well as seen (never instead of seen): steam hisses in the
   boiler room and the greenhouse, stone rumbles in the shaft. Louder the nearer you stand; a burst as each one wakes. */
const HZS={t:0,last:{}};
function hzSound(dt){
  const kind={m2:'steam',m6:'steam',m9:'stone'}[roomId],hz=HAZ[roomId];if(!kind||!hz||mode!=='play')return;
  HZS.t-=dt;let d=1e9,wake=0;const last=HZS.last[roomId]||(HZS.last[roomId]=[]);
  hz().forEach((h,n)=>{if(h.a===2){const dx=Math.max(h.x-player.x,0,player.x-h.x-h.w),dy=Math.max(h.y-player.y,0,player.y-h.y-h.h);d=Math.min(d,Math.hypot(dx,dy));if(last[n]!=null&&last[n]!==2)wake=Math.max(wake,1-Math.min(1,Math.hypot(dx,dy)/260))}last[n]=h.a});
  if(wake>0)kind==='steam'?noise(.35,.16*wake+.02,2400):noise(.5,.14*wake+.02,420);
  if(d<200&&HZS.t<=0){const v=1-d/200;HZS.t=.16;kind==='steam'?noise(.2,.05*v,1500):noise(.18,.03*v,300)}
}
