/* ================= ART: THE MANOR =================
   One painter per location. Anything painted here is scenery: it never blocks the player and it
   never glints, so it cannot be mistaken for something to use. */
function bookcase(c,x,w,seed){
  const r=rng(seed);block(c,x,2,w,60,'#3c2416','wood',.9);c.fillStyle='rgba(255,226,184,.2)';c.fillRect(x,2,w,1);block(c,x-2,0,w+4,4.6,'#4c2f1d','wood',.7);
  const cols=['#5c2527','#2f463a','#37344f','#6b5427','#4a2b3e','#2a2826','#69422a','#78694a','#233c4a'];
  for(let j=0;j<3;j++){
    const by=6+j*18.4,bh=16.4;rect(c,x+3,by,w-6,bh,'#0b0604');vgrad(c,x+3,by,w-6,5,[[0,'rgba(0,0,0,.9)'],[1,'rgba(0,0,0,0)']]);
    for(let bx=x+4;bx<x+w-9;){
      if(r()<.06){const g=5+r()*8;if(r()<.5){circ(c,bx+g/2,by+bh-3.4,3,'#8a8168');circ(c,bx+g/2-1,by+bh-4.4,1,'#d7cfb3')}bx+=g;continue}
      const bw=3.4+r()*4.4,hh=9+r()*6.4,col=shade(cols[r()*cols.length|0],(r()-.5)*.3),lean=r()<.07?.16:0;
      c.save();c.translate(bx,by+bh);c.rotate(lean);hgrad(c,0,-hh,bw,hh,[[0,shade(col,-.45)],[.35,shade(col,.22)],[1,shade(col,-.55)]]);
      c.fillStyle='rgba(206,170,98,.75)';if(bw>4.6){c.fillRect(.4,-hh+2,bw-.8,.7);c.fillRect(.4,-3,bw-.8,.7);if(r()<.5)c.fillRect(bw*.25,-hh+4.6,bw*.5,2.6)}
      c.restore();bx+=bw+.3;
    }
    block(c,x+2,by+bh,w-4,2.2,'#57361f','wood',.6);
  }
  stain(c,x,0,w,62,'#080403',.5,seed,.4);vgrad(c,x,44,w,20,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.45)']]);
}
const PAINT={
  foyer(c,m=0){ /* m: 0 the hall, 1 stage 5's almost-right copy, 2 its reversed twin */
    const cold=m===2;
    shell(c,{wall:{k:'damask',col:cold?'#2f4a4c':m===1?'#4d4438':'#3f4a3c',motif:cold?'#58797a':m===1?'#6f6350':'#66725a',wood:cold?'#2f4544':'#5a3820',seed:cold?21:7,peel:m?7:4},
      floor:{k:'herring',col:cold?'#49625f':'#7a5233',seed:5,dirt:cold?'#04100f':'#120b07'}});
    rug(c,210,150,220,150,cold?{a:'#1f4a4b',b:'#123033',c:'#7fa9a0'}:{a:'#6a2226',b:'#34161d',c:'#b08d54'});
    if(m){
      litter(c,4,cold?61:60,{col:cold?'#6f8d88':'#a99a78'});cobweb(c,32,64,1,1);cobweb(c,608,64,-1,1,1.2);
      if(cold)for(let i=0;i<9;i++)drip(c,70+i*61,44+(i%3)*4,18,'#0b2a2c');
      return;
    }
    gothWindow(c,424,52);for(const x of[272,368])sconce(c,x,26);
    ring(c,320,118,58,16,'rgba(0,0,0,.2)',3);for(let i=0;i<8;i++){const a=i*TAU/8;circ(c,320+Math.cos(a)*58,118+Math.sin(a)*16,3,'rgba(0,0,0,.22)')}
    litter(c,3,11,{x:430,w:120,y:120,h:60});cobweb(c,608,64,-1,1,1.1);cobweb(c,32,352,1,-1,.8);
  },
  library(c){
    shell(c,{wall:{k:'damask',col:'#4c2a29',motif:'#744640',wood:'#4a2d1b',seed:12},floor:{k:'planks',col:'#654429',seed:4}});
    bookcase(c,46,204,11);bookcase(c,390,204,23);
    rug(c,130,150,380,150,{a:'#27364d',b:'#5e1f25',c:'#b3945f',seed:5});
    /* chimneypiece */
    block(c,262,8,116,56,'#8b8376','stone',1);block(c,256,4,128,7,'#9d9587','stone',.9);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(256,11,128,1.6);
    for(const x of[264,362]){panel(c,x,16,14,44);c.save();c.globalAlpha=.6;damask(c,x+7,36,.8,'#5c5549');c.restore()}
    const arch=()=>{c.beginPath();c.moveTo(286,64);c.lineTo(286,34);c.quadraticCurveTo(320,16,354,34);c.lineTo(354,64)};
    c.save();arch();c.clip();vgrad(c,286,18,68,46,[[0,'#050303'],[1,'#1c0d07']]);c.strokeStyle='rgba(150,80,40,.13)';c.lineWidth=.6;
    for(let y=22,j=0;y<64;y+=5,j++)for(let x=286-(j%2)*5;x<354;x+=10)c.strokeRect(x,y,10,5);
    c.restore();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.6;arch();c.stroke();
    vgrad(c,276,64,88,12,[[0,'rgba(12,8,6,.75)'],[1,'rgba(12,8,6,0)']]);
    const r=rng(8);for(const[x,y]of[[540,120],[556,130],[84,322],[98,330],[520,318],[462,334]]){
      c.save();c.translate(x,y);c.rotate(r()*3);c.fillStyle='rgba(0,0,0,.4)';c.fillRect(-7,-4,17,12);
      block(c,-8,-5,16,11,['#54242a','#2c4339','#3a3552','#5c4a22'][r()*4|0],'cloth',.8);c.fillStyle='#b39a63';c.fillRect(-6,-5,1.2,11);c.restore()}
    litter(c,5,24,{y:110,h:30});cobweb(c,32,64,1,1);cobweb(c,608,352,-1,-1);
  },
  dining(c){
    shell(c,{wall:{k:'damask',col:'#55432c',motif:'#80673f',wood:'#4c2e1c',seed:15,peel:5},floor:{k:'herring',col:'#694226',seed:9}});
    for(const[x,w]of[[178,40],[300,46],[420,40]]){
      rect(c,x-2,10,w+4,32,'rgba(0,0,0,.2)');block(c,x,12,w,28,'#6a4c26','wood',.8);rect(c,x+4,16,w-8,20,'#14100c');
      c.save();c.beginPath();c.rect(x+4,16,w-8,20);c.clip();grain(c,'cloth',x+4,16,w-8,20,.8);
      if(x===300){oval(c,323,33,12,8,'#2b1b18');oval(c,323,25,5,6,'#8d7a62');rect(c,316,21,14,7,'rgba(20,12,9,.92)')}
      else{vgrad(c,x+4,16,w-8,20,[[0,'#3c4038'],[.5,'#5d5a44'],[1,'#241f16']]);oval(c,x+w/2,36,16,7,'#1e2218');line(c,[[x+10,34],[x+12,22]],'#15170f',1.4)}
      c.restore();
    }
    for(const x of[248,384,492])sconce(c,x,24);
    rug(c,170,130,300,170,{a:'#54191f',b:'#2a1216',c:'#a27d46',seed:7,med:0});
    const r=rng(3);for(let i=0;i<8;i++){const x=180+r()*280,y=306+r()*22;oval(c,x+1,y+1,4,2,'rgba(0,0,0,.35)');poly(c,[[x-3,y],[x+1,y-3],[x+4,y+1]],'#b9b09a')}
    splat(c,500,250,12,'#3a0f12',5,.35);cobweb(c,608,64,-1,1);
  },
  cellar(c){
    shell(c,{wall:{k:'masonry',col:'#6a6860',seed:13,moss:'#131a10'},floor:{k:'flags',col:'#4b4945',seed:7,dirt:'#0a0c0a',dirtAmt:.7}});
    for(const x of[150,178,446,470]){
      const n=5+(x*7%3);for(let k=0;k<n;k++)ring(c,x,4+k*6.4,k%2?1.4:2.7,3.9,'#33353a',1.7);
      c.beginPath();c.arc(x,8+n*6.4,4.4,.2,TAU-.6);c.stroke();drip(c,x-1,12+n*6.4,20,'#3b1b0f')}
    /* wine racks sunk in the far wall */
    block(c,494,8,92,48,'#33241a','wood',.9);
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){const x=501+i*13,y=16+j*15;circ(c,x,y,5.4,'#080605');if((i*5+j*3)%4){circ(c,x,y,3.9,'#1f3326');circ(c,x-.6,y-.8,1.9,'#37553f');circ(c,x,y,1.4,'#6a2320')}}
    /* chalk working around the altar */
    c.save();c.translate(320,206);c.scale(1,.62);c.strokeStyle='rgba(222,216,196,.34)';c.lineWidth=1.5;for(const R of[150,139]){c.beginPath();c.arc(0,0,R,0,TAU);c.stroke()}
    c.lineWidth=1;c.beginPath();for(let i=0;i<=7;i++){const a=-Math.PI/2+i*3*TAU/7;c.lineTo(Math.cos(a)*138,Math.sin(a)*138)}c.stroke();
    for(let i=0;i<28;i++){c.save();c.rotate(i*TAU/28);c.translate(0,-144.5);c.beginPath();c.moveTo(-2,-3);c.lineTo((i*7%5)-2,3);if(i%3)c.lineTo(3,(i%4)-2);c.stroke();c.restore()}c.restore();
    splat(c,320,146,42,'#3c0d0f',4,.75);for(let i=0;i<5;i++)drip(c,296+i*12,122,18+(i*7%12),'#4a1012',2);
    bones(c,96,318);for(const[x,y]of[[470,306],[478,312],[150,130],[560,200]])line(c,[[x,y],[x+9,y+3]],'#8f8567',2);
    oval(c,440,326,15,7,'#0a0a0c');for(let i=-11;i<12;i+=5)line(c,[[440+i,320],[440+i,332]],'#494b4e',1.3);
    cobweb(c,32,64,1,1,1.5);cobweb(c,608,64,-1,1,1.6);cobweb(c,608,352,-1,-1,1.2);
  },
  corr(c,n=0){
    shell(c,{wall:{k:'damask',col:'#453b46',motif:'#655869',wood:'#3c2a22',seed:31+n,peel:9},floor:{k:'planks',col:'#54402f',seed:8+n,bh:12},ao:1.15});
    rug(c,60,178,520,62,{a:'#3b1b22',b:'#1e1117',c:'#84694a',seed:11,med:0});
    /* ribs of shadow: the corridor is longer than it should be */
    for(let x=56;x<600;x+=90)hgrad(c,x,64,44,288,[[0,'rgba(4,2,6,0)'],[.5,'rgba(4,2,6,.42)'],[1,'rgba(4,2,6,0)']]);
    for(let i=0;i<9;i++){const x=60+i*66;line(c,[[x,58],[x+3,46],[x-1,38]],'rgba(6,3,6,.55)',.8)}
    litter(c,3,41+n,{x:420,w:140});cobweb(c,n%2?608:32,64,n%2?-1:1,1,1.3);
  },
  archive(c){
    shell(c,{wall:{k:'damask',col:'#5b2427',motif:'#83403e',wood:'#482a1c',seed:33,peel:3},floor:{k:'herring',col:'#70472a',seed:13}});
    rug(c,160,150,320,150,{a:'#38201f',b:'#5d2a28',c:'#a98a55',seed:4});
    rect(c,92,1.6,424,1.6,'#8a6a34');litter(c,3,17,{x:210,w:90,y:200,h:60});cobweb(c,32,352,1,-1);
  },
  whisper(c){
    shell(c,{wall:{k:'stripe',col:'#6f6679',col2:'#7d7486',motif:'#b9a77c',wood:'#8d8479',seed:35,peel:8},floor:{k:'planks',col:'#7d6858',seed:14}});
    /* spirals chalked by someone small */
    c.strokeStyle='rgba(235,230,220,.3)';c.lineWidth=.9;
    for(const[x,y,s]of[[220,40,9],[352,32,12],[420,44,7],[510,36,10]]){c.beginPath();for(let a=0;a<15;a+=.3)c.lineTo(x+Math.cos(a)*a/15*s,y+Math.sin(a)*a/15*s*.9);c.stroke()}
    c.save();c.translate(312,214);c.scale(1,.6);for(let i=0;i<9;i++){c.strokeStyle='rgba(235,230,220,'+(.26-i*.024)+')';c.lineWidth=1.2;c.beginPath();c.arc(0,0,50+i*17,i*.7,i*.7+5.2);c.stroke()}c.restore();
    cobweb(c,32,64,1,1,1.3);
  },
  nursery(c){
    shell(c,{wall:{k:'stripe',col:'#8b6f73',col2:'#977c7c',motif:'#e0cf9d',wood:'#a3957f',seed:37,peel:3},floor:{k:'planks',col:'#8d6c50',seed:21}});
    rug(c,210,140,220,150,{a:'#5f5672',b:'#8a5a66',c:'#cdb78a',seed:8});
    for(let i=0;i<7;i++){const x=180+i*46;line(c,[[x,0],[x+23,5],[x+46,0]],'#7d6c55',.6);poly(c,[[x+16,3.6],[x+30,3.6],[x+23,13]],['#a35a52','#5f7f86','#c0a256'][i%3])}
    circ(c,186,118,6.4,'#a5524a');circ(c,184,116,2.2,'rgba(255,240,220,.5)');
  },
  attic(c){
    shell(c,{wall:{k:'boards',col:'#63492f',seed:41},floor:{k:'planks',col:'#6f5133',seed:27,bh:18,dirt:'#1a1109'}});
    gothWindow(c,176,44,{frame:'#4a3420',hi:'#1f3550',mid:'#6d8ca8'});
    for(const x of[90,240,400,550]){c.save();c.transform(1,0,-.16,1,20,0);rect(c,x,64,17,288,'rgba(6,3,2,.34)');c.restore()}
    for(const[x,y,w,h]of[[64,296,44,30],[120,310,30,20],[540,296,40,32]]){rect(c,x,y,w,h,'rgba(205,198,180,.1)');grain(c,'cloth',x,y,w,h,.9)}
    litter(c,6,63,{y:110,col:'#9a8a66'});cobweb(c,32,64,1,1,2);cobweb(c,608,64,-1,1,2);cobweb(c,32,352,1,-1,1.5);cobweb(c,608,352,-1,-1,1.4);
  },
  seance(c){
    shell(c,{wall:{k:'drape',col:'#40233f',seed:43},floor:{k:'planks',col:'#4b3437',seed:29}});
    c.save();c.translate(320,218);c.scale(1,.62);for(const[R,w]of[[168,1.6],[158,.8],[126,.8]]){c.strokeStyle='rgba(226,214,190,.28)';c.lineWidth=w;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke()}
    c.font='13px '+F_OLD;c.fillStyle='rgba(226,214,190,.36)';c.textAlign='center';for(let i=0;i<26;i++){c.save();c.rotate(i*TAU/26);c.fillText('ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i],0,-136);c.restore()}c.restore();
    const r=rng(12);for(let i=0;i<16;i++){const a=r()*TAU,d=150+r()*40,x=320+Math.cos(a)*d,y=218+Math.sin(a)*d*.6;oval(c,x,y,4+r()*4,2+r()*2,'#bfae8a');candle(c,x,y-5-r()*3,6,'#c7b893',1.8)}
    cobweb(c,32,352,1,-1,1.4);
  },
  playroom(c){
    shell(c,{wall:{k:'stripe',col:'#58606f',col2:'#646c7a',motif:'#d8c48a',wood:'#7d7363',seed:45,peel:6},floor:{k:'planks',col:'#86674d',seed:31}});
    rug(c,230,170,180,110,{a:'#75504f',b:'#3f5560',c:'#cbb27c',seed:9});
    /* toy railway that goes nowhere */
    c.save();c.translate(320,225);c.scale(1,.66);for(let i=0;i<54;i++){c.save();c.rotate(i*TAU/60);rect(c,124,-2,16,4,'#4a3422');c.restore()}
    c.strokeStyle='#7a7468';c.lineWidth=1.4;for(const R of[128,136]){c.beginPath();c.arc(0,0,R,0,TAU*.9);c.stroke()}c.restore();
    for(const x of[60,130,560])for(let i=0;i<3;i++)line(c,[[x+i*9,30],[x+i*9+4,42],[x+i*9-2,50]],'rgba(60,20,20,.5)',.9);
  },
  study(c){
    shell(c,{wall:{k:'damask',col:'#2b3347',motif:'#4a546c',wood:'#3b2a2a',seed:47,peel:4},floor:{k:'planks',col:'#4f3d3a',seed:33}});
    /* the observer's board: photographs joined with thread */
    block(c,330,6,220,44,'#6b5032','cloth',.9);c.strokeStyle='#2d1e12';c.lineWidth=2;c.strokeRect(331,7,218,42);
    const r=rng(21),pts=[];for(let i=0;i<9;i++){const x=346+i*22+r()*4,y=15+(i*13%19);pts.push([x+6,y+3]);c.save();c.translate(x+6,y+8);c.rotate((r()-.5)*.3);rect(c,-6.5,-8,13,16,'#bdb497');rect(c,-5,-6.5,10,10,'#1a1c20');oval(c,0,0,2.4,3,'#8b8474');oval(c,0,4,4,2.4,'#37333c');c.restore()}
    line(c,[3,0,1,5,2,8,6,4,7].map(i=>pts[i]),'#8f2a2a',.7);pts.forEach(p=>circ(c,p[0],p[1],1.2,'#b23a32'));
    rug(c,120,170,220,130,{a:'#23304a',b:'#3c2038',c:'#8f8460',seed:12});bookcase(c,64,120,51);litter(c,7,67,{x:340,w:220,y:110,h:190});
  }
};
