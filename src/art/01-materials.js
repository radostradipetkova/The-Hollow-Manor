/* ================= ART: MATERIALS AND SPRITES =================
   Everything on screen is drawn in code. Expensive surfaces (grain, stone, plaster, cloth) are
   synthesised once into small tiling textures, blended over flat colour, and baked into sprites. */
const TAU=Math.PI*2;
const mkCv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
const lerp=(a,b,k)=>a+(b-a)*k;
const rgbOf=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
/* lighten (f>0) or darken (f<0) a hex colour */
function shade(h,f){const t=f<0?0:255,k=Math.abs(f);return '#'+rgbOf(h).map(v=>Math.round(lerp(v,t,k)).toString(16).padStart(2,'0')).join('')}
function mixc(a,b,k){const p=rgbOf(a),q=rgbOf(b);return '#'+p.map((v,i)=>Math.round(lerp(v,q[i],k)).toString(16).padStart(2,'0')).join('')}
const rgba=(h,a)=>{const p=rgbOf(h);return 'rgba('+p[0]+','+p[1]+','+p[2]+','+a+')'};

/* tiling value noise: px,py are lattice periods across the tile, so every octave wraps */
function lattice(px,py,seed){const r=rng(seed),a=new Float32Array(px*py);for(let i=0;i<a.length;i++)a[i]=r();return a}
function fbm(n,px,py,oct,seed){
  const out=new Float32Array(n*n);let amp=.5,sum=0;
  for(let o=0;o<oct;o++){
    const L=lattice(px,py,seed+o*97);
    for(let y=0;y<n;y++){
      const fy=y/n*py,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),a=y0%py*px,b=(y0+1)%py*px;
      for(let x=0;x<n;x++){
        const fx=x/n*px,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%px,xx=x0%px;
        const p=L[a+xx]+(L[a+x1]-L[a+xx])*sx,q=L[b+xx]+(L[b+x1]-L[b+xx])*sx;
        out[y*n+x]+=(p+(q-p)*sy)*amp;
      }
    }
    sum+=amp;amp*=.5;px=Math.min(n,px*2);py=Math.min(n,py*2);
  }
  for(let i=0;i<out.length;i++)out[i]/=sum;
  return out;
}
/* height field -> relief-shaded grey tile centred on 128, ready for an overlay blend */
function relief(n,h,k,flat){
  const cv=mkCv(n,n),c=cv.getContext('2d'),im=c.createImageData(n,n),d=im.data;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,l=h[((y+n-1)%n)*n+(x+n-1)%n]-h[((y+1)%n)*n+(x+1)%n];
    const v=128-l*k+(h[i]-.5)*flat;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255;
  }
  c.putImageData(im,0,0);return cv;
}
const TEX_N=256,TEX={},TEX_MAKE={
  wood(){const n=TEX_N,a=fbm(n,3,40,4,11),b=fbm(n,2,5,3,23),h=new Float32Array(n*n);
    for(let i=0;i<h.length;i++){const ring=Math.sin((b[i]*9+(i/n|0)/n*4)*TAU);h[i]=a[i]*.75+ring*.1+.12}return relief(n,h,260,190)},
  stone(){const n=TEX_N,a=fbm(n,6,6,6,31),b=fbm(n,40,40,2,37),h=new Float32Array(n*n);
    for(let i=0;i<h.length;i++){const pit=b[i]>.72?(b[i]-.72)*1.6:0;h[i]=a[i]-pit}return relief(n,h,420,170)},
  plaster(){const n=TEX_N,a=fbm(n,4,4,6,41),b=fbm(n,9,3,4,43),h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=a[i]*.7+b[i]*.3;return relief(n,h,240,150)},
  cloth(){const n=TEX_N,a=fbm(n,8,8,4,53),h=new Float32Array(n*n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=a[y*n+x]*.55+((x>>1)+(y>>1)&1?.1:0)+((x&3)===0?.06:0)+.14;return relief(n,h,150,170)},
  metal(){const n=TEX_N,a=fbm(n,3,64,3,61),b=fbm(n,5,5,5,67),h=new Float32Array(n*n);
    for(let i=0;i<h.length;i++)h[i]=a[i]*.35+b[i]*.5+(b[i]>.6?(b[i]-.6)*-.9:0)+.08;return relief(n,h,200,170)},
  paper(){const n=TEX_N,a=fbm(n,5,5,6,71),h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=a[i];return relief(n,h,120,90)},
  grit(){const n=TEX_N,a=fbm(n,7,10,5,83),h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=a[i];return relief(n,h,230,130)}
};
/* soft cloud tile (alpha) used for stains, fog and mottled light */
function cloudTile(n,p,oct,seed,lo,hi,col){
  const a=fbm(n,p,p,oct,seed),cv=mkCv(n,n),c=cv.getContext('2d'),im=c.createImageData(n,n),d=im.data,q=rgbOf(col);
  for(let i=0;i<a.length;i++){const v=clamp((a[i]-lo)/(hi-lo),0,1);d[i*4]=q[0];d[i*4+1]=q[1];d[i*4+2]=q[2];d[i*4+3]=v*v*(3-2*v)*255}
  c.putImageData(im,0,0);return cv;
}
const TILE={};
const tile=(k,f)=>TILE[k]||(TILE[k]=f());
const texOf=k=>TEX[k]||(TEX[k]=TEX_MAKE[k]());
/* fill the current path, or a rect, with a texture over whatever is there */
function grain(c,k,x,y,w,h,amt,ox=0,oy=0,turn=0,sc=.5){
  const p=c.createPattern(texOf(k),'repeat');
  const m=new DOMMatrix().translate(ox,oy).scale(sc);if(turn)m.rotateSelf(90);p.setTransform(m);
  if(c.spr){ /* a sprite has see-through edges: texture only what is already painted */
    const cv=c.canvas;if(!grnCv)grnCv=mkCv(8,8);grnCv.width=cv.width;grnCv.height=cv.height;const t=grnCv.getContext('2d');
    t.drawImage(cv,0,0);t.setTransform(c.getTransform());t.globalCompositeOperation='source-in';t.fillStyle=p;t.fillRect(x,y,w,h);
    t.globalCompositeOperation='destination-in';t.fillRect(x,y,w,h);
    c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='overlay';c.globalAlpha*=amt;c.drawImage(grnCv,0,0);c.restore();return;
  }
  c.save();c.globalCompositeOperation='overlay';c.globalAlpha*=amt;c.fillStyle=p;c.fillRect(x,y,w,h);c.restore();
}
let grnCv=null;
function stain(c,x,y,w,h,col,amt,seed,sc=1){
  const t=tile('st'+seed+col,()=>cloudTile(256,4,5,seed,.5,.78,col)),p=c.createPattern(t,'repeat');
  p.setTransform(new DOMMatrix().translate((seed*37)%200,(seed*61)%200).scale(sc));
  c.save();c.globalAlpha*=amt;c.fillStyle=p;c.fillRect(x,y,w,h);c.restore();
}
/* gradient fills */
function vgrad(c,x,y,w,h,stops){const g=c.createLinearGradient(0,y,0,y+h);stops.forEach(([o,s])=>g.addColorStop(o,s));c.fillStyle=g;c.fillRect(x,y,w,h)}
function hgrad(c,x,y,w,h,stops){const g=c.createLinearGradient(x,0,x+w,0);stops.forEach(([o,s])=>g.addColorStop(o,s));c.fillStyle=g;c.fillRect(x,y,w,h)}
function rglow(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(.4,'rgba('+col+','+a*.42+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
const circ=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const oval=(c,x,y,rx,ry,col,rot=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,TAU);c.fill()};
const poly=(c,pts,col)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();if(col){c.fillStyle=col;c.fill()}};
const line=(c,pts,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()};
const rr=(c,x,y,w,h,r,col)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(col){c.fillStyle=col;c.fill()}};

/* ---------- sprites: draw once, weather it, reuse every frame ---------- */
const SPR=new Map();
let tmpCv=null;
/* texture, soft top light and grime, applied only where the sprite already has paint */
function weather(cv,k,amt,lit){
  const c=cv.getContext('2d'),w=cv.width,h=cv.height;
  if(!tmpCv)tmpCv=mkCv(8,8);
  tmpCv.width=w;tmpCv.height=h;const t=tmpCv.getContext('2d');
  const masked=(op,a,paint)=>{
    t.globalCompositeOperation='source-over';t.clearRect(0,0,w,h);paint(t);
    t.globalCompositeOperation='destination-in';t.drawImage(cv,0,0);
    c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation=op;c.globalAlpha=a;c.drawImage(tmpCv,0,0);c.restore();
  };
  if(k)masked('overlay',amt,x=>{x.fillStyle=x.createPattern(texOf(k),'repeat');x.fillRect(0,0,w,h)});
  if(lit)masked('soft-light',lit,x=>{const g=x.createLinearGradient(0,0,w*.25,h);g.addColorStop(0,'#fff');g.addColorStop(.5,'#808080');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,w,h)});
}
/* key must describe every state the drawing depends on */
function sprite(key,w,h,fn,o={}){
  let s=SPR.get(key);
  if(!s){
    const pad=o.pad==null?14:o.pad,k=o.res||2,raw=mkCv((w+pad*2)*k,(h+pad*2)*k),c=raw.getContext('2d');c.spr=!o.flat;
    c.scale(k,k);c.translate(pad,pad);c.lineCap='round';c.lineJoin='round';fn(c,w,h);
    weather(raw,o.tex===undefined?'grit':o.tex,o.amt==null?.5:o.amt,o.lit==null?.5:o.lit);
    if(o.flat)s={cv:raw,pad,w:w+pad*2,h:h+pad*2};
    else{ /* dark rim so the object separates from the floor */
      const cv=mkCv(raw.width,raw.height),d=cv.getContext('2d');
      d.shadowColor='rgba(4,2,6,.9)';d.shadowBlur=2.2*k;d.shadowOffsetY=.6*k;d.drawImage(raw,0,0);d.shadowColor='transparent';d.drawImage(raw,0,0);
      s={cv,pad,w:w+pad*2,h:h+pad*2};
    }
    if(SPR.size>420)SPR.delete(SPR.keys().next().value);
    SPR.set(key,s);
  }
  return s;
}
function stamp(c,key,x,y,w,h,fn,o){const s=sprite(key,w,h,fn,o);c.drawImage(s.cv,x-s.pad,y-s.pad,s.w,s.h)}

/* ---------- shared building blocks for props (local coordinates) ---------- */
/* a slab of material with a lit top edge and a shaded foot */
function block(c,x,y,w,h,col,k='wood',amt=.8,turn=0){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  rect(c,x,y,w,h,col);grain(c,k,x,y,w,h,amt,x*7.3+y*3.1,y*5.7+x,turn);
  vgrad(c,x,y,w,h,[[0,'rgba(255,235,205,.16)'],[.12,'rgba(255,235,205,.03)'],[1,'rgba(0,0,0,.3)']]);
  c.restore();
}
/* furniture seen from above and in front: a top surface and a front face below it */
function carcass(c,w,h,face,col,o={}){
  const top=h-face,ov=o.over==null?2:o.over,k=o.k||'wood',lift=o.lift||0;
  block(c,0,top-lift,w,face+lift,shade(col,-.32),k,.8);
  c.fillStyle='rgba(0,0,0,.5)';c.fillRect(0,top-lift,w,2.5);
  block(c,-ov,-lift,w+ov*2,top,col,k,.85);
  c.fillStyle='rgba(255,230,190,.28)';c.fillRect(-ov,-lift,w+ov*2,1);
  c.fillStyle='rgba(255,230,190,.16)';c.fillRect(-ov,top-lift-1.4,w+ov*2,.8);
  c.fillStyle='rgba(0,0,0,.45)';c.fillRect(-ov,top-lift-.6,w+ov*2,1.2);
}
/* recessed panel */
function panel(c,x,y,w,h,col){
  if(col)rect(c,x,y,w,h,col);
  c.fillStyle='rgba(0,0,0,.42)';c.fillRect(x,y,w,1.3);c.fillRect(x,y,1.3,h);
  c.fillStyle='rgba(255,232,196,.2)';c.fillRect(x,y+h-1,w,1);c.fillRect(x+w-1,y,1,h);
  c.fillStyle='rgba(0,0,0,.14)';c.fillRect(x+1.3,y+1.3,w-2.3,h-2.3);
}
function brass(c,x,y,r){const g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#f6dfa0');g.addColorStop(.45,'#b98f42');g.addColorStop(1,'#4c3512');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
/* an aged sheet, lightly written on */
function sheet(c,x,y,w,h,o={}){
  c.save();c.translate(x+w/2,y+h/2);c.rotate(o.rot||0);
  c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-w/2+1,-h/2+1.4,w,h);
  rect(c,-w/2,-h/2,w,h,o.col||'#d6c59c');
  const g=c.createRadialGradient(0,0,Math.min(w,h)*.2,0,0,Math.max(w,h)*.62);g.addColorStop(0,'rgba(120,80,30,0)');g.addColorStop(1,'rgba(90,55,20,.45)');c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);
  if(o.lines){c.fillStyle=o.ink||'rgba(50,34,20,.62)';const r=rng(o.seed||5),n=o.lines,gp=(h-5)/n;for(let i=0;i<n;i++)c.fillRect(-w/2+2.5,-h/2+3+i*gp,(w-5)*(.62+r()*.38),.8)}
  c.restore();
}
/* an open book lying flat */
function openBook(c,x,y,w,h,cover='#4e1d20'){
  rr(c,x-1.5,y-1,w+3,h+3,1.5,cover);const m=x+w/2;
  for(const s of[0,1]){const a=s?m:x;c.save();c.beginPath();c.rect(a,y,w/2,h);c.clip();rect(c,a,y,w/2,h,'#d9c9a0');hgrad(c,a,y,w/2,h,s?[[0,'rgba(70,40,15,.6)'],[.3,'rgba(70,40,15,0)']]:[[.7,'rgba(70,40,15,0)'],[1,'rgba(70,40,15,.6)']]);
    c.fillStyle='rgba(52,36,22,.6)';const r=rng(9+s);for(let i=0;i<(h-4)/2.6;i++)c.fillRect(a+2.5,y+2.5+i*2.6,(w/2-5)*(.65+r()*.35),.7);c.restore()}
}
/* melted candle; flames are drawn live on top */
function candle(c,x,y,h,col='#dccfae',r=2.4){
  const g=c.createLinearGradient(x-r,0,x+r,0);g.addColorStop(0,shade(col,.2));g.addColorStop(.5,col);g.addColorStop(1,shade(col,-.45));
  c.fillStyle=g;c.beginPath();c.moveTo(x-r,y+h);c.lineTo(x-r,y+1);c.quadraticCurveTo(x,y-1.4,x+r,y+1);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h+1.6,x-r,y+h);c.fill();
  c.fillStyle=shade(col,.08);c.beginPath();c.ellipse(x-r*.6,y+h*.35,.9,h*.34,0,0,TAU);c.fill();
  line(c,[[x,y+.4],[x+.3,y-1.6]],'#17100b',.8);
}
/* live flame: layered teardrops that lean and breathe */
function flame(c,x,y,s,col){
  const n=Math.sin(time*11+x*3)*.5+Math.sin(time*23+x)*.3,h=(9.5+n*1.8)*s,w=2.5*s,l=n*1.1*s;
  const tear=(hh,ww,f)=>{c.fillStyle=f;c.beginPath();c.moveTo(x,y+1);c.bezierCurveTo(x-ww*1.5,y-.5,x-ww,y-hh*.45,x+l,y-hh);c.bezierCurveTo(x+ww,y-hh*.45,x+ww*1.5,y-.5,x,y+1);c.fill()};
  tear(h,w,col||'rgba(255,146,48,.9)');tear(h*.68,w*.66,'rgba(255,214,120,.95)');tear(h*.36,w*.4,'rgba(255,250,225,.95)');
}
/* engraved plate with lettering */
function plate(c,x,y,w,h,txt,size=6,col='#a98440',ink='#231606'){
  rr(c,x,y,w,h,1,shade(col,-.35));rr(c,x+.6,y+.6,w-1.2,h-1.2,.8,col);
  c.fillStyle='rgba(255,240,200,.35)';c.fillRect(x+1,y+.8,w-2,.7);
  if(txt){c.fillStyle=ink;c.font='bold '+size+'px '+F_TEXT;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x+w/2,y+h/2+.3);c.textBaseline='alphabetic'}
}
function screw(c,x,y,r=1.1){circ(c,x,y,r,'#14100c');circ(c,x-.2,y-.25,r*.72,'#8b8577');line(c,[[x-r*.5,y-r*.2],[x+r*.4,y+r*.1]],'#2a241c',.4)}
/* glass tube or vessel highlight */
function sheen(c,x,y,w,h){hgrad(c,x,y,w,h,[[0,'rgba(255,255,255,.05)'],[.18,'rgba(255,255,255,.42)'],[.3,'rgba(255,255,255,.05)'],[.85,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.18)']])}
/* system faces only: nothing to download, nothing to license */
const F_OLD='"Hoefler Text","Palatino Linotype",Palatino,"Book Antiqua","Noto Serif",serif',F_TEXT=F_OLD,F_TYPE='"American Typewriter","Courier New",Courier,monospace';
