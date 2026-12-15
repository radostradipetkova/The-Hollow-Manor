/* ===== Close-up materials: the same aged brass, cast iron, enamel, porcelain, slate and oak in every new mini-game =====
   Static work is painted once into a cached canvas (like the vault's lockboxes); only what moves is drawn each frame. */
function kBrass(c,x0,y0,x1,y1,d){const g=c.createLinearGradient(x0,y0,x1,y1),k=d||0;
  g.addColorStop(0,shade('#8d6c33',-k));g.addColorStop(.32,shade('#d9b872',-k));g.addColorStop(.5,shade('#a98340',-k));g.addColorStop(1,shade('#43301a',-k));return g}
function kIron(c,x0,y0,x1,y1,d){const g=c.createLinearGradient(x0,y0,x1,y1),k=d||0;
  g.addColorStop(0,shade('#5a5a56',-k));g.addColorStop(.4,shade('#3a3a37',-k));g.addColorStop(1,shade('#161615',-k));return g}
/* a slab of material: textured, lit from above, with a bevelled edge and a dark foot */
function kSlab(c,x,y,w,h,r,col,k,amt){
  c.save();rr(c,x,y,w,h,r);c.clip();c.fillStyle=col;c.fillRect(x,y,w,h);grain(c,k||'metal',x,y,w,h,amt==null?.9:amt,x*3.7,y*2.9);
  vgrad(c,x,y,w,h,[[0,'rgba(255,236,200,.13)'],[.2,'rgba(255,236,200,.02)'],[1,'rgba(0,0,0,.4)']]);c.restore();
  c.save();rr(c,x+.5,y+.5,w-1,h-1,r);c.strokeStyle='rgba(255,232,190,.14)';c.lineWidth=1;c.stroke();c.restore();
  line(c,[[x+r,y+h-.5],[x+w-r,y+h-.5]],'rgba(0,0,0,.6)',1)}
/* a soft contact shadow under a part */
function kShadow(c,x,y,w,h,blur,a){c.save();c.shadowColor='rgba(0,0,0,'+(a==null?.7:a)+')';c.shadowBlur=blur;c.shadowOffsetY=blur*.4;c.fillStyle='#000';c.fillRect(x,y,w,h);c.restore()}
function kRust(c,x,y,w,h,seed,a){stain(c,x,y,w,h,'#5b3216',a==null?.5:a,seed)}
function kBolt(c,x,y,r){c.save();c.translate(x,y);circ(c,.8,1.2,r*1.08,'rgba(0,0,0,.55)');c.fillStyle=kIron(c,-r,-r,r,r);c.beginPath();
  for(let i=0;i<6;i++){const a=i/6*TAU+.4;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();circ(c,-r*.28,-r*.3,r*.3,'rgba(255,240,215,.2)');c.restore()}
function kScrew(c,x,y,r,rot){c.save();c.translate(x,y);circ(c,.7,1,r,'rgba(0,0,0,.5)');c.fillStyle=kBrass(c,-r,-r,r,r);c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.rotate(rot==null?.6:rot);c.fillStyle='rgba(28,18,6,.85)';c.fillRect(-r*.8,-r*.14,r*1.6,r*.28);c.restore()}
function kRivet(c,x,y,r){circ(c,x+.5,y+.7,r,'rgba(0,0,0,.5)');circ(c,x,y,r,'#3e3d39');circ(c,x-r*.3,y-r*.3,r*.45,'rgba(230,220,200,.3)')}
/* wire rope: dark core, a lit edge and the lay of its strands; ph slides the lay as the rope runs */
function kRope(c,x0,y0,x1,y1,w,ph){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
  line(c,[[x0,y0],[x1,y1]],'#0e0d0c',w+1.6);line(c,[[x0,y0],[x1,y1]],'#55524b',w);
  line(c,[[x0-nx*w*.22,y0-ny*w*.22],[x1-nx*w*.22,y1-ny*w*.22]],'rgba(215,205,185,.28)',Math.max(.6,w*.25));
  c.strokeStyle='rgba(8,8,7,.6)';c.lineWidth=.7;c.beginPath();const st=w*1.3;
  for(let s=(((ph||0)%st)+st)%st;s<L;s+=st){const x=x0+ux*s,y=y0+uy*s;c.moveTo(x-nx*w/2,y-ny*w/2);c.lineTo(x+nx*w/2+ux*w*.8,y+ny*w/2+uy*w*.8)}c.stroke()}
/* cloth-covered flex, for the switchboard: braided cotton over rubber */
function kFlex(c,pts,w,col){c.save();c.lineCap='round';c.lineJoin='round';line(c,pts,'rgba(0,0,0,.6)',w+2);line(c,pts,shade(col,-.35),w);line(c,pts,col,w*.62);
  c.setLineDash([1.4,1.8]);line(c,pts,'rgba(0,0,0,.3)',w*.9);c.setLineDash([]);c.restore()}
/* glass over a dial or lamp: a soft diagonal bloom and one curved highlight, never a white blob */
function kGlass(c,x,y,r){c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  const g=c.createLinearGradient(x-r,y-r,x+r*.5,y+r*.5);g.addColorStop(0,'rgba(255,250,235,.2)');g.addColorStop(.4,'rgba(255,250,235,.03)');g.addColorStop(1,'rgba(255,250,235,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.strokeStyle='rgba(255,250,235,.2)';c.lineWidth=Math.max(1,r*.06);c.beginPath();c.arc(x,y,r*.8,Math.PI*1.08,Math.PI*1.42);c.stroke();c.restore()}
function kBezel(c,x,y,r,w){c.save();c.lineWidth=w;c.strokeStyle=kBrass(c,x-r,y-r,x+r,y+r);c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  c.lineWidth=1;c.strokeStyle='rgba(0,0,0,.65)';c.beginPath();c.arc(x,y,r-w/2,0,TAU);c.stroke();c.strokeStyle='rgba(255,236,190,.25)';c.beginPath();c.arc(x,y,r+w/2-.5,Math.PI,Math.PI*1.5);c.stroke();c.restore()}
/* aged enamel: warm ivory, browned at the rim, a hairline crack and a few chips */
function kEnamel(c,x,y,r,seed){const g=c.createRadialGradient(x-r*.25,y-r*.3,r*.1,x,y,r);g.addColorStop(0,'#e9e0c8');g.addColorStop(.75,'#cdbf9b');g.addColorStop(1,'#8c7b56');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();const q=rng(seed||7);
  for(let i=0;i<5;i++){const a=q()*TAU,d=r*(.55+q()*.4);circ(c,x+Math.cos(a)*d,y+Math.sin(a)*d,.6+q()*1.3,'rgba(70,52,30,.35)')}
  const a=q()*TAU;line(c,[[x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95],[x+Math.cos(a+.2)*r*.6,y+Math.sin(a+.2)*r*.6],[x+Math.cos(a+.1)*r*.35,y+Math.sin(a+.1)*r*.35]],'rgba(60,45,25,.35)',.6)}
/* glazed porcelain: off-white, a cool reflection, crazing in the glaze */
function kPorcelain(c,x,y,w,h,r,seed){kShadow(c,x+2,y+3,w-4,h-3,6,.6);c.save();rr(c,x,y,w,h,r);c.clip();
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#efe9dc');g.addColorStop(.6,'#cfc7b5');g.addColorStop(1,'#8f8878');c.fillStyle=g;c.fillRect(x,y,w,h);
  const q=rng(seed||3);c.strokeStyle='rgba(90,80,60,.18)';c.lineWidth=.5;for(let i=0;i<9;i++){c.beginPath();let px=x+q()*w,py=y+q()*h;c.moveTo(px,py);for(let k=0;k<3;k++){px+=(q()-.5)*14;py+=(q()-.5)*14;c.lineTo(px,py)}c.stroke()}
  hgrad(c,x,y,w,h,[[0,'rgba(255,255,255,0)'],[.18,'rgba(255,255,255,.35)'],[.26,'rgba(255,255,255,0)']]);c.restore();
  c.save();rr(c,x+.5,y+.5,w-1,h-1,r);c.strokeStyle='rgba(60,55,45,.6)';c.lineWidth=1;c.stroke();c.restore()}
/* an engraved brass tag, screwed on */
function kTag(c,cx,y,text,size){const s=size||8;c.font=s+'px '+F_TYPE;const w=Math.round(c.measureText(text).width)+20,h=s+9,x=cx-w/2;
  kShadow(c,x+1,y+1,w-2,h-1,3,.6);rr(c,x,y,w,h,1.5);c.fillStyle=kBrass(c,x,y,x+w*.3,y+h*1.6,-.12);c.fill();
  c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=1;c.stroke();line(c,[[x+2,y+1],[x+w-2,y+1]],'rgba(255,238,195,.4)',.8);
  txt(c,text,cx,y+h/2+s*.36+.6,s,'rgba(255,240,200,.35)',F_TYPE);txt(c,text,cx,y+h/2+s*.36,s,'#1e1306',F_TYPE);kScrew(c,x+5,y+h/2,1.7,.2);kScrew(c,x+w-5,y+h/2,1.7,1.1)}
/* the warm lantern you hold, falling on the thing you are looking at, and the dark closing in at the edges */
function kLantern(c,W,H,x,y,r,a){c.save();c.globalCompositeOperation='lighter';rglow(c,x,y,r,'255,176,96',a);c.restore();
  const g=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.62)');c.fillStyle=g;c.fillRect(0,0,W,H)}
/* a coil spring, side on */
function kSpring(c,x,y0,y1,w,turns,col){const h=y1-y0;c.save();c.lineCap='round';for(let i=0;i<turns;i++){const a=y0+h*i/turns,b=y0+h*(i+.5)/turns,d=y0+h*(i+1)/turns;
  line(c,[[x-w/2,a],[x+w/2,b]],'rgba(0,0,0,.6)',3.2);line(c,[[x+w/2,b],[x-w/2,d]],'rgba(0,0,0,.5)',3);line(c,[[x-w/2,a],[x+w/2,b]],col,2.2);line(c,[[x+w/2,b],[x-w/2,d]],shade(col,-.35),2)}c.restore()}
const kEase=x=>1-(1-x)*(1-x),kEaseIO=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,kSeg=(a,s,e)=>clamp((a-s)/(e-s),0,1);

/* ---------- the lift machinery ---------- */
/* left: the counterweight between its guide rails, over a sprung cradle; centre: the scissor gate onto the shaft;
   right: a slate board with the porcelain main fuse and the brass relay with its throw lever. */
const ERX={cw:85,cwHang:96,cwSeat:214,sh:[300,40],gate:[172,382],slate:[408,50,128,262],fuse:[472,74,122],coil:[456,212,262],hinge:[498,198],lev:[524,284]};
let ERART=null;
function erArt(){
  if(ERART)return ERART;const W=560,H=340,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  /* the back wall: soot-dark oak boarding on an iron frame */
  block(c,0,0,W,H,'#2b2319','wood',.85,1);for(let x=0;x<W;x+=30){line(c,[[x,0],[x,H]],'rgba(0,0,0,.55)',1.4);line(c,[[x+1.4,0],[x+1.4,H]],'rgba(255,225,180,.05)',1)}
  kRust(c,0,0,W,H,1702,.35);
  /* behind the gate: the open shaft, cold and deep */
  const[g0,g1]=ERX.gate;c.save();c.beginPath();c.rect(g0-8,52,g1-g0+16,258);c.clip();
  vgrad(c,g0-8,52,g1-g0+16,258,[[0,'#07090a'],[.7,'#0c0f10'],[1,'#141617']]);
  for(let y=56;y<310;y+=12)for(let x=g0-8+(y/12%2)*10;x<g1+8;x+=20){c.fillStyle='rgba(120,125,120,'+(.03+rng(x*7+y)()*.04).toFixed(3)+')';c.fillRect(x,y,18,10)}
  c.restore();
  /* the overhead beam: a riveted iron girder */
  kShadow(c,0,12,W,26,10,.8);kSlab(c,0,12,W,26,1,'#34322e','metal',1);line(c,[[0,20],[W,20]],'rgba(0,0,0,.5)',1);line(c,[[0,30],[W,30]],'rgba(0,0,0,.5)',1);
  for(let x=10;x<W;x+=22){kRivet(c,x,16,1.6);kRivet(c,x,34,1.6)}kRust(c,0,12,W,26,1707,.6);
  /* counterweight guide rails, bolted to the wall */
  for(const x of[ERX.cw-40,ERX.cw+38]){kShadow(c,x,38,6,282,5,.7);kSlab(c,x,38,6,282,1,'#3c3b37');for(let y=70;y<300;y+=70){kSlab(c,x-6,y,18,10,1,'#2c2b28');kBolt(c,x-2,y+5,2.4);kBolt(c,x+10,y+5,2.4)}}
  /* the cradle: a cast-iron foot with two buffer springs */
  const cx=ERX.cw;kShadow(c,cx-50,290,100,24,8,.8);kSlab(c,cx-50,288,100,24,3,'#302f2c','metal',1);kRust(c,cx-50,288,100,24,1711,.7);
  for(const x of[cx-22,cx+22]){kSlab(c,x-9,280,18,9,2,'#3b3a36');}
  kSlab(c,cx-46,308,92,4,1,'#1c1b19');kBolt(c,cx-40,300,3);kBolt(c,cx+40,300,3);
  kTag(c,cx,318,'COUNTERWEIGHT',8);
  /* the gate's frame and tracks */
  kShadow(c,g0-14,44,12,272,6,.7);kShadow(c,g1+2,44,12,272,6,.7);
  kSlab(c,g0-14,44,12,272,1,'#363431');kSlab(c,g1+2,44,12,272,1,'#363431');
  kSlab(c,g0-14,44,g1-g0+28,10,1,'#2e2c29');kSlab(c,g0-14,308,g1-g0+28,8,1,'#2a2826');
  for(let y=60;y<304;y+=40){kRivet(c,g0-8,y,1.7);kRivet(c,g1+8,y,1.7)}
  kRust(c,g0-14,44,g1-g0+28,272,1713,.25);
  /* the slate board, its bolts, and the porcelain base the fuse clips are mounted on */
  const[sx,sy,sw,sh]=ERX.slate;kShadow(c,sx,sy,sw,sh,10,.85);kSlab(c,sx,sy,sw,sh,4,'#2c2f31','stone',1);
  c.save();rr(c,sx+5,sy+5,sw-10,sh-10,3);c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=1.4;c.stroke();c.restore();
  for(const[x,y]of[[sx+10,sy+10],[sx+sw-10,sy+10],[sx+10,sy+sh-10],[sx+sw-10,sy+sh-10]])kBolt(c,x,y,3.2);
  const fx=ERX.fuse[0];kPorcelain(c,fx-26,ERX.fuse[1]-12,52,ERX.fuse[2]-ERX.fuse[1]+24,4,31);
  kTag(c,fx,ERX.fuse[2]+22,'MAIN FUSE',8);
  /* the relay's iron yoke and coil */
  const[kx,k0,k1]=ERX.coil;kShadow(c,kx-24,k1,70,12,6,.7);kSlab(c,kx-26,k1,72,11,1,'#3a3936');kSlab(c,ERX.hinge[0]-6,ERX.hinge[1]-2,9,k1-ERX.hinge[1]+4,1,'#3a3936');
  kBolt(c,kx-18,k1+6,2.6);kBolt(c,kx+36,k1+6,2.6);
  c.save();rr(c,kx-17,k0,34,k1-k0,3);c.clip();hgrad(c,kx-17,k0,34,k1-k0,[[0,'#4a2410'],[.35,'#c9773e'],[.55,'#8d4a22'],[1,'#2e1608']]);
  for(let y=k0+1;y<k1;y+=2.2)line(c,[[kx-17,y],[kx+17,y+.6]],'rgba(30,12,4,.45)',.6);c.restore();
  kSlab(c,kx-20,k0-5,40,6,1,'#2a2a28');kSlab(c,kx-20,k1-3,40,5,1,'#2a2a28');
  /* the fixed contact the armature closes on */
  kSlab(c,kx-34,k0-8,10,22,1,'#1d1d1c');circ(c,kx-29,k0-8,3.2,'#c8c4b8');circ(c,kx-30,k0-9,1.2,'#fff');
  /* the lamp housing and the lever's quadrant */
  kSlab(c,ERX.lev[0]-14,ERX.lev[1]-6,26,16,2,'#2c2b29');kBolt(c,ERX.lev[0]-8,ERX.lev[1]+4,2);
  kTag(c,kx+10,k1+24,'RELAY',8);
  ring(c,sx+sw-22,sy+92,9,9,'rgba(0,0,0,.6)',3);
  kLantern(c,W,H,170,400,430,.16);
  return ERART=v;
}
function erDraw(el,now){
  const c=el.cx,W=560,H=340,s=ER.step,a=ER.anim,calm=OPT.calm;c.drawImage(erArt(),0,0,W,H);
  const p1=s>1?1:s===1?a:0,p2=s>2?1:s===2?a:0,p3=s===3?a:0;
  /* the counterweight: hangs swaying, drops, lands on its springs and settles */
  const fall=kSeg(p1,0,.62),bounce=p1>.62&&!calm?Math.sin(kSeg(p1,.62,1)*Math.PI*2.2)*(1-kSeg(p1,.62,1))*7:0;
  const cwY=ERX.cwHang+(ERX.cwSeat-ERX.cwHang)*fall*fall+bounce*(p1>.62?-1:0),sway=s===0&&!calm?Math.sin(now*1.3)*2.2:0,cx=ERX.cw+sway;
  const squash=p1>.62?Math.max(0,bounce)*.6:0;
  for(const x of[ERX.cw-22,ERX.cw+22])kSpring(c,x,Math.max(250,Math.min(262,cwY+48))+squash,280,16,4,'#77736a');  /* buffer springs: they only take the weight when it lands */
  kRope(c,ERX.cw,22,cx,cwY-10,3,-cwY*.8);
  circ(c,ERX.cw,22,9,'#22211f');ring(c,ERX.cw,22,9,9,'#55524b',2);
  kShadow(c,cx-32,cwY+2,64,48,8,.75);
  for(let i=0;i<4;i++){const y=cwY+i*12;kSlab(c,cx-33,y,66,11,2,i%2?'#33322f':'#3a3935','metal',1)}
  kSlab(c,cx-4,cwY-14,8,62,1,'#4a4842');kRivet(c,cx,cwY-10,3);ring(c,cx,cwY-14,6,5,'#5a5750',2.4);
  kRust(c,cx-33,cwY,66,48,1719,.55);
  if(p1>.62&&p1<1&&!calm){const t=kSeg(p1,.62,1);for(let i=0;i<9;i++){const d=(i%2?1:-1)*(10+i*5)*t;circ(c,ERX.cw+d,cwY+50-t*10-(i%3)*3,2+t*4,'rgba(170,160,140,'+(.22*(1-t)).toFixed(3)+')')}}
  /* the sheave over the shaft: turns when the counterweight lowers and when the motor starts */
  const rot=fall*2.6+(s===3?kEase(kSeg(p3,.35,1))*5:s>3?5:0);
  const[hx,hy]=ERX.sh;kRope(c,hx-22,hy,hx-22,310,3,rot*20);kRope(c,hx+22,hy,hx+22,310,3,-rot*20);
  c.save();c.translate(hx,hy);circ(c,0,0,27,'#141312');ring(c,0,0,24,24,'#4b4943',4);ring(c,0,0,20,20,'#1b1a18',2);c.rotate(rot);
  for(let i=0;i<6;i++){c.save();c.rotate(i*TAU/6);rect(c,-1.6,4,3.2,17,'#3e3c37');c.restore()}circ(c,0,0,6,'#55524b');circ(c,-1.5,-1.5,2,'#8a867b');c.restore();
  /* the scissor gate: flat iron bars, riveted where they cross; it folds to the left with weight */
  const go=s>=3?kEaseIO(kSeg(p3,.38,1))*(calm?1:1)+(p3>.92&&!calm?Math.sin(kSeg(p3,.92,1)*Math.PI)*.02:0):0;
  const[g0,g1]=ERX.gate,n=11,span=(g1-g0)*(1-go*.86),q=span/(n-1);
  if(go>0){c.save();c.globalCompositeOperation='lighter';rglow(c,g0+span+(g1-g0-span)/2,300,90*go,'255,190,120',.12*go);c.restore()}
  const tiers=[[56,128],[128,206],[206,306]];
  for(let i=0;i<n-1;i++){const xa=g0+i*q,xb=xa+q;for(const[t0,t1]of tiers){line(c,[[xa,t0],[xb,t1]],'#0d0d0c',3.6);line(c,[[xa,t1],[xb,t0]],'#0d0d0c',3.6);
      line(c,[[xa,t0],[xb,t1]],'#45433e',2.2);line(c,[[xa,t1],[xb,t0]],'#3a3834',2.2);kRivet(c,(xa+xb)/2,(t0+t1)/2,1.5)}}
  for(let i=0;i<n;i++){const x=g0+i*q;kShadow(c,x-2,56,4,252,3,.7);c.fillStyle=kIron(c,x-2.5,0,x+2.5,0);c.fillRect(x-2.5,54,5,256);
    for(const y of[56,128,206,306])kRivet(c,x,y,1.8);circ(c,x,50,3,'#2a2926');circ(c,x-.8,49,1,'#77736a')}
  /* the fuse: a fibre cartridge with brass ferrules; it rides into the clips, which spring shut on it */
  const[fx,f0,f1]=ERX.fuse,seat=kEaseIO(kSeg(p2,0,.55));
  for(const y of[f0,f1]){const open=s===2&&p2<.5?2.5:0;kSlab(c,fx-11,y-4,22,8,1.5,'#8a6a34','metal',.6);
    for(const d of[-1,1]){c.fillStyle=kBrass(c,fx+d*(7+open),y-9,fx+d*(9+open),y+9,.05);c.fillRect(fx+d*(7+open)-(d<0?2.4:0),y-9,2.4,9)}kScrew(c,fx,y+1,2,.9)}
  if(s>=2){const fxp=fx+(1-seat)*48,fyp=(f0+f1)/2+(1-seat)*92,ang=(1-seat)*.7;c.save();c.translate(fxp,fyp);c.rotate(ang);
    kShadow(c,-6,-25,12,50,5,.6);c.fillStyle=kIron(c,-6,0,6,0);
    const g=c.createLinearGradient(-6,0,6,0);g.addColorStop(0,'#3a1c12');g.addColorStop(.4,'#8a4a32');g.addColorStop(1,'#2a120a');c.fillStyle=g;c.fillRect(-6,-20,12,40);
    txt(c,'30A',0,3,5,'rgba(230,210,170,.5)',F_TYPE);for(const y of[-24,16]){c.fillStyle=kBrass(c,-7,0,7,0);c.fillRect(-7,y,14,8);line(c,[[-7,y+4],[7,y+4]],'rgba(0,0,0,.35)',.6)}c.restore()}
  else{c.save();c.globalAlpha=.5;line(c,[[fx,f0+6],[fx,f1-6]],'rgba(0,0,0,.4)',1);c.restore()}
  /* the hinged cover swings shut over the fuse once it is seated */
  const cov=s>2?1:s===2?kEaseIO(kSeg(p2,.55,1)):0;
  if(cov>0){const w=56*Math.max(.04,Math.cos((1-cov)*Math.PI*.48)),x=fx-28;kShadow(c,x,f0-16,w,f1-f0+32,6,.6*cov);
    kSlab(c,x,f0-16,w,f1-f0+32,3,shade('#383632',-(1-cov)*.4),'metal',1);if(w>30){rr(c,x+w/2-8,(f0+f1)/2-12,16,24,2,'#0a0b0b');kGlass(c,x+w/2,(f0+f1)/2,11);kBolt(c,x+w-6,(f0+f1)/2,2.2)}
    line(c,[[x+1,f0-14],[x+1,f1+14]],'rgba(255,230,190,.12)',1)}
  /* the relay: the lever pulls the linkage, the armature snaps onto the coil, the contacts spark, the lamp warms */
  const[kx,k0]=ERX.coil,[hx2,hy2]=ERX.hinge,[lx,ly]=ERX.lev,pull=s>=3?kEaseIO(kSeg(p3,0,.3)):0,snap=s>=3?kSeg(p3,.26,.32):0;
  const la=-1.55-pull*.8,lex=lx+Math.cos(la)*58,ley=ly+Math.sin(la)*58,rx=lx+Math.cos(la)*22,ry=ly+Math.sin(la)*22;
  const arm=-.2*(1-snap)+(snap>=1&&p3<.4&&!calm?Math.sin(kSeg(p3,.32,.4)*Math.PI*3)*.025:0);
  /* linkage rod, armature crank to lever */
  kRope(c,hx2+3,hy2+8,rx,ry,2,0);line(c,[[hx2+3,hy2+8],[rx,ry]],'#8a6a34',1.6);circ(c,rx,ry,2.4,'#b89048');circ(c,hx2+3,hy2+8,2.4,'#b89048');
  /* the armature, hinged on the yoke */
  c.save();c.translate(hx2,hy2);c.rotate(-arm);kShadow(c,-68,-3,70,8,4,.6);kSlab(c,-68,-4,70,8,1.5,'#4a4843');rect(c,-70,-1,6,6,'#c8c4b8');c.restore();circ(c,hx2,hy2,3.6,'#25241f');circ(c,hx2-1,hy2-1,1.4,'#8a867b');
  if(snap>=1&&p3<.42&&!calm){const t=kSeg(p3,.32,.42);c.save();c.globalCompositeOperation='lighter';rglow(c,kx-30,k0-10,22*(1-t)+6,'190,215,255',.7*(1-t));
    for(let i=0;i<5;i++){const a=i*1.3+p3*40;line(c,[[kx-30,k0-10],[kx-30+Math.cos(a)*(8+i*2)*(1-t),k0-10+Math.sin(a)*(6+i)*(1-t)]],'rgba(220,235,255,'+(.8*(1-t)).toFixed(2)+')',.8)}c.restore()}
  /* the throw lever: blackened steel with an ebonite grip */
  c.save();c.lineCap='round';line(c,[[lx,ly],[lex,ley]],'#0b0b0a',6);line(c,[[lx,ly],[lex,ley]],'#5a5852',3.6);c.restore();
  const gx=lx+Math.cos(la)*64,gy=ly+Math.sin(la)*64;c.save();c.translate(gx,gy);c.rotate(la);kShadow(c,-8,-5,18,10,4,.6);rr(c,-8,-5,18,10,4,'#141210');rect(c,-5,-4,12,1.4,'rgba(255,240,220,.18)');c.restore();
  circ(c,lx,ly,6,'#1c1b19');circ(c,lx,ly,4,'#77736a');circ(c,lx-1,ly-1,1.5,'#c9c3b3');
  /* the pilot lamp */
  const lamp=s>=3?kSeg(p3,.3,.62)*(p3<.62&&!calm?.75+.25*Math.sin(now*40):1):0,[sx,sy,sw]=ERX.slate,px=sx+sw-22,py=sy+92;
  circ(c,px,py,7,lamp>0?'rgb('+(110+140*lamp|0)+','+(70+120*lamp|0)+','+(30+50*lamp|0)+')':'#1d1712');if(lamp>0){c.save();c.globalCompositeOperation='lighter';rglow(c,px,py,40,'255,190,110',.4*lamp);c.restore()}
  kGlass(c,px,py,7);for(let i=-1;i<=1;i++)line(c,[[px+i*4,py-8],[px+i*4,py+8]],'rgba(20,18,14,.8)',1);
  /* which job is next: a faint warm edge on the part you will work, never a floating frame */
  if(s<3){const R=[[ERX.cw-52,ERX.cwHang-24,104,ERX.cwSeat+62-ERX.cwHang],[ERX.fuse[0]-32,ERX.fuse[1]-20,64,ERX.fuse[2]-ERX.fuse[1]+40],[sx+6,ERX.coil[1]-30,sw-12,108]][s],k=calm?.3:.22+.12*Math.sin(now*3);
    if(ER.anim>=1||s===0){c.save();c.strokeStyle='rgba(232,207,150,'+k.toFixed(3)+')';c.lineWidth=1.5;c.setLineDash([2,4]);rr(c,R[0],R[1],R[2],R[3],6);c.stroke();c.restore()}}
}

/* ---------- the cage panel: a patinated brass plate in the cage's iron lattice ---------- */
let ESART=null;
function esArt(){
  if(ESART)return ESART;const W=520,H=380,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  /* the cage wall: iron lattice over the dark of the shaft */
  vxBack(c,W,H,['#1c1a17','#070606'],33);
  for(let x=-10;x<W;x+=26)for(const s of[-1,1]){line(c,[[x,0],[x+s*H*.6,H]],'#0b0b0a',4);line(c,[[x,0],[x+s*H*.6,H]],'#34322d',2)}
  for(let y=6;y<H;y+=58){kSlab(c,0,y,W,7,1,'#2e2c28');for(let x=13;x<W;x+=26)kRivet(c,x,y+3.5,1.6)}
  /* the plate */
  kShadow(c,70,14,380,352,14,.9);kSlab(c,70,14,380,352,8,'#6b5532','metal',.55);kRust(c,70,14,380,352,3301,.35);stain(c,70,14,380,352,'#2f4a3c',.35,3307);
  c.save();rr(c,82,26,356,328,5);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=1.5;c.stroke();rr(c,84,28,352,324,5);c.strokeStyle='rgba(255,230,170,.12)';c.lineWidth=1;c.stroke();c.restore();
  for(const[x,y]of[[90,34],[430,34],[90,346],[430,346]])kScrew(c,x,y,4.2,x*.03);
  /* the floor dial: enamel under glass in a brass bezel */
  c.save();c.translate(260,118);c.beginPath();c.arc(0,0,84,Math.PI,0);c.closePath();c.fillStyle='#1b1610';c.fill();
  c.beginPath();c.arc(0,0,78,Math.PI,0);c.closePath();c.clip();kEnamel(c,0,0,78,3311);c.restore();
  c.save();c.lineWidth=7;c.strokeStyle=kBrass(c,176,34,344,118);c.beginPath();c.arc(260,118,81,Math.PI,0);c.stroke();c.restore();kSlab(c,174,116,172,8,2,'#5e4a2a');
  for(let f=0;f<5;f++){const a=Math.PI+(f+.5)/5*Math.PI;txt(c,f?'B'+f:'L',260+Math.cos(a)*58,118+Math.sin(a)*58+4,11,'#2a1c10',F_OLD);
    for(let k=-2;k<=2;k++){const b=a+k*.06;line(c,[[260+Math.cos(b)*70,118+Math.sin(b)*70],[260+Math.cos(b)*(k?74:77),118+Math.sin(b)*(k?74:77)]],'#3a2a18',k?.6:1.2)}}
  txt(c,'CAGE',260,100,7,'rgba(42,28,16,.7)',F_TYPE);
  /* collars for the four floor buttons and the landing button, and the seal recesses */
  [[160,190],[230,190],[290,190],[360,190],[260,262]].forEach(([x,y],i)=>{circ(c,x+1,y+2,25,'rgba(0,0,0,.5)');circ(c,x,y,24,'#1a140c');kBezel(c,x,y,22,4);if(i<4){circ(c,x,y+34,6,'#120d08');kBezel(c,x,y+34,6,2)}});
  kShadow(c,150,296,220,46,6,.7);kSlab(c,150,296,220,46,5,'#26221d','metal',1);
  for(let i=0;i<4;i++){const x=180+i*53;circ(c,x,319,15,'#0b0907');ring(c,x,319,15,15,'rgba(255,230,180,.12)',1);ring(c,x,320,13,13,'rgba(0,0,0,.6)',2)}
  txt(c,'INSPECTION SEALS',260,356,7,'rgba(40,26,12,.75)',F_TYPE);
  kLantern(c,W,H,260,420,420,.12);
  return ESART=v;
}
function esDraw(el,now){
  const c=el.cx,W=520,H=380,e=e9S();c.drawImage(esArt(),0,0,W,H);
  const na=Math.PI+(e.at+.5)/5*Math.PI+(OPT.calm?0:Math.sin(now*9)*.008);
  c.save();c.translate(260,118);c.lineCap='round';line(c,[[1,2],[Math.cos(na)*68+1,Math.sin(na)*68+2]],'rgba(0,0,0,.35)',3);line(c,[[-Math.cos(na)*10,-Math.sin(na)*10],[Math.cos(na)*68,Math.sin(na)*68]],'#2a120a',2.4);
  circ(c,0,0,6,'#2a2016');circ(c,0,0,4,'#9a7a46');c.restore();
  c.save();c.beginPath();c.arc(260,118,78,Math.PI,0);c.closePath();c.clip();kGlass(c,260,118,78);c.restore();
  const btn=(x,y,lab,down,dim)=>{const r=17,dy=down?1.5:0;circ(c,x,y+dy,r,dim?'#3a2e1e':'#2a2014');c.save();c.translate(x,y+dy);
    c.fillStyle=kBrass(c,-r,-r,r*.6,r,down?.35:dim?.5:0);c.beginPath();c.arc(0,0,r-1.5,0,TAU);c.fill();ring(c,0,0,r-5,r-5,'rgba(0,0,0,.25)',1);
    if(!down)circ(c,-r*.35,-r*.4,r*.25,'rgba(255,245,215,.22)');c.restore();txt(c,lab,x,y+dy+4,12,down?'#1a1008':'#2a1c0c',F_OLD)};
  [[160,190],[230,190],[290,190],[360,190]].forEach(([x,y],i)=>{const f=i+1,here=f===e.at;btn(x,y,'B'+f,here,0);
    /* the jewel under each button: lit once that floor's seal sits in the plate */
    const on=e.tok[i];circ(c,x,y+34,4.5,on?'#d9a050':'#2a1a10');if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,x,y+34,14,'255,180,90',OPT.calm?.3:.26+.06*Math.sin(now*2+i));c.restore()}kGlass(c,x,y+34,4.5);
    if(here){kTagMini(c,x,y-32,'HERE')}});
  const lock=eTok()<4;btn(260,262,'L',e.at===0,lock);
  if(lock){c.save();c.translate(260,262);kShadow(c,-36,-11,72,22,5,.7);kSlab(c,-36,-11,72,22,3,'#3a3936');for(let i=0;i<4;i++){const x=-24+i*16;circ(c,x,0,5,e.tok[i]?'#a88a4a':'#0c0c0b');ring(c,x,0,5,5,'rgba(0,0,0,.6)',1)}kRivet(c,-31,0,1.6);kRivet(c,31,0,1.6);c.restore()}
  for(let i=0;i<4;i++){const x=180+i*53;if(!e.tok[i])continue;c.save();c.translate(x,319);kShadow(c,-12,-12,24,24,4,.6);
    c.fillStyle=kBrass(c,-13,-13,13,13);c.beginPath();c.arc(0,0,13,0,TAU);c.fill();ring(c,0,0,10,10,'rgba(60,40,15,.7)',1.2);for(let k=0;k<12;k++){const a=k/12*TAU;line(c,[[Math.cos(a)*11,Math.sin(a)*11],[Math.cos(a)*12.6,Math.sin(a)*12.6]],'rgba(60,40,15,.6)',.8)}
    txt(c,'B'+(i+1),0,3,8,'#2a1c10',F_OLD);c.restore()}
}
function kTagMini(c,x,y,t){c.save();c.font='7px '+F_TYPE;const w=c.measureText(t).width+10;rr(c,x-w/2,y-7,w,11,2,'rgba(20,14,8,.85)');txt(c,t,x,y+1.5,7,'#e8d8b0',F_TYPE);c.restore()}

/* ---------- the shaft console: an oak cabinet with brass-bezelled gauges ---------- */
let ETCON=null;
function etConsole(){
  if(ETCON)return ETCON;const W=240,H=400,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  block(c,0,0,W,H,'#2a1e14','wood',.9,1);for(let x=0;x<W;x+=24)line(c,[[x,0],[x,H]],'rgba(0,0,0,.45)',1);
  kShadow(c,10,10,220,380,10,.9);kSlab(c,10,10,220,380,6,'#5d4a2e','metal',.55);kRust(c,10,10,220,380,3401,.3);stain(c,10,10,220,380,'#2f4a3c',.3,3403);
  for(const[x,y]of[[20,20],[220,20],[20,380],[220,380]])kScrew(c,x,y,3.4,x*.07);
  c.save();rr(c,16,16,208,368,4);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=1.2;c.stroke();c.restore();
  kLantern(c,W,H,40,420,300,.1);
  return ETCON=v;
}
function eDial(c,x,y,r,v,red,lab,warn,green){
  circ(c,x+1,y+3,r+6,'rgba(0,0,0,.5)');circ(c,x,y,r+3,'#120d08');
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();kEnamel(c,x,y,r,Math.round(x+y));c.restore();
  c.save();c.translate(x,y);const A=t=>Math.PI*.75+t*Math.PI*1.5;
  for(const[a,b]of red){c.save();c.beginPath();c.arc(0,0,r-3,A(a),A(b));c.arc(0,0,r-13,A(b),A(a),true);c.closePath();c.clip();c.fillStyle='rgba(140,36,24,.32)';c.fillRect(-r,-r,2*r,2*r);
    c.strokeStyle='#5a1a10';c.lineWidth=1.1;for(let i=-r;i<r;i+=5){c.beginPath();c.moveTo(i,-r);c.lineTo(i+r,r);c.stroke()}c.restore()}
  if(green)for(const[a,b]of green){c.beginPath();c.arc(0,0,r-7,A(a),A(b));c.strokeStyle='rgba(40,72,44,.65)';c.lineWidth=4;c.stroke()}
  for(let i=0;i<=20;i++){const a=A(i/20),k=i%10?i%2?4:7:11;line(c,[[Math.cos(a)*(r-2),Math.sin(a)*(r-2)],[Math.cos(a)*(r-k),Math.sin(a)*(r-k)]],'#2a1d10',i%2?.6:1.1)}
  txt(c,lab,0,r*.5,7,warn?'#7a1a0c':'#3a2a18',F_TYPE);
  const a=A(v);c.lineCap='round';line(c,[[1,2],[Math.cos(a)*(r-9)+1,Math.sin(a)*(r-9)+2]],'rgba(0,0,0,.3)',2.6);line(c,[[-Math.cos(a)*8,-Math.sin(a)*8],[Math.cos(a)*(r-9),Math.sin(a)*(r-9)]],'#2a120a',2.2);
  circ(c,0,0,4.5,'#2a2016');circ(c,0,0,2.8,'#9a7a46');c.restore();
  kBezel(c,x,y,r+1.5,4);kGlass(c,x,y,r);
}

/* ---------- the chapel balance: a brass beam on a turned pillar, carved stones on chains ---------- */
function blArt(){
  if(BLART)return BLART;const v=mkCv(BLW*2,BLH*2),c=v.getContext('2d');c.scale(2,2);
  vgrad(c,0,0,BLW,BLH,[[0,'#151318'],[1,'#09080a']]);
  /* the stone arch: dressed blocks, deep mortar, a darker recess */
  c.save();c.beginPath();c.moveTo(40,BLH);c.lineTo(40,150);c.arc(300,150,260,Math.PI,0);c.lineTo(560,BLH);c.closePath();c.clip();
  block(c,0,0,BLW,BLH,'#2a2830','stone',1);kRust(c,0,0,BLW,BLH,3501,.2);
  for(let y=150;y<BLH;y+=34){line(c,[[40,y],[560,y]],'rgba(0,0,0,.55)',2);for(let x=(y/34%2)*30+40;x<560;x+=60)line(c,[[x,y],[x,y+34]],'rgba(0,0,0,.5)',2)}
  for(let i=0;i<13;i++){const a=Math.PI+i/12*Math.PI;line(c,[[300+Math.cos(a)*200,150+Math.sin(a)*200],[300+Math.cos(a)*260,150+Math.sin(a)*260]],'rgba(0,0,0,.5)',2)}
  c.restore();c.save();c.beginPath();c.arc(300,150,200,Math.PI,0);c.lineTo(500,BLH);c.lineTo(100,BLH);c.closePath();c.clip();vgrad(c,0,0,BLW,BLH,[[0,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,.15)']]);c.restore();
  /* candles on iron sconces either side */
  for(const x of[110,490]){kSlab(c,x-14,92,28,6,1,'#2a2826');line(c,[[x,98],[x+(x<300?-10:10),118]],'#2a2826',3);candle(c,x,64,28,'#d8ccaa',4)}
  /* the pillar: turned brass on a stone plinth */
  kShadow(c,246,298,108,24,10,.9);kSlab(c,262,298,76,12,2,'#5a5650','stone',1);kSlab(c,250,308,100,14,2,'#4a4743','stone',1);
  c.save();c.beginPath();c.rect(290,118,20,182);c.clip();c.fillStyle=kBrass(c,290,0,310,0);c.fillRect(290,118,20,182);c.restore();
  for(const y of[150,210,270]){c.fillStyle=kBrass(c,286,0,314,0,.1);rr(c,286,y,28,7,3);c.fill();line(c,[[287,y+7],[313,y+7]],'rgba(0,0,0,.5)',1)}
  c.fillStyle=kBrass(c,280,0,320,0,.05);rr(c,280,290,40,10,3);c.fill();
  /* the equilibrium scale the needle swings over */
  c.save();c.translate(BLP[0],BLP[1]);c.beginPath();c.arc(0,0,74,Math.PI/2-.32,Math.PI/2+.32);c.arc(0,0,58,Math.PI/2+.32,Math.PI/2-.32,true);c.closePath();
  c.fillStyle='#d7cdb2';c.fill();c.strokeStyle='#3a2a18';c.lineWidth=1;c.stroke();
  for(let i=-6;i<=6;i++){const a=Math.PI/2+i*.05;line(c,[[Math.cos(a)*74,Math.sin(a)*74],[Math.cos(a)*(i?68:62),Math.sin(a)*(i?68:62)]],'#3a2a18',i?.7:1.6)}c.restore();
  /* the tray: oak, lined with worn red felt */
  kShadow(c,90,BLTY-14,420,56,10,.9);kSlab(c,90,BLTY-14,420,56,6,'#3a2616','wood',1);
  c.save();rr(c,100,BLTY-6,400,40,4);c.clip();c.fillStyle='#3a1414';c.fillRect(100,BLTY-6,400,40);grain(c,'cloth',100,BLTY-6,400,40,1);vgrad(c,100,BLTY-6,400,40,[[0,'rgba(0,0,0,.5)'],[.3,'rgba(0,0,0,0)']]);c.restore();
  BLTRAY.forEach((x,i)=>{oval(c,x,BLTY+30,30,6,'rgba(0,0,0,.4)');txt(c,String(i+1),x-38,BLTY+34,9,'rgba(225,190,120,.55)',F_OLD)});
  /* the lever's quadrant */
  kShadow(c,558,258,30,72,6,.8);kSlab(c,558,258,30,72,3,'#2c2a27');rect(c,569,268,8,52,'#060505');for(let y=272;y<320;y+=9)line(c,[[562,y],[567,y]],'rgba(200,170,110,.4)',1);
  kBolt(c,563,262,2.2);kBolt(c,583,326,2.2);kTag(c,573,336,'LEVER',7);
  kLantern(c,BLW,BLH,300,460,420,.1);
  return BLART=v;
}
function blStone(c,x,y,w,a,lift){
  const[W,H]=blSize(w),s=w;
  c.save();c.translate(x,y);c.rotate(a||0);
  if(lift){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(4,H+14,W*.55,5,0,0,TAU);c.fill()}
  /* the iron eye it hangs by */
  ring(c,0,-3,5,5,'#151413',3);ring(c,0,-3,5,5,'#5a5650',1.6);rect(c,-2,1,4,4,'#2a2826');
  kShadow(c,-W/2+2,5,W-4,H-2,5,.6);
  c.save();c.beginPath();const k=5+s;c.moveTo(-W/2+k,3);c.lineTo(W/2-k*.6,3);c.quadraticCurveTo(W/2,3,W/2,3+k);c.lineTo(W/2-1,3+H-k);c.quadraticCurveTo(W/2-1,3+H,W/2-k,3+H);
  c.lineTo(-W/2+k*.7,3+H);c.quadraticCurveTo(-W/2,3+H,-W/2+1,3+H-k);c.lineTo(-W/2,3+k*.8);c.quadraticCurveTo(-W/2,3,-W/2+k,3);c.closePath();c.clip();
  c.fillStyle=['#6e6a62','#646058','#5a5650','#504c47'][s];c.fillRect(-W/2,3,W,H);grain(c,'stone',-W/2,3,W,H,.55,s*40,s*20);
  vgrad(c,-W/2,3,W,H,[[0,'rgba(255,245,225,.18)'],[.25,'rgba(255,245,225,0)'],[1,'rgba(0,0,0,.45)']]);c.restore();
  /* the number, cut into the face */
  c.font=(13+s*3)+'px '+F_OLD;c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(0,0,0,.7)';c.fillText(String(BW[w]),0,3+H/2);c.fillStyle='rgba(235,225,205,.55)';c.fillText(String(BW[w]),.7,3+H/2+1);
  c.textBaseline='alphabetic';c.restore();
}
/* a hanging chain of oval links */
function kChain(c,x0,y0,x1,y1){const L=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(L/6)),a=Math.atan2(y1-y0,x1-x0);
  for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;c.save();c.translate(x,y);c.rotate(a);if(i%2){line(c,[[-3,0],[3,0]],'#5a5650',1.6)}else{ring(c,0,0,3.8,2.2,'#141312',2.4);ring(c,0,0,3.8,2.2,'#6a665e',1.2)}c.restore()}}
function blDraw(){
  const c=BL.cx,now=performance.now()/1000;c.drawImage(blArt(),0,0,BLW,BLH);
  const h=bHooks();
  /* candle flames */
  for(const x of[110,490])flame(c,x,64,1.3);c.save();c.globalCompositeOperation='lighter';for(const x of[110,490])rglow(c,x,58,90,'255,170,90',OPT.calm?.1:.09+.02*Math.sin(now*7+x));c.restore();
  /* the equilibrium needle, hanging from the beam's boss */
  const lvl=Math.abs(BL.th)<.004&&Math.abs(BL.thv)<.01;
  c.save();c.translate(BLP[0],BLP[1]);c.rotate(BL.th);c.lineCap='round';line(c,[[1,2],[1,72]],'rgba(0,0,0,.35)',2.4);line(c,[[0,0],[0,72]],lvl?'#e8cf86':'#2a1a0c',1.8);poly(c,[[-3,64],[3,64],[0,74]],lvl?'#e8cf86':'#2a1a0c');c.restore();
  /* the beam: a tapered brass bar with an engraved boss */
  const ca=Math.cos(BL.th),sa=Math.sin(BL.th);c.save();c.translate(BLP[0],BLP[1]);c.rotate(BL.th);
  kShadow(c,-232,0,464,6,6,.6);c.fillStyle=kBrass(c,0,-7,0,7);c.beginPath();c.moveTo(-232,-3);c.lineTo(-30,-7);c.lineTo(30,-7);c.lineTo(232,-3);c.lineTo(232,3);c.lineTo(30,6);c.lineTo(-30,6);c.lineTo(-232,3);c.closePath();c.fill();
  c.strokeStyle='rgba(30,18,6,.7)';c.lineWidth=.8;c.stroke();line(c,[[-228,-2],[228,-2]],'rgba(255,240,200,.25)',.6);
  for(const x of[-232,232]){c.fillStyle=kBrass(c,x-6,-6,x+6,6,.1);c.beginPath();c.arc(x,0,5,0,TAU);c.fill()}
  c.fillStyle=kBrass(c,-14,-14,14,14);c.beginPath();c.arc(0,0,13,0,TAU);c.fill();ring(c,0,0,9,9,'rgba(40,25,8,.6)',1);circ(c,0,0,3,'#2a1a0c');
  [-2,-1,1,2].forEach(d=>{const x=d*110;line(c,[[x,-6],[x,6]],'rgba(30,18,6,.8)',1.2);txt(c,Math.abs(d)===2?'II':'I',x,-12,10,'#d8b468',F_OLD)});
  const gx=Math.sin(now*.7)*120;c.fillStyle='rgba(255,225,170,.22)';c.beginPath();c.ellipse(gx,-3,14,1.6,0,0,TAU);c.fill();c.restore();
  /* the knife edge and its catch */
  poly(c,[[BLP[0]-9,BLP[1]+9],[BLP[0]+9,BLP[1]+9],[BLP[0],BLP[1]-2]],'#1a1815');
  if(BL.anim&&BL.anim.k==='lock'){const p=Math.min(1,(now-BL.anim.t0)/.9);for(const s of[-1,1])kSlab(c,BLP[0]+s*(26-p*14)-5,BLP[1]-5,10,10,1,'#6f6a62')}
  else if(bLocked())for(const s of[-1,1])kSlab(c,BLP[0]+s*12-5,BLP[1]-5,10,10,1,'#6f6a62');
  /* hooks, chains and what hangs on them */
  for(let i=0;i<4;i++){const[x,y]=blHook(i),[sx,sy]=blStoneAt(i);
    c.save();c.lineCap='round';line(c,[[x,y+1],[x,y+5]],'#141312',3);c.strokeStyle='#141312';c.lineWidth=3;c.beginPath();c.moveTo(x,y+5);c.quadraticCurveTo(x+6,y+9,x,y+13);c.stroke();
    c.strokeStyle='#6a665e';c.lineWidth=1.4;c.beginPath();c.moveTo(x,y+5);c.quadraticCurveTo(x+6,y+9,x,y+13);c.stroke();c.restore();
    if(h[i]>=0){kChain(c,x,y+13,sx,sy-8);blStone(c,sx,sy,h[i],BL.sw[i])}
    else{c.strokeStyle='rgba(225,190,120,.22)';c.setLineDash([3,4]);c.beginPath();c.arc(x,y+46,16,0,TAU);c.stroke();c.setLineDash([]);
      if(BL.held!==null){const near=Math.hypot(BL.px-x,BL.py-(y+46))<44;c.strokeStyle=near?'rgba(232,207,134,.8)':'rgba(201,162,74,.4)';c.lineWidth=near?2:1;c.beginPath();c.arc(x,y+46,18,0,TAU);c.stroke()}}
    txt(c,String(i+1),x,y-22,9,'rgba(225,190,120,.6)',F_OLD)}
  BW.forEach((v,w)=>{if(!bGot()[w]||h.includes(w)||BL.held===w)return;blStone(c,BLTRAY[w],BLTY-8,w,0)});
  /* the lever: blackened iron, a turned grip */
  const la=.18-BL.lev*.9;c.save();c.translate(573,318);c.rotate(la);c.lineCap='round';line(c,[[0,0],[0,-78]],'#0b0b0a',7);line(c,[[0,0],[0,-78]],'#55524b',4);
  rr(c,-6,-96,12,20,5,'#2a1210');rect(c,-3,-93,2,14,'rgba(255,200,170,.2)');c.restore();circ(c,573,318,5,'#1a1917');circ(c,572,317,2,'#8a867b');
  if(BL.held!==null)blStone(c,BL.px,BL.py-18,BL.held,Math.sin(now*3)*.05,1);
}
/* a porcelain insulator ring round a terminal */
function kPorcelainRing(c,x,y,r){const g=c.createRadialGradient(x-r*.4,y-r*.4,2,x,y,r);g.addColorStop(0,'#f0eadc');g.addColorStop(.7,'#c8c0ae');g.addColorStop(1,'#7a7262');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r-2,0,TAU);c.fill();ring(c,x,y,r-2,r-2,'rgba(40,35,25,.6)',1);ring(c,x,y,r-8,r-8,'rgba(60,50,35,.3)',1)}
