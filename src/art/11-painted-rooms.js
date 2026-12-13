/* ================= ART: PAINTED ROOMS =================
   Every room is a pair of pre-rendered paintings (made by art-source/, see docs/VISUAL-STYLE-GUIDE.md): the room by
   night, and the same room as her lantern would show it. Each frame the second is cut to the lantern's reach and
   added to the first. PAINTED (10-painted-data.js, generated) lists, for each room:
     f  its picture files            s  pieces that change: [name,x,y,w,h,glow,sheetX,sheetY]
     m  outlines of furniture she can walk behind: [baseY,x,y,w,h,sheetX,sheetY,onlyWithState]
     l  flames: [x,y]
   PSTATE says when a piece shows. LIVE lists the objects that are still drawn in code, because they move or carry a
   clue that changes. If a picture cannot be loaded, the room falls back to the drawn version. */
const PSTATE={},PVAR={},LIVE={},PMORE={};
const PIMG={},ART={};let artLeft=0,artBad=false;
for(const n of['heroine-amb','heroine-lamp']){const i=new Image();artLeft++;i.onload=()=>{artLeft--};i.onerror=()=>{artBad=true};i.src='assets/'+n+'.webp';ART[n]=i}
function paintLoad(id){
  if(PIMG[id]||!PAINTED[id])return PIMG[id];
  const r=PIMG[id]={left:0,bad:false,t:0};
  for(const n of PAINTED[id].f){const i=new Image();r.left++;i.onload=()=>{r.left--};i.onerror=()=>{r.bad=true};i.src='assets/'+id+'-'+n+'.webp';r[n]=i}
  return r;
}
/* keep this room and the ones behind its doors; let the rest go */
let paintAt='';
function paintNear(){
  if(paintAt===roomId)return;paintAt=roomId;
  const near=new Set([roomId,...((ROOMS[roomId]||{objs:[]}).objs.map(o=>o.to).filter(Boolean))]);
  for(const id in PIMG)if(!near.has(id))delete PIMG[id];
  paintLoad(roomId);const go=()=>{if(paintAt===roomId)near.forEach(paintLoad)};if(PIMG[roomId]&&PIMG[roomId].left)setTimeout(go,400);else go();
}
/* 1 ready, 0 still loading, -1 not painted */
function paintState(){
  if(!PAINTED[roomId]||artBad)return -1;paintNear();const r=paintLoad(roomId);
  if(r.bad)return -1;if(!r.left&&!artLeft)return 1;
  r.t=r.t||performance.now();return performance.now()-r.t>4000?-1:0;
}
/* where her flame is, from her feet, for each direction */
const HLAMP={down:[-12,-20],right:[8.5,-18],up:[12,-32],left:[-8.5,-35]};
const HDIR={down:0,right:1,up:2,left:3};
const LITC=mkCv(W*2,H*2),ltx=LITC.getContext('2d'),LIVEC=mkCv(W*2,H*2),lvx=LIVEC.getContext('2d'),FIG=mkCv(400,440),fgx=FIG.getContext('2d');
const DUSK='rgba(5,6,9,.8)',WARM='rgba(26,13,4,.3)';
/* your copy: the same girl, drained and cold */
function coldHer(){const a=ART['heroine-lamp'],v=mkCv(a.width,a.height),c=v.getContext('2d');c.drawImage(a,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(40,74,84,.62)';c.fillRect(0,0,v.width,v.height);return ART['heroine-cold']=v}
function heroine(c,img,x,y,dir,step,moving){
  const f=moving?Math.floor((step%TAU)/TAU*12+12)%12:12+Math.floor(time*1.5%6);
  c.drawImage(ART[img]||coldHer(),f*96,HDIR[dir]*152,96,152,x-24,y-64,48,76);
}
function herShade(c,x,y){const g=c.createRadialGradient(0,0,1,0,0,15);g.addColorStop(0,'rgba(4,3,3,.62)');g.addColorStop(.5,'rgba(4,3,3,.34)');g.addColorStop(1,'rgba(4,3,3,0)');c.save();c.translate(x,y-3);c.scale(1,.55);c.fillStyle=g;c.fillRect(-15,-15,30,30);c.restore()}
/* someone standing in the room, cut by the furniture that is nearer to us */
function figure(c,y,x,fn,tint){
  const X=Math.round(x)-100,Y=Math.round(y)-160,g=fgx;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,400,440);g.setTransform(2,0,0,2,-2*X,-2*Y);
  g.save();fn(g);g.restore();
  if(tint){g.globalCompositeOperation='source-atop';g.fillStyle=tint;g.fillRect(X,Y,200,220)}
  g.globalCompositeOperation='destination-out';
  for(const m of PAINTED[roomId].m)if(m[0]>y&&m[1]<X+200&&m[1]+m[3]>X&&m[2]<Y+220&&m[2]+m[4]>Y&&(!m[7]||pieceOn(m[7])))g.drawImage(PIMG[roomId].mask,m[5],m[6],m[3]*2,m[4]*2,m[1],m[2],m[3],m[4]);
  c.drawImage(FIG,X,Y,200,220);
}
const pieceOn=n=>{const f=(PSTATE[roomId]||{})[n];return !!(f&&f())};
/* k: 0 the night painting, 1 the lantern painting */
function paintBack(c,k){
  const r=PIMG[roomId],t=k?'lit':'night',v=!k&&PVAR[roomId]&&PVAR[roomId]();
  c.drawImage(r[v||t],0,0,W,H);
  for(const s of PAINTED[roomId].s)if(pieceOn(s[0])){
    if(s[5]){c.globalCompositeOperation='lighten';if(!OPT.calm)c.globalAlpha=.9+.06*Math.sin(time*8.3+s[1])+.04*Math.sin(time*13.7+s[2])}
    c.drawImage(r['bits-'+t],s[6],s[7],s[3]*2,s[4]*2,s[1],s[2],s[3],s[4]);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  if(PMORE[roomId]&&PMORE[roomId].back)PMORE[roomId].back(c,k);
}
const liveObj=o=>{const L=LIVE[roomId];if(!L||!o.draw||!visO(o))return false;const t=typeof o.label==='function'?o.label():o.label||'';return L.test?L.test(t):L(o,t)};
function drawPaintedRoom(){
  const R=room(),c=ltx,out=lightsOut>0,cand=roomId==='corr',fs=cand?flameState().s:1,has=carriesLight(),lamp=!out&&!T.hide;
  flick=lanternNow();GLOW.length=0;
  /* things still drawn in code: flat ones on one sheet, standing ones as figures */
  const live=R.objs.filter(liveObj),flat=live.filter(o=>!o.solid),figs=[];
  if(flat.length){lvx.setTransform(1,0,0,1,0,0);lvx.globalCompositeOperation='source-over';lvx.clearRect(0,0,W*2,H*2);lvx.setTransform(2,0,0,2,0,0);flat.forEach(o=>o.draw(lvx,o))}
  for(const o of live)if(o.solid)figs.push([o.y+o.h,o.x+o.w/2,g=>o.draw(g,o),DUSK,WARM]);
  if(PMORE[roomId]&&PMORE[roomId].figs)figs.push(...PMORE[roomId].figs());
  if(!T.hide){
    const p=player,x=Math.round(p.x*2)/2,y=Math.round(p.y*2)/2,hurt=invuln>0&&!OPT.calm&&Math.sin(time*26)>.55?.6:1;
    figs.push([p.y,x,(g,k)=>{g.globalAlpha=hurt;if(!k)herShade(g,x,y);heroine(g,k?'heroine-lamp':'heroine-amb',x,y,p.dir,p.step,p.moving);if(chapter===3&&T.held!=null)drawHeld(g)}]);
  }
  if(T.dop&&(roomId==='hallR'||roomId==='hallM')&&T.h[0]){const d=T.h[0];figs.push([d[2],640-d[1],g=>drawDouble(640-d[1],d[2],g),'rgba(6,16,20,.45)'])}
  if(ghost.on&&ghostRoom())figs.push([ghost.y+26,ghost.x,g=>drawGhost(g),'rgba(5,6,9,.5)']);
  figs.sort((a,b)=>a[0]-b[0]);
  /* the lantern painting, cut to the light that reaches it */
  const h=HLAMP[player.dir],lx=player.x+h[0]*.7,ly=player.y-10,r=playerLightR()*1.12*flick;
  c.setTransform(2,0,0,2,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
  if(!out){
    paintBack(c,1);if(flat.length){c.drawImage(LIVEC,0,0,W,H)}
    for(const f of figs)figure(c,f[0],f[1],g=>f[2](g,1),f[4]);
    if(redMode||roomId==='m5'){c.globalCompositeOperation='multiply';rect(c,0,0,W,H,'#ff6a4e');c.globalCompositeOperation='source-over'}
    else if(!has){c.globalCompositeOperation='multiply';rect(c,0,0,W,H,'#8d9cc4');c.globalCompositeOperation='source-over'}
    lnx.setTransform(1,0,0,1,0,0);lnx.globalCompositeOperation='source-over';lnx.clearRect(0,0,W/2,H/2);lnx.setTransform(.5,0,0,.5,0,0);
    if(lamp){
      pool(lnx,lx,ly,r,'255,255,255',has?.92:.4);
      shadows(lx,ly,r);lnx.globalCompositeOperation='destination-out';lnx.imageSmoothingQuality='high';lnx.globalAlpha=.8;lnx.drawImage(SHAD,0,0,W,H);lnx.globalAlpha=1;
    }else if(T.hide)pool(lnx,player.x,player.y-10,90,'255,255,255',.16);
    /* eyes grown used to the dark: a trace of the second painting everywhere */
    lnx.globalCompositeOperation='destination-over';rect(lnx,0,0,W,H,'rgba(255,255,255,'+(OPT.bright*(cand?.2:.34))+')');lnx.globalCompositeOperation='source-over';
    c.globalCompositeOperation='destination-in';c.imageSmoothingQuality='high';c.drawImage(LANT,0,0,W,H);
  }
  paintBack(ctx,0);
  if(flat.length){lvx.globalCompositeOperation='source-atop';rect(lvx,0,0,W,H,DUSK);ctx.drawImage(LIVEC,0,0,W,H)}
  for(const f of figs)figure(ctx,f[0],f[1],g=>f[2](g,0),f[3]);
  if(out){rect(ctx,0,0,W,H,'rgba(2,2,4,.55)');return}
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(LITC,0,0,W,H);
  if(lamp&&has){ /* and once more, close to the flame */
    lnx.clearRect(0,0,W,H);pool(lnx,lx,ly,r*.62,'255,255,255',fs);c.drawImage(LANT,0,0,W,H);ctx.drawImage(LITC,0,0,W,H);
  }
  /* flames are never quite still */
  if(!OPT.calm)PAINTED[roomId].l.forEach((q,i)=>rglow(ctx,q[0],q[1],26,'255,176,96',.05+.03*Math.sin(time*8.3+i*2)+.02*Math.sin(time*13.7+i*5)));
  if(lamp&&has&&fs>.03)rglow(ctx,player.x+h[0],player.y+h[1],13,redMode?'255,110,80':'255,184,104',.16*flick*fs);
  for(const q of GLOW)rglow(ctx,q[0],q[1],10,q[3],.16+.07*Math.sin(time*2+q[2]));
  ctx.restore();
  if(cand&&has&&lamp)drawFlame(player.x+h[0],player.y+h[1]);
  if(PMORE[roomId]&&PMORE[roomId].over)PMORE[roomId].over(ctx);
  drawMotes();if(ghost.on&&ghostRoom()&&ghost.a>.25)drawGhostEyes();if(T.fig>0)drawWatcher();
}
/* ---------- what changes, room by room ---------- */
PMORE.foyer={ /* three portraits whose eyes follow her, dead roses, a chair that rocks by itself */
  back(c,k){const g=player.x<110?0:player.x>190?2:1;if(g!==1)c.drawImage(PIMG.foyer['eyes-'+(k?'lit':'night')],0,g?96:0,400,96,48,2,200,48)},
  figs:()=>[[332,542,(c,k)=>c.drawImage(PIMG.foyer['props-'+(k?'lit':'night')],0,0,120,208,512,232,60,104)],[334,78,(c,k)=>{
    const s=PIMG.foyer['props-'+(k?'lit':'night')],d=T.dread||0,a=Math.sin(time*(1.4+d*.5))*(OPT.calm?.6:1),q=(a+1)*2.5,i=Math.min(4,q|0),f=q-i;
    for(const[n,al]of[[i,1],[i+1,f]]){c.globalAlpha=al;c.drawImage(s,120+n*168,0,168,168,36,250,84,84)}c.globalAlpha=1}]]
};
{const bk=i=>(S.bk||[]).includes(i)||S.books;
PSTATE.library={b0:()=>bk(0),b1:()=>bk(1),b2:()=>bk(2),b3:()=>bk(3),out:()=>S.books&&!S.page,gap:()=>S.page}}
LIVE.dining=o=>false;
PMORE.dining={back(c,k){ /* the clock hands */
  const a=(S.clockHour%12)*Math.PI/6,x=560,y=30.5;c.save();c.lineCap='round';for(const[t,l,w]of[[a,5.2,1.1],[0,7.8,.7]])line(c,[[x,y],[x+Math.sin(t)*l,y-Math.cos(t)*l*.707]],k?'#17100b':'#050403',w);circ(c,x,y,.8,'#17100b');c.restore()}};
PSTATE.cellar={safe:()=>S.safe,altar:()=>S.altar,c0:()=>lit[0],c1:()=>lit[1],c2:()=>lit[2],c3:()=>lit[3]};
