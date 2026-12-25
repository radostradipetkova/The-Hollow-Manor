/* ===== Make It Harder: the maze rooms, reworked. Loaded after the painted-room tables, so it can replace their entries ===== */

/* ---------- The Weeping Statues (m7): lure each statue into an empty niche ---------- */
/* four empty niches along the back wall; the two outer ones are already taken */
const NICHE=[134,214,426,506],NICHE_Y=44,NICHE_MOUTH=104;
/* statue k: T.sn[k] is the niche it stands in (-1 while it hunts); T.sc[k] is the niche it is lunging for */
const stSn=()=>T.sn=Array.isArray(T.sn)&&T.sn.length===4?T.sn:[-1,-1,-1,-1];
const stAt=k=>{const n=stSn()[k];return n>=0?[NICHE[n],NICHE_Y]:(T.st||STI)[k]};
const stFree=n=>!stSn().includes(n)&&!(T.sc||[]).some(c=>c&&c.n===n);
const STDUST=[];let STHOLD=0;
function stCapture(k,n){
  stSn()[k]=n;T.sc[k]=null;(T.st=T.st||STI.map(a=>a.slice()))[k]=[NICHE[n],NICHE_Y];
  noise(.6,.28,240);tone(52,.8,'sine',.3,-14);setTimeout(()=>{noise(.18,.3,500);tone(80,.25,'square',.06,-30)},420);shake=OPT.calm?0:.25;
  if(!OPT.calm)for(let i=0;i<24;i++)STDUST.push({x:NICHE[n]+(Math.random()-.5)*40,y:NICHE_Y+20+Math.random()*10,vx:(Math.random()-.5)*30,vy:-Math.random()*16,l:.8+Math.random()*.7});
  STHOLD=1.2;const left=stSn().filter(v=>v<0).length;
  if(!left){T.stbox=1;afterPlay(()=>{if(roomId!=='m7'||T.cranked)return;noise(.35,.3,1800);tone(140,.4,'square',.06,-80);setTimeout(()=>{sfx.door()},300);say('The last statue settles into stone. Behind you, something cracks: the iron box by the far wall springs open.',7)},900)}
  else say('The statue slides past where you stood and grinds into the empty niche. It does not move again. '+left+' still walk'+(left>1?'':'s')+'.',6);
}
function statueUpdate(dt){
  for(const d of STDUST){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=40*dt;d.l-=dt}for(let i=STDUST.length-1;i>=0;i--)if(STDUST[i].l<=0)STDUST.splice(i,1);
  if(T.cranked||T.stbox)return;STHOLD=Math.max(0,STHOLD-dt);
  const st=T.st=T.st||STI.map(a=>a.slice()),sn=stSn(),sc=T.sc=Array.isArray(T.sc)&&T.sc.length===4?T.sc:[null,null,null,null];
  const fv={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.dir]||[0,1];
  /* the niche whose mouth you are standing in, if it is still empty */
  const mouth=NICHE.findIndex((x,n)=>Math.abs(player.x-x)<20&&player.y<NICHE_MOUTH&&stFree(n));
  for(let k=0;k<4;k++){
    if(sn[k]>=0)continue;const q=st[k];
    if(sc[k]){
      /* committed: it lunges for the spot you were in, and does not stop for your gaze */
      const c=sc[k],tx=NICHE[c.n],ty=NICHE_Y,dx=tx-q[0],dy=ty-q[1],d=Math.hypot(dx,dy);c.t+=dt;
      const v=Math.min(d,(30+c.t*70)*dt);if(d>0){q[0]+=dx/d*v;q[1]+=dy/d*v}
      if(c.t>.65&&Math.hypot(player.x-q[0],player.y-14-q[1])<22&&invuln<=0){hurt();return}
      if(d<2)stCapture(k,c.n);
      continue;
    }
    const dx=player.x-q[0],dy=player.y-14-q[1],d=Math.hypot(dx,dy)||1,looked=d<320&&-(fv[0]*dx+fv[1]*dy)/d>.55;/* dx,dy point from the statue to you: you face it when your gaze points the other way (the old check had this backwards) */
    /* while one of them lunges, the others stop, as if to watch */
    if(!looked&&STHOLD<=0){q[0]+=dx/d*42*dt;q[1]+=dy/d*42*dt}
    /* close, coming up from below, lined up with the niche you are guarding: it commits */
    if(mouth>=0&&d<58&&q[1]>player.y-14+8&&Math.abs(q[0]-NICHE[mouth])<34&&stFree(mouth)){
      sc[k]={n:mouth,t:0};STHOLD=1.6;noise(.5,.22,300);tone(66,.6,'sawtooth',.08,40);
      if(!(T.stl>1)){T.stl=(T.stl||0)+1;say('Its stone feet scrape. It has stopped stalking you: it is coming straight on. Get out of its way.',4)}
      continue;
    }
    if(d<24&&invuln<=0&&STHOLD<=0){hurt();return}
  }
}
{const R=ROOMS.m7;
 /* the old statue blockers follow the hunters and the ones you have set back */
 R.objs.filter(o=>o.w===28&&o.h===44).forEach((o,k)=>{Object.defineProperty(o,'x',{get:()=>stAt(k)[0]-14});Object.defineProperty(o,'y',{get:()=>stAt(k)[1]-22})});
 const ck=R.objs.find(o=>o.label==='Take the crank');
 ck.when=()=>!!T.stbox&&!T.cranked;ck.x=548;ck.y=286;ck.w=44;ck.h=34;
 ck.act=()=>{T.cranked=1;T.st=null;T.sc=null;sfx.pick();givePart(6);say('You lift the crank out of the box. The four statues stay where you put them.',5)};
 R.objs.push({x:548,y:286,w:44,h:34,label:'Open the iron box',when:()=>!T.stbox&&!T.cranked,
   act:()=>say((stSn().filter(v=>v<0).length===4?'An iron box, locked, its lid pinned shut by a stone catch. Through a crack you can see a wooden crank.':'The stone catch has loosened a little. It is still locked.')+' Four empty niches stand along the north wall.',6)});
}
/* a glint on the opened box until the crank is taken */
{const L=ROOMS.m7.lights;ROOMS.m7.lights=()=>[...L(),...(T.stbox&&!T.cranked?[{x:570,y:300,r:70,a:.5+Math.sin(time*3)*.12,col:'220,190,140'}]:[])]}
PSTATE.m7={crank:()=>false,box0:()=>!T.stbox&&!T.cranked,box1:()=>!!T.stbox&&!T.cranked,box2:()=>!!T.cranked};
PMORE.m7={figs:()=>{
  const out=[];
  for(let k=0;k<4;k++){const n=stSn()[k];
    if(n>=0){const x=NICHE[n];out.push([NICHE_Y+22,x,(c,k2)=>{c.save();c.translate(x,NICHE_Y+22);c.scale(.82,.82);piece(c,k2,'st0',-144,-8-183);c.restore()}]);continue}
    if(T.cranked)continue;
    const q=(T.st||STI)[k],lunge=!!(T.sc||[])[k];
    out.push([q[1]+22,q[0],(c,k2)=>{const near=lunge||Math.hypot(player.x-q[0],player.y-14-q[1])<74;if(!k2)herShade(c,q[0],q[1]+20);piece(c,k2,near?'st1':'st0',q[0]-144,q[1]+14-183)}])}
  if(STDUST.length)out.push([90,320,c=>{for(const d of STDUST){c.fillStyle='rgba(170,160,150,'+Math.min(.55,d.l*.6).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}}]);
  return out}};

/* ---------- The Hall of Footsteps (m10): five of them, each with a mind of its own ---------- */
/* spawn points: none beside the two lockers (44,250 and 560,110) or in a doorway */
const G5PTS=[[600,330],[460,340],[320,340],[180,340],[460,84],[200,84],[300,210],[460,220],[150,200]];
const G5WANDER=[[120,120],[500,300],[320,320],[480,150],[200,250],[400,100],[100,330],[560,220]];
let G5last=0,G5=[],G5at='',G5grace=0,G5hid=0,G5lured=null,G5beat=0;
function g5Spawn(){
  /* never on her, never inside a locker: the five points farthest from her, spread apart */
  const pts=G5PTS.filter(p=>Math.hypot(p[0]-player.x,p[1]-player.y)>170),pick=[];
  while(pick.length<5&&pts.length){let bi=0,bd=-1;pts.forEach((p,i)=>{const d=Math.min(Math.hypot(p[0]-player.x,p[1]-player.y)*.6,...pick.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));if(d>bd){bd=d;bi=i}});pick.push(pts.splice(bi,1)[0])}
  while(pick.length<5)pick.push(G5PTS[pick.length]);
  G5=pick.map((p,i)=>({x:p[0],y:p[1],a:0,ph:i*1.37,spd:[58,52,63,55,49][i],on:true,tr:[],delay:i*.3,w:i}));
  G5grace=1.2;G5lured=null;
}
function g5Update(dt){
  if(G5at!=='m10'){G5at='m10';g5Spawn()}
  const now=performance.now();if(now-G5last>250)G5grace=Math.max(G5grace,1);G5last=now; /* back from a note, the journal or the menu: a moment to get your bearings */
  G5grace=Math.max(0,G5grace-dt);
  if(G5hid&&!T.hide)G5grace=Math.max(G5grace,1.1); /* stepping out of a locker is never an instant hit */
  G5hid=T.hide?1:0;
  if(T.lure>0&&!G5lured){const lx=T.lx,ly=T.ly;G5lured=G5.map((g,i)=>[Math.hypot(g.x-lx,g.y-ly),i]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(q=>q[1])}
  if(!(T.lure>0))G5lured=null;
  let nearest=1e9;
  G5.forEach((g,i)=>{
    if(g.delay>0){g.delay-=dt;return}
    g.a=Math.min(1,g.a+dt*.9);
    let tx,ty,sp=g.spd;
    if(G5lured&&G5lured.includes(i)){tx=T.lx;ty=T.ly}
    else if(T.hide){ /* they lose her, and drift apart to search */
      if(!g.wt||Math.hypot(g.x-g.wt[0],g.y-g.wt[1])<16||Math.random()<dt*.15){const c=G5WANDER.filter(p=>Math.hypot(p[0]-player.x,p[1]-player.y)>110);g.wt=c[(i*3+Math.floor(time/3))%c.length]}
      tx=g.wt[0];ty=g.wt[1];sp*=.6;
    }else{
      g.wt=null;const d0=Math.hypot(player.x-g.x,player.y-14-g.y),fl=d0>110?44:0,an=i*1.2566+Math.sin(time*.3)*.4;
      tx=player.x+Math.cos(an)*fl;ty=player.y-14+Math.sin(an)*fl; /* from different sides, not in a single file */
    }
    const gx=tx-g.x,gy=ty-g.y,d=Math.hypot(gx,gy)||1,wob=Math.sin(time*2.3+g.ph)*.55,ux=gx/d,uy=gy/d,step=Math.min(d,sp*dt);
    g.x+=(ux-uy*wob)*step;g.y+=(uy+ux*wob)*step;
    for(const h of G5)if(h!==g){const ex=g.x-h.x,ey=g.y-h.y,e=Math.hypot(ex,ey)||1;if(e<36){g.x+=ex/e*(36-e)*.5;g.y+=ey/e*(36-e)*.5}}
    g.x=clamp(g.x,40,600);g.y=clamp(g.y,70,336);
    const dp=Math.hypot(player.x-g.x,player.y-14-g.y);nearest=Math.min(nearest,dp);
  });
  if(nearest<240){G5beat-=dt;if(G5beat<=0){sfx.beat();G5beat=.35+(nearest/240)*.8}}
  if(nearest<130&&Math.random()<dt*3)lightsOut=Math.max(lightsOut,.06);
  /* one touch costs one heart, and only one: caught() takes her out of the room */
  if(!T.hide&&G5grace<=0&&invuln<=0)for(const g of G5)if(g.a>.7&&Math.hypot(player.x-g.x,player.y-14-g.y)<20){G5at='';G5=[];caught();return}
}
const g5As=(g,fn)=>{const g0=ghost,tr=GTR.slice();ghost=g;GTR.length=0;GTR.push(...g.tr);fn();g.tr=GTR.slice();GTR.length=0;GTR.push(...tr);ghost=g0};
PMORE.m10={figs:()=>G5.filter(g=>g.a>0).map(g=>[g.y+26,g.x,c=>g5As(g,()=>drawGhost(c)),'rgba(5,6,9,.5)']),
  over:()=>G5.forEach(g=>{if(g.a>.25)g5As(g,drawGhostEyes)})};
/* the old drawings, if the painting fails to load */
ROOMS.m10.objs.unshift({x:0,y:0,w:0,h:0,draw:c=>{G5.forEach(g=>{if(g.a>0)g5As(g,()=>drawGhost(c))})}});
MZP[9][2]='A hall where five of them walk. The sheet is at its far end. Hide in a locker and they lose you; the bucket draws some of them away.';

/* ---------- The Wilted Garden (m6): five flowers, a gardener's riddle, a can that holds three ---------- */
/* name, x, the measures it needs (never shown to the player), soil height in px, soil half-width */
const GDN=[['purple',100,3,18],['white',172,1,17],['blue',412,5,12],['red',488,2,25],['yellow',564,4,18]];
const GNOTE='Notes kept by the gardener, in a careful slanting hand.\n\n'+
  'The white one is the easiest: exactly one measure of water, never more.\n\n'+
  'The red one drinks twice what the white one does.\n\n'+
  'Give the yellow one a measure less than the blue.\n\n'+
  'The blue one takes two measures more than the purple.\n\n'+
  'No two of them take the same, and all five together drink exactly fifteen measures. Whole measures only. Drown one and it must start again from dry soil.';
const GDROWN=[0,0,0,0,0],GBLOOM=[0,0,0,0,0];let GPOUR=null,GPUMP=0,GOPEN=0,GCAN=0;
const gw=()=>T.gw=Array.isArray(T.gw)&&T.gw.length===5?T.gw:[0,0,0,0,0];
const gDone=()=>!!(T.gdone||T.p6);
/* what each pot looks like: 0 wilted (the painting), 1 and 2 recovering, 3 in flower, 4 drowned */
function gStage(k){
  if(gDone())return 3;if(GDROWN[k]&&time-GDROWN[k]<1.6)return 4;
  const w=gw()[k];return w===GDN[k][2]?3:w>=2?2:w;
}
function gPour(k){
  const [name,,need]=GDN[k];
  if(gDone()){say('The garden is in flower. Leave it be.',3);return}
  if(GPOUR&&time-GPOUR.t<.6)return; /* one measure per pour, however fast the key repeats */
  if(GDROWN[k]&&time-GDROWN[k]<1.6)return;
  if(!(T.can>0)){say('The can is empty. Fill it at the pump.',3);return}
  T.can--;GCAN=time;const w=gw();w[k]++;GPOUR={k,t:time,from:gStage(k)};
  player.dir=player.y>160?'up':player.x<GDN[k][1]?'right':'left';
  noise(.35,.06,1900);setTimeout(()=>noise(.14,.08,700),260);
  if(w[k]>need){
    w[k]=0;GDROWN[k]=time;setTimeout(()=>{noise(.5,.12,300);tone(90,.4,'sawtooth',.05,-30)},300);
    say('Too much. Water stands at the rim, the soil goes black and the '+name+' flower drowns. It will have to start again from dry soil.',6);
  }else if(w[k]===need){
    GBLOOM[k]=time;setTimeout(()=>{noise(.3,.05,3200);tone(784,.9,'sine',.05);setTimeout(()=>tone(1175,.8,'sine',.035),180)},350);
    if(w.every((v,i)=>v===GDN[i][2])){T.gdone=1;GOPEN=time;gReveal()}
    else say('The '+name+' flower lifts its head and opens. '+w[k]+' measure'+(w[k]>1?'s':'')+' so far.',4);
  }else say('You water the '+name+' flower. It stirs, a little. '+w[k]+' measure'+(w[k]>1?'s':'')+' so far. The can has '+T.can+' left.',4);
}
function gReveal(){
  say('All five are in flower. Under your feet something shifts: the roots around the stone chest begin to draw back into the floor.',7);
  setTimeout(()=>{noise(1.2,.18,120);if(!OPT.calm)shake=.35},700);
  setTimeout(()=>{noise(.6,.12,500);tone(140,.6,'sawtooth',.04,-60)},1500);
  setTimeout(()=>{noise(.3,.25,1500);sfx.door()},2300);
}
{const R=ROOMS.m6;
 R.objs.find(o=>o.label==='Read the chart').act=()=>showNote('The gardener’s notes',GNOTE);
 const pump=R.objs.find(o=>o.label==='Fill the watering can');
 pump.act=()=>{if(T.can>=3){say('The can is already full. Three measures.',2);return}
   T.can=3;GPUMP=time;GCAN=time;tone(1300,.12,'triangle',.035,400);setTimeout(()=>tone(1100,.1,'triangle',.03,-300),160);noise(.55,.07,2300);say('The handle squeals. Water drums into the can: three measures.',3)};
 R.objs=R.objs.filter(o=>o.label!=='Water the plant');
 GDN.forEach(([name,x],k)=>R.objs.push({x:x-22,y:122,w:44,h:30,solid:true,
   label:()=>gDone()?'Look at the '+name+' flower':'Water the '+name+' flower'+(gw()[k]?' ('+gw()[k]+' poured)':''),
   act:()=>gDone()?say('The '+name+' flower is in full bloom.',2):gPour(k),
   draw:(c,o)=>{const s=gStage(k),cx=x,col={purple:'#5d4677',white:'#c9c4b4',blue:'#4b6488',red:'#7a2a2a',yellow:'#b89a3a'}[name];
     rect(c,cx-12,128,24,20,'#5a3020');rect(c,cx-13,126,26,4,'#6b3d28');
     for(let i=-2;i<=2;i++)line(c,[[cx+i*2,126],[cx+i*5,s>=2?104:s===1?112:120]],s>=1&&s<4?'#3d4a26':'#3b3020',1.2);
     if(s===3)for(let i=-1;i<=1;i++)circ(c,cx+i*8,102,4,col)}}));
 R.objs.push({x:214,y:70,w:54,h:36,solid:true,
   label:()=>T.p6?'Look in the stone chest':gDone()?'Take what lies in the chest':'Examine the root-bound chest',
   act:()=>{
     if(T.p6){say('The chest is empty now.',2);return}
     if(gDone()){if(GOPEN&&time-GOPEN<2.4)return;T.p6=1;sfx.pick();givePart(5);return}
     say('An old stone potting chest. Its lid is held shut by roots as thick as wrists, and the roots run under the floor toward the five pots.',6)}});
 /* old three-plant saves: drop the three counts; a finished garden stays finished */
}
function gardenUpdate(){
  if(T.pw){delete T.pw}
  if(T.can>3)T.can=3;
}
/* a soft light over each pot and the notes, so the flowers can be told apart in the dark */
{const L=ROOMS.m6.lights;ROOMS.m6.lights=()=>[...L(),...GDN.map(([,x])=>({x,y:118,r:52,a:.32})),{x:240,y:40,r:46,a:.3}]}
PSTATE.m6={cmp1:()=>!T.p6&&!!T.gdone&&GOPEN>0&&time-GOPEN>.8&&time-GOPEN<1.9,cmp2:()=>!T.p6&&!!T.gdone&&!(GOPEN>0&&time-GOPEN<1.9),cmp3:()=>!!T.p6};
/* Growth frames include the floor. Paint them behind her, then let only the
   plant silhouettes hide her when she walks behind a pot. */
GDN.forEach(([name],k)=>{
  for(let stage=1;stage<=4;stage++)PSTATE.m6[name+stage]=mask=>mask&&gStage(k)===stage;
});
PMORE.m6={
  back(c,K){
    GDN.forEach(([name,x,need,sy,sw],k)=>{
      const s=gStage(k),wet=gw()[k],elapsed=time-GDROWN[k];
      c.save();
      if(!s&&GDROWN[k]&&elapsed<2.1){
        c.globalAlpha=clamp(1-(elapsed-1.6)/.5,0,1);piece(c,K,name+'4');
      }else if(s){
        if(s===3&&GBLOOM[k]&&time-GBLOOM[k]<.9){
          const from=GPOUR&&GPOUR.k===k?GPOUR.from:2;
          if(from>0)piece(c,K,name+from);
          c.globalAlpha=(time-GBLOOM[k])/.9;
        }
        piece(c,K,name+s);
        if(wet&&s<3){c.globalAlpha=Math.min(.35,.12+wet*.06);oval(c,x,140-sy,sw,sw*.45,'#050302')}
      }
      c.restore();
      letters(c,K,name.toUpperCase(),x,168.4,7,'#1c1206',F_OLD,.7);
    });
    c.save();c.globalAlpha=K?.55:.25;for(let i=0;i<7;i++){const y=17+i*5.5,w=i===0?40:56-(i*7)%17;line(c,[[214,y],[214+w,y+.4]],'#3a2a18',.6)}c.restore()},
  figs:()=>T.can>0?[[337,96,(c,k)=>piece(c,k,'can')]]:[],
  over(c){
    /* water from the can into the pot */
    if(GPOUR&&time-GPOUR.t<.6){const t=(time-GPOUR.t)/.6,[,x,,sy]=GDN[GPOUR.k],hx=player.x+(player.x<x?8:-8),hy=player.y-30,tx=x,ty=140-sy-4,a=Math.sin(Math.min(1,t*1.4)*Math.PI);
      c.save();c.strokeStyle='rgba(170,190,200,'+(.55*a)+')';c.lineWidth=1.6;c.beginPath();c.moveTo(hx,hy);c.quadraticCurveTo((hx+tx)/2,Math.min(hy,ty)-14,tx,ty);c.stroke();
      if(!OPT.calm)for(let i=0;i<6;i++){const q=(t*3+i/6)%1,px=hx+(tx-hx)*q,py=hy+(ty-hy)*q-Math.sin(q*Math.PI)*14;circ(c,px,py,.8,'rgba(200,215,225,'+(.7*a)+')')}
      if(t>.35){const r=(t-.35)*20;c.strokeStyle='rgba(180,200,210,'+(.5*(1-t))+')';c.beginPath();c.ellipse(tx,ty+2,r,r*.4,0,0,TAU);c.stroke()}c.restore()}
    /* the pump pouring into the can */
    if(GPUMP&&time-GPUMP<.7){const t=(time-GPUMP)/.7;c.save();c.strokeStyle='rgba(170,190,200,'+(.6*(1-t))+')';c.lineWidth=2;c.beginPath();c.moveTo(105,296);c.lineTo(105,318);c.stroke();
      if(!OPT.calm)for(let i=0;i<4;i++)circ(c,105+(Math.random()-.5)*8,318-Math.random()*4,.8,'rgba(200,215,225,.6)');c.restore()}
    /* three etched marks on the can, near her while it matters */
    const nearG=near&&(/flower|watering can/.test(typeof near.label==='function'?near.label():near.label||''));
    if(!gDone()&&(nearG||time-GCAN<2.5)){const x0=player.x-9,y0=player.y+9;c.save();for(let i=0;i<3;i++){const x=x0+i*9,full=i<(T.can||0);
      c.beginPath();c.moveTo(x,y0-4);c.bezierCurveTo(x+3,y0,x+2.5,y0+2.5,x,y0+2.5);c.bezierCurveTo(x-2.5,y0+2.5,x-3,y0,x,y0-4);
      c.fillStyle=full?'rgba(150,180,200,.85)':'rgba(20,24,28,.5)';c.fill();c.strokeStyle='rgba(210,220,230,.6)';c.lineWidth=.6;c.stroke()}c.restore()}
  }};
MZP[5][2]='A greenhouse of five dying flowers. The gardener’s notes on the wall say how much each one drinks, if you can work it out. The can holds three measures.';
