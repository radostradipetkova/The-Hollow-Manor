/* ================= RENDER =================
   The room is drawn fully lit, then multiplied by a colour light map: room ambience, the lantern
   and the fixed lights. The lantern is blocked by furniture. Glow, dust and fog go on top. */
const vig=mkCv(W,H);
{const c=vig.getContext('2d'),g=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*1.02);g.addColorStop(0,'rgba(2,1,4,0)');g.addColorStop(1,'rgba(2,1,4,.58)');c.fillStyle=g;c.fillRect(0,0,W,H)}
const LMAP=mkCv(W/2,H/2),lmx=LMAP.getContext('2d'),LANT=mkCv(W/2,H/2),lnx=LANT.getContext('2d'),SHAD=mkCv(W/4,H/4),shx=SHAD.getContext('2d');
/* ambience: base colour, fog colour and amount, dust colour, glossy floor, light shafts [x,w] */
const MOOD={
  foyer:{a:[34,36,52],f:'120,140,180',n:.1,d:'255,226,180',g:.1,m:[[450,52]]},library:{a:[38,30,32],f:'160,120,90',n:.07,d:'255,214,160'},dining:{a:[38,29,26],f:'150,110,80',n:.07,d:'255,210,150',g:.1},cellar:{a:[26,31,37],f:'130,150,150',n:.2,d:'190,200,200'},
  corr:{a:[6,5,9],f:'90,80,110',n:.05,d:'220,200,170'},archive:{a:[38,28,33],f:'150,110,110',n:.06,d:'255,220,180',g:.1},whisper:{a:[31,31,44],f:'150,150,190',n:.14,d:'214,214,236'},
  lab:{a:[24,34,34],f:'130,170,160',n:.12,d:'190,220,210',g:.2},records:{a:[37,36,28],f:'160,150,110',n:.08,d:'230,220,180'},observe:{a:[25,35,42],f:'120,160,175',n:.12,d:'190,215,225',g:.12},tanks:{a:[34,33,32],f:'170,170,160',n:.24,d:'210,205,190',g:.1},contain:{a:[35,33,30],f:'150,140,120',n:.1,d:'220,210,190'},
  nursery:{a:[41,36,46],f:'170,150,180',n:.07,d:'255,232,214'},attic:{a:[34,31,36],f:'150,150,170',n:.12,d:'240,224,190',m:[[198,44]]},seance:{a:[32,22,36],f:'150,110,160',n:.16,d:'240,210,220'},playroom:{a:[36,37,48],f:'140,150,180',n:.08,d:'240,230,220',m:[[484,40]]},
  hallR:{a:[34,34,44],f:'140,140,160',n:.1,d:'235,225,210',g:.12},hallM:{a:[20,38,42],f:'110,180,180',n:.16,d:'170,225,220',g:.2},study:{a:[28,32,50],f:'120,130,180',n:.08,d:'220,220,240'},
  core:{a:[20,34,34],f:'90,170,160',n:.18,d:'150,225,210'},machine:{a:[21,36,39],f:'80,180,180',n:.16,d:'150,230,228',g:.14},
  foyer2:{a:[26,36,46],f:'90,170,180',n:.16,d:'170,220,220',g:.1,m:[[450,52]]},library2:{a:[30,30,38],f:'110,140,150',n:.12,d:'220,210,190'},dining2:{a:[31,29,34],f:'110,140,150',n:.12,d:'220,210,190'},
  ctrl2:{a:[21,35,38],f:'80,170,180',n:.12,d:'150,220,220',g:.18},cells:{a:[26,35,39],f:'130,170,180',n:.16,d:'190,215,220'},radio:{a:[30,34,31],f:'140,150,130',n:.08,d:'225,220,190'},thresh:{a:[20,36,39],f:'90,190,190',n:.2,d:'150,232,230',g:.1},heart2:{a:[22,35,42],f:'90,180,195',n:.16,d:'160,230,236',g:.14},base:{a:[25,33,37],f:'90,170,175',n:.18,d:'170,220,220'},
  m0:{a:[25,27,33],f:'130,140,150',n:.18,d:'200,200,200'},m1:{a:[25,28,32],f:'120,130,150',n:.1,d:'200,200,210'},m2:{a:[37,23,18],f:'190,110,70',n:.16,d:'255,170,110'},m3:{a:[17,21,27],f:'130,150,160',n:.14,d:'210,220,220'},m4:{a:[29,26,42],f:'140,130,180',n:.16,d:'224,214,240',g:.16,m:[[194,56,'190,120,170'],[446,56,'130,150,210']]},m5:{a:[50,13,13],f:'190,60,50',n:.1,d:'255,130,110',g:.12},m6:{a:[25,37,27],f:'150,190,150',n:.2,d:'200,230,170',m:[[98,44],[532,44]]},m7:{a:[30,32,39],f:'160,165,185',n:.22,d:'215,218,232',g:.12},m8:{a:[35,31,22],f:'170,150,100',n:.08,d:'240,214,150',g:.1},m9:{a:[26,30,28],f:'130,140,130',n:.2,d:'205,200,180'},m10:{a:[19,18,28],f:'110,110,150',n:.18,d:'190,190,220'},mstairs:{a:[24,28,34],f:'80,160,165',n:.26,d:'170,210,212'}
};
/* red safelight and the emergency lamps keep their colour when things move through them */
const ROOMTINT={m5:'255,74,56'};
const lightCol=L=>ROOMTINT[roomId]||L.col||'255,178,104';
const FOG=()=>tile('fog',()=>cloudTile(256,3,5,211,.42,.86,'#ffffff'));
const GRAINT=()=>tile('grn',()=>{const cv=mkCv(256,256),c=cv.getContext('2d'),im=c.createImageData(256,256),r=rng(5);for(let i=0;i<im.data.length;i+=4){const v=118+r()*20;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}c.putImageData(im,0,0);return cv});
const DOTS=[...Array(54)].map((_,i)=>{const r=rng(i*13+1);return{x:r()*W,y:r()*H,z:.4+r()*.9,p:r()*9,s:r()*.8+.3}});
function pool(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,r*.04,x,y,r),s=v=>'rgba('+col+','+v*a+')';g.addColorStop(0,s(1));g.addColorStop(.22,s(.86));g.addColorStop(.5,s(.5));g.addColorStop(.76,s(.17));g.addColorStop(1,s(0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
/* solid furniture throws a soft shadow away from the lantern; its own faces stay lit */
function shadows(lx,ly,R){
  shx.setTransform(1,0,0,1,0,0);shx.clearRect(0,0,W/4,H/4);shx.setTransform(.25,0,0,.25,0,0);
  const os=room().objs.filter(o=>(o.solid||roomId==='m7'&&o.h===44)&&visO(o)&&Math.hypot(clamp(lx,o.x,o.x+o.w)-lx,clamp(ly,o.y,o.y+o.h)-ly)<R&&!(lx>o.x&&lx<o.x+o.w&&ly>o.y&&ly<o.y+o.h));
  for(const[jx,jy]of[[0,0],[5,2],[-5,-2],[2,-4]]){
    shx.fillStyle='rgba(0,0,0,.2)';
    for(const o of os){
      const X=lx+jx,Y=ly+jy,y0=o.y+o.h*.45,q=[[o.x+2,y0],[o.x+o.w-2,y0],[o.x+o.w-2,o.y+o.h-2],[o.x+2,o.y+o.h-2]],cx=o.x+o.w/2,cy=(y0+o.y+o.h)/2,b=Math.atan2(cy-Y,cx-X);
      let lo=9,hi=-9,A=q[0],B=q[0];for(const p of q){let d=Math.atan2(p[1]-Y,p[0]-X)-b;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;if(d<lo){lo=d;A=p}if(d>hi){hi=d;B=p}}
      const far=p=>{const d=Math.hypot(p[0]-X,p[1]-Y)||1;return[p[0]+(p[0]-X)/d*R,p[1]+(p[1]-Y)/d*R]};poly(shx,[A,far(A),far(B),B],'rgba(0,0,0,.2)');
    }
  }
  /* they fade with the lantern, and never climb the walls */
  shx.globalCompositeOperation='destination-in';const g=shx.createRadialGradient(lx,ly,12,lx,ly,R);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.6,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');shx.fillStyle=g;shx.fillRect(32,64,576,288);shx.globalCompositeOperation='source-over';
}
/* 0..1 per frame, eased so the lantern breathes instead of strobing */
let flick=1;
function lanternNow(){const t=OPT.calm?0:1;return 1+t*(Math.sin(time*9.1)*.012+Math.sin(time*5.3+1)*.022+Math.sin(time*17)*.008)}
function lightMap(R){
  const m=MOOD[roomId]||MOOD.foyer,out=lightsOut>0,br=1.5+OPT.bright*1.3;let a=m.a.map(v=>v*br);
  if(redMode)a=[74*br,12,12];if(out)a=a.map(v=>v*.3);
  lmx.setTransform(1,0,0,1,0,0);lmx.globalCompositeOperation='source-over';lmx.fillStyle='rgb('+a.map(v=>v|0).join(',')+')';lmx.fillRect(0,0,W/2,H/2);lmx.setTransform(.5,0,0,.5,0,0);
  if(out)return;
  lmx.globalCompositeOperation='lighter';
  /* walls catch a little more ambience than the floor, so the shape of the room never disappears */
  if(roomId!=='corr')vgrad(lmx,0,0,W,64,[[0,'rgba('+a.map(v=>v*.3|0).join(',')+',1)'],[1,'rgba('+a.map(v=>v*.9|0).join(',')+',1)']]);
  for(const L of R.lights())pool(lmx,L.x,L.y,L.r*1.22*(1+(OPT.calm?0:Math.sin(time*7+L.x)*.018)),redMode?'255,70,50':lightCol(L),Math.min(1,L.a*(L.col?.95:1.15)));
  if(roomId!=='corr')for(const q of GLOW)pool(lmx,q[0],q[1],34,q[3],.5);
  const p=player,d=p.dir,ly=p.y-16,r=playerLightR()*flick*(.94+OPT.bright*.12),lit=carriesLight();
  lnx.setTransform(1,0,0,1,0,0);lnx.globalCompositeOperation='source-over';lnx.clearRect(0,0,W/2,H/2);lnx.setTransform(.5,0,0,.5,0,0);
  const lx=p.x+(d==='left'?-6:d==='right'?6:3),col=redMode?'255,120,86':roomId==='m5'?'255,104,74':lit?'255,206,148':'150,160,200',q=T.hide?.35:lit?1:.5;
  pool(lnx,lx,ly,r,col,q);if(lit)pool(lnx,lx,ly,r*.42,col,q*.5);
  lmx.drawImage(LANT,0,0,W,H);
}
/* light you can see: halos, window shafts, dust, drifting fog */
function atmosphere(R){
  const c=ctx,m=MOOD[roomId]||MOOD.foyer,calm=OPT.calm;if(lightsOut>0)return;
  c.globalCompositeOperation='lighter';
  if(m.m&&!redMode)for(const[x,w,col]of m.m){const k=.8+.2*Math.sin(time*.3+x),q=col||'150,184,236';for(const[s,e]of[[0,1],[.12,.8]]){const g=c.createLinearGradient(x,50,x-70,290);g.addColorStop(0,'rgba('+q+','+.15*k+')');g.addColorStop(.6,'rgba('+q+','+.06*k+')');g.addColorStop(1,'rgba('+q+',0)');poly(c,[[x-w/2+s*w,54],[x-w/2+w*e,54],[x-w/2+w*e+6-s*20,290],[x-w/2-96+s*30,290]],g)}
    c.save();c.translate(x-62,236);c.transform(1,0,-.35,.5,0,0);for(const i of[0,1])for(const j of[0,1])rect(c,-w/2+i*(w/2+2),-34+j*36,w/2-2,32,'rgba('+q+','+.11*k+')');c.restore()}
  for(const L of R.lights()){const q=redMode?'255,60,40':lightCol(L);rglow(c,L.x,L.y,L.r*.72,q,.13*L.a+.02)}
  if(carriesLight()&&!T.hide){const p=LAMP[player.dir],s=roomId==='corr'?flameState().s:1;if(s>.03){rglow(c,player.x+p[0],player.y+p[1]-2,30,'255,186,96',.42*s);rglow(c,player.x+p[0],player.y+p[1]-2,96,'255,160,80',.1*s)}}
  const px=player.x,py=player.y-16,pr=playerLightR();
  for(const q of DOTS){if(calm&&q.z>.7)continue;const x=(q.x+Math.sin(time*.23*q.s+q.p)*26+time*3*q.s)%W,y=(q.y+Math.cos(time*.19*q.s+q.p)*20-time*2.4*q.s%H+H*2)%H,l=clamp(1-Math.hypot(x-px,y-py)/pr,0,1)*(carriesLight()?1:.2);let e=l;for(const L of R.lights())e=Math.max(e,L.a*clamp(1-Math.hypot(x-L.x,y-L.y)/L.r,0,1)*.8);if(e>.06)circ(c,x,y,q.z*.8,'rgba('+m.d+','+e*(.2+.2*Math.sin(time*1.3+q.p))+')')}
  c.globalCompositeOperation='source-over';
  if(m.n&&!calm){const f=FOG();c.save();for(const[sc,sp,k]of[[2.6,7,1],[1.7,-11,.7]]){const pt=c.createPattern(f,'repeat');pt.setTransform(new DOMMatrix().translate(time*sp,Math.sin(time*.11)*14).scale(sc,sc*.6));c.globalAlpha=m.n*k*.5;c.globalCompositeOperation='soft-light';c.fillStyle=pt;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c.globalAlpha=m.n*k*.16;c.fillRect(0,0,W,H)}c.restore()}
}
/* soft occlusion under furniture */
const PAD=()=>tile('pad',()=>{const cv=mkCv(64,64),c=cv.getContext('2d');c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=11;c.shadowOffsetX=200;c.fillStyle='#000';c.fillRect(-186,14,36,36);return cv});
function grounded(o){const p=PAD(),x=o.x-14,y=o.y+o.h*.35-12,w=o.w+28,h=o.h*.65+26;ctx.globalAlpha=.72;ctx.drawImage(p,x,y,w,h);ctx.globalAlpha=1}
const CAM={x:W/2,y:H/2,z:1,t:0};
function camera(dt){ /* a slow lean toward the player, and a settling push on arrival */
  const k=1-Math.exp(-dt*2.4),z=OPT.calm?1:1.018+(CAM.t>0?CAM.t*CAM.t*.05:0);if(CAM.t>0)CAM.t=Math.max(0,CAM.t-dt*1.3);
  CAM.z+=(z-CAM.z)*Math.min(1,dt*8);const m=W/2*(1-1/CAM.z),n=H/2*(1-1/CAM.z);CAM.x+=(W/2+clamp((player.x-W/2)/(W/2),-1,1)*m-CAM.x)*k;CAM.y+=(H/2+clamp((player.y-H/2)/(H/2),-1,1)*n-CAM.y)*k;
  CAM.x=clamp(CAM.x,W/2-m,W/2+m);CAM.y=clamp(CAM.y,H/2-n,H/2+n);
}
function drawRoom(){
  const ps=paintState();if(ps>0){drawPaintedRoom();return}if(!ps){rect(ctx,0,0,W,H,'#020203');return}
  const R=room();flick=lanternNow();GLOW.length=0;
  ctx.drawImage(roomBG(roomId),0,0,W,H);
  const gloss=(MOOD[roomId]||{}).g;
  const items=R.objs.filter(o=>o.draw&&visO(o)).map(o=>({y:o.solid?o.y+o.h:-1,o,f:()=>o.draw(ctx,o)}));
  if(roomId==='m7')items.forEach(i=>{if(i.o.w===28&&i.o.h===44)i.y=i.o.y+i.o.h});
  items.forEach(i=>{if(i.o.solid)grounded(i.o)});
  doorFx();
  if(carriesLight()&&!T.hide&&lightsOut<=0){const d=player.dir;shadows(player.x+(d==='left'?-6:d==='right'?6:3),player.y-10,playerLightR()*1.05);ctx.save();ctx.beginPath();ctx.rect(32,64,576,288);ctx.clip();ctx.imageSmoothingQuality='high';ctx.drawImage(SHAD,0,0,W,H);ctx.restore()}
  if(gloss&&!T.hide){ctx.save();ctx.globalAlpha=gloss;ctx.translate(player.x,player.y);ctx.scale(1,-.62);drawWalker(ctx,0,0,player.dir,player.step,player.moving,'you',0);ctx.restore()}
  if(!T.hide)items.push({y:player.y,f:()=>{if(invuln>0&&!OPT.calm&&Math.sin(time*26)>.55)ctx.globalAlpha=.7;drawPlayer();ctx.globalAlpha=1;if(chapter===3&&T.held!=null)drawHeld()}});
  if(T.dop&&(roomId==='hallR'||roomId==='hallM')){const d=T.h[0];if(d)items.push({y:d[2],f:()=>drawDouble(640-d[1],d[2])})}
  items.sort((a,b)=>a.y-b.y);items.forEach(i=>i.f());
  if(ghost.on&&ghostRoom())drawGhost();
  lightMap(R);ctx.save();ctx.globalCompositeOperation='multiply';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(LMAP,0,0,W,H);ctx.restore();
  for(const q of GLOW)gleamDraw(ctx,...q);
  atmosphere(R);drawMotes();
  if(ghost.on&&ghostRoom()&&ghost.a>.25)drawGhostEyes();
  if(T.fig>0)drawWatcher();
}
/* your copy repeats what you did a second ago, the other way round */
function drawDouble(x,y,c=ctx){
  const d=player.dir==='left'?'right':player.dir==='right'?'left':player.dir;
  castShadow(c,x,y);c.save();for(const k of[-1,1]){c.globalAlpha=.16;drawWalker(c,x+k*(2+Math.sin(time*5)*1.6),y,d,player.step,player.moving,'cold',false,{face:0})}
  c.globalAlpha=.88;drawWalker(c,x,y,d,player.step,player.moving,'cold',false,{face:0});c.restore();
  c.save();c.globalCompositeOperation='lighter';rglow(c,x,y-22,34,'110,220,220',.2);if(d!=='up')for(const s of[-1.7,1.7])circ(c,x+s+(d==='right'?2:d==='left'?-2:0),y-40.5,.75,'rgba(205,255,250,.95)');c.restore();
}
/* the tall figure, for the second or two that it is there */
function drawWatcher(){
  const a=Math.min(.94,T.fig*.6),x=player.x-38,y=player.y+2,c=ctx;c.save();c.globalAlpha=a;c.translate(x,y);
  oval(c,0,0,15,4,'#000');c.fillStyle='#020203';c.beginPath();c.moveTo(-9,0);c.bezierCurveTo(-11,-30,-13,-50,-8,-66);c.bezierCurveTo(-5,-70,-4,-72,-3.4,-75);c.bezierCurveTo(-7,-84,-4,-92,0,-92);c.bezierCurveTo(4,-92,7,-84,3.4,-75);c.bezierCurveTo(4,-72,5,-70,8,-66);c.bezierCurveTo(13,-50,11,-30,9,0);c.fill();
  for(const s of[-1,1]){line(c,[[s*8,-64],[s*14,-42],[s*13,-16]],'#020203',3.4);for(let f=-1;f<2;f++)line(c,[[s*13,-16],[s*13+f*2.4,-6]],'#020203',1)}
  c.globalAlpha=a*.8;for(const s of[-2,2])circ(c,s,-83,.8,'#d8d2c4');c.restore();
}
/* doors swing while you pass through them */
let dfx=null;
function doorFx(){
  if(!dfx||dfx.id!==roomId)return;const p=dfx.t;if(p<=0)return;
  for(const d of DOORS[roomId]||[])if(d.side===dfx.side){const st=Math.ceil(p*8)/8;stamp(ctx,'df'+d.st+d.side+d.pos+st,0,0,W,H,c=>onWall(c,d.side,d.pos,x=>doorElev(x,d.w,d.st,st)),{pad:0,flat:1,tex:null,lit:0})}
}
/* the door you came through closes behind you */
function arrive(){
  const d=(DOORS[roomId]||(roomDoors(roomId),DOORS[roomId])||[]).find(d=>d.o&&rdist(player.x,player.y-6,d.o)<60);
  dfx=d?{id:roomId,side:d.side,t:1}:null;CAM.t=1;CAM.x=W/2;CAM.y=H/2;
}
/* motes: sparks from a pickup, dust from a door, light from a solved lock */
const MOTES=[];
function burst(x,y,n,col,o={}){if(OPT.calm)n=n>>1;for(let i=0;i<n;i++){const a=Math.random()*TAU,v=(o.v||34)*(.3+Math.random());MOTES.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7-(o.up||12),l:1,d:.7+Math.random()*.9,r:(o.r||1.2)*(.5+Math.random()),c:col})}if(MOTES.length>240)MOTES.splice(0,MOTES.length-240)}
function drawMotes(){if(!MOTES.length)return;ctx.save();ctx.globalCompositeOperation='lighter';for(const m of MOTES){ctx.globalAlpha=Math.max(0,m.l);circ(ctx,m.x,m.y,m.r,'rgb('+m.c+')');rglow(ctx,m.x,m.y,m.r*5,m.c,.3)}ctx.restore()}
function stepFx(dt){
  if(dfx){dfx.t-=dt*1.5;if(dfx.t<=0)dfx=null}camera(dt);
  for(let i=MOTES.length-1;i>=0;i--){const m=MOTES[i];m.x+=m.vx*dt;m.y+=m.vy*dt;m.vx*=.97;m.vy=m.vy*.97-6*dt;m.l-=dt/m.d;if(m.l<=0)MOTES.splice(i,1)}
}
{const p=sfx.pick,q=sfx.solve,at=()=>near?[near.x+near.w/2,near.y+near.h/2]:[player.x,player.y-20];
 sfx.pick=()=>{p();burst(...at(),16,'255,226,160',{v:26,up:20})};sfx.solve=()=>{q();burst(...at(),34,'255,206,120',{v:52,up:26,r:1.5})}}
function drawPrompt(){
  const touch=document.body.classList.contains('touching'),t=labelOf(near),kx=16;
  ctx.font='13.5px '+F_TEXT;ctx.textAlign='left';const tw=ctx.measureText(t).width+kx+18,px=clamp(player.x,tw/2+6,W-tw/2-6),py=Math.max(30,player.y-62),L=px-tw/2;
  ctx.save();const g=ctx.createLinearGradient(L,0,L+tw,0);g.addColorStop(0,'rgba(8,5,7,.6)');g.addColorStop(.12,'rgba(8,5,7,.88)');g.addColorStop(.88,'rgba(8,5,7,.88)');g.addColorStop(1,'rgba(8,5,7,.6)');ctx.fillStyle=g;ctx.fillRect(L,py-14,tw,21);rect(ctx,L,py+7,tw,1,'rgba(201,162,74,.65)');
  rr(ctx,L+4,py-11,15,15,2.4,'#cdb98c');rr(ctx,L+5,py-10.6,13,12.4,1.8,'#e9dcb8');ctx.fillStyle='#1d130a';ctx.font='bold 11px '+F_TEXT;ctx.textAlign='center';ctx.fillText(touch?'!':'E',L+11.5,py-.4);
  ctx.font='13.5px '+F_TEXT;ctx.textAlign='left';ctx.fillStyle='#f0e6d0';ctx.fillText(t,L+kx+9,py+1);ctx.restore();
}
function draw(){
  ctx.setTransform(2,0,0,2,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(mode==='end'){drawEnding();finish();return}
  if(mode==='reveal'||modal&&modal.id==='hand'){drawReveal();finish();return}
  if(mode==='title'||mode==='intro'||mode==='fin'){drawTitle();return}
  ctx.save();rect(ctx,0,0,W,H,'#000');
  const sk=shake>0&&!OPT.calm?shake:0;ctx.translate(W/2+Math.sin(time*71)*4*sk,H/2+Math.sin(time*57+1)*4*sk);ctx.scale(CAM.z,CAM.z);ctx.rotate(Math.sin(time*43)*.004*sk);ctx.translate(-CAM.x,-CAM.y);
  drawRoom();
  if(near&&mode==='play')drawPrompt();
  ctx.restore();
  ctx.drawImage(vig,0,0,W,H);
  if(ghost.on&&ghostRoom()){ /* the edges close in before it reaches you */
    const d=Math.hypot(player.x-ghost.x,player.y-14-ghost.y);
    if(d<190){const k=1-d/190,b=OPT.calm?1:.85+.15*Math.sin(time*(5+k*6)),g=ctx.createRadialGradient(W/2,H/2,H*(.46-k*.14),W/2,H/2,H*.92);g.addColorStop(0,'rgba(30,2,4,0)');g.addColorStop(1,'rgba(54,4,8,'+k*.8*b+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  }
  if(hearts===1&&mode==='play'){const g=ctx.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H);g.addColorStop(0,'rgba(60,8,10,0)');g.addColorStop(1,'rgba(60,8,10,'+(OPT.calm?.3:.26+.1*Math.sin(time*2.6))+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  if(flash>0)rect(ctx,0,0,W,H,'rgba(110,8,10,'+flash*(OPT.calm?.3:.62)+')');
  finish();
  if(roomT>0&&mode==='play'){
    ctx.save();ctx.globalAlpha=clamp(roomT,0,1)*clamp((3-roomT)*2.4,0,1);ctx.font='23px '+F_OLD;ctx.textAlign='center';ctx.fillStyle='#efe4cc';ctx.shadowColor='rgba(0,0,0,.95)';ctx.shadowBlur=12;const ty=HAZ[roomId]?40:H-88;ctx.fillText(room().name,W/2,ty);ctx.shadowBlur=0;
    const w=ctx.measureText(room().name).width/2+10,g=ctx.createLinearGradient(W/2-w,0,W/2+w,0);g.addColorStop(0,'rgba(201,162,74,0)');g.addColorStop(.5,'rgba(201,162,74,.8)');g.addColorStop(1,'rgba(201,162,74,0)');ctx.fillStyle=g;ctx.fillRect(W/2-w,ty+10,w*2,1);ctx.restore();
  }
  if(fade>0)rect(ctx,0,0,W,H,'rgba(2,1,3,'+Math.min(1,fade)+')');
}
/* film grain, one offset tile per frame */
function finish(){if(OPT.calm)return;ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.5;const p=ctx.createPattern(GRAINT(),'repeat'),k=time*24|0;p.setTransform(new DOMMatrix().translate(k*37%128,k*71%128).scale(.5));ctx.fillStyle=p;ctx.fillRect(0,0,W,H);ctx.restore()}
