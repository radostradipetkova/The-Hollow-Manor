/* ================= ART: FURNITURE =================
   Each drawing keeps the footprint of the object it belongs to. Still parts are baked into sprites
   with stamp(); only what moves or changes is drawn every frame. */
const OAK='#6b452a',WAL='#4c2f1e',PINE='#8a6238',IRON='#4b5054',SLATE='#56606a';
/* a pickup: something small and real, with a glint to find it by */
const GLOW=[]; /* filled while objects draw, spent by the light pass, so glints survive the dark */
function gleam(c,x,y,ph=0,col='255,238,190'){if(c===ctx)GLOW.push([x,y,ph,col]);else gleamDraw(c,x,y,ph,col)}
function gleamDraw(c,x,y,ph,col){
  const p=(time*.7+ph)%1.9,k=p<.9?Math.sin(p/.9*Math.PI):0;
  c.save();c.globalCompositeOperation='lighter';rglow(c,x,y,15,col,.2+.2*k);
  if(k>0){c.globalAlpha=k;c.fillStyle='rgb('+col+')';c.translate(x,y);c.rotate(p*.5);for(let i=0;i<2;i++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(-6.5*k,0);c.quadraticCurveTo(0,0,0,-.9);c.quadraticCurveTo(0,0,6.5*k,0);c.quadraticCurveTo(0,0,0,.9);c.fill()}}
  c.restore();
}
/* state lamp: shape changes with state too, so it never relies on colour alone */
function lampDot(c,x,y,on,r=2.6,col){circ(c,x,y,r+1.1,'#0d0e10');const k=col||(on?'127,227,160':'190,66,52');circ(c,x,y,r,'rgba('+k+','+(on?.95:.6)+')');if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,x,y,r*5,k,.5);c.restore()}circ(c,x-r*.3,y-r*.35,r*.3,'rgba(255,255,255,.75)')}
const legs=(c,w,y,h,col,ins=3)=>{for(const x of[ins,w-ins-4])block(c,x,y,4,h,col,'wood',.6)};
/* ---------- manor ---------- */
function drawRocker(c,o){
  const x=o.x+22,y=o.y+40,a=Math.sin(time*(1.4+(T.dread||0)*.5))*(.04+(T.dread||0)*.018),pale=roomId==='nursery';
  oval(c,x,y+2,21,5,'rgba(0,0,0,.45)');c.save();c.translate(x,y);c.rotate(a);
  stamp(c,'rock'+pale,-20,-48,40,52,d=>{const k=pale?'#8f7359':'#5d3d26';d.translate(20,48);
    d.strokeStyle=shade(k,-.4);d.lineWidth=2.8;d.beginPath();d.moveTo(-19,-1);d.quadraticCurveTo(0,7,19,-1);d.stroke();
    for(const s of[-1,1]){line(d,[[s*13,-14],[s*14,2]],shade(k,-.25),3);line(d,[[s*14,-44],[s*13.4,-14]],k,3.4);circ(d,s*14,-45,2.3,k)}
    for(let i=-2;i<3;i++)line(d,[[i*4.6,-41],[i*4.6,-17]],shade(k,-.1),1.7);
    rr(d,-15,-46,30,6.4,3,k);block(d,-15.5,-18,31,8,shade(k,.06),'wood',.8);rect(d,-15.5,-10.4,31,2.4,shade(k,-.5));
    for(const s of[-1,1])line(d,[[s*14,-28],[s*18,-27],[s*17.5,-15]],shade(k,.05),2.6);
    rr(d,-11,-20.6,22,5,2.4,pale?'#a5848c':'#6a2a30');oval(d,0,-18.6,7,1.5,'rgba(0,0,0,.3)')},{pad:8});
  c.restore();
}
function drawPlant(c,o){
  stamp(c,'roses',o.x,o.y,40,40,(d)=>{oval(d,20,38,17,4,'rgba(0,0,0,.4)');
    oval(d,20,16,17,6,OAK);grain(d,'wood',3,10,34,12,.8);oval(d,20,15,15,4.8,shade(OAK,.1));line(d,[[20,20],[20,34]],shade(OAK,-.2),4);for(const s of[-1,0,1])line(d,[[20,32],[20+s*12,38]],shade(OAK,-.3),3);
    const g=d.createLinearGradient(12,0,28,0);g.addColorStop(0,'#2c3f4a');g.addColorStop(.35,'#8fa9b1');g.addColorStop(1,'#233039');d.fillStyle=g;d.beginPath();d.moveTo(16,-4);d.bezierCurveTo(9,4,12,14,16,16);d.lineTo(24,16);d.bezierCurveTo(28,14,31,4,24,-4);d.closePath();d.fill();line(d,[[22,-3],[19,4],[23,9],[21,15]],'#0c1216',.9);
    const r=rng(5);for(let i=0;i<8;i++){const a=-2.5+i*.62,l=14+r()*9,x=20+Math.sin(a*.62)*l*.9,y=-4-l*.75;d.strokeStyle='#3a3a26';d.lineWidth=1;d.beginPath();d.moveTo(20,-3);d.quadraticCurveTo(20,y+6,x,y);d.stroke();oval(d,x-3,y+5,2.6,1.2,'#39442b',.8);for(let k=0;k<5;k++)oval(d,x+Math.cos(k*1.3)*1.7,y+Math.sin(k*1.3)*1.4,2.2,1.6,k%2?'#4d1119':'#6e1e28',k);circ(d,x,y,1,'#2a0a0e')}
    for(const[x,y]of[[8,36],[30,37],[14,17]])oval(d,x,y,2,1,'#6e1e28',x)},{pad:26});
  const p=(time*.32)%1;if(p<.8){const k=p/.8;c.save();c.globalAlpha=Math.min(1,(1-k)*3);oval(c,o.x+28+Math.sin(k*9)*5,o.y-14+k*50,2,1.1,'#7d2630',k*8);c.restore()}
}
/* fire as rising, cooling gas: soft blobs that shrink, drift and redden */
const BLOB=[['255,236,170','255,170,60'],['255,176,66','255,96,20'],['236,84,22','150,30,8']].map(([a,b])=>()=>tile('blob'+a,()=>{const cv=mkCv(64,64),c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba('+a+',.95)');g.addColorStop(.4,'rgba('+b+',.5)');g.addColorStop(1,'rgba('+b+',0)');c.fillStyle=g;c.fillRect(0,0,64,64);return cv}));
function fireBody(c,x,y,w,h,k=1){
  for(let i=0;i<30;i++){const s=(i*.618)%1,p=(time*(.85+s*.5)+i*.37)%1,e=1-Math.abs(s-.5)*1.5,r=(9.5-p*6.4)*(.7+s*.5)*Math.min(1,w/40),px=x+(s-.5)*w*(1-p*.5)+Math.sin(time*4+i*2+p*5)*3*p,py=y-2-p*h*e*k;c.globalAlpha=(p<.12?p/.12:1-p)*.62;c.drawImage(BLOB[p<.28?0:p<.6?1:2](),px-r,py-r*1.5,r*2,r*3)}c.globalAlpha=1;
}
function drawFire(c){
  stamp(c,'grate',286,30,68,36,d=>{for(let i=0;i<3;i++){d.save();d.translate(14+i*17,25-(i%2)*3);d.rotate((i-1)*.12);block(d,-11,-4,24,7.5,'#2a1a12','wood',1);oval(d,13,0,2.2,3.7,'#5e4028');d.restore()}
    for(let x=8;x<62;x+=7.4)rect(d,x,17,2,14,'#17181b');rect(d,5,18,58,2.4,'#24262a');rect(d,5,28,58,2.6,'#24262a');for(const x of[5,61]){rect(d,x,10,3,24,'#2d3034');brass(d,x+1.5,9,2.6)}},{pad:4});
  c.save();c.beginPath();c.moveTo(288,64);c.lineTo(288,34);c.quadraticCurveTo(320,18,352,34);c.lineTo(352,64);c.clip();c.globalCompositeOperation='lighter';
  rglow(c,320,52,38,'255,96,24',.5+.08*Math.sin(time*7));
  fireBody(c,320,57,46,30);
  for(let i=0;i<6;i++){const p=(time*.6+i*.37)%1;c.globalAlpha=1-p;circ(c,302+i*7+Math.sin(p*9+i)*4,54-p*30,.7,'#ffc76a')}
  c.restore();
}
function drawBook(c,o){
  if(S.page){stamp(c,'bookgap',o.x,o.y,20,46,d=>{rect(d,1,6,16,30,'#060302')},{pad:2,tex:null,lit:0});return}
  stamp(c,'bookred',o.x,o.y,20,46,d=>{rect(d,3,40,17,3,'rgba(0,0,0,.6)');hgrad(d,2,2,15,39,[[0,'#3c0a14'],[.35,'#93253a'],[1,'#420b15']]);for(const y of[6,12,30,36])rect(d,2,y,15,1.4,'#c9a24a');damask(d,9.5,21,.62,'#c9a24a')},{pad:5,tex:'cloth'});
  gleam(c,o.x+14,o.y+9,.3);
}
function drawDesk(c,o){
  stamp(c,'desk',o.x,o.y,o.w,o.h,(d,w,h)=>{
    carcass(d,w,h,22,'#6f4527',{lift:4});for(const x of[5,w-41]){panel(d,x,h-20,36,8.4);panel(d,x,h-10,36,8);brass(d,x+18,h-16,1.4);brass(d,x+18,h-6,1.4)}rect(d,44,h-20,32,20,'#130a06');
    rr(d,20,0,62,24,1.5,'#2d4034');grain(d,'cloth',20,0,62,24,.6);d.strokeStyle='#a98440';d.lineWidth=.6;d.strokeRect(21.5,1.5,59,21);
    openBook(d,32,3,34,19);sheet(d,84,9,11,14,{rot:.3,lines:5});sheet(d,5,6,10,13,{rot:-.25,lines:4});
    circ(d,76,6,2.8,'#15171c');line(d,[[77,5],[86,-6]],'#cfc6ae',1);rect(d,91,12,9,2,'#8a6a34');rr(d,93,2,5,11,1,'#8a6a34')},{pad:10});
  rglow(c,o.x+95.5,o.y-5,16,'255,200,110',.35);flame(c,o.x+95.5,o.y-1,1);c.strokeStyle='rgba(220,235,240,.35)';c.lineWidth=.8;c.beginPath();c.ellipse(o.x+95.5,o.y-6,3.6,7.5,0,0,TAU);c.stroke();
}
function drawArmchair(c,o){
  stamp(c,'arm',o.x,o.y,o.w,o.h,(d,w,h)=>{const k='#6d2c33';
    for(const x of[2,w-7])rect(d,x,h-5,5,6,WAL);
    rr(d,3,-12,w-6,38,[15,15,4,4],shade(k,-.12));grain(d,'cloth',3,-12,w-6,38,.8);for(let j=0;j<3;j++)for(let i=0;i<4-j%2;i++){const x=14+i*9.4+(j%2)*4.7,y=-3+j*8.4;circ(d,x,y,3.6,'rgba(0,0,0,.2)');circ(d,x,y,1,'#b98f42')}
    d.strokeStyle='#4c2f1e';d.lineWidth=2.2;d.beginPath();d.roundRect(3,-12,w-6,38,[15,15,4,4]);d.stroke();
    rr(d,8,22,w-16,20,4,shade(k,.08));oval(d,w/2,30,13,6,'rgba(0,0,0,.26)');rr(d,6,39,w-12,14,2,shade(k,-.36));
    for(const x of[-4,w-9]){rr(d,x,12,13,h-16,6,k);rr(d,x+1.6,13,9.8,8,4,shade(k,.16));grain(d,'cloth',x,12,13,h-16,.7);rr(d,x+2,h-14,9,10,2,shade(k,-.4))}
    for(let x=8;x<w-8;x+=3)rect(d,x,h-5,1.4,4,'#b98f42')},{pad:18});
}
const TABLE_WAX=[0,3,1,4,2,3,1];
function drawTable(c,o){
  stamp(c,'table',o.x,o.y,o.w,o.h,(d,w,h)=>{
    rect(d,0,50,w,14,'#3a0f16');for(let x=0,i=0;x<w;x+=12,i++)hgrad(d,x,48,12,15+(i%2)*2,[[0,'#2a0a10'],[.45,'#7c2a33'],[1,'#2a0a10']]);
    rr(d,-3,-4,w+6,56,2,'#7a2932');grain(d,'cloth',-3,-4,w+6,56,1);d.strokeStyle='#b08d54';d.lineWidth=1;d.strokeRect(1,0,w-2,48);for(let x=12;x<w;x+=18)damask(d,x,24,.95,'rgba(176,90,80,.28)');
    for(let i=0;i<7;i++){const x=22+i*32;oval(d,x,41,11,5,'rgba(0,0,0,.35)');oval(d,x,40,10.4,4.6,'#c9c3b2');oval(d,x,39.6,7,3,'#a9a292');line(d,[[x-13,37],[x-13,44]],'#b9b7ac',.9);line(d,[[x+13,37],[x+13,44]],'#b9b7ac',.9)}
    for(const x of[38,102,166,214]){oval(d,x,8,10,4,'#6f6f72');oval(d,x,7,9,3.2,'#a3a2a0');for(let k=0;k<4;k++)circ(d,x-4+k*2.7,5.6,2,['#3c2a1a','#4d3a1e','#2b2a18'][k%3])}
    for(const x of[70,134,198]){poly(d,[[x-2.6,5],[x+2.6,5],[x+.6,12],[x-.6,12]],'rgba(200,215,215,.4)');line(d,[[x,12],[x,17]],'rgba(200,215,215,.5)',.8);oval(d,x,17,2.6,1,'rgba(200,215,215,.5)')}
    for(let i=0;i<7;i++){const x=22+i*32;oval(d,x,32,6.6,2.6,'#8a6a34');oval(d,x,31,4.6,1.7,'#d9ceb2');candle(d,x,14+TABLE_WAX[i],17-TABLE_WAX[i],'#e2d7ba',2.6)}},{pad:8});
  for(let i=0;i<7;i++)flame(c,o.x+22+i*32,o.y+13+TABLE_WAX[i],1.05);
}
function drawChair(c,o,bottom){
  stamp(c,'chair'+bottom,o.x,o.y,o.w,o.h,(d,w,h)=>{const k='#50301c';
    const back=(y)=>{rr(d,1,y,w-2,24,[7,7,1,1],k);rr(d,5,y+4,w-10,16,[4,4,0,0],'#6d2a31');grain(d,'cloth',5,y+4,w-10,16,.8);d.strokeStyle='rgba(255,220,170,.22)';d.lineWidth=.8;d.beginPath();d.roundRect(1.4,y+.4,w-2.8,23,[7,7,1,1]);d.stroke();circ(d,w/2,y-.4,2.4,shade(k,.2))};
    if(!bottom){back(-12);rr(d,2,10,w-4,15,3,'#7a323a');grain(d,'cloth',2,10,w-4,15,.8);rect(d,2,24,w-4,4,shade(k,-.2));for(const x of[2,w-6])rect(d,x,27,4,6,shade(k,-.35))}
    else{rr(d,2,0,w-4,14,3,'#7a323a');back(7);for(const x of[2,w-6])rect(d,x,30,4,4,shade(k,-.35))}},{pad:16});
}
function clockCase(c,hands,still){
  stamp(c,'lclock',536,6,48,104,(d,w,h)=>{oval(d,24,103,27,5,'rgba(0,0,0,.5)');
    block(d,3,88,42,15,WAL,'wood',.8);panel(d,8,91,32,8);block(d,8,42,32,48,shade(WAL,.08),'wood',.9,1);rr(d,13,47,22,40,2,'#0b0705');d.strokeStyle='#a98440';d.lineWidth=.8;d.strokeRect(13,47,22,40);
    block(d,4,4,40,40,WAL,'wood',.8);poly(d,[[2,5],[10,-5],[24,-9],[38,-5],[46,5]],shade(WAL,.1));brass(d,24,-10,2.8);brass(d,3,3,2);brass(d,45,3,2);
    circ(d,24,24,16.4,'#8a6a34');circ(d,24,24,14.8,'#e6dcc0');const g=d.createRadialGradient(24,24,5,24,24,15);g.addColorStop(0,'rgba(120,80,30,0)');g.addColorStop(1,'rgba(90,60,20,.45)');d.fillStyle=g;d.beginPath();d.arc(24,24,14.8,0,TAU);d.fill();
    d.fillStyle='#1c130b';d.font='bold 4.6px '+F_OLD;d.textAlign='center';d.textBaseline='middle';['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>{const a=i*TAU/12;d.save();d.translate(24+Math.sin(a)*11.6,24-Math.cos(a)*11.6);d.rotate(a);d.fillText(n,0,0);d.restore()})},{pad:14,lit:.3});
  const hand=(a,l,wd)=>{c.save();c.translate(560,30);c.rotate(a);poly(c,[[-wd,1.6],[0,-l],[wd,1.6]],'#140d08');c.restore()};
  if(hands){hand(hands[0],7,1.4);hand(hands[1],11,.9)}circ(c,560,30,1.3,'#8a6a34');
  const a=still?0:Math.sin(time*2.6)*.17;c.save();c.beginPath();c.rect(549,53.5,22,39);c.clip();c.translate(560,50);c.rotate(a);line(c,[[0,0],[0,33]],'#b98f42',1);brass(c,0,35,5);c.restore();
  hgrad(c,549,53.5,22,39,[[0,'rgba(255,255,255,.12)'],[.4,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.06)']]);
}
const drawClock=c=>clockCase(c,[(S.clockHour%12)*Math.PI/6,0]);
const drawClock2=c=>clockCase(c,T.clock2?[130*Math.PI/180,120*Math.PI/180]:null,!T.clock2);
function drawCabinet(c,o){
  stamp(c,'cabinet',o.x,o.y,o.w,o.h,(d,w,h)=>{
    block(d,2,-56,w-4,50,shade(OAK,-.15),'wood',.8);rect(d,7,-51,w-14,42,'#140b07');block(d,-2,-60,w+4,5.4,OAK,'wood',.7);
    for(const y of[-31,-11])block(d,7,y,w-14,2.6,shade(OAK,.05),'wood',.6);
    for(let i=0;i<5;i++){const x=15+i*16.6;if(i!==3){circ(d,x,-40,7.4,'#8d9390');circ(d,x,-40,6.4,'#c9c7b8');ring(d,x,-40,4.6,4.6,'#4d6a7a',.8)}if(i!==1){circ(d,x,-19,6.8,'#b3af9f');ring(d,x,-19,4.2,4.2,'#7a3a35',.8)}}
    circ(d,64.8,-40,6.6,'#f2efe4');ring(d,64.8,-40,4.6,4.6,'#4d6a7a',.8);
    hgrad(d,7,-51,w-14,42,[[0,'rgba(255,255,255,.1)'],[.2,'rgba(255,255,255,.02)'],[.24,'rgba(255,255,255,.12)'],[.5,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.06)']]);rect(d,w/2-1.6,-51,3.2,42,OAK);
    carcass(d,w,h,28,OAK);panel(d,5,h-25,40,21);panel(d,w-45,h-25,40,21);brass(d,w/2-5,h-15,1.6);brass(d,w/2+5,h-15,1.6);
    oval(d,22,3,12,4,'#8e8b80');oval(d,22,1.6,11,3.4,'#c9c7b8');rr(d,62,-8,11,13,4,'#5d7079');circ(d,67.5,-9,2,'#5d7079');oval(d,48,4,7,2.6,'#8a6a34')},{pad:64});
}
function drawSafe(c){
  const op=!!S.safe;
  stamp(c,'safe'+op,48,32,72,80,(d,w,h)=>{
    oval(d,36,80,40,5,'rgba(0,0,0,.5)');block(d,0,0,w,h,'#4a5053','metal',1);rr(d,3,3,w-6,h-8,3,'#2c3033');for(const x of[5,w-11])rect(d,x,h-5,7,6,'#1a1c1e');
    if(op){rect(d,8,8,w-16,h-18,'#050607');block(d,10,38,w-20,3,'#3c4144','metal',.8);vgrad(d,8,8,w-16,12,[[0,'rgba(0,0,0,.9)'],[1,'rgba(0,0,0,0)']]);sheet(d,22,52,18,12,{rot:.2,lines:2,col:'#9a8d6b'});
      d.save();d.transform(1,.16,0,1,w-5,0);block(d,0,4,17,h-14,'#596064','metal',1);panel(d,3,9,11,h-26);for(const y of[18,36,54])rect(d,-2.4,y,4,4,'#a7abaa');d.restore()}
    else{block(d,7,7,w-14,h-16,'#5a6165','metal',1);panel(d,10,10,w-20,h-22);for(const[a,b]of[[10,10],[w-10,10],[10,h-12],[w-10,h-12]])screw(d,a,b,1.7);plate(d,w/2-13,13,26,6.4,'VANE',4.6);
      circ(d,36,39,14.4,'#15181a');circ(d,36,38.4,12.6,'#8b9092');circ(d,36,38.4,9.4,'#2a2e31');d.strokeStyle='#e0ded4';d.lineWidth=.7;for(let i=0;i<30;i++){const a=i*TAU/30,l=i%5?1.3:2.6;d.beginPath();d.moveTo(36+Math.cos(a)*12.2,38.4+Math.sin(a)*12.2);d.lineTo(36+Math.cos(a)*(12.2-l),38.4+Math.sin(a)*(12.2-l));d.stroke()}circ(d,36,38.4,4.4,'#a7abaa');circ(d,35.2,37.4,1.7,'#e8e8e4');poly(d,[[36,24],[34.4,21.4],[37.6,21.4]],'#b23a32');
      rr(d,46,55,17,4.6,2,'#a98440');brass(d,48,57.3,3.4)}},{pad:24,tex:'metal'});
}
function drawAltar(c,o){
  const op=!!S.altar;
  stamp(c,'altar'+op,o.x,o.y,o.w,o.h,(d,w,h)=>{
    block(d,5,24,w-10,h-24,'#5b5a58','stone',1);for(let i=0;i<5;i++){const x=12+i*30;d.fillStyle='#2a2a2a';d.beginPath();d.moveTo(x,h-2);d.lineTo(x,36);d.quadraticCurveTo(x+12,24,x+24,36);d.lineTo(x+24,h-2);d.fill();oval(d,x+12,38,3.6,4.4,'#77756f');poly(d,[[x+5,h-2],[x+8,42],[x+16,42],[x+19,h-2]],'#6a6863')}
    block(d,-3,h-4,w+6,6,'#4d4c4a','stone',1);block(d,-4,-3,w+8,28,'#85827b','stone',1);rect(d,-4,25,w+8,2,'rgba(0,0,0,.6)');
    d.strokeStyle='rgba(20,18,16,.6)';d.lineWidth=1.2;d.strokeRect(2,1,w-4,20);stain(d,44,0,80,24,'#2a0a0b',.85,8,.35);for(const x of[60,74,96,113])drip(d,x,22,12+x%11,'#4a1012',2.4);
    if(op){poly(d,[[54,3],[118,3],[112,19],[60,19]],'#050506');rect(d,60,15,52,4,'#1c1b1a');d.save();d.translate(134,10);d.rotate(.14);block(d,-20,-9,40,17,'#96938b','stone',1);d.restore()}
    else{line(d,[[84,2],[84,20]],'rgba(15,12,12,.85)',2.2);line(d,[[72,8],[96,8]],'rgba(15,12,12,.85)',2.2);ring(d,84,11,16,8,'rgba(15,12,12,.6)',1)}},{pad:12});
}
const WAX=['#85858c','#b23327','#5f8fd0','#eee8d8'],WAXF=['rgba(214,214,226,.95)','rgba(255,92,56,.95)','rgba(116,166,255,.95)','rgba(255,250,232,.95)'];
function drawStand(c,o,i){
  stamp(c,'stand'+i,o.x,o.y,24,42,d=>{const x=12;oval(d,x,40,11,3.6,'rgba(0,0,0,.5)');for(const s of[-1,0,1])line(d,[[x,32],[x+s*9,39]],'#26282b',2.4);line(d,[[x,36],[x,14]],'#33363a',3);ring(d,x,26,3.4,2.4,'#4b5054',1.4);oval(d,x,13,9,3.4,'#23252a');oval(d,x,12,8,2.8,'#5d6267');
    candle(d,x,-3,15.5,WAX[i],4);for(const[a,h]of[[-3.4,9],[2.4,6]])oval(d,x+a,8+h*.2,1.1,h*.45,shade(WAX[i],.1))},{pad:14,amt:.3});
  if(lit[i])flame(c,o.x+12,o.y-4,1.35,WAXF[i]);
}
function drawCrates(c,o){
  stamp(c,'crates',o.x,o.y,o.w,o.h,(d,w,h)=>{
    const crate=(x,y,cw,ch,k)=>{block(d,x,y,cw,11,shade(k,.14),'wood',1);block(d,x,y+11,cw,ch-11,shade(k,-.22),'wood',1);for(let i=1;i<4;i++){rect(d,x,y+11+i*(ch-11)/4,cw,1,'rgba(0,0,0,.6)');rect(d,x+i*cw/4,y,1,11,'rgba(0,0,0,.5)')}for(const a of[x,x+cw-5])block(d,a,y+11,5,ch-11,k,'wood',.8,1);line(d,[[x+6,y+ch-3],[x+cw-6,y+13]],shade(k,-.05),4);for(const a of[x+2.5,x+cw-2.5])for(const b of[y+14,y+ch-4])circ(d,a,b,.8,'#15100b')};
    crate(0,8,46,48,'#6a4a2c');crate(44,20,36,36,'#5a3f27');crate(10,-18,36,32,'#75522f');d.fillStyle='rgba(20,12,8,.7)';d.font='bold 7px '+F_TYPE;d.fillText('VANE',14,8)},{pad:24});
}
function drawBarrel(c,o){
  stamp(c,'barrel',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h-1,w*.55,5,'rgba(0,0,0,.5)');const body=()=>{d.beginPath();d.moveTo(3,2);d.quadraticCurveTo(-3,h/2,3,h-3);d.quadraticCurveTo(w/2,h+3,w-3,h-3);d.quadraticCurveTo(w+3,h/2,w-3,2);d.closePath()};
    d.save();body();d.clip();hgrad(d,-2,-4,w+4,h+8,[[0,'#26170d'],[.35,'#80572f'],[1,'#22140b']]);grain(d,'wood',-2,-4,w+4,h+8,1,0,0,1);for(let x=4;x<w;x+=6)rect(d,x,0,.9,h,'rgba(0,0,0,.45)');for(const y of[8,h-13])hgrad(d,-2,y,w+4,4,[[0,'#17181a'],[.35,'#777b7c'],[1,'#141517']]);d.restore();
    oval(d,w/2,2,w/2-2,5,'#5b3c22');oval(d,w/2,2.4,w/2-5,3.6,'#070403');line(d,[[12,4],[18,1]],'#b7ab8b',1.6);line(d,[[20,4],[25,2]],'#a39775',1.4)},{pad:10});
}
/* a child's bed seen from above and in front */
function crib(c,o,key,k,blanket){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,2,-10,w-4,12,k,'wood',.7);for(let x=5;x<w-3;x+=6)rect(d,x,-8,2.2,12,shade(k,.16));rr(d,2,0,w-4,h-14,3,'#cfc4b4');rr(d,6,3,20,h-22,5,'#e6ded0');oval(d,16,h/2-8,6,3.6,'rgba(0,0,0,.16)');
    rr(d,26,1,w-29,h-16,3,blanket);grain(d,'cloth',26,1,w-29,h-16,1);for(let x=32;x<w-4;x+=9)line(d,[[x,3],[x-2,h-17]],'rgba(0,0,0,.2)',1);oval(d,w*.62,h*.3,14,6,'rgba(0,0,0,.18)');
    block(d,0,h-16,w,4,shade(k,.1),'wood',.7);rect(d,2,h-12,w-4,9,'rgba(6,3,5,.8)');for(let x=3;x<w-2;x+=6)block(d,x,h-13,2.6,11,k,'wood',.5);block(d,0,h-3.4,w,4,shade(k,-.1),'wood',.7);for(const x of[0,w-4.4]){block(d,x,-13,4.4,h+12,shade(k,.05),'wood',.6,1);circ(d,x+2.2,-14,3,shade(k,.2))}},{pad:18});
}
function boards(c,o,key='board'){ /* loose floorboard, freshly disturbed */
  stamp(c,key,o.x,o.y,30,16,d=>{rect(d,-2,3,34,11,'#070403');d.save();d.translate(15,8);d.rotate(-.1);block(d,-18,-5,35,8.6,'#8d6440','wood',1);circ(d,-14,-1,.9,'#1a1009');circ(d,13,0,.9,'#1a1009');d.restore()},{pad:6});
  gleam(c,o.x+22,o.y+8,o.x*.013);
}
function scrap(c,o,mirror){ /* torn letter piece */
  stamp(c,'scrap'+(mirror?1:0),o.x,o.y,30,18,d=>{d.save();d.translate(15,10);d.rotate(-.14);poly(d,[[-14,-7],[-4,-8],[2,-6],[14,-8],[13,5],[6,7],[-3,5],[-13,8]],'#d9cba6');d.fillStyle=mirror?'rgba(48,34,24,.8)':'rgba(48,34,24,.26)';for(let i=0;i<4;i++)d.fillRect(-10,-4+i*2.9,18-i*2.4,.9);d.restore()},{pad:6,tex:'paper'});
  gleam(c,o.x+25,o.y+5,o.x*.01);
}
function writingDesk(c,o,key,k,extra){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{carcass(d,w,h,20,k,{lift:3});const n=w>90?3:2,pw=(w-8)/n;for(let i=0;i<n;i++){panel(d,4+i*pw,h-17,pw-4,11);brass(d,4+i*pw+(pw-4)/2,h-11.4,1.4)}extra(d,w,h)},{pad:12});
}
/* ---------- laboratory, machines ---------- */
function steelDesk(c,o,key,extra){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{carcass(d,w,h,20,'#667072',{k:'metal',lift:3});for(const x of[4,w-36]){panel(d,x,h-18,32,7);panel(d,x,h-10,32,7);rect(d,x+11,h-15.4,10,1.6,'#b9bfbc');rect(d,x+11,h-7.4,10,1.6,'#b9bfbc')}rect(d,39,h-18,w-78,18,'#0b0d0e');extra(d,w,h)},{pad:12,tex:'grit'});
}
function drawLocker(c,o){
  const hid=T.hide&&Math.abs(player.x-o.x-18)<60&&Math.abs(player.y-o.y-28)<70;
  stamp(c,'locker',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.6,4,'rgba(0,0,0,.5)');block(d,0,-26,w,h+26,'#4c5c5c','metal',1);rect(d,0,-26,w,5,'#667877');panel(d,3,-18,w-6,h+14);for(let i=0;i<5;i++){rect(d,8,-12+i*4,w-16,1.9,'#06090a');rect(d,8,-10.2+i*4,w-16,.6,'rgba(255,255,255,.18)')}rect(d,w-9,16,3,10,'#a7adab');rect(d,w-9,26,3,1.4,'rgba(0,0,0,.5)');plate(d,10,12,12,5,'',4,'#b9b294');drip(d,7,30,22,'#5a2f14',2);drip(d,24,40,14,'#5a2f14',2.4);rect(d,2,h-4,w-4,4,'#1c2324')},{pad:30,tex:'metal'});
  if(hid){const b=time%3.4<.12;for(const x of[14,21]){if(!b)circ(c,o.x+x,o.y-3.2,.9,'rgba(255,230,190,.95)')}}
}
function drawLure(c,o){
  const a=T.lure>0,j=a?Math.sin(time*40)*.8:0,kind=/valve/.test(o.label)?'valve':/bell/.test(o.label)?'bell':/tea/.test(o.label)?'tea':/bars/.test(o.label)?'bars':/pipes/.test(o.label)?'pipes':/bucket/.test(o.label)?'bucket':'radio';
  c.save();c.translate(j,0);
  stamp(c,'lure'+kind,o.x,o.y,36,32,(d,w,h)=>{
    if(kind==='radio'||kind==='tea'||kind==='bell'){oval(d,18,31,18,4,'rgba(0,0,0,.45)');oval(d,18,12,18,7,OAK);grain(d,'wood',0,5,36,14,.8);line(d,[[18,17],[18,28]],shade(OAK,-.2),4);for(const s of[-1,1])line(d,[[18,26],[18+s*11,31]],shade(OAK,-.3),3)}
    if(kind==='radio'){rr(d,4,-16,28,26,[12,12,2,2],'#6a4427');grain(d,'wood',4,-16,28,26,.9);circ(d,18,-5,7.4,'#2c1d12');for(let i=-6;i<7;i+=2.4)rect(d,18+i,-12,.8,14,'#8f7338');rect(d,9,4,18,3,'#d7b56a');circ(d,8,6,1.8,'#17100b');circ(d,28,6,1.8,'#17100b')}
    else if(kind==='bell'){oval(d,18,9,10,3.6,'#3b2416');const g=d.createLinearGradient(9,0,27,0);g.addColorStop(0,'#5d431a');g.addColorStop(.4,'#f0d592');g.addColorStop(1,'#4c3512');d.fillStyle=g;d.beginPath();d.moveTo(9,8);d.bezierCurveTo(9,-6,27,-6,27,8);d.closePath();d.fill();circ(d,18,-4,2,'#c9a24a')}
    else if(kind==='tea'){rr(d,11,-5,13,13,6,'#c9c7b8');line(d,[[24,0],[30,-4]],'#c9c7b8',2.4);ring(d,9,2,3.4,4,'#c9c7b8',1.6);circ(d,17.5,-6.4,1.8,'#7a3a35');for(const x of[5,31]){oval(d,x,11,4.4,1.8,'#b3af9f');rr(d,x-2.6,6,5.2,4.6,2,'#d8d5c8')}}
    else if(kind==='valve'||kind==='pipes'){vpipe(d,10,-26,h+26,5,'#75613f');vpipe(d,26,-26,h+26,4,'#5d5a52');block(d,2,h-6,32,6,'#3b4043','metal',.8);if(kind==='valve'){ring(d,18,6,10,10,'#a33a2c',3.2);for(let i=0;i<3;i++)line(d,[[18+Math.cos(i*TAU/3)*9,6+Math.sin(i*TAU/3)*9],[18,6]],'#a33a2c',2.4);circ(d,18,6,2.8,'#cdb27a')}else for(const y of[-14,8])rect(d,3,y,14,4,'#4c4130')}
    else if(kind==='bars'){block(d,0,h-8,w,8,'#4b5051','stone',1);for(let x=3;x<w;x+=7)vpipe(d,x+1,-20,h+14,1.8,'#7d8688');rect(d,0,-18,w,3.4,'#4c5457');rect(d,0,6,w,3.4,'#4c5457')}
    else{d.fillStyle='#4a5254';oval(d,18,30,14,4,'rgba(0,0,0,.5)');poly(d,[[6,6],[30,6],[26,30],[10,30]],'#6b7577');grain(d,'metal',6,6,24,24,.9);oval(d,18,6,12,4,'#2a3032');ring(d,18,6,12,4,'#9aa3a3',1.2);ring(d,18,-1,10,9,'#8a9292',1)}},{pad:30});
  if(kind==='radio')rect(c,o.x+9+((time*3)%16),o.y+4,1.2,3,a?'#ff8a6a':'#8d3a2a');
  c.restore();
  if(a){c.save();for(let i=0;i<3;i++){const p=(time*1.2+i/3)%1;c.strokeStyle='rgba(255,214,170,'+(1-p)*.5+')';c.lineWidth=1.2;c.beginPath();c.arc(o.x+18,o.y,8+p*38,0,TAU);c.stroke()}c.restore()}
}
function drawEngine(c,o){ /* the machine: a cabinet built around a heart */
  stamp(c,'engine',o.x,o.y,o.w,o.h,(d,w,h)=>{
    oval(d,w/2,h,w*.56,7,'rgba(0,0,0,.55)');for(const x of[-14,w-12]){vpipe(d,x+13,-64,h+60,12,'#4c5a5a');for(let y=-54;y<h;y+=22)rect(d,x,y,26,4,'#2c3737')}
    block(d,6,-60,w-12,44,'#3c484b','metal',1);for(let i=0;i<6;i++){const x=14+i*23;circ(d,x+8,-40,9.4,'#191f21');circ(d,x+8,-40,7.6,'#c9c2a4');line(d,[[x+8,-40],[x+8+Math.cos(i*1.7)*6,-40+Math.sin(i*1.7)*6]],'#8f2a22',.9);ring(d,x+8,-40,8.4,8.4,'#a98440',1.4)}
    block(d,0,-16,w,h+14,'#556468','metal',1);rect(d,0,-16,w,4,'#7d8d8f');for(const[a,b]of[[4,4],[w-48,4]]){panel(d,a,b-12,44,h-8);for(let j=0;j<6;j++)rect(d,a+6,b-5+j*8,32,3.4,'#0b1011')}
    rr(d,50,-12,60,h+6,[30,30,3,3],'#182022');d.strokeStyle='#a98440';d.lineWidth=2.4;d.stroke();for(const[a,b]of[[3,-12],[w-3,-12],[3,h-5],[w-3,h-5]])screw(d,a,b,1.8);plate(d,57,h-8,46,7,'MNEMOS',5)},{pad:74,tex:'metal',amt:.4});
  /* heart behind glass */
  const x=o.x+80,y=o.y+18,b=Math.pow(Math.max(0,Math.sin(time*2.4)),6)+.6*Math.pow(Math.max(0,Math.sin(time*2.4-.7)),8);
  c.save();c.beginPath();c.roundRect(o.x+53,o.y-9,54,o.h-2,[27,27,2,2]);c.clip();vgrad(c,o.x+53,o.y-9,54,o.h,[[0,'#0c2326'],[1,'#0f3a3e']]);
  c.globalCompositeOperation='lighter';rglow(c,x,y,34+b*8,'70,210,205',.5+b*.3);c.globalCompositeOperation='source-over';
  c.translate(x,y);c.scale(1+b*.07,1+b*.07);c.fillStyle='#6f3f48';c.beginPath();c.moveTo(0,17);c.bezierCurveTo(-18,7,-17,-13,-5,-12);c.bezierCurveTo(-1,-12,0,-9,0,-9);c.bezierCurveTo(2,-14,18,-12,15,2);c.bezierCurveTo(13,10,6,14,0,17);c.fill();
  for(const p of[[[-4,-11],[-7,-24]],[[4,-11],[9,-25]],[[-9,-6],[-24,-14]],[[12,-4],[26,-8]],[[0,16],[-2,34]]])line(c,p,'#4d2a33',3.4);
  for(const p of[[[-9,-5],[-3,3],[-6,11]],[[4,-7],[6,2],[1,12]],[[10,-3],[7,5]]])line(c,p,'rgba(150,235,230,'+(.35+b*.6)+')',1);c.restore();
  c.save();c.globalAlpha=.5;for(let i=0;i<7;i++){const p=(time*.22+i*.31)%1;circ(c,o.x+58+i*7.4,o.y+50-p*54,.9+i%2*.5,'rgba(190,245,240,'+(1-p)+')')}c.restore();
  hgrad(c,o.x+53,o.y-4,54,o.h-8,[[0,'rgba(255,255,255,.03)'],[.14,'rgba(255,255,255,.22)'],[.24,'rgba(255,255,255,.02)'],[1,'rgba(255,255,255,.05)']]);
  for(let i=0;i<8;i++){const k=i<4?o.x+8+i*10.4:o.x+120+(i-4)*10.4,on=Math.sin(time*3+i*1.9)>0;lampDot(c,k,o.y+57,on,1.7,on?'112,230,226':'30,74,76')}
}
function consoleBox(c,o,key,on){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.52,5,'rgba(0,0,0,.5)');block(d,3,h-16,w-6,16,'#2f3a3d','metal',1);poly(d,[[0,h-14],[4,-4],[w-4,-4],[w,h-14]],'#5b696c');grain(d,'metal',0,-4,w,h-8,.8);rect(d,0,h-15,w,2,'rgba(0,0,0,.6)');rr(d,10,0,w-20,13,2,'#07100f');d.strokeStyle='#8a9496';d.lineWidth=1;d.stroke();for(let i=0;i<(w-18)/8;i++)rr(d,9+i*8,16,6,4.4,1,i%3?'#c2bb9f':'#8d3a2a')},{pad:12,tex:'metal'});
  c.save();c.beginPath();c.rect(o.x+11,o.y+1,o.w-22,11);c.clip();if(on){rect(c,o.x+11,o.y+1,o.w-22,11,'#12402f');for(let i=0;i<4;i++)rect(c,o.x+14,o.y+3+i*2.4,(o.w-30)*(.5+(i*37%5)/10),1,'#8ff0b8')}
  else{c.strokeStyle='#58c9c2';c.lineWidth=.9;c.beginPath();for(let i=0;i<=o.w-22;i+=1.5)c.lineTo(o.x+11+i,o.y+6.5+Math.sin(i*.5+time*6)*Math.sin(i*.09+time)*4.4);c.stroke()}c.restore();
}
