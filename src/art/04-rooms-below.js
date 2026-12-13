/* ================= ART: UNDER THE MANOR =================
   Laboratory, Heart, Cycle 02, and the maze. */
/* a clock dial the size of a room, cut into the floor */
function clockInlay(c,x,y,R){
  c.save();c.translate(x,y);c.scale(1,.66);for(const[k,w,a]of[[1,3,.55],[.94,1,.5],[.7,1.6,.45],[.3,2,.5]]){c.strokeStyle='rgba(176,140,78,'+a+')';c.lineWidth=w;c.beginPath();c.arc(0,0,R*k,0,TAU);c.stroke()}
  c.fillStyle='rgba(186,150,86,.6)';c.font='bold '+R*.13+'px '+F_OLD;c.textAlign='center';
  ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>{c.save();c.rotate(i*TAU/12);c.fillText(n,0,-R*.77);c.restore()});
  for(let i=0;i<60;i++){c.save();c.rotate(i*TAU/60);c.fillRect(-.6,-R*.985,i%5?1:2.6,R*.035);c.restore()}
  c.fillStyle='rgba(6,10,10,.7)';for(const[a,l,w]of[[3.67,.5,6],[.3,.66,3.6]]){c.save();c.rotate(a);poly(c,[[-w,0],[0,-R*l],[w,0]],'rgba(6,10,10,.7)');c.restore()}c.restore();
}
function machineHall(c,col){
  shell(c,{wall:{k:'steel',col,seed:53},floor:{k:'plate',col:shade(col,.04),seed:36,dirt:'#0b0806'},under:x=>clockInlay(x,320,212,132)});
  pipe(c,30,6,580,3.4,'#4c5a5a');pipe(c,30,14,580,2.2,'#6f5a3a');
  for(const[x,s]of[[110,-1],[180,-1],[460,1],[530,1]]){vpipe(c,x,0,64,6,'#4c5a5a');cable(c,[[x,62],[x-s*8,92],[320+s*100,112],[320+s*76,104]],'#12191b',5)}
  for(let i=0;i<9;i++)cable(c,[[250+i*17,128],[240+i*20,158+(i%3)*8],[170+i*37,176+(i%2)*12],[120+i*50,200+(i*23%60)]],'#14191b',2.6);
}
function fileDrawers(c,side,p){onWall(c,side,p,x=>{block(x,0,8,56,56,'#4c5046','metal',.9);for(let j=0;j<4;j++){panel(x,4,11+j*13,48,11);rect(x,20,14+j*13,16,4,'#c2b58e');rect(x,24,19.6+j*13,8,1.4,'#a98440')}})}
function stainedGlass(c,x,w){
  const arch=()=>{c.beginPath();c.moveTo(x,60);c.lineTo(x,26);c.quadraticCurveTo(x+w/2,-14,x+w,26);c.lineTo(x+w,60)};
  c.save();arch();c.closePath();c.fillStyle='#17131c';c.fill();c.clip();
  const r=rng(x);for(let j=0;j<9;j++)for(let i=0;i<7;i++){const px=x+i*8.4,py=2+j*7;poly(c,[[px+.6,py+3.5],[px+4.2,py+.4],[px+7.9,py+3.5],[px+4.2,py+6.7]],['#3b4f7a','#6a2a3c','#8d7433','#33594d','#584a7a'][(i*3+j*5+(r()*2|0))%5])}
  circ(c,x+w/2,24,12,'#17131c');circ(c,x+w/2,24,10.4,'#a98c42');oval(c,x+w/2,24,7.4,4.2,'#d9d2bd');circ(c,x+w/2,24,3,'#233247');c.restore();
  c.strokeStyle='#8a8494';c.lineWidth=2.4;arch();c.stroke();
}
Object.assign(PAINT,{
  lab(c){
    shell(c,{wall:{k:'tiles',col:'#8fa39a',plaster:'#7c7a67',band:'#2f4a44',seed:19},floor:{k:'checker',col:'#7f8d88',col2:'#4a5856',seed:9,dirt:'#14100a',dirtAmt:.9}});
    pipe(c,40,5,220,2.6);pipe(c,30,11,580,1.8,'#7a5a34');vpipe(c,400,0,60,2.4);vpipe(c,548,0,60,3);
    oval(c,470,250,12,7,'#0a0d0d');ring(c,470,250,12,7,'#6a7470',1.4);for(let i=-8;i<9;i+=4)line(c,[[470+i,245],[470+i,255]],'#59625f',1);
    splat(c,440,270,22,'#2f3a1c',7,.5);splat(c,220,290,14,'#4a1414',9,.45);cable(c,[[318,64],[330,110],[290,130],[300,170]]);litter(c,4,45,{x:90,w:120,y:250,h:60,col:'#b0aa94'});
  },
  records(c){
    shell(c,{wall:{k:'tiles',col:'#8a8668',plaster:'#857c5c',band:'#4a3d22',seed:23},floor:{k:'planks',col:'#6b6450',seed:17,bh:24,dirt:'#16120a'}});
    for(const p of[78,142,206,270])fileDrawers(c,'R',p);fileDrawers(c,'L',270);
    litter(c,22,47,{y:96,col:'#b5ab8b'});
    for(const[x,y]of[[430,250],[444,262],[418,268]]){c.save();c.translate(x,y);c.rotate(x*.7);rect(c,-12,-8,24,17,'rgba(0,0,0,.4)');rect(c,-12,-9,24,16,'#94805a');rect(c,-12,-11,9,3,'#94805a');grain(c,'paper',-12,-11,24,18,.9);c.restore()}
    splat(c,290,170,20,'#2a1a0c',11,.4);
  },
  observe(c){
    shell(c,{wall:{k:'tiles',col:'#5f7780',plaster:'#4f5c62',band:'#1c2d34',seed:27},floor:{k:'concrete',col:'#5d666a',seed:19,dirt:'#0c1012'}});
    c.save();c.translate(320,64);c.scale(1,.7);c.strokeStyle='rgba(206,178,74,.5)';c.lineWidth=5;c.setLineDash([16,9]);c.beginPath();c.arc(0,0,170,.12,Math.PI-.12);c.stroke();c.restore();
    cable(c,[[170,44],[176,70],[230,84],[250,64]]);litter(c,5,53,{x:430,w:120,y:200,h:120,col:'#a6aaa2'});
  },
  tanks(c){
    shell(c,{wall:{k:'brick',col:'#5b4a41',seed:29},floor:{k:'plate',col:'#55595a',seed:23,dirt:'#150d06'}});
    pipe(c,34,5,572,3.4,'#6f5a3a');pipe(c,34,60,572,2.6,'#5d5a52');
    for(const[x,y,a]of[[200,236,26],[392,250,34],[480,130,18]]){c.save();c.globalAlpha=.6;oval(c,x,y,a,a*.4,'#141c1e');c.globalAlpha=.28;oval(c,x-a*.2,y-a*.08,a*.5,a*.12,'#a9c4c8');c.restore()}
  },
  contain(c){
    shell(c,{wall:{k:'padded',col:'#8c8368',seed:31},floor:{k:'concrete',col:'#5f5b55',seed:25}});
    for(let i=0;i<12;i++){const x=330+i*4.2;c.strokeStyle='rgba(20,12,8,.5)';c.lineWidth=.8;c.beginPath();c.moveTo(x,38);c.bezierCurveTo(x+2,46,x-3,50,x+1,57);c.stroke()}
    for(const[x,y]of[[400,160],[470,270]]){ring(c,x,y,7,4,'#3c3f42',2.4);cable(c,[[x,y+4],[x+10,y+18],[x+30,y+12],[x+44,y+22]],'#4a4d50',2)}
    splat(c,300,290,24,'#2c0d0c',13,.4);litter(c,3,59,{x:370,w:80,y:220,h:60});
  },
  core(c){
    shell(c,{wall:{k:'masonry',col:'#4d5a58',seed:51,moss:'#06100f'},floor:{k:'flags',col:'#4c5957',seed:35,dirt:'#040a0a'},under:x=>clockInlay(x,320,214,150)});
    for(const x of[60,150,250,390,490,580]){hgrad(c,x-7,0,14,64,[[0,'#1b1512'],[.35,'#5a4436'],[1,'#150f0d']]);grain(c,'wood',x-7,0,14,64,1,0,0,1)}
    for(let i=0;i<10;i++){const x=40+i*62;cable(c,[[x,0],[x+14,20],[x-6,42],[x+8,66],[x+30+(i%3)*14,92+(i%4)*9]],'#2b1d1a',3.4-(i%3)*.6)}
  },
  machine(c){machineHall(c,'#4c5a5c')},
  heart2(c){machineHall(c,'#4a5560');for(const[x,y]of[[520,220],[90,290]])splat(c,x,y,20,'#0a1416',x,.6)},
  base(c){machineHall(c,'#454d52');litter(c,5,69,{x:60,w:150,y:260,h:60})},
  ctrl2(c){
    shell(c,{wall:{k:'steel',col:'#48565a',seed:55},floor:{k:'plate',col:'#4b5557',seed:37}});
    pipe(c,30,3,580,2,'#4e4a42');for(let k=0;k<4;k++)cable(c,[[140+k*110,62],[150+k*104,96],[320+(k-1.5)*16,118],[322+(k-1.5)*7,150]],'#15191b',2.6);
  },
  cells(c){
    shell(c,{wall:{k:'masonry',col:'#5f6766',seed:57,moss:'#0a1210'},floor:{k:'concrete',col:'#545c5c',seed:39,dirt:'#080c0c'}});
    c.save();c.globalAlpha=.4;rect(c,32,196,576,4,'#b0a24a');rect(c,32,216,576,4,'#b0a24a');c.restore();grain(c,'stone',32,190,576,36,.9);
    ring(c,320,270,14,7,'#23292a',3);splat(c,320,270,26,'#150606',17,.5);
  },
  radio(c){
    shell(c,{wall:{k:'padded',col:'#5f6a62',seed:59},floor:{k:'planks',col:'#5a5648',seed:41,bh:22}});
    rug(c,220,130,200,130,{a:'#3b4640',b:'#59412a',c:'#95875a',seed:14,med:0});
    cable(c,[[320,64],[300,100],[330,130],[320,170]]);cable(c,[[150,50],[180,78],[250,90],[290,170]]);
  },
  thresh(c){
    shell(c,{wall:{k:'steel',col:'#3f5052',seed:61},floor:{k:'flags',col:'#4a5656',seed:43,dirt:'#050b0b'},under:x=>clockInlay(x,320,240,96)});
    for(const x of[232,408])vpipe(c,x,0,64,7,'#4c5a5a');for(let k=0;k<3;k++)cable(c,[[160+k*160,160],[180+k*140,200],[320,190],[320,64]],'#12191a',3.4);
  },
  mstairs(c){
    shell(c,{wall:{k:'masonry',col:'#4b4a50',seed:63},floor:{k:'flags',col:'#46464b',seed:45}});
    for(let i=0;i<10;i++){const x=150+i*17,y=84+i*18,w=340-i*34,h=230-i*18,v=1-i/10.5;rect(c,x,y,w,h,shade('#6a6870',-.15-i*.075));grain(c,'stone',x,y,w,h,.9*v+.1);rect(c,x,y,w,1.2,'rgba(255,245,230,'+.2*v+')');rect(c,x,y+15,w,3,'rgba(0,0,0,.6)');
      hgrad(c,x,y,14,h,[[0,'rgba(0,0,0,.7)'],[1,'rgba(0,0,0,0)']]);hgrad(c,x+w-14,y,14,h,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.7)']])}
    rglow(c,320,290,56,'70,180,180',.4);
    for(const x of[150,490]){line(c,[[x,78],[x,314]],'#17171b',7);line(c,[[x-1,78],[x-1,314]],'#77757d',2.2);for(let y=84;y<314;y+=23){line(c,[[x,y],[x,y+8]],'#24242a',4);circ(c,x,y,2.8,'#5a5860')}}
  }
});
/* ---------- the maze: ten rooms, ten trades ---------- */
const MZART={
  m0:{wall:{k:'masonry',col:'#5c5a57',seed:71},floor:{k:'flags',col:'#5c5b59',seed:47},x(c){
    c.strokeStyle='rgba(14,12,12,.6)';c.lineWidth=2.6;c.save();c.translate(320,214);c.scale(1,.66);
    for(let i=1;i<8;i++){c.beginPath();c.arc(0,0,i*17,i*1.3,i*1.3+5.5);c.stroke();const a=i*1.3+5.5;c.beginPath();c.moveTo(Math.cos(a)*i*17,Math.sin(a)*i*17);c.lineTo(Math.cos(a)*(i+1)*17,Math.sin(a)*(i+1)*17);c.stroke()}c.restore()}},
  m1:{wall:{k:'steel',col:'#4c5152',seed:73},floor:{k:'checker',col:'#4c5152',col2:'#3c4042',seed:49,size:24},x(c){
    for(const y of[128,228]){c.save();c.globalAlpha=.7;rect(c,34,y-3,572,3,'#8a6a1c');rect(c,34,y+30,572,3,'#8a6a1c');c.restore();rect(c,34,y,572,30,'rgba(0,0,0,.35)');for(let x=40;x<600;x+=22)rect(c,x,y+12,12,6,'#7d5a2c')}}},
  m2:{wall:{k:'brick',col:'#6e4233',seed:75},floor:{k:'flags',col:'#5b4638',seed:51,dirt:'#0b0604'},x(c){
    pipe(c,30,5,240,4,'#74512c');pipe(c,370,5,240,4,'#74512c');stain(c,32,64,576,288,'#060302',.8,33,.8);
    const r=rng(3);for(let i=0;i<40;i++)oval(c,50+r()*110,270+r()*70,1+r()*4,1+r()*2.6,'#0d0b0b')}},
  m3:{wall:{k:'masonry',col:'#5d6366',seed:77},floor:{k:'concrete',col:'#5b6266',seed:53},x(c){
    c.save();c.globalAlpha=.34;c.strokeStyle='#c8c2a4';c.lineWidth=5;c.setLineDash([22,15]);c.beginPath();c.moveTo(40,210);c.lineTo(600,210);c.stroke();c.restore();splat(c,430,290,18,'#2a0c0c',23,.4)}},
  m4:{wall:{k:'masonry',col:'#6a6474',seed:79},floor:{k:'checker',col:'#77727c',col2:'#46414e',seed:55,size:28.8},x(c){rug(c,290,66,60,285,{a:'#46203a',b:'#241225',c:'#957c4c',seed:15,med:0})}},
  m5:{wall:{k:'tiles',col:'#8a6b63',plaster:'#5d3a35',band:'#2a1212',seed:81},floor:{k:'checker',col:'#6f4f4b',col2:'#4b3231',seed:57},x(c){for(const[x,y]of[[180,230],[370,250],[540,230]])splat(c,x,y,16,'#1b0c0c',x,.5)}},
  m6:{wall:{k:'brick',col:'#5f5c4c',seed:83},floor:{k:'flags',col:'#59604d',seed:59,dirt:'#0a1207'},x(c){
    const r=rng(5);for(let i=0;i<26;i++){let x=36+r()*568,y=r()<.6?0:60;c.strokeStyle='#24351c';c.lineWidth=1.4;c.beginPath();c.moveTo(x,y);for(let k=0;k<7;k++){x+=(r()-.5)*15;y+=5+r()*7;c.lineTo(x,y)}c.stroke();for(let k=0;k<5;k++)oval(c,x+(r()-.5)*20,y-r()*34,3.4,1.9,r()<.5?'#3c5a2b':'#2c4521',r()*3)}
    for(let i=0;i<46;i++)oval(c,40+r()*560,74+r()*270,2+r()*5,1+r()*2.6,['#34492a','#4a4c27','#26351d'][r()*3|0],r()*3)}},
  m7:{wall:{k:'masonry',col:'#77767c',seed:85},floor:{k:'checker',col:'#8a888c',col2:'#5c5a61',seed:61,size:36},x(c){
    for(let x=58;x<600;x+=78){if(x>270&&x<350)continue;c.fillStyle='#16151a';c.beginPath();c.moveTo(x,60);c.lineTo(x,24);c.quadraticCurveTo(x+18,2,x+36,24);c.lineTo(x+36,60);c.closePath();c.fill();c.strokeStyle='#97959c';c.lineWidth=2;c.stroke();drip(c,x+16,40,22,'#4a5a66',3)}}},
  m8:{wall:{k:'steel',col:'#6b6149',seed:87,rust:'#251404'},floor:{k:'checker',col:'#6a5f49',col2:'#4c4434',seed:63,size:32},x(){}},
  m9:{wall:{k:'brick',col:'#4f5149',seed:89},floor:{k:'plate',col:'#545a55',seed:65},x(c){
    for(const x of[70,210,430,560]){rect(c,x,0,3,64,'#16181a');rect(c,x+10,0,3,64,'#16181a');for(let y=3;y<64;y+=9)rect(c,x,y,13,1.6,'#3b3f3e')}}},
  m10:{wall:{k:'damask',col:'#3d3a4b',motif:'#585470',wood:'#33272a',seed:91,peel:9},floor:{k:'planks',col:'#4a3d3c',seed:67},x(c){
    rug(c,60,160,520,92,{a:'#2c2235',b:'#191522',c:'#70603f',seed:17,med:0});
    /* a second pair of feet */
    const r=rng(6);for(let i=0;i<15;i++){const x=86+i*33,y=206+(i%2?9:-9)+r()*3;oval(c,x,y,6,2.7,'rgba(6,3,6,.5)',.05);oval(c,x-7,y,2.6,2.1,'rgba(6,3,6,.5)')}}}
};
for(const id in MZART)PAINT[id]=c=>{shell(c,MZART[id]);MZART[id].x(c)};

/* ---------- room backgrounds are painted on first visit and only a few are kept ---------- */
const BGC=new Map();
function roomBG(id){
  let b=BGC.get(id);
  if(b){BGC.delete(id);BGC.set(id,b);return b}
  b=mkCv(W*2,H*2);const c=b.getContext('2d');c.scale(2,2);
  paintId=id;DOORS[id]=[];ROOMS[id].paint(c);roomDoors(id);DOORS[id].forEach(d=>onWall(c,d.side,d.pos,x=>doorElev(x,d.w,d.st)));paintId=null;
  while(BGC.size>=5)BGC.delete(BGC.keys().next().value);
  BGC.set(id,b);return b;
}
