/* ================= ART: FIGURES =================
   One coated figure is shared by the player, the double, the mirrors and Mara, because the story
   says they are the same person. Local origin is the point between the feet. */
const WHO={
  you:{coat:'#5d4a74',trim:'#8a76a3',hair:'#4a2f1f',skin:'#d9b99c',leg:'#26222e',boot:'#17120f'},
  mara:{coat:'#c9ccd2',trim:'#eceef0',hair:'#3a2418',skin:'#dcc9ba',leg:'#b9bcc4',boot:'#d8c4b4',bare:1},
  cold:{coat:'#3c6a70',trim:'#7fb3b4',hair:'#16282c',skin:'#a9c4c0',leg:'#15262a',boot:'#0c181a'}
};
/* dir: down, up, right (left is mirrored); ph: walk phase; m: 0 standing, 1 walking; b: breath */
function figure(c,dir,ph,m,p,o={}){
  const s=Math.sin(ph)*m,k=Math.cos(ph)*m,bob=Math.abs(s)*1.3-(o.b||0)*.5,side=dir==='right',up=dir==='up',lamp=o.lamp;
  const limb=(pts,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};
  const boot=(x,y,d)=>{c.fillStyle=p.boot;c.beginPath();if(side)c.ellipse(x+1.3,y-1.2,3.7,1.8,0,0,TAU);else c.ellipse(x,y-1.3,2.3,d>0?2.5:1.9,0,0,TAU);c.fill()};
  /* legs */
  if(side){
    const a=[s*6.2,-Math.max(0,k)*2.6],b=[-s*6.2,-Math.max(0,-k)*2.6];
    limb([[0,-17-bob],[b[0]*.55+.8,-9],[b[0],b[1]-2]],4,shade(p.leg,-.35));boot(b[0],b[1],0);
    limb([[0,-17-bob],[a[0]*.55+.8,-9],[a[0],a[1]-2]],4.2,p.leg);boot(a[0],a[1],0);
  }else{
    const l=Math.max(0,s)*3.2,r=Math.max(0,-s)*3.2,g=up?-1:1;
    limb([[-2.8,-16],[-3,-2-l]],4.3,shade(p.leg,-.15));boot(-3.1,-l+(g*s*.9),g);limb([[2.8,-16],[3,-2-r]],4.3,p.leg);boot(3.1,-r-(g*s*.9),g);
  }
  c.save();c.translate(0,-bob);
  const arm=(x,sw,front)=>{const col=front?shade(p.coat,.05):shade(p.coat,-.34);limb([[x,-30.5],[x+(side?-.6:x<0?-1.8:1.8),-24.5],[x+sw,-18.6]],4.3,col);circ(c,x+sw,-17.2,1.7,p.skin)};
  const holdArm=()=>{ /* lantern held forward and a little high */
    const hx=side?9.4:up?8.6:9.2,hy=-19.6;limb([[side?1:6,-30],[side?3.4:9,-24],[hx,hy]],4.3,shade(p.coat,side?.07:.02));circ(c,hx,hy,1.8,p.skin)};
  if(side){arm(-.4,-s*6,0)}else if(up){if(lamp)holdArm();else arm(6.2,-s*1.5,1);arm(-6.2,s*1.5,1)}
  /* coat: fitted to the waist, full at the hem, the hem lags the legs */
  const g=c.createLinearGradient(side?-7:-8,0,side?8:9,0);g.addColorStop(0,shade(p.coat,-.45));g.addColorStop(.42,p.coat);g.addColorStop(.7,shade(p.coat,.13));g.addColorStop(1,shade(p.coat,-.3));
  c.fillStyle=g;c.beginPath();
  if(side){c.moveTo(-3.6,-34);c.bezierCurveTo(-6,-30,-5,-25,-4,-22);c.bezierCurveTo(-5.4,-16,-7.6-s*2.2,-10,-8-s*2.6,-5.5);c.quadraticCurveTo(0,-3.4,6.6-s*1.4,-6);c.bezierCurveTo(6,-12,4.8,-17,4.4,-22);c.bezierCurveTo(5.4,-27,5,-31,2.6,-34)}
  else{c.moveTo(-4,-34.6);c.quadraticCurveTo(-8.4,-33.4,-8.4,-28);c.bezierCurveTo(-7.6,-25,-5.8,-23,-5.6,-21.6);c.bezierCurveTo(-6.4,-15,-8.6+s,-10,-9+s*1.3,-5.4);c.quadraticCurveTo(0,-2.8+Math.abs(s),9+s*1.3,-5.4);c.bezierCurveTo(8.6+s,-10,6.4,-15,5.6,-21.6);c.bezierCurveTo(5.8,-23,7.6,-25,8.4,-28);c.quadraticCurveTo(8.4,-33.4,4,-34.6)}
  c.closePath();c.fill();
  c.save();c.clip();
  for(const f of side?[-4,-.6,3]:[-5.4,-2.2,2.2,5.4])line(c,[[f*.62,-21],[f*1.25+s*1.2,-4]],'rgba(0,0,0,.28)',1.1);
  rect(c,-9,-22.8,18,2.2,shade(p.coat,-.5));rect(c,-9,-22.8,18,.6,'rgba(255,255,255,.13)');
  if(up){line(c,[[0,-21],[0,-4]],'rgba(0,0,0,.45)',1);circ(c,-1.8,-20,.7,'#b98f42');circ(c,1.8,-20,.7,'#b98f42')}
  else if(!side){line(c,[[.6,-31],[.6,-4]],'rgba(0,0,0,.5)',.9);for(const y of[-27.5,-24.6,-18.5,-14.5])circ(c,-1.4,y,.65,'#c9a24a')}
  c.restore();
  /* short cape and collar */
  c.fillStyle=shade(p.coat,-.14);c.beginPath();
  if(side){c.moveTo(-3.4,-35);c.quadraticCurveTo(-7.4,-31,-6.4,-25.6);c.quadraticCurveTo(0,-23.6,5.4,-26.4);c.quadraticCurveTo(5.6,-31.5,2.8,-35)}
  else{c.moveTo(-3.8,-35);c.quadraticCurveTo(-9.6,-33,-9.4,-26.4);c.quadraticCurveTo(0,up?-22.4:-25.2,9.4,-26.4);c.quadraticCurveTo(9.6,-33,3.8,-35)}
  c.closePath();c.fill();c.strokeStyle=rgba(p.trim,.55);c.lineWidth=.7;c.stroke();
  if(!up&&!side){poly(c,[[-3.4,-35],[0,-29.6],[3.4,-35]],'#d8d0c0');poly(c,[[-3.8,-35.4],[-1,-29.8],[-5,-31]],p.trim);poly(c,[[3.8,-35.4],[1,-29.8],[5,-31]],p.trim);rect(c,-.7,-33,1.4,3.4,'#6a1f2a')}
  if(side){if(lamp)holdArm();else arm(.6,s*6,1)}else if(!up){arm(-6.4,-s*1.5,1);if(lamp)holdArm();else arm(6.4,s*1.5,1)}
  /* head */
  rect(c,-1.7,-37.4,3.4,3.6,shade(p.skin,-.3));
  const hy=-40.6,hair=(f)=>{const h=c.createLinearGradient(-5,hy-6,5,hy+6);h.addColorStop(0,shade(p.hair,-.35));h.addColorStop(.5,shade(p.hair,.16));h.addColorStop(1,shade(p.hair,-.3));c.fillStyle=h;f();c.fill()};
  if(!up&&side)hair(()=>{c.beginPath();c.ellipse(-1.6,hy+1.4,4.7,6.6,0,0,TAU)});
  else if(!up){ /* seen from the front the hair falls beside the neck, never across it */
    hair(()=>{c.beginPath();c.ellipse(0,hy-1.2,5.4,5.5,0,0,TAU);for(const s of[-1,1]){c.moveTo(s*5.3,hy-2);c.bezierCurveTo(s*6.3,hy+3,s*5.2,hy+7,s*5.9,hy+10.4);c.quadraticCurveTo(s*3.6,hy+10.6,s*3,hy+8.4);c.bezierCurveTo(s*3.7,hy+5,s*3,hy+2,s*2,hy-1);c.closePath()}});
    rect(c,-1.7,hy+3.4,3.4,3.4,shade(p.skin,-.42));
  }
  if(up){hair(()=>{c.beginPath();c.moveTo(-5.2,hy);c.bezierCurveTo(-5.6,hy-7.6,5.6,hy-7.6,5.2,hy);c.bezierCurveTo(6.4,hy+5,5,hy+8.6,0,hy+9);c.bezierCurveTo(-5,hy+8.6,-6.4,hy+5,-5.2,hy)});for(const x of[-2.6,0,2.6])line(c,[[x*.6,hy-5],[x,hy+7.6]],'rgba(0,0,0,.25)',.7)}
  else if(o.face!==0){
    const f=c.createLinearGradient(-4,0,5,0);f.addColorStop(0,shade(p.skin,-.26));f.addColorStop(.5,p.skin);f.addColorStop(1,shade(p.skin,side?.06:-.12));
    c.fillStyle=f;c.beginPath();if(side){c.moveTo(-1,hy-4.6);c.quadraticCurveTo(4,hy-4.6,4,hy-.8);c.lineTo(4.9,hy+1);c.lineTo(3.8,hy+1.6);c.quadraticCurveTo(3.6,hy+4.8,.8,hy+4.6);c.lineTo(-1.6,hy+1)}else c.ellipse(0,hy+.4,3.95,4.8,0,0,TAU);c.fill();
    if(side){c.fillStyle='#17100d';c.fillRect(2.3,hy-.5,1.2,1.5);c.fillStyle='rgba(60,30,20,.5)';c.fillRect(2,hy-1.8,1.9,.6);c.fillRect(2.6,hy+2.9,1.3,.5)}
    else{const bl=o.blink;for(const x of[-1.75,1.75]){c.fillStyle='rgba(50,25,30,.35)';c.beginPath();c.ellipse(x,hy+.3,1.35,1.1,0,0,TAU);c.fill();c.fillStyle='#150f0d';if(bl)c.fillRect(x-.8,hy+.3,1.6,.5);else c.fillRect(x-.6,hy-.5,1.2,1.6);c.fillStyle='rgba(50,28,18,.6)';c.fillRect(x-1.1,hy-1.9,2.2,.55)}
      c.fillStyle='rgba(120,60,50,.65)';c.fillRect(-1,hy+3,2,.6);c.fillStyle='rgba(90,50,30,.25)';c.fillRect(-.3,hy+.4,.7,1.6)}
    hair(()=>{c.beginPath();if(side){c.moveTo(3.8,hy-2.2);c.bezierCurveTo(3.4,hy-7.6,-6.2,hy-7.4,-6,hy);c.bezierCurveTo(-6.6,hy+5,-4.4,hy+8,-2.2,hy+7.4);c.bezierCurveTo(-.4,hy+4,-.6,hy,.6,hy-2.2)}
      else{c.moveTo(-4.7,hy+5.4);c.bezierCurveTo(-6.6,hy,-5.8,hy-6.8,0,hy-6.7);c.bezierCurveTo(5.8,hy-6.8,6.6,hy,4.7,hy+5.4);c.bezierCurveTo(4.3,hy+1,3.8,hy-2.2,1,hy-3.4);c.bezierCurveTo(-1.4,hy-2,-4,hy-1.2,-4.7,hy+5.4)}});
  }else{oval(c,side?1:0,hy+.4,4,4.9,'#07060a')}
  c.restore();
}
/* where the lantern hangs, relative to the feet */
const LAMP={down:[9.2,-13.2],up:[8.6,-13.2],right:[9.4,-13.2],left:[-9.4,-13.2]};
function lampBody(c,lit){ /* hangs from 0,-6 to 0,7 */
  ring(c,0,-4.2,2.6,2.6,'#8f6c30',.9);poly(c,[[-2.8,-1.8],[0,-4],[2.8,-1.8]],'#7a5a26');rect(c,-3.2,-2,6.4,1.4,'#a98440');
  rect(c,-2.6,-.6,5.2,6,lit?'rgba(255,200,104,.85)':'rgba(40,44,48,.75)');if(lit)rect(c,-1.4,.6,2.8,4.4,'rgba(255,244,205,.95)');
  for(const x of[-2.8,0,2.2])rect(c,x,-.8,.65,6.4,'#5c431b');rect(c,-3.4,5.2,6.8,1.7,'#a98440');rect(c,-3.4,5.2,6.8,.5,'#e6c784');
}
const FIG_PAD={pad:6,tex:'cloth',amt:.3,lit:.35};
function drawWalker(c,x,y,dir,ph,moving,who,lamp,o={}){
  if((who==='you'||who==='cold')&&!artLeft&&!artBad){heroine(c,who==='you'?'heroine-lamp':'heroine-cold',x,y,dir,ph,moving);return}
  const left=dir==='left',d=left?'right':dir,fr=moving?Math.floor((ph%TAU)/TAU*12+12)%12:0,br=moving?0:Math.round((Math.sin(time*1.9)+1)*1.5)/3,bl=!moving&&time%4.7<.13;
  const key='fig'+who+d+(moving?1:0)+fr+'|'+br+(bl?'b':'')+(lamp?'l':'')+(o.face===0?'x':'');
  const s=sprite(key,34,52,a=>{a.translate(17,48);figure(a,d,fr/12*TAU,moving?1:0,WHO[who],{lamp,b:br,blink:bl,face:o.face})},FIG_PAD);
  c.save();c.translate(x,y);if(left)c.scale(-1,1);c.drawImage(s.cv,-17-s.pad,-48-s.pad,s.w,s.h);c.restore();
}
/* shadow thrown away from the strongest fixed light in the room */
function castShadow(c,x,y,h=40,a=.4){
  let bx=0,by=1,bs=0;for(const L of room().lights()){const d=Math.hypot(x-L.x,y-L.y)||1,s=L.a*clamp(1-d/(L.r*1.5),0,1);if(s>bs){bs=s;bx=(x-L.x)/d;by=(y-L.y)/d}}
  c.save();oval(c,x,y-.5,9.5,3.8,'rgba(0,0,0,.5)');
  if(bs>.04){c.translate(x,y-1);c.rotate(Math.atan2(by*.7,bx));const l=h*.95,g=c.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(0,0,0,'+a*Math.min(1,bs*1.6)+')');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-4.4);c.quadraticCurveTo(l*.6,-6.5,l,-4);c.quadraticCurveTo(l+4,0,l,4);c.quadraticCurveTo(l*.6,6.5,0,4.4);c.fill()}
  c.restore();
}
const carriesLight=()=>!(chapter===2&&roomId==='corr'&&!T.candle);
function drawPlayer(){
  const x=player.x,y=player.y,d=player.dir,lamp=carriesLight();
  castShadow(ctx,x,y);
  const held=chapter===3&&T.held!=null,sw=player.moving?Math.sin(player.step)*.16:Math.sin(time*1.7)*.04,bob=player.moving?Math.abs(Math.sin(player.step))*1.3:0,p=LAMP[d];
  const light=()=>{if(!lamp)return;ctx.save();ctx.translate(x+p[0],y+p[1]-bob-5);ctx.rotate(sw);ctx.translate(0,5);
    if(chapter===2&&roomId==='corr'){candle(ctx,0,-3,9,'#dccfae',1.9);rect(ctx,-3.6,5.4,7.2,1.6,'#8f6c30');ctx.restore();drawFlame(x+p[0],y+p[1]-bob-4);return}
    lampBody(ctx,lightsOut<=0);ctx.restore()};
  if(d==='up')light();
  drawWalker(ctx,x,y,d,player.step,player.moving,'you',lamp);
  if(d!=='up')light();
}
/* ---------- the thing in the rooms ---------- */
const GTR=[];
/* upstairs it is a burial veil with something tall inside; below, it has borrowed your coat */
function drawGhost(X=ctx){
  const g=ghost,x=g.x,y=g.y,t=time,below=chapter>=6,n=Math.hypot(player.x-x,player.y-14-y),near=clamp(1-n/170,0,1),look=clamp((player.x-x)/60,-1,1);
  GTR.push([x,y]);if(GTR.length>26)GTR.shift();if(Math.hypot(GTR[0][0]-x,GTR[0][1]-y)>90)GTR.length=0;
  X.save();
  /* smoke it leaves behind */
  for(let i=0;i<GTR.length;i+=4){const q=GTR[i],k=i/26;X.globalAlpha=g.a*k*.16;oval(X,q[0]+Math.sin(t*2+i)*5,q[1]+10,15+k*5,9,below?'#1a2a30':'#39404f')}
  X.globalAlpha=g.a*.5;oval(X,x,y+23,20,6,'#000');
  X.translate(x,y);const lean=Math.sin(t*1.1+g.ph)*.05+look*.07;X.transform(1,0,-lean,1,0,0);
  const sway=i=>Math.sin(t*2.1+i*1.7)*2.6,H0=-50;
  /* hem: torn strips that never touch the floor */
  X.globalAlpha=g.a*.9;
  const body=X.createLinearGradient(0,H0,0,30);
  if(below){body.addColorStop(0,'#5a4d72');body.addColorStop(.5,'#2b2438');body.addColorStop(1,'rgba(10,8,16,0)')}
  else{body.addColorStop(0,'#c5cad2');body.addColorStop(.35,'#7f8794');body.addColorStop(.75,'#363b47');body.addColorStop(1,'rgba(16,18,26,0)')}
  X.fillStyle=body;X.beginPath();X.moveTo(-5,H0+4);X.bezierCurveTo(-12,-34,-15,-18,-13,-4);X.bezierCurveTo(-15,8,-18,16,-17+sway(1),26);
  for(let i=0;i<7;i++){const a=-17+i*5.2;X.lineTo(a+2.4+sway(i),i%2?14:20);X.lineTo(a+5+sway(i+1),25+(i%3)*5)}
  X.bezierCurveTo(17,12,14,4,13,-4);X.bezierCurveTo(15,-18,12,-34,5,H0+4);X.closePath();X.fill();
  X.save();X.clip();X.lineWidth=1.1;for(let i=-4;i<=4;i++){X.strokeStyle=i%2?'rgba(0,0,0,.3)':'rgba(235,240,250,'+(below?.07:.16)+')';X.beginPath();X.moveTo(i*1.1,H0+8);X.bezierCurveTo(i*2.4,-28,i*2.8+sway(i)*.5,-6,i*4.2+sway(i),28);X.stroke()}X.restore();
  /* arms, one joint too many */
  const reach=near*13;
  for(const s of[-1,1]){const w=Math.sin(t*1.4+s)*3,ex=s*(15+w*.3),ey=-14+w*.5-reach*.4,hx=s*(17-reach*.5)+look*reach*.9,hy=8-reach*1.5+w;
    line(X,[[s*6,-36],[ex,ey-4]],below?'#3a3049':'#6f7683',3.6);line(X,[[ex,ey-4],[s*13,ey+7]],below?'#2b2438':'#8f96a2',2.6);line(X,[[s*13,ey+7],[hx,hy]],'#9c9a94',1.9);
    for(let f=-1.5;f<=1.5;f++)line(X,[[hx,hy],[hx+f*2+s*.6,hy+5],[hx+f*2.5+look*3,hy+10.5]],'#8a877f',.85)}
  /* head */
  const hx=look*2.6,hy=H0+6+Math.sin(t*3.3)*.8,tilt=Math.sin(t*.9+g.ph)*.2+(near>.6?Math.sin(t*31)*.05:0);
  X.save();X.translate(hx,hy);X.rotate(tilt);
  if(below){ /* your hair, your collar, nothing inside */
    oval(X,0,1,7,8.6,'#22140e');oval(X,0,2,4.8,6.4,'#020203');poly(X,[[-7,9],[0,14],[7,9],[4,6],[-4,6]],'#6f6089');
    for(const s of[-1,1])line(X,[[s*5.6,0],[s*7+sway(3)*.3,9],[s*5,17]],'#22140e',2);
  }else{
    const f=X.createRadialGradient(-1.5,-2,1,0,1,10);f.addColorStop(0,'#dfe0dc');f.addColorStop(.6,'#9d9f9e');f.addColorStop(1,'#4d505a');
    X.fillStyle=f;X.beginPath();X.ellipse(0,0,6.2,8.8,0,0,TAU);X.fill();
    for(let i=0;i<7;i++){const s=i<4?-1:1,k=i%4;line(X,[[s*(1+k*1.4),-8.4],[s*(5.4+k*.7),0],[s*(5+k)+sway(i)*.5,13+k*3]],'#14141a',1.3)}
  }
  /* sockets and a mouth that opens as it nears */
  const mo=2.6+near*7+Math.sin(t*7)*.5;
  if(!below)for(const s of[-1,1]){oval(X,s*2.7,-1.6,1.9,2.6+near*.8,'#050407',s*.18);line(X,[[s*2.8,1],[s*3.1,5+near*3]],'rgba(8,6,10,.55)',1)}
  oval(X,0,5+mo*.35,1.7+near*1.1,mo*.75,'#040305');
  X.restore();X.restore();
}
/* eyes are drawn over the darkness, so they are the last thing to go */
function drawGhostEyes(){
  const g=ghost,look=clamp((player.x-g.x)/60,-1,1),x=g.x+look*2.6+Math.sin(time*1.1+g.ph)*2.2,y=g.y-45,c=chapter>=6?'190,240,255':'255,226,200';
  ctx.save();ctx.globalCompositeOperation='lighter';for(const s of[-1,1]){rglow(ctx,x+s*2.7,y,7,c,.5*g.a);ctx.globalAlpha=g.a;circ(ctx,x+s*2.7,y,.95,'rgb('+c+')');ctx.globalAlpha=1}ctx.restore();
}
/* ---------- portraits ---------- */
const SITTER=[
  {n:'Aldric',bg:'#2b2f3c',coat:'#15151a',col:'#d8d2c4',hair:'#77736c',skin:'#cdb9a0',beard:1,brow:1},
  {n:'Elara',bg:'#3a2735',coat:'#42233a',col:'#b9a27c',hair:'#20130e',skin:'#e0cdb8',long:1,sad:1},
  {n:'Wren',bg:'#2d3a30',coat:'#d4c8b2',col:'#eee6d4',hair:'#7a5230',skin:'#ecd6c0',child:1},
  {n:'Gideon',bg:'#3b2f20',coat:'#3d2f20',col:'#cfc2a4',hair:'#4a4642',skin:'#c9ad90',spect:1},
  {n:'Margaret',bg:'#22303f',coat:'#26384b',col:'#d9cfae',hair:'#b98e42',skin:'#e2ccb4',bun:1},
  {n:'You',bg:'#26242f',coat:'#5d4a74',col:'#d8d0c0',hair:'#4a2f1f',skin:'#d9b99c',long:1}
];
function bust(c,p,cx,cy,s=1){ /* head centre at cx,cy; lit from the upper left, the far side lost in varnish */
  c.save();c.translate(cx,cy);c.scale(s,s);const k=p.child?.9:1,dark=shade(p.skin,-.62);
  const soft=(x,y,rx,ry,col,al)=>{c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(col,al));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()};
  if(p.long){c.fillStyle=shade(p.hair,-.2);c.beginPath();c.moveTo(0,-12);c.bezierCurveTo(-12,-12,-10,6,-11,19);c.lineTo(10,19);c.bezierCurveTo(10,4,12,-12,0,-12);c.fill()}
  if(p.child){c.fillStyle=shade(p.hair,-.15);c.beginPath();c.moveTo(0,-11);c.bezierCurveTo(-12,-12,-10,4,-9.4,14);c.lineTo(9.4,14);c.bezierCurveTo(10,4,12,-12,0,-11);c.fill()}
  const g=c.createLinearGradient(-18,10,18,26);g.addColorStop(0,shade(p.coat,-.2));g.addColorStop(.35,shade(p.coat,.1));g.addColorStop(1,shade(p.coat,-.75));
  c.fillStyle=g;c.beginPath();c.moveTo(-5*k,10);c.bezierCurveTo(-12*k,13,-19*k,15,-21*k,32);c.lineTo(21*k,32);c.bezierCurveTo(19*k,15,12*k,13,5*k,10);c.closePath();c.fill();
  for(const q of[-11,-5,6,12])line(c,[[q*.6,14],[q*1.25,32]],'rgba(0,0,0,.25)',1.2);
  rect(c,-3.2,6,6.4,7,shade(p.skin,-.42));
  if(p.beard||p.spect){poly(c,[[-4.6,9],[0,16],[4.6,9],[5.4,13],[0,22],[-5.4,13]],shade(p.col,-.2));poly(c,[[-2,13],[2,13],[1,20],[-1,20]],'#1a1114')}
  else for(let i=-4;i<5;i++)oval(c,i*1.35,11.4+Math.cos(i*.5)*2,1.2,1.7,shade(p.col,-.1-Math.max(0,i)*.07),i*.2);
  /* face */
  const f=c.createLinearGradient(-8,-4,8,4);f.addColorStop(0,shade(p.skin,.06));f.addColorStop(.45,shade(p.skin,-.12));f.addColorStop(1,shade(p.skin,-.68));c.fillStyle=f;
  const face=()=>{c.beginPath();c.moveTo(-6.6,-4);c.bezierCurveTo(-7.2,3,-5.6,7,-2.6,9.8);c.quadraticCurveTo(0,11.6,2.6,9.8);c.bezierCurveTo(5.6,7,7.2,3,6.6,-4);c.bezierCurveTo(6,-11.4,-6,-11.4,-6.6,-4);c.closePath()};face();c.fill();
  c.save();face();c.clip();
  for(const x of[-2.9,2.9])soft(x,-1.2,3.3,2.5,dark,.75);soft(-3.6,4.4,2.6,4,dark,p.child?.12:.34);soft(4.6,4,3.4,6,dark,.5);soft(-3,-6,4,2.6,'#fff2dc',.22);
  poly(c,[[.2,-2],[1.5,3],[-.4,3.5]],rgba(dark,.45));line(c,[[-.5,-1.6],[-.6,2.4]],'rgba(255,242,220,.25)',.7);soft(.2,3.9,2,1,dark,.6);
  c.restore();
  for(const x of[-2.9,2.9]){oval(c,x,-1,1.75,.86,x<0?'#a69b86':'#6f6658');line(c,[[x-2,-1.2],[x-.6,-2],[x+.9,-1.95],[x+2,-1.1]],rgba('#1a100c',.85),.75);line(c,[[x-1.5,.2],[x+1.5,.3]],rgba(dark,.6),.5);
    const o=Math.sign(x);line(c,p.sad?[[x-o*1.9,-4],[x+o*.6,-3.7],[x+o*2.3,-2.8]]:p.brow?[[x-o*2.1,-2.7],[x+o*.4,-3.5],[x+o*2.5,-3.1]]:[[x-2.1,-3.2],[x,-3.7],[x+2.1,-3.2]],rgba(p.beard?'#4f4b46':p.hair,.8),p.brow?1.3:.75)}
  line(c,p.sad?[[-2,6.4],[0,6.1],[2,6.5]]:[[-2,6.2],[0,6.35],[2,6.1]],'rgba(62,20,18,.85)',.8);soft(0,7.3,1.9,.8,'#b0685a',.4);
  if(p.beard){c.fillStyle=shade(p.hair,-.35);c.beginPath();c.moveTo(-6.7,0);c.bezierCurveTo(-7.4,9,-5,16,0,17.4);c.bezierCurveTo(5,16,7.4,9,6.7,0);c.bezierCurveTo(5,4,3.4,4.6,1.6,4.4);c.quadraticCurveTo(0,5,-1.6,4.4);c.bezierCurveTo(-3.4,4.6,-5,4,-6.7,0);c.fill();for(let i=-6;i<7;i++)line(c,[[i*.95,5.4],[i*.7,14.5-Math.abs(i)*.8]],i<0?'rgba(205,200,188,.3)':'rgba(0,0,0,.3)',.6);line(c,[[-1.6,6.4],[1.6,6.4]],'rgba(40,12,12,.9)',.8)}
  /* hair over the brow */
  const hg=c.createLinearGradient(-9,-10,9,2);hg.addColorStop(0,shade(p.hair,.12));hg.addColorStop(.5,shade(p.hair,-.2));hg.addColorStop(1,shade(p.hair,-.7));c.fillStyle=hg;c.beginPath();
  if(p.long||p.child){c.moveTo(-8.6,9);c.bezierCurveTo(-10.4,-5,-7.6,-12.6,0,-12.2);c.bezierCurveTo(7.6,-12.6,10.4,-5,8.6,9);c.bezierCurveTo(7.4,2,7.2,-4,.6,-9);c.bezierCurveTo(-6.4,-5,-7.2,2,-8.6,9)}
  else{c.moveTo(-7.1,1);c.bezierCurveTo(-9,-12.8,9,-12.8,7.1,1);c.bezierCurveTo(6.6,-4,5,-7.2,1,-7.6);c.bezierCurveTo(-3.4,-7.8,-6.4,-5,-7.1,1)}
  c.fill();for(let i=0;i<6;i++)line(c,[[-1+i*.2,-11.4],[-5-i*.6,-7+i*.4],[-7.4-(p.long?i*.2:0),p.long||p.child?i*1.6:-2]],'rgba(255,235,200,.1)',.5);
  if(p.bun){oval(c,-.4,-13,4.2,3,shade(p.hair,-.15));line(c,[[-4,-11],[0,-10.4],[3.6,-11]],shade(p.hair,-.5),.7)}
  if(p.spect){for(const x of[-2.9,2.9])ring(c,x,-.9,2.5,2.2,'rgba(190,150,80,.85)',.6);line(c,[[-.5,-1],[.5,-1]],'#b98f42',.6)}
  if(p.child){ /* the doll in her arms */c.save();c.translate(8,22);oval(c,0,4,3.2,5,'#5c3038');oval(c,0,-3,2.6,3,'#b7a284');c.fillStyle='#2c1a10';c.beginPath();c.arc(0,-3.6,2.8,Math.PI,0);c.fill();circ(c,-.9,-3,.4,'#0c0808');circ(c,1,-3,.4,'#0c0808');c.restore();line(c,[[-13,26],[0,27],[7,25]],shade(p.coat,-.35),3)}
  c.restore();
}
function gilt(c,w,h,t=5,col='#8a6830'){ /* carved and gilded frame */
  block(c,0,0,w,h,col,'wood',.6);c.strokeStyle='rgba(255,228,160,.55)';c.lineWidth=.8;c.strokeRect(.8,.8,w-1.6,h-1.6);c.strokeStyle='rgba(40,22,6,.8)';c.lineWidth=1;c.strokeRect(t-1,t-1,w-t*2+2,h-t*2+2);
  for(let i=6;i<w-4;i+=5){circ(c,i,t/2+.4,1,'rgba(255,224,150,.5)');circ(c,i,h-t/2,1,'rgba(40,22,6,.6)')}
  for(const[a,b]of[[2.5,2.5],[w-2.5,2.5],[2.5,h-2.5],[w-2.5,h-2.5]]){circ(c,a,b,3,'#a57f3c');circ(c,a-.6,b-.8,1.2,'#ecd08a')}
}
function drawPortrait(c,o,i){
  const{x,y,w,h}=o,p=SITTER[i],named=roomId.startsWith('foyer')&&i!==2;
  stamp(c,'port'+i+named,x,y,w,h,(a)=>{
    gilt(a,w,h);a.save();a.beginPath();a.rect(5,5,w-10,h-14);a.clip();
    const g=a.createRadialGradient(w*.4,h*.3,3,w/2,h/2,34);g.addColorStop(0,shade(p.bg,.28));g.addColorStop(1,shade(p.bg,-.65));a.fillStyle=g;a.fillRect(0,0,w,h);
    bust(a,p,w/2,h*.4,1.02);grain(a,'cloth',0,0,w,h,.7);
    a.strokeStyle='rgba(12,6,4,.34)';a.lineWidth=.4;const r=rng(i*9+3);for(let k=0;k<9;k++){let qx=5+r()*46,qy=5+r()*42;a.beginPath();a.moveTo(qx,qy);for(let j=0;j<4;j++){qx+=(r()-.5)*9;qy+=(r()-.5)*9;a.lineTo(qx,qy)}a.stroke()}
    vgrad(a,5,5,w-10,h-14,[[0,'rgba(0,0,0,.25)'],[.3,'rgba(0,0,0,0)'],[1,'rgba(10,4,2,.5)']]);a.restore();
    if(!named){plate(a,16,h-8,24,6,'');for(let k=0;k<9;k++)line(a,[[18+k*2,h-7],[21+k*2,h-3]],'#2c1c08',.7)}else plate(a,10,h-8,w-20,6,p.n,4.6);
  },{pad:6,lit:.25,amt:.3,tex:'grit'});
  const ex=clamp((player.x-(x+w/2))/80,-1,1)*1.1,ey=clamp((player.y-y)/200,-.4,1)*.6;
  for(const s of[-2.95,2.95]){circ(c,x+w/2+s+ex*.8,y+h*.4-1.05+ey*.5,.82,'#070504');circ(c,x+w/2+s+ex*.8-.25,y+h*.4-1.35+ey*.5,.2,'rgba(255,250,235,.55)')}
}
