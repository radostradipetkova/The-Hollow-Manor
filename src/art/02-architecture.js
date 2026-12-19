/* ================= ART: ROOM SHELLS =================
   Rooms are painted as an open box: the far wall faces the player and the other three walls fold
   toward the camera. The walkable floor is still exactly 32..608 x 64..352. */
const FX0=32,FY0=64,FW=576,FH=288;

/* ---------- wall elevations, painted flat at (0,0,len,64) ---------- */
function damask(c,x,y,s,col){ /* one motif of a worn floral repeat */
  c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=col;
  c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(4,-5,4,-2,0,1);c.bezierCurveTo(-4,-2,-4,-5,0,-9);c.fill();
  for(const k of[-1,1]){
    c.beginPath();c.moveTo(0,2);c.bezierCurveTo(k*3,-1,k*7,-2,k*7,-6);c.bezierCurveTo(k*9,-1,k*6,4,0,5);c.fill();
    c.beginPath();c.moveTo(0,5);c.bezierCurveTo(k*3,6,k*5,9,k*3,11);c.bezierCurveTo(k*2,9,k*1,8,0,9);c.fill();
    c.beginPath();c.arc(k*5.6,6,1.1,0,TAU);c.fill();
  }
  c.beginPath();c.arc(0,-11,1,0,TAU);c.fill();c.restore();
}
function cornice(c,w,col){
  block(c,0,0,w,7,col,'wood',.5);c.fillStyle='rgba(0,0,0,.45)';c.fillRect(0,2.6,w,1);c.fillRect(0,6,w,1.6);
  c.fillStyle='rgba(255,232,196,.2)';c.fillRect(0,3.6,w,.7);c.fillStyle='rgba(0,0,0,.3)';for(let x=1;x<w;x+=5)c.fillRect(x,4.4,2.4,1.5);
  vgrad(c,0,7,w,9,[[0,'rgba(0,0,0,.5)'],[1,'rgba(0,0,0,0)']]);
}
function wainscot(c,w,y,col,pw=26){
  block(c,0,y,w,64-y,col,'wood',.8);
  c.fillStyle='rgba(255,230,190,.25)';c.fillRect(0,y,w,.9);c.fillStyle='rgba(0,0,0,.55)';c.fillRect(0,y+2.4,w,1);
  for(let x=3;x<w;x+=pw)panel(c,x,y+5,pw-6,64-y-12);
  block(c,0,59,w,5,shade(col,-.2),'wood',.6);c.fillStyle='rgba(255,230,190,.16)';c.fillRect(0,59,w,.7);
}
/* damage common to old papered walls: lifted strips, damp tide lines, pale ghosts of lost frames */
function peel(c,w,y0,y1,col,seed,n){
  const r=rng(seed);
  for(let i=0;i<n;i++){
    const x=r()*w,ww=4+r()*9,h=7+r()*16,y=y0+r()*3;
    c.save();c.beginPath();c.moveTo(x,y);for(let k=1;k<=5;k++)c.lineTo(x+ww*k/5,y+r()*1.6);for(let k=5;k>=0;k--)c.lineTo(x+ww*k/5+(r()-.5)*2,Math.min(y1,y+h*(.55+r()*.45)));c.closePath();c.clip();
    rect(c,x-2,y-2,ww+4,h+4,col);grain(c,'plaster',x-2,y-2,ww+4,h+4,.9,x*3);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x-2,y-2,ww+4,2);c.restore();
    c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x+ww*.2,Math.min(y1-1,y+h*.8),ww*.7,1);
  }
}
const WALLS={
  damask(c,w,o){ /* manor wallpaper above panelling */
    rect(c,0,0,w,64,o.col);grain(c,'plaster',0,0,w,64,.55);
    const m=o.motif||shade(o.col,.2),d=o.rail||43;
    c.globalAlpha=.5;for(let j=0,y=17;y<d+8;y+=15,j++)for(let x=(j%2)*11+5;x<w+10;x+=22)damask(c,x,y,.72,m);c.globalAlpha=1;
    stain(c,0,0,w,64,'#140c08',.5,3,.6);vgrad(c,0,d-14,w,14,[[0,'rgba(20,12,6,0)'],[1,'rgba(20,12,6,.5)']]);
    peel(c,w,8,d,shade(o.col,-.45),o.seed||7,o.peel==null?4:o.peel);
    wainscot(c,w,d,o.wood);cornice(c,w,shade(o.wood,-.1));
  },
  stripe(c,w,o){ /* faded nursery stripe with a printed frieze */
    rect(c,0,0,w,64,o.col);c.fillStyle=o.col2;for(let x=0;x<w;x+=14)c.fillRect(x,0,7,64);
    c.fillStyle=rgba(shade(o.col,.4),.35);for(let x=10;x<w;x+=14)c.fillRect(x,0,.8,64);grain(c,'plaster',0,0,w,64,.7);
    rect(c,0,10,w,8,shade(o.col,-.2));c.fillStyle=o.motif;for(let x=8,i=0;x<w;x+=15,i++){if(i%3)c.fillRect(x-.4,11.6,.8,4.8),c.fillRect(x-2.4,13.6,4.8,.8),circ(c,x,14,1.1,o.motif);else{c.beginPath();c.arc(x,14,2.5,0,TAU);c.arc(x+1.3,13.4,2.2,0,TAU,true);c.fill()}}
    stain(c,0,0,w,64,'#1a1014',.55,5,.6);peel(c,w,18,48,shade(o.col,-.4),o.seed||9,o.peel==null?3:o.peel);
    wainscot(c,w,48,o.wood,18);cornice(c,w,o.wood);
  },
  masonry(c,w,o){ /* coursed stone */
    rect(c,0,0,w,64,shade(o.col,-.55));const r=rng(o.seed||13);
    for(let y=0,j=0;y<64;y+=11,j++)for(let x=-(j%2)*14-r()*6;x<w;){const bw=20+r()*18,t=(r()-.5)*.2;rr(c,x+.8,y+.8,bw-1.6,9.6,1.6,shade(o.col,t));c.fillStyle='rgba(255,245,225,.1)';c.fillRect(x+2,y+1,bw-4,.9);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(x+1,y+8.8,bw-2,1.4);x+=bw}
    grain(c,'stone',0,0,w,64,.95);stain(c,0,0,w,64,o.moss||'#0d0c0a',.6,7,.5);vgrad(c,0,0,w,64,[[0,'rgba(0,0,0,.45)'],[.35,'rgba(0,0,0,0)'],[.8,'rgba(0,0,0,.05)'],[1,'rgba(0,0,0,.45)']]);
  },
  brick(c,w,o){
    rect(c,0,0,w,64,shade(o.col,-.62));const r=rng(o.seed||17);
    for(let y=0,j=0;y<64;y+=5.4,j++)for(let x=-(j%2)*7;x<w;x+=14){rect(c,x+.5,y+.5,13,4.4,shade(o.col,(r()-.5)*.34));c.fillStyle='rgba(255,230,200,.1)';c.fillRect(x+.5,y+.5,13,.7)}
    grain(c,'stone',0,0,w,64,.9);stain(c,0,0,w,64,'#0c0806',.75,9,.5);vgrad(c,0,0,w,64,[[0,'rgba(0,0,0,.5)'],[.4,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.4)']]);
  },
  tiles(c,w,o){ /* institutional glazed tile under distempered plaster */
    rect(c,0,0,w,26,o.plaster);grain(c,'plaster',0,0,w,26,.9);stain(c,0,0,w,26,'#1c1509',.6,11,.5);
    const r=rng(o.seed||19);rect(c,0,26,w,38,shade(o.col,-.5));
    for(let y=28;y<60;y+=8)for(let x=0;x<w;x+=12){const miss=r()<.035,t=(r()-.5)*.14;rect(c,x+.4,y+.4,11.2,7.2,miss?shade(o.plaster,-.55):shade(o.col,t));if(!miss){c.fillStyle='rgba(255,255,255,.2)';c.fillRect(x+1,y+.8,10,.8);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(x+1,y+2,3,4);c.fillStyle='rgba(0,0,0,.16)';c.fillRect(x+.6,y+6.4,11,1)}}
    rect(c,0,25,w,3,o.band||shade(o.col,-.4));c.fillStyle='rgba(255,255,255,.2)';c.fillRect(0,25,w,.7);
    rect(c,0,59.6,w,4.4,shade(o.col,-.6));grain(c,'grit',0,26,w,38,.5);stain(c,0,24,w,40,'#170f05',.6,13,.5);
    vgrad(c,0,0,w,14,[[0,'rgba(0,0,0,.55)'],[1,'rgba(0,0,0,0)']]);
  },
  boards(c,w,o){ /* rough attic boarding and studs */
    for(let x=0,i=0;x<w;x+=11,i++)block(c,x+.5,0,10.2,64,shade(o.col,((i*37)%11-5)*.022),'wood',1,1);
    c.fillStyle='rgba(0,0,0,.6)';for(let x=0;x<w;x+=11)c.fillRect(x-.3,0,1,64);
    for(let x=34;x<w;x+=92){block(c,x,0,9,64,shade(o.col,-.25),'wood',1,1);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(x+9,0,3,64)}
    stain(c,0,0,w,64,'#0a0705',.6,15,.6);vgrad(c,0,0,w,64,[[0,'rgba(0,0,0,.6)'],[.5,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.35)']]);
  },
  steel(c,w,o){ /* riveted plate */
    rect(c,0,0,w,64,o.col);for(let x=0,i=0;x<w;x+=46,i++){block(c,x+.6,2,44.8,56,shade(o.col,((i*29)%7-3)*.02),'metal',.95);panel(c,x+.6,2,44.8,56);for(const py of[6,30,54])for(const px of[4,42])screw(c,x+px,py,1)}
    rect(c,0,58,w,6,shade(o.col,-.45));stain(c,0,0,w,64,o.rust||'#2c1508',.75,17,.5);vgrad(c,0,0,w,20,[[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]);
  },
  padded(c,w,o){
    rect(c,0,0,w,64,o.col);for(let y=0;y<60;y+=15)for(let x=(y/15%2)*9;x<w+9;x+=18){const g=c.createRadialGradient(x+7,y+5,1,x+9,y+8,12);g.addColorStop(0,shade(o.col,.16));g.addColorStop(1,shade(o.col,-.42));c.fillStyle=g;c.fillRect(x,y,18,15);circ(c,x,y,.9,'#17130f')}
    grain(c,'cloth',0,0,w,64,.7);stain(c,0,0,w,64,'#1d1007',.75,19,.5);rect(c,0,59,w,5,shade(o.col,-.6));vgrad(c,0,0,w,16,[[0,'rgba(0,0,0,.55)'],[1,'rgba(0,0,0,0)']]);
  },
  drape(c,w,o){ /* heavy hung cloth */
    rect(c,0,0,w,64,o.col);for(let x=0,i=0;x<w;i++){const f=8+(i*31%7);hgrad(c,x,0,f,64,[[0,shade(o.col,-.6)],[.35,shade(o.col,.12)],[.6,o.col],[1,shade(o.col,-.65)]]);x+=f}
    grain(c,'cloth',0,0,w,64,.6);rect(c,0,0,w,4,'#1c130c');for(let x=5;x<w;x+=15)brass(c,x,4.6,1.4);vgrad(c,0,0,w,64,[[0,'rgba(0,0,0,.4)'],[.3,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.45)']]);
  }
};
/* ---------- floors ---------- */
const FLOORS={
  planks(c,o){
    const r=rng(o.seed||3),bh=o.bh||14.4;
    for(let y=FY0;y<FY0+FH-.1;y+=bh){
      for(let x=FX0-r()*110;x<FX0+FW;){const bw=70+r()*90,k=shade(o.col,(r()-.5)*.22),a=Math.max(x,FX0),b=Math.min(x+bw,FX0+FW);
        if(b>a){c.save();c.beginPath();c.rect(a,y,b-a,bh);c.clip();rect(c,a,y,b-a,bh,k);grain(c,'wood',a,y,b-a,bh,.66,r()*256,r()*256,0,.5);
          c.fillStyle='rgba(255,226,184,.13)';c.fillRect(a,y+.6,b-a,.8);c.fillStyle='rgba(0,0,0,.6)';c.fillRect(a,y+bh-1,b-a,1.1);c.fillRect(b-.8,y,.9,bh);
          circ(c,a+3,y+3,.6,'rgba(0,0,0,.55)');circ(c,a+3,y+bh-4,.6,'rgba(0,0,0,.55)');c.restore()}
        x+=bw}
    }
  },
  herring(c,o){ /* parquet laid in a three-to-one herringbone, turned 45 degrees */
    const r=rng(o.seed||5),u=8.6,n=3;c.save();c.beginPath();c.rect(FX0,FY0,FW,FH);c.clip();rect(c,FX0,FY0,FW,FH,shade(o.col,-.5));
    c.translate(W/2,H/2);c.rotate(Math.PI/4);
    const slat=(x,y,w,h)=>{rect(c,x+.3,y+.3,w-.6,h-.6,shade(o.col,(r()-.5)*.26));grain(c,'wood',x,y,w,h,.9,r()*200,r()*200,h>w);rect(c,x+.4,y+.4,w-.8,.7,'rgba(255,228,190,.12)');rect(c,x+.4,y+h-1,w-.8,.8,'rgba(0,0,0,.34)')};
    for(let i=-60;i<60;i++)for(let j=-11;j<12;j++){
      const x=(i+2*n*j)*u,y=i*u;
      if(Math.abs(x+y)<270&&Math.abs(y-x)<460){slat(x,y,n*u,u);slat(x+n*u,y-(n-1)*u,u,n*u)}
    }
    c.restore();
  },
  flags(c,o){ /* uneven stone flags */
    const r=rng(o.seed||7);rect(c,FX0,FY0,FW,FH,shade(o.col,-.62));
    for(let y=FY0,j=0;y<FY0+FH;j++){const h=24+(j*17%3)*4,hh=Math.min(h,FY0+FH-y);
      for(let x=FX0;x<FX0+FW;){let w=Math.min(26+r()*34,FX0+FW-x);if(FX0+FW-x-w<14)w=FX0+FW-x;const t=shade(o.col,(r()-.5)*.2);
        rr(c,x+.8,y+.8,w-1.6,hh-1.6,2.4,t);c.save();c.clip();c.fillStyle='rgba(255,248,230,.14)';c.fillRect(x,y+.8,w,1);c.fillRect(x+.8,y,1,hh);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x,y+hh-2.4,w,2);c.fillRect(x+w-2.2,y,2,hh);
        if(r()<.16){let px=x+r()*w,py=y;c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=.8;c.beginPath();c.moveTo(px,py);for(let k=0;k<6;k++){px+=(r()-.5)*9;py+=hh/5;c.lineTo(px,py)}c.stroke()}c.restore();x+=w}
      y+=hh}
    grain(c,'stone',FX0,FY0,FW,FH,1);
  },
  checker(c,o){ /* glazed floor tile */
    const r=rng(o.seed||9),s=o.size||19.2;
    for(let y=0,j=0;y<FH-.1;y+=s,j++)for(let x=0,i=0;x<FW-.1;x+=s,i++){const t=shade((i+j)%2?o.col:o.col2,(r()-.5)*.12);rect(c,FX0+x,FY0+y,s,s,t);c.fillStyle='rgba(255,255,255,.1)';c.fillRect(FX0+x+.5,FY0+y+.6,s-1,.8);c.fillStyle='rgba(0,0,0,.34)';c.fillRect(FX0+x,FY0+y+s-.8,s,.8);c.fillRect(FX0+x+s-.8,FY0+y,.8,s);
      if(r()<.03)poly(c,[[FX0+x+s,FY0+y+s],[FX0+x+s-r()*9-3,FY0+y+s],[FX0+x+s,FY0+y+s-r()*9-3]],'rgba(12,10,8,.75)');}
    grain(c,'grit',FX0,FY0,FW,FH,.55);grain(c,'stone',FX0,FY0,FW,FH,.35);
  },
  concrete(c,o){
    rect(c,FX0,FY0,FW,FH,o.col);grain(c,'stone',FX0,FY0,FW,FH,.85);grain(c,'plaster',FX0,FY0,FW,FH,.8,40,90,0,1.1);
    for(let x=FX0+96;x<FX0+FW;x+=96){c.fillStyle='rgba(0,0,0,.42)';c.fillRect(x,FY0,1.2,FH);c.fillStyle='rgba(255,255,255,.06)';c.fillRect(x+1.2,FY0,.8,FH)}
    for(let y=FY0+96;y<FY0+FH;y+=96){c.fillStyle='rgba(0,0,0,.42)';c.fillRect(FX0,y,FW,1.2);c.fillStyle='rgba(255,255,255,.06)';c.fillRect(FX0,y+1.2,FW,.8)}
  },
  plate(c,o){ /* chequer plate */
    rect(c,FX0,FY0,FW,FH,o.col);c.strokeStyle=rgba(shade(o.col,.35),.5);c.lineWidth=1;
    for(let y=0,j=0;y<FH;y+=7,j++)for(let x=(j%2)*5;x<FW;x+=10){const a=(x+j)%2?1:-1;c.beginPath();c.moveTo(FX0+x-1.8,FY0+y+3.5-a*1.6);c.lineTo(FX0+x+1.8,FY0+y+3.5+a*1.6);c.stroke()}
    grain(c,'metal',FX0,FY0,FW,FH,1);
    for(let x=0;x<FW;x+=96)for(let y=0;y<FH;y+=72){c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.4;c.strokeRect(FX0+x+.5,FY0+y+.5,95,71);for(const[a,b]of[[5,5],[91,5],[5,67],[91,67]])screw(c,FX0+x+a,FY0+y+b,1.2)}
  }
};
/* everything that makes a floor look walked on */
function floorAge(c,o){
  stain(c,FX0,FY0,FW,FH,o.dirt||'#120b07',o.dirtAmt==null?.5:o.dirtAmt,21+(o.seed||0)%3,1.1);
  stain(c,FX0,FY0,FW,FH,o.warm||'#c9a77a',.1,29,1.4);
  const r=rng((o.seed||1)*7+1);c.strokeStyle='rgba(0,0,0,.2)';c.lineWidth=.6;for(let i=0;i<26;i++){const x=FX0+r()*FW,y=FY0+r()*FH;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*30,y+(r()-.5)*7);c.stroke()}
}
/* occlusion where floor meets wall */
function foot(c,a=1){
  const k=v=>'rgba(3,2,5,'+v*a+')';
  vgrad(c,FX0,FY0,FW,30,[[0,k(.78)],[.25,k(.42)],[1,k(0)]]);vgrad(c,FX0,322,FW,30,[[0,k(0)],[1,k(.55)]]);
  hgrad(c,FX0,FY0,34,FH,[[0,k(.66)],[.3,k(.34)],[1,k(0)]]);hgrad(c,574,FY0,34,FH,[[0,k(0)],[.7,k(.34)],[1,k(.66)]]);
}
/* fold an elevation onto one of the four walls; fn paints in (u, height) space */
function onWall(c,side,pos,fn){
  c.save();
  if(side==='T')c.translate(pos,0);else if(side==='L')c.transform(0,1,.5,0,0,pos);else if(side==='R')c.transform(0,1,-.5,0,W,pos);else c.transform(1,0,0,-.5,pos,H);
  fn(c);c.restore();
}
function shell(c,o){
  rect(c,0,0,W,H,'#020103');FLOORS[o.floor.k](c,o.floor);floorAge(c,o.floor);if(o.under)o.under(c);
  const strip=mkCv(W*2,128),s=strip.getContext('2d');s.scale(2,2);WALLS[o.wall.k](s,W,o.wall);
  const side=(pts,sd,dim)=>{c.save();poly(c,pts);c.clip();onWall(c,sd,0,x=>x.drawImage(strip,0,0,W,64));c.fillStyle=dim;c.fillRect(0,0,W,H);c.restore()};
  side([[0,0],[32,64],[32,352],[0,384]],'L','rgba(2,1,4,.38)');side([[W,0],[608,64],[608,352],[W,384]],'R','rgba(2,1,4,.38)');
  side([[0,H],[32,352],[608,352],[W,H]],'B','rgba(2,1,4,.58)');
  c.save();poly(c,[[0,0],[W,0],[608,64],[32,64]]);c.clip();c.drawImage(strip,0,0,W,64);c.restore();
  /* mitred corners */
  for(const[a,b]of[[[0,0],[32,64]],[[W,0],[608,64]],[[0,H],[32,352]],[[W,H],[608,352]]]){line(c,[a,b],'rgba(0,0,0,.8)',2);}
  for(const[x,g]of[[32,[[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]],[580,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.6)']]]]){c.save();poly(c,[[0,0],[W,0],[608,64],[32,64]]);c.clip();hgrad(c,x===32?8:586,0,46,64,g);c.restore()}
  c.fillStyle='rgba(0,0,0,.7)';c.fillRect(32,63,576,1.6);c.fillRect(31.4,64,1.2,288);c.fillRect(607.4,64,1.2,288);c.fillRect(32,351.4,576,1.2);
  foot(c,o.ao||1);
}
/* ---------- doors: one elevation, folded onto whichever wall holds it ---------- */
const DOOR_COL={oak:'#6a4426',walnut:'#4d301d',front:'#43291a',steel:'#5c6a6c',arch:'#54493c',mirror:'#3f6260',pink:'#8d6473',black:'#2e2230',vault:'#6b6558',cell:'#4a5557'};
function doorElev(c,w,st,open=0){
  const col=DOOR_COL[st],met=st==='steel'||st==='vault'||st==='cell',k=met?'metal':'wood',x0=6,lw=w-12,t=11,h=53;
  if(st==='arch'){rr(c,0,3,w,61,[18,18,0,0],'#3d3a38');c.save();c.clip();grain(c,'stone',0,0,w,64,1);c.fillStyle='rgba(0,0,0,.45)';for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6;c.save();c.translate(w/2,30);c.rotate(a);c.fillRect(22,-.5,22,1);c.restore()}for(let y=30;y<64;y+=10)c.fillRect(0,y,w,1);c.restore()}
  else{block(c,0,3,w,61,shade(col,met?-.3:-.18),k,.85);c.fillStyle='rgba(255,232,196,.22)';c.fillRect(0,3,w,1);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(3,8,w-6,1.2);if(!met){block(c,-2,1,w+4,4.6,shade(col,-.05),k,.6);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(-2,5.4,w+4,1)}}
  c.save();if(st==='arch')rr(c,x0,t-2,lw,h+2,[14,14,0,0]);else{c.beginPath();c.rect(x0,t,lw,h)}c.clip();
  vgrad(c,x0,t-2,lw,h+2,[[0,'#010103'],[1,'#0a0810']]);
  const dw=lw*(1-open*.72);
  if(open<1){
    c.save();c.translate(x0,0);c.scale(dw/lw,1);
    block(c,0,t-2,lw,h+2,col,k,.95,1);
    if(st==='front'||st==='arch'){c.fillStyle='rgba(0,0,0,.55)';for(let x=lw/5;x<lw-1;x+=lw/5)c.fillRect(x,t-2,1,h+2);
      for(const y of[18,40]){rect(c,0,y,lw,4.4,'#24242a');c.fillStyle='rgba(255,255,255,.16)';c.fillRect(0,y,lw,.8);for(let x=4;x<lw;x+=lw/5)screw(c,x,y+2.2,1.2)}}
    else if(met){panel(c,4,t+4,lw-8,18);panel(c,4,t+26,lw-8,22);rect(c,lw/2-9,t+8,18,8,'#0b1214');c.fillStyle='rgba(170,220,225,.16)';c.fillRect(lw/2-9,t+8,18,2.4);for(const[a,b]of[[2,t+2],[lw-2,t+2],[2,61],[lw-2,61]])screw(c,a,b,1)}
    else{const pw=(lw-13)/2;for(const x of[4.5,8.5+pw]){panel(c,x,t+4,pw,20);panel(c,x,t+28,pw,20)}}
    if(st==='front'){rr(c,lw/2-6,29,12,11,2,'#34343a');grain(c,'metal',lw/2-6,29,12,11,.8);circ(c,lw/2,33,1.8,'#050505');c.fillStyle='#050505';c.fillRect(lw/2-.8,33,1.6,4.4)}
    else if(st==='vault'){c.strokeStyle='#a98440';c.lineWidth=2;c.beginPath();c.arc(lw/2,38,9,0,TAU);c.stroke();for(let i=0;i<4;i++)line(c,[[lw/2,38],[lw/2+Math.cos(i*TAU/4+.4)*12,38+Math.sin(i*TAU/4+.4)*12]],'#8a6a34',1.8);brass(c,lw/2,38,3)}
    else if(met){rect(c,lw-9,34,6,3,'#b9c0bf');c.fillStyle='rgba(0,0,0,.5)';c.fillRect(lw-9,37,6,1)}
    else{brass(c,lw-5,38,2.4);circ(c,lw-5,42.6,.8,'#0a0604')}
    c.fillStyle='rgba(0,0,0,'+open*.6+')';c.fillRect(0,t-2,lw,h+2);c.restore();
    if(open>0){c.fillStyle='rgba(255,226,180,.25)';c.fillRect(x0+dw-1,t,1,h)}
  }
  vgrad(c,x0,t-2,lw,9,[[0,'rgba(0,0,0,.7)'],[1,'rgba(0,0,0,0)']]);c.restore();
  if(met&&st!=='vault'){c.save();c.globalAlpha=.75;for(let x=4;x<w-6;x+=8)poly(c,[[x,61.4],[x+4,61.4],[x+7,64],[x+3,64]],'#b08f2e');c.restore()}
}
let paintId=null;const DOORS={};

/* ---------- set dressing painted into the shell ---------- */
/* woven carpet with borders, field ornament, fringe and wear */
function rug(c,x,y,w,h,o){
  c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=8;rect(c,x,y,w,h,o.a);c.restore();
  c.strokeStyle=shade(o.c,-.1);c.lineWidth=.8;for(let i=1.5;i<h;i+=3){const k=((i*7)%3)-1;c.beginPath();c.moveTo(x,y+i);c.lineTo(x-5-k,y+i+k);c.moveTo(x+w,y+i);c.lineTo(x+w+5+k,y+i-k);c.stroke()}
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  const bd=(d,col,lw)=>{c.strokeStyle=col;c.lineWidth=lw;c.strokeRect(x+d,y+d,w-d*2,h-d*2)};
  bd(3,o.c,1.6);bd(10,o.b,9);bd(16.5,o.c,1.2);
  for(let i=x+10;i<x+w-6;i+=11)for(const yy of[y+10,y+h-10]){poly(c,[[i,yy-3],[i+3.4,yy],[i,yy+3],[i-3.4,yy]],o.c);circ(c,i,yy,1.1,o.a)}
  for(let i=y+21;i<y+h-16;i+=11)for(const xx of[x+10,x+w-10]){poly(c,[[xx-3,i],[xx,i+3.4],[xx+3,i],[xx,i-3.4]],o.c);circ(c,xx,i,1.1,o.a)}
  const cx=x+w/2,cy=y+h/2;c.globalAlpha=.5;for(let j=-4;j<5;j++)for(let i=-9;i<10;i++){const px=cx+i*21+(j&1)*10.5,py=cy+j*19;if(px>x+24&&px<x+w-24&&py>y+26&&py<y+h-24)damask(c,px,py,.6,o.b)}c.globalAlpha=1;
  if(o.med!==0){const rx=Math.min(w*.2,70),ry=Math.min(h*.31,48);
    for(const[k,col]of[[1.16,mixc(o.c,o.a,.35)],[1.135,o.b],[.97,mixc(o.c,o.a,.35)],[.95,shade(o.a,-.3)],[.62,mixc(o.c,o.a,.55)],[.605,shade(o.a,-.14)]]){c.beginPath();for(let a=0;a<=160;a++){const t=a/160*TAU,f=k*(1+.035*Math.cos(t*16));c.lineTo(cx+Math.cos(t)*rx*f,cy+Math.sin(t)*ry*f)}c.fillStyle=col;c.fill()}
    c.save();c.translate(cx,cy);c.scale(1,ry/rx);for(let i=0;i<24;i++){c.save();c.rotate(i*TAU/24);c.translate(0,-rx*1.06);c.scale(1,1);circ(c,0,0,1.5,mixc(o.c,o.b,.3));c.restore()}for(let i=0;i<12;i++){c.save();c.rotate(i*TAU/12);damask(c,0,-rx*.78,.62,mixc(o.c,o.a,.4));damask(c,0,-rx*.36,.5,mixc(o.c,o.a,.25));c.restore()}c.restore();circ(c,cx,cy,5,o.b);circ(c,cx,cy,2.4,o.c)}
  grain(c,'cloth',x,y,w,h,1);stain(c,x,y,w,h,'#140a08',.75,o.seed||3,.9);stain(c,x,y,w,h,'#d9c7a2',.14,31,.7);c.restore();
}
/* leaded gothic window in the far wall with a night sky behind it */
function gothWindow(c,x,w,o={}){
  const y=7,h=50;block(c,x-5,y-2,w+10,h+7,o.frame||'#3b2a1e','wood',.8);
  c.save();c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+16);c.quadraticCurveTo(x+1,y+4,x+w/2,y);c.quadraticCurveTo(x+w-1,y+4,x+w,y+16);c.lineTo(x+w,y+h);c.closePath();c.clip();
  vgrad(c,x,y,w,h,[[0,o.hi||'#27415f'],[.6,o.mid||'#7d9ab4'],[1,o.lo||'#4a6079']]);
  if(o.moon!==0){rglow(c,x+w*.56,y+19,26,'225,236,250',.95);circ(c,x+w*.56,y+19,6.6,'#f1f3ee');circ(c,x+w*.56-2,y+18,1.2,'rgba(150,160,170,.5)');circ(c,x+w*.56+2,y+21,1.6,'rgba(150,160,170,.4)')}
  c.fillStyle='rgba(8,12,20,.9)';c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+h-9);c.lineTo(x+w*.3,y+h-14);c.lineTo(x+w*.55,y+h-7);c.lineTo(x+w,y+h-12);c.lineTo(x+w,y+h);c.fill();
  line(c,[[x+3,y+h-8],[x+8,y+26],[x+4,y+16]],'rgba(8,12,20,.9)',1.3);line(c,[[x+6,y+32],[x+14,y+21]],'rgba(8,12,20,.9)',.9);line(c,[[x+7.5,y+27],[x+1,y+21]],'rgba(8,12,20,.9)',.8);
  c.strokeStyle='rgba(12,10,12,.95)';c.lineWidth=.7;for(let i=-h;i<w+h;i+=8){c.beginPath();c.moveTo(x+i,y);c.lineTo(x+i+h,y+h);c.moveTo(x+i+h,y);c.lineTo(x+i,y+h);c.stroke()}
  rect(c,x+w/2-1.2,y,2.4,h,o.frame||'#2a1d14');rect(c,x,y+20,w,2,o.frame||'#2a1d14');c.restore();
  block(c,x-7,y+h,w+14,4.5,shade(o.frame||'#3b2a1e',.1),'wood',.7);
}
function cobweb(c,x,y,sx,sy,s=1){
  c.save();c.translate(x,y);c.scale(sx*s,sy*s);c.strokeStyle='rgba(225,225,235,.2)';c.lineWidth=.5;
  const A=[.06,.4,.78,1.16,1.5];A.forEach(a=>{c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*34,Math.sin(a)*34);c.stroke()});
  for(let r=8;r<32;r+=6){c.beginPath();A.forEach((a,i)=>{const px=Math.cos(a)*r,py=Math.sin(a)*r;if(!i)c.moveTo(px,py);else{const m=(a+A[i-1])/2;c.quadraticCurveTo(Math.cos(m)*r*.86,Math.sin(m)*r*.86,px,py)}});c.stroke()}c.restore();
}
function litter(c,n,seed,o={}){ /* loose pages on the floor */
  const r=rng(seed);for(let i=0;i<n;i++){const x=(o.x||60)+r()*(o.w||520),y=(o.y||90)+r()*(o.h||240);sheet(c,x,y,9+r()*5,12+r()*5,{rot:r()*6,lines:4,seed:i,col:o.col||'#a99a78'})}
}
function drip(c,x,y,h,col,w=1.6){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,rgba(col,.75));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x,y,w,h)}
/* a dried pool: one ragged outline, darker at the rim, with a few thrown drops */
function splat(c,x,y,r,col,seed,a=.6){
  const q=rng(seed),n=26,R=[];for(let i=0;i<n;i++)R.push(.62+q()*.3+(q()>.84?.5*q():0));c.save();c.translate(x,y);c.scale(1,.58);
  const path=k=>{c.beginPath();for(let i=0;i<=n;i++){const t=i/n*TAU,u=(i+.5)/n*TAU,p=R[i%n]*r*k,w=(R[i%n]+R[(i+1)%n])/2*r*k;if(!i)c.moveTo(Math.cos(t)*p,Math.sin(t)*p);c.quadraticCurveTo(Math.cos(t)*p,Math.sin(t)*p,Math.cos(u)*w,Math.sin(u)*w)}c.closePath()};
  c.globalAlpha=a*.75;c.fillStyle=col;path(1);c.fill();c.strokeStyle=shade(col,-.45);c.lineWidth=1.2;c.stroke();c.globalAlpha=a*.4;c.fillStyle=shade(col,-.4);path(.6);c.fill();
  c.globalAlpha=a*.7;c.fillStyle=col;for(let i=0;i<9;i++){const t=q()*TAU,d=r*(1.05+q()*.8);c.beginPath();c.ellipse(Math.cos(t)*d,Math.sin(t)*d,.5+q()*1.8,.4+q(),t,0,TAU);c.fill()}c.restore()}
function cable(c,pts,col='#14161a',w=3){c.save();c.lineCap='round';c.lineJoin='round';const p=()=>{c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length-1;i++)c.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);c.lineTo(pts[pts.length-1][0],pts[pts.length-1][1])};
  c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=w+2;c.translate(.6,1.2);p();c.stroke();c.translate(-.6,-1.2);c.strokeStyle=col;c.lineWidth=w;p();c.stroke();c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=w*.3;c.translate(-.4,-.7);p();c.stroke();c.restore()}
function pipe(c,x,y,w,r,col='#5d5a52'){vgrad(c,x,y-r,w,r*2,[[0,shade(col,-.4)],[.3,shade(col,.4)],[.55,col],[1,shade(col,-.7)]]);grain(c,'metal',x,y-r,w,r*2,.7);for(let i=x+26;i<x+w-6;i+=70)vgrad(c,i,y-r-1.2,6,r*2+2.4,[[0,shade(col,-.5)],[.3,shade(col,.3)],[1,shade(col,-.75)]])}
function vpipe(c,x,y,h,r,col='#5d5a52'){hgrad(c,x-r,y,r*2,h,[[0,shade(col,-.4)],[.3,shade(col,.4)],[.6,col],[1,shade(col,-.7)]]);grain(c,'metal',x-r,y,r*2,h,.7);rect(c,x-r-1.2,y+h*.4,r*2+2.4,4,shade(col,-.3))}
function sconce(c,x,y,on){brass(c,x,y+9,3.2);line(c,[[x,y+9],[x,y+3]],'#8a6a34',1.8);oval(c,x,y+2.6,4.4,1.6,'#a98440');candle(c,x,y-6,8)}
function bones(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.ellipse(1,7,13,4,0,0,TAU);c.fill();
  for(const[a,b,d,e]of[[16,8,38,2],[18,14,42,19]]){line(c,[[a,b],[d,e]],'#6f6650',4.4);line(c,[[a,b],[d,e]],'#b7ab8b',2.8);for(const[p,q]of[[a,b],[d,e]]){circ(c,p,q-1.3,1.9,'#b7ab8b');circ(c,p,q+1.4,1.9,'#a39775')}}
  const g=c.createRadialGradient(-3,-4,1,0,0,11);g.addColorStop(0,'#d8cdab');g.addColorStop(1,'#877b5c');c.fillStyle=g;c.beginPath();c.ellipse(0,-1,9,8,0,0,TAU);c.fill();rr(c,-5,4,10,6,2,'#a89c7a');oval(c,-3.4,1,2.2,2.7,'#17120c');oval(c,3.4,1,2.2,2.7,'#17120c');poly(c,[[0,3.4],[-1.2,6],[1.2,6]],'#17120c');for(let i=-3;i<4;i+=2)rect(c,i-.4,7,.7,3,'#2b2317');c.restore()}
function ring(c,x,y,rx,ry,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.stroke()}
