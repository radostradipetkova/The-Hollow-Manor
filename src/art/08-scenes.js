/* ================= ART: THE MANOR FROM OUTSIDE =================
   One exterior, painted in layers, serves the title, the voicemail cards and both kinds of ending.
   Night keeps one window lit. Dawn puts the light out. */
function bareTree(c,x,y,l,a,w,n,r){
  const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.2)*l*.5,y+Math.sin(a+.2)*l*.5,x2,y2);c.stroke();
  if(n>0){const k=n>4?2:2+(r()>.6?1:0);for(let i=0;i<k;i++)bareTree(c,x2,y2,l*(.62+r()*.2),a+(i-(k-1)/2)*(.62+r()*.35)+(r()-.5)*.3,w*.64,n-1,r)}
}
/* the house itself: local box 300x220, ground at y=212 */
function manorFace(c,dawn){
  const st=dawn?'#4d4246':'#1c2129',rf=dawn?'#2f282f':'#0f1218',hi=dawn?'#d99a6c':'#7c8ca6',wn=dawn?'#8a6a5c':'#2b3645',r=rng(31);
  const wall=(x,y,w,h,k=0)=>{rect(c,x,y,w,h,shade(st,k));c.fillStyle='rgba(0,0,0,.22)';for(let j=0;j<h/5;j++)for(let i=0;i<w/9;i++)if(r()>.45)c.fillRect(x+i*9+(j%2)*4,y+j*5,8,.6);hgrad(c,x,y,w,h,[[0,rgba(hi,dawn?.28:.2)],[.3,rgba(hi,0)],[1,'rgba(0,0,0,.5)']]);vgrad(c,x,y,w,h,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.35)']])};
  const roof=p=>{poly(c,p,rf);c.save();poly(c,p);c.clip();let y0=1e9,y1=-1e9;p.forEach(q=>{y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});for(let y=y0;y<y1;y+=3.4)line(c,[[0,y],[300,y]],'rgba(255,255,255,.045)',.6);hgrad(c,p[0][0],y0,p[p.length-1][0]-p[0][0],y1-y0,[[0,rgba(hi,.22)],[.5,rgba(hi,0)]]);c.restore();line(c,p.slice(0,2),rgba(hi,.7),.9)};
  const win=(x,y,w,h,arch)=>{c.save();c.beginPath();if(arch){c.moveTo(x,y+h);c.lineTo(x,y+w*.6);c.quadraticCurveTo(x,y,x+w/2,y-w*.35);c.quadraticCurveTo(x+w,y,x+w,y+w*.6);c.lineTo(x+w,y+h);c.closePath()}else c.rect(x,y,w,h);c.fillStyle='#05070a';c.fill();c.clip();const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,rgba(wn,.95));g.addColorStop(.55,rgba(wn,.25));g.addColorStop(1,rgba(wn,0));c.fillStyle=g;c.fillRect(x,y-w,w,h+w);c.restore();rect(c,x+w/2-.4,y-w*.2,.8,h+w*.2,shade(st,-.3));rect(c,x,y+h*.45,w,.8,shade(st,-.3));rect(c,x-1.4,y+h,w+2.8,1.6,shade(st,.16))};
  const chim=(x,y,w,h)=>{wall(x,y,w,h,-.15);rect(c,x-1.5,y-2,w+3,3,shade(st,.1));for(let i=0;i<w/4;i++)rect(c,x+1+i*4,y-7,2.6,5,rf)};
  chim(92,34,9,40);chim(196,30,12,44);chim(262,74,8,34);
  /* wings behind, then the body, then the tower */
  wall(206,112,86,100,-.12);roof([[200,112],[222,78],[280,78],[298,112]]);
  wall(78,84,132,128);roof([[70,86],[98,44],[190,44],[218,86]]);
  wall(118,62,50,40,.05);roof([[112,66],[143,22],[174,66]]);win(137,48,12,22,1);
  for(const x of[84,188])roof([[x-3,70],[x+7,50],[x+17,70]]),wall(x,68,14,16,.06),win(x+4,71,6,10);
  for(const x of[86,104,170,188])win(x,104,10,24);for(const x of[86,104,170,188])win(x,146,10,30);
  for(const x of[216,238,260,278])win(x,122,9,22),win(x,162,9,26);
  win(137,96,12,24,1);
  /* porch */
  wall(124,148,40,64,.08);poly(c,[[118,150],[144,132],[170,150]],rf);line(c,[[118,150],[144,132]],rgba(hi,.7),.9);for(const x of[126,158])rect(c,x,152,4,60,shade(st,.14));
  rr(c,135,164,18,44,[9,9,0,0],'#050405');rect(c,136.4,170,7.2,38,dawn?'#3a2216':'#1a100c');for(let i=0;i<4;i++)rect(c,122-i*3,206+i*2,44+i*6,2.2,shade(st,.2-i*.05));
  /* tower */
  wall(24,66,46,146,.04);wall(20,60,54,9,.12);for(let i=0;i<7;i++)rect(c,21+i*7.7,55,4.6,6,shade(st,.1));roof([[18,58],[47,-8],[76,58]]);line(c,[[47,-8],[47,-24]],rf,1.2);poly(c,[[47,-22],[57,-19],[47,-16]],rf);
  win(40,124,13,28,1);win(40,170,13,26,1);
  /* ivy and one missing patch of roof */
  for(let i=0;i<120;i++){const x=196+r()*22-(i%3)*3,y=212-r()*r()*120;oval(c,x,y,2+r()*1.6,1.4,dawn?'#2c3524':'#0f1613',r()*3)}poly(c,[[240,86],[250,84],[254,96],[243,99]],'#050506');
}
const EXT={};
function exterior(dawn){
  const k=dawn?1:0;if(EXT[k])return EXT[k];const L=n=>{const cv=mkCv(n*2,H*2),c=cv.getContext('2d');c.setTransform(2,0,0,2,0,0);return[cv,c]};
  const[far,f]=L(W),[near2,n]=L(W),r=rng(77);
  /* hills */
  const hill=(c,y,a,s,top,bot)=>{const g=c.createLinearGradient(0,y-30,0,H);g.addColorStop(0,top);g.addColorStop(1,bot);c.fillStyle=g;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=6)c.lineTo(x,y+Math.sin(x*.009+s)*a+Math.sin(x*.027+s*2)*a*.25);c.lineTo(W,H);c.closePath();c.fill()};
  hill(f,228,16,2.2,dawn?'#5f4c56':'#17202b',dawn?'#33282f':'#0c1117');
  f.strokeStyle=f.fillStyle=dawn?'#43353f':'#121a23';f.lineCap='round';for(let i=0;i<26;i++){const x=r()*W,y=222+Math.sin(x*.009+2.2)*16,h=10+r()*18;poly(f,[[x-3-h*.1,y+6],[x,y-h],[x+3+h*.1,y+6]],dawn?'#43353f':'#121a23')}
  f.save();f.translate(318,64);manorFace(f,dawn);f.restore();
  hill(f,286,12,.4,dawn?'#3c3230':'#11161a',dawn?'#1c1615':'#06080a');
  /* drive from the gate to the door */
  const g=f.createLinearGradient(0,272,0,H);g.addColorStop(0,dawn?'#7d604e':'#29323a');g.addColorStop(1,dawn?'#4d3a30':'#151a1f');f.fillStyle=g;f.beginPath();f.moveTo(455,273);f.bezierCurveTo(468,292,372,304,392,326);f.bezierCurveTo(406,344,360,362,330,H);f.lineTo(520,H);f.bezierCurveTo(500,356,452,344,444,326);f.bezierCurveTo(436,306,492,296,469,273);f.closePath();f.fill();grain(f,'stone',300,272,230,112,.7);
  f.strokeStyle=dawn?'#1d1715':'#080b0e';f.lineCap='round';for(const[x,y,l,a,q]of[[292,276,26,-1.6,6],[632,288,34,-1.75,7],[262,284,16,-1.5,5]])bareTree(f,x,y,l,a,q*.8,6,rng(x));
  for(let i=0;i<15;i++){const x=250+r()*56,y=292+r()*26;f.save();f.translate(x,y);f.rotate((r()-.5)*.3);rr(f,-4,-9,8,11,[4,4,0,0],dawn?'#3d3532':'#141a1f');f.restore()}
  /* foreground: pillars, the open gate, grass */
  const dk1=dawn?'#120d0d':'#030405',e=dawn?'rgba(255,190,140,.3)':'rgba(140,165,200,.22)';
  for(const[x,s]of[[286,1],[556,-1]]){block(n,x-15,236,30,148,dawn?'#2a2120':'#10151a','stone',.9,1);block(n,x-19,228,38,10,dawn?'#332827':'#151b21','stone',.9);n.fillStyle=dk1;circ(n,x,216,11,dawn?'#2a2120':'#10151a');n.strokeStyle=e;n.lineWidth=1.2;n.beginPath();n.arc(x,216,11,3.4,5.2);n.stroke();
    n.save();n.translate(x+s*15,0);n.transform(s*.62,s*s*.1,0,1,0,0);const gw=104;n.strokeStyle=dk1;for(let i=0;i<=8;i++){const u=i/8,h=196+Math.sin(u*Math.PI*.5)*-22+20;line(n,[[u*gw,h],[u*gw,H]],dk1,i%8?2.2:4);poly(n,[[u*gw-2.6,h],[u*gw,h-9],[u*gw+2.6,h]],dk1)}for(const y of[234,300,352])line(n,[[0,y],[gw,y-4]],dk1,3);for(let i=0;i<4;i++){n.lineWidth=1.8;n.strokeStyle=dk1;n.beginPath();n.arc(13+i*26,266,9,0,5);n.stroke();n.beginPath();n.arc(13+i*26,284,6,3,8.6);n.stroke()}n.restore()}
  rr(n,268,268,36,15,1,dawn?'#6b4f2c':'#2c2a22');n.font='9px '+F_OLD;n.textAlign='center';n.fillStyle=dawn?'#1c1208':'#8f8b78';n.fillText('VANE',286,279);
  n.strokeStyle=dk1;n.lineCap='round';for(let i=0;i<420;i++){const x=r()*W,h=6+r()*20*(x>320&&x<530?.3:1);n.lineWidth=.8+r();n.beginPath();n.moveTo(x,H+2);n.quadraticCurveTo(x+(r()-.5)*6,H-h*.6,x+(r()-.5)*14,H-h);n.stroke()}
  bareTree(n,34,H+14,82,-1.36,15,7,rng(12));
  return EXT[k]={far,near:near2};
}
function skyFog(y,h,a,sp,sc,col){ /* one band of drifting mist */
  const p=ctx.createPattern(tile('mist'+col,()=>cloudTile(256,3,5,90,.42,.85,col)),'repeat');p.setTransform(new DOMMatrix().translate(time*sp,y).scale(sc,sc*.42));ctx.save();ctx.globalAlpha=a;ctx.fillStyle=p;ctx.fillRect(0,y,W,h);ctx.restore();
}
function drawTitle(){
  const c=ctx,E2=exterior(0),calm=OPT.calm,px=calm?0:Math.sin(time*.13)*3;
  vgrad(c,0,0,W,H,[[0,'#0a0f17'],[.45,'#1b2736'],[.7,'#39434b'],[1,'#12161a']]);
  for(let i=0;i<46;i++){const x=i*137.5%W,y=i*61.7%150;c.globalAlpha=.25+.25*Math.sin(time*.9+i*2);rect(c,x,y,.8,.8,'#dfe6ef')}c.globalAlpha=1;
  /* moon */
  rglow(c,560,62,150,'150,178,220',.34);circ(c,560,62,21,'#d9dcd6');c.save();c.beginPath();c.arc(560,62,21,0,TAU);c.clip();stain(c,536,38,48,48,'#6e7a88',.8,17,.5);c.restore();
  skyFog(0,200,.5,-5,2.6,'#2a3644');skyFog(20,160,.34,-9,1.6,'#0c1119');
  c.drawImage(E2.far,px*.4,0,W,H);
  /* the one lit window, and whoever is standing in it */
  const wx=318+47+px*.4,wy=64+96,on=time%23<21.4||Math.sin(time*40)>.2;
  if(on){c.save();c.beginPath();c.roundRect(wx-5.5,wy-13,11,24,[5.5,5.5,0,0]);c.clip();vgrad(c,wx-6,wy-14,12,26,[[0,'#f2b862'],[1,'#a9612a']]);const q=(time+6)%17;if(q>5){const s=clamp((q-5)/2,0,1)*clamp((17-q)/.2,0,1);c.globalAlpha=s*.95;c.fillStyle='#120a08';c.beginPath();c.ellipse(wx+.4,wy-3,2.3,3,0,0,TAU);c.fill();c.beginPath();c.moveTo(wx-4,wy+12);c.quadraticCurveTo(wx-3.6,wy,wx+.4,wy);c.quadraticCurveTo(wx+4.4,wy,wx+4.6,wy+12);c.fill();c.globalAlpha=1}rect(c,wx-.4,wy-13,.8,24,'#1a100a');rect(c,wx-6,wy-2,12,.8,'#1a100a');c.restore();c.save();c.globalCompositeOperation='lighter';rglow(c,wx,wy,46,'255,170,80',.4);c.restore()}
  skyFog(230,90,.5,6,2.2,'#93a3b4');
  c.save();c.globalCompositeOperation='source-over';c.drawImage(E2.near,-px,0,W,H);c.restore();
  skyFog(318,66,.34,11,2.8,'#93a3b4');
  /* the left side stays quiet for the menu */
  hgrad(c,0,0,360,H,[[0,'rgba(4,6,9,.9)'],[.55,'rgba(4,6,9,.62)'],[1,'rgba(4,6,9,0)']]);
  if(!calm)for(const q of DOTS){const x=(q.x-time*9*q.s%W+W)%W,y=(q.y+time*7*q.s)%H;c.globalAlpha=.16*q.z;circ(c,x,y,q.z*.9,'#c9d3de')}c.globalAlpha=1;
  c.drawImage(vig,0,0,W,H);finish();
}
/* a small walking figure, black against the sky */
function shade1(x,y,s,who,dir,al=1){ctx.save();ctx.globalAlpha=al;ctx.translate(x,y);ctx.scale(s,s);drawWalker(ctx,0,0,dir,time*9,true,who,false);ctx.restore()}
