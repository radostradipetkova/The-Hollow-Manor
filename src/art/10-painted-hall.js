/* ================= ART: THE PAINTED HALL =================
   The Entrance Hall and the heroine as pre-rendered paintings (made by art-source/, see docs/VISUAL-STYLE-GUIDE.md).
   Two paintings of the same room: by night, and as her lantern would show it. Each frame the second is cut
   to the lantern's reach and added to the first. If any picture fails to load, the drawn room is used. */
const ART={};let artLeft=0;
for(const n of['foyer-night','foyer-lit','foyer-eyes-night','foyer-eyes-lit','foyer-props-night','foyer-props-lit','heroine-amb','heroine-lamp']){
  const i=new Image();artLeft++;i.onload=()=>{artLeft--};i.src='assets/'+n+'.webp';ART[n]=i;
}
const paintedHall=()=>roomId==='foyer'&&artLeft===0;
/* where her flame is, from her feet, for each direction */
const HLAMP={down:[-12,-20],right:[8.5,-18],up:[12,-32],left:[-8.5,-35]};
const HDIR={down:0,right:1,up:2,left:3};
const LITC=mkCv(W*2,H*2),ltx=LITC.getContext('2d');
/* c: where to draw; k: 0 the night painting, 1 the lantern painting */
function hallBack(c,k){
  const t=k?'lit':'night',g=player.x<110?0:player.x>190?2:1;
  c.drawImage(ART['foyer-'+t],0,0,W,H);
  if(g!==1)c.drawImage(ART['foyer-eyes-'+t],0,g?96:0,400,96,48,2,200,48);
}
function hallRoses(c,k){c.drawImage(ART['foyer-props-'+(k?'lit':'night')],0,0,120,208,512,232,60,104)}
function hallRocker(c,k){
  const s=ART['foyer-props-'+(k?'lit':'night')],d=T.dread||0,a=Math.sin(time*(1.4+d*.5))*(OPT.calm?.6:1),q=(a+1)*2.5,i=Math.min(4,q|0),f=q-i;
  for(const[n,al]of[[i,1],[i+1,f]]){c.globalAlpha=al;c.drawImage(s,120+n*168,0,168,168,36,250,84,84)}c.globalAlpha=1;
}
function hallHer(c,k,lamp){
  const p=player,f=p.moving?Math.floor((p.step%TAU)/TAU*12+12)%12:12+Math.floor(time*1.5%6),x=Math.round(p.x*2)/2,y=Math.round(p.y*2)/2;
  if(!k){const g=c.createRadialGradient(0,0,1,0,0,15);g.addColorStop(0,'rgba(4,3,3,.62)');g.addColorStop(.5,'rgba(4,3,3,.34)');g.addColorStop(1,'rgba(4,3,3,0)');c.save();c.translate(x,y-3);c.scale(1,.55);c.fillStyle=g;c.fillRect(-15,-15,30,30);c.restore()}
  c.drawImage(ART[k?'heroine-lamp':'heroine-amb'],f*96,HDIR[p.dir]*152,96,152,x-24,y-64,48,76);
}
function drawPaintedHall(){
  const out=lightsOut>0,lamp=!out&&!T.hide;flick=lanternNow();GLOW.length=0;
  const things=[[334,hallRocker],[332,hallRoses]];if(!T.hide)things.push([player.y,hallHer]);things.sort((a,b)=>a[0]-b[0]);
  hallBack(ctx,0);things.forEach(q=>q[1](ctx,0));
  if(out){rect(ctx,0,0,W,H,'rgba(2,2,4,.55)');return}
  /* the second painting, cut to the light that reaches it */
  const c=ltx,h=HLAMP[player.dir],lx=player.x+h[0]*.7,ly=player.y-10,r=playerLightR()*1.12*flick;
  c.setTransform(2,0,0,2,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,W,H);
  hallBack(c,1);things.forEach(q=>q[1](c,1));
  lnx.setTransform(1,0,0,1,0,0);lnx.globalCompositeOperation='source-over';lnx.clearRect(0,0,W/2,H/2);lnx.setTransform(.5,0,0,.5,0,0);
  if(lamp){
    pool(lnx,lx,ly,r,'255,255,255',.92);
    shadows(lx,ly,r);lnx.globalCompositeOperation='destination-out';lnx.imageSmoothingQuality='high';lnx.globalAlpha=.8;lnx.drawImage(SHAD,0,0,W,H);lnx.globalAlpha=1;
  }
  /* eyes grown used to the dark: a trace of the second painting everywhere */
  lnx.globalCompositeOperation='destination-over';rect(lnx,0,0,W,H,'rgba(255,255,255,'+(OPT.bright*.34)+')');lnx.globalCompositeOperation='source-over';
  c.globalCompositeOperation='destination-in';c.imageSmoothingQuality='high';c.drawImage(LANT,0,0,W,H);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(LITC,0,0,W,H);
  if(lamp){ /* and once more, close to the flame */
    lnx.clearRect(0,0,W,H);pool(lnx,lx,ly,r*.62,'255,255,255',1);c.drawImage(LANT,0,0,W,H);ctx.drawImage(LITC,0,0,W,H);
  }
  /* the one candle still burning on the wall is never quite still */
  if(!OPT.calm)rglow(ctx,271.5,32,26,'255,176,96',.05+.03*Math.sin(time*8.3)+.02*Math.sin(time*13.7));
  if(lamp)rglow(ctx,player.x+h[0],player.y+h[1],13,'255,184,104',.16*flick);
  ctx.restore();
  drawMotes();if(T.fig>0)drawWatcher();
}
