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
  if(!left){T.stbox=1;setTimeout(()=>{noise(.35,.3,1800);tone(140,.4,'square',.06,-80);setTimeout(()=>{sfx.door()},300);say('The last statue settles into stone. Behind you, something cracks: the iron box by the far wall springs open.',7)},900)}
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
