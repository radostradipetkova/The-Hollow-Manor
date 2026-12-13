/* ================= ART: WHAT CHANGES IN EACH PAINTED ROOM =================
   PSTATE: when a painted change shows. PMORE: what the game adds (moving pieces, lettering, liquids):
   back(c,k) on the painting, figs() standing things, over(c) last of all. k is 0 by night, 1 under the lantern. */
PMORE.foyer={ /* three portraits whose eyes follow her, dead roses, a chair that rocks by itself */
  back(c,k){const g=player.x<110?0:player.x>190?2:1;if(g!==1)c.drawImage(PIMG.foyer['eyes-'+(k?'lit':'night')],0,g?96:0,400,96,48,2,200,48)},
  figs:()=>[[332,542,(c,k)=>c.drawImage(PIMG.foyer['props-'+(k?'lit':'night')],0,0,120,208,512,232,60,104)],[334,78,(c,k)=>{
    const s=PIMG.foyer['props-'+(k?'lit':'night')],d=T.dread||0,a=Math.sin(time*(1.4+d*.5))*(OPT.calm?.6:1),q=(a+1)*2.5,i=Math.min(4,q|0),f=q-i;
    for(const[n,al]of[[i,1],[i+1,f]]){c.globalAlpha=al;c.drawImage(s,120+n*168,0,168,168,36,250,84,84)}c.globalAlpha=1}]]
};
{const bk=i=>(S.bk||[]).includes(i)||S.books;
PSTATE.library={b0:()=>bk(0),b1:()=>bk(1),b2:()=>bk(2),b3:()=>bk(3),out:()=>S.books&&!S.page,gap:()=>S.page}}
PMORE.dining={back(c,k){ /* the clock hands */
  const a=(S.clockHour%12)*Math.PI/6,x=560,y=30.5;c.save();c.lineCap='round';for(const[t,l,w]of[[a,5.2,1.1],[0,7.8,.7]])line(c,[[x,y],[x+Math.sin(t)*l,y-Math.cos(t)*l*.707]],k?'#17100b':'#050403',w);circ(c,x,y,.8,'#17100b');c.restore()}};
PSTATE.cellar={safe:()=>S.safe,altar:()=>S.altar,c0:()=>lit[0],c1:()=>lit[1],c2:()=>lit[2],c3:()=>lit[3]};
/* ----- stage 2 ----- */
PSTATE.corr={cand:()=>T.cor===1&&!T.candle,n1:()=>T.cor===1,n3:()=>T.cor===3,sib:()=>T.cor===2,scr:()=>T.cor===4};
PMORE.corr={
  back(c,k){
    ROOMS.corr.objs.filter(o=>o.door&&visO(o)).forEach((o,i)=>{const x=o.x+28;piece(c,k,'door',x-160,0);
      if(T.cor===3)letters(c,k,'ABC'[i],x,23,13,'#b9975a',F_OLD);
      if(T.cor===4&&i===T.good){const g=.14+.6*Math.min(1,(T.t4||0)/50);c.save();c.globalCompositeOperation='lighter';rect(c,x-19,62,38,1.4,'rgba(255,206,132,'+g+')');c.beginPath();c.rect(x-60,63,120,50);c.clip();c.translate(x,63);c.scale(1,.55);rglow(c,0,0,44,'255,186,104',g*.42);c.restore()}});
    if(T.cor===2)SIB.forEach((q,i)=>letters(c,k,q[1],128+i*128,379,7.5,'#c9a860',F_OLD,.35));
  },
  over(c){const a=T.wa||0,ch=T.chg||0;if(a<=.01)return;
    txt(c,'Where the third brother stood,',320,28,11.5,'rgba(232,214,172,'+a*(1-ch)+')');txt(c,'the passage remains.',320,42,11.5,'rgba(232,214,172,'+a*(1-ch)+')');txt(c,'He knows you saw it.',320,37,14,'rgba(190,62,48,'+a*ch+')')}
};
PSTATE.archive={open:()=>T.door,you:()=>T.face};
PMORE.archive={back(c,k){for(let i=0;i<5;i++){const up=T.sel===i;
  if(up&&k){rect(c,98+i*88,0,60,61,'rgba(226,186,110,.5)')}piece(c,k,'f'+FAM[pp()[i]].s,i*88,up?-2:0);letters(c,k,i+1,128+i*88,70,8.5,'#b9975a',F_OLD,.35)}}};
/* ----- stage 3 ----- */
const brkOn=i=>()=>!!(T.power||(T.bs||[]).includes(i+1));
PSTATE.lab={k0:brkOn(0),k1:brkOn(1),k2:brkOn(2),k3:brkOn(3)};
PMORE.lab={back(c,k){
  for(let i=0;i<4;i++){letters(c,k,i+1,246+i*44,57,8.5,'#c3b48a',F_OLD,.35);if(brkOn(i)())rglow(c,257+i*44,22,9,'127,227,160',.5)}
  ROOMS.lab.objs.forEach(o=>{const t=labelOf(o),i=/^Pick up bottle/.test(t)?'ABC'.indexOf(t.slice(-1)):-1;if(i>=0&&visO(o)){piece(c,k,'b'+'ABC'[i],o.x-BPOS0[i][0],o.y-BPOS0[i][1]);letters(c,k,'ABC'[i],o.x+8,o.y+26,9,'#1d130a',F_OLD,.6)}});
  if(T.ink&&redMode){c.save();c.shadowColor='#ff7a5a';c.shadowBlur=8;txt(c,'3  1  4  2',470,37,21,'#ffb09a');c.restore()}else if(T.ink)letters(c,k,'· · · ·',470,36,18,'rgba(130,170,230,.5)');
  const m=T.mix||[];if(m.length||T.ink){ /* what is in the beaker */
    const cs=T.ink?[[58,92,142]]:m.map(q=>hexRgb(BOT[q].c)),q=j=>Math.round(cs.reduce((a,v)=>a+v[j],0)/cs.length*(k?.75:.3)),h=T.ink?10:4+m.length*4,x=337,y=177.5,col=q(0)+','+q(1)+','+q(2);
    c.fillStyle='rgba('+col+',.85)';c.beginPath();c.ellipse(x,y,5.6,3.6,0,0,Math.PI);c.ellipse(x,y-h*.7,5.6,3.6,0,Math.PI,TAU);c.fill();oval(c,x,y-h*.7,5.6,3.4,'rgba('+col+',1)');oval(c,x-1.5,y-h*.7-1,2.6,1,'rgba(255,255,255,.16)');
    if(T.ink)rglow(c,x,y-4,22,'110,165,240',.16+.04*Math.sin(time*3))}
}};
PMORE.records={back(c,k){for(let i=0;i<4;i++)letters(c,k,i+1,138+i*100,61.5,8,'#231a10',F_OLD,.7)}};
PSTATE.records={tape:()=>ROOMS.records.objs.some(o=>o.label==='Pick up the dropped tape label'&&visO(o))};
PSTATE.observe={empty:()=>T.flick};
PMORE.observe={back(c,k){ /* and the watcher, faintly, in the glass */
  c.save();c.globalAlpha=k?.12:.07;c.beginPath();c.rect(205,10,230,45);c.clip();heroine(c,'heroine-cold',clamp(player.x,218,422),74,'down',0,false);c.restore()}};
PSTATE.tanks={vent:()=>!!T.valves};
PMORE.tanks={back(c,k){
  for(let i=0;i<4;i++){const v=clamp(lv()[i],0,10),ok=lv()[i]===5,x=140+i*100,y=63.7-v*3.7+Math.sin(time*2+i)*.35,g=c.createLinearGradient(x-8.6,0,x+8.6,0),q=ok?[84,150,104]:[70,122,138],s=k?.62:.3,p=f=>'rgba('+q.map(n=>Math.round(n*f*s)).join(',')+',.93)';
    g.addColorStop(0,p(.3));g.addColorStop(.3,p(1));g.addColorStop(.42,p(1.25));g.addColorStop(1,p(.22));c.fillStyle=g;c.beginPath();c.moveTo(x-8.6,y);c.lineTo(x-8.6,62);c.ellipse(x,62,8.6,4.5,0,Math.PI,0,true);c.lineTo(x+8.6,y);c.closePath();c.fill();oval(c,x,y,8.6,3.2,p(1.35));
    rect(c,x-19,68,38,12,k?'#8d8468':'#45402f');letters(c,k,'ABCD'[i]+': '+lv()[i],x,77.5,10.5,ok?'#1d4a2a':'#1c130b',F_TEXT,.9);letters(c,k,i+1,142+i*100,182,8,'#1c130b',F_OLD,.7)}
  letters(c,k,'PRESSURE',552,23,8,'#5a1812',F_TYPE,.8);letters(c,k,'SAFE: 5',552,42,15,'#0c0805',F_TEXT,1);letters(c,k,'VENT',320,274,5.5,'#1c130b',F_TYPE,.7);
}};
/* ----- shared: things found on floors, mirrors, stone lettering ----- */
const lies=(id,re)=>{const o=ROOMS[id].objs.filter(q=>re.test(typeof q.label==='string'?q.label:''));return i=>()=>!!(o[i||0]&&visO(o[i||0])&&!fragGone(o[i||0]))};
PSTATE.records.tape=lies('records',/dropped tape label/)();
/* a mirror shows the room behind her, and it is a moment late */
function reflect(c,k,ix,iy,iw,ih,who,stand){
  const turn=T.refl>0&&!stand,cx=ix+iw/2,near=clamp(1-(player.y-iy-ih)/190,.35,1),s=(stand?.9:.62)+near*.3;
  c.save();c.beginPath();c.rect(ix,iy,iw,ih);c.clip();vgrad(c,ix,iy,iw,ih,k?[[0,'rgba(40,52,52,.5)'],[1,'rgba(10,13,13,.1)']]:[[0,'rgba(26,38,44,.4)'],[1,'rgba(5,8,10,.1)']]);
  const d=player.dir,x=turn?cx:clamp(cx+(player.x-cx)*(stand?.16:.34),ix+6,ix+iw-6);
  c.translate(x,iy+ih+(stand?14:10));c.scale(s,s);c.globalAlpha=k?.85:.5;heroine(c,who,0,0,turn?'up':d==='up'?'down':d==='down'?'up':d,player.step,player.moving&&!turn);
  if(turn){c.globalAlpha=Math.min(1,T.refl);for(const e of[-1.8,1.8])circ(c,e,-47,.8,'#ffe7c2')}c.restore();
  c.save();c.beginPath();c.rect(ix,iy,iw,ih);c.clip();c.globalCompositeOperation='lighter';const g=k?.05:.025;for(const[a,b]of[[.2,9],[.36,3],[.74,14]])poly(c,[[ix+iw*a,iy],[ix+iw*a+b,iy],[ix+iw*a+b-12,iy+ih],[ix+iw*a-12,iy+ih]],'rgba(170,205,210,'+g+')');
  c.globalCompositeOperation='source-over';line(c,[[ix+iw*.72,iy],[ix+iw*.66,iy+ih*.3],[ix+iw*.78,iy+ih*.52],[ix+iw*.7,iy+ih]],'rgba(200,220,222,'+(k?.28:.1)+')',.6);line(c,[[ix+iw*.66,iy+ih*.3],[ix+iw*.48,iy+ih*.4]],'rgba(200,220,222,'+(k?.2:.08)+')',.5);c.restore();
}
/* ----- stage 4 ----- */
PSTATE.nursery={west:()=>T.sec,east:()=>T.house,six:()=>T.dread>=2};
PMORE.nursery={
  back(c,k){ /* crayon on paper: their number, colour and the figure behind them follow T.dread */
    const d=T.dread||0,n=4-Math.min(d,1),late=d>=3,q=d<2?'#9c7a22':'#741f1a',r=rng(8);c.save();c.globalAlpha=k?.85:.4;
    for(let i=0;i<4;i++){c.save();c.translate(218+i*31,32);c.rotate([.05,-.03,.04,-.05][i]);
      if(late&&i===3){c.strokeStyle='#0c0a0c';c.lineWidth=1.3;for(let j=0;j<46;j++){const x=-8+r()*16;c.beginPath();c.moveTo(x,-14+r()*7);c.lineTo(x+(r()-.5)*5,19);c.stroke()}for(const x of[-2.6,2.6])circ(c,x,-9,.8,'#cfc09a')}
      else{line(c,[[-13,15],[-4,13.6],[5,15],[13,14]],'#4c5a34',2);
        if(i<n){c.strokeStyle=q;c.lineWidth=1.2;for(let j=0;j<6;j++){c.beginPath();c.arc((r()-.5)*1.4,-8+(r()-.5)*1.4,4.6+r(),r()*6,r()*6+5);c.stroke()}line(c,[[0,-2],[0,8]],q,1.5);line(c,[[-6,3],[0,0],[6,2]],q,1.2);line(c,[[-4,14.5],[0,8],[4,14.5]],q,1.2);for(const x of[-1.8,1.8])circ(c,x,-9,.7,'#1c130f');line(c,[[-2,-6],[2,-6.4]],'#1c130f',.7)}}
      c.restore()}c.restore()},
  figs(){const d=T.dread||0,o=ROOMS.nursery.objs.find(q=>q.label==='Look at the rocking chair'),b=ROOMS.nursery.objs.find(q=>q.label==='Pick up the teddy bear'),f=[];
    if(o&&visO(o))f.push([o.y+41,o.x+22,(c,k)=>{const a=Math.sin(time*(1.4+d*.5))*(OPT.calm?.5:1)*Math.min(1,.5+d*.18),q=(a+1)*2,i=Math.min(3,q|0);piece(c,k,'rock'+i,o.x-70,o.y-290);c.globalAlpha=q-i;piece(c,k,'rock'+(i+1),o.x-70,o.y-290);c.globalAlpha=1}]);
    if(b&&visO(b))f.push([b.y+26,b.x+12,(c,k)=>piece(c,k,'teddy',b.x-430,b.y-250)]);return f},
  over(c){if(T.sec||OPT.calm)return;for(let i=0;i<4;i++){const p=(time*.4+i/4)%1,y=180+i*12;c.strokeStyle='rgba(190,198,206,'+Math.sin(p*Math.PI)*.2+')';c.lineWidth=.9;c.beginPath();c.moveTo(32+p*20,y);c.quadraticCurveTo(44+p*24,y-4,52+p*28,y+Math.sin(time*2+i)*3);c.stroke()}}
};
PSTATE.attic={crayon:lies('attic',/crayon/)()};
PMORE.attic={
  figs:()=>[0,1,2].map(i=>[240.5,272+i*60,(c,k)=>piece(c,k,'t'+i+(T.toy||[2,2,2])[i])]),
  back(c,k){if(!T.shadow)return;c.save(); /* three shadows, one eye */
    c.beginPath();c.rect(232,0,176,64);c.clip();c.translate(330,34);c.scale(1,.55);rglow(c,0,0,96,'255,196,120',k?.3:.42);c.scale(1,1/.55);c.shadowColor='rgba(4,2,4,.9)';c.shadowBlur=5;c.fillStyle='rgba(4,2,4,.82)';
    c.beginPath();c.moveTo(-46,2);c.bezierCurveTo(-24,-25,24,-25,46,2);c.lineTo(41,3);c.bezierCurveTo(22,-17,-22,-17,-41,3);c.closePath();c.fill();c.beginPath();c.moveTo(-46,2);c.bezierCurveTo(-22,24,22,24,46,2);c.lineTo(41,2);c.bezierCurveTo(20,18,-20,18,-41,2);c.closePath();c.fill();circ(c,0,1,11,'rgba(4,2,4,.86)');for(let i=-3;i<4;i++)line(c,[[i*11,-15+Math.abs(i)*2.6],[i*13.5,-23+Math.abs(i)*3]],'rgba(4,2,4,.8)',2);
    c.restore()}
};
PSTATE.seance={sixth:()=>T.sqp===3};for(let i=0;i<5;i++)PSTATE.seance['f'+i]=()=>!!((T.cs||[])[i]&&(T.fl||[])[i]);
PMORE.seance={
  back(c,k){const ink='#2c1b10',pts=[-90,-18,54,126,198].map(a=>[320+21*Math.cos(a*Math.PI/180),35+21*Math.sin(a*Math.PI/180)]);c.save();c.globalAlpha=k?.9:.55;
    ring(c,320,35,25,25,ink,.6);line(c,[0,2,4,1,3,0].map(i=>pts[i]),'rgba(44,27,16,.5)',.6);line(c,[...pts,pts[0]],ink,1);pts.forEach((p,i)=>{circ(c,p[0],p[1],5,ink);circ(c,p[0],p[1],4,['#8f2820','#c9bd9f','#33588a','#25623c','#141417'][SQ_SOL[i]])});
    const r=rng(6);for(const x of[250,358])for(let i=0;i<8;i++)line(c,[[x,16+i*5],[x+14+r()*18,16+i*5+(r()-.5)]],'rgba(44,27,16,.55)',.8);
    c.globalAlpha=k?.5:.16;for(let i=0;i<26;i++){const a=i/26*TAU-Math.PI/2;c.save();c.translate(320+152*Math.cos(a),222+92*Math.sin(a));c.rotate(a+Math.PI/2);txt(c,String.fromCharCode(65+i),0,3,11,'#a39a8a',F_OLD);c.restore()}
    for(const e of[140,166]){c.strokeStyle='#8d8576';c.lineWidth=.7;c.beginPath();c.ellipse(320,220,e,e*.6,0,0,TAU);c.stroke()}c.restore()},
  figs:()=>SQ_POS.map(([x,y],i)=>[y+26.5,x+10,(c,k)=>{const s=(T.cs||[])[i]||0;if(!s)return;piece(c,k,'c'+s,x-SQ_POS[0][0],y-SQ_POS[0][1]);if((T.fl||[])[i]){const big=T.sqp===3&&i===SQ_LAST;flame(c,x+10,y+3,big?1.7:1,big?'rgba(186,216,255,.95)':null)}}])
};
PSTATE.playroom={};for(let i=0;i<5;i++)PSTATE.playroom['d'+i]=()=>!!(T.dolls||[])[i];
PMORE.playroom={back(c,k){
  c.save();c.globalAlpha=k?.9:.5;c.translate(245,27);c.rotate(-.012);txt(c,'HIDE AND SEEK',0,-2,11,'#6e1f18',F_OLD);txt(c,'five of us are hiding',0,10,8,'#2c1b10',F_OLD);for(let i=0;i<5;i++)circ(c,-16+i*8,15.5,1.2,'#6e1f18');c.restore();
  if(T.sixth){c.save();c.globalAlpha=k?.8:.4;c.strokeStyle='#b9b2a4';c.lineWidth=.8;c.setLineDash([2,1.6]);c.beginPath();c.arc(420,24,3,0,TAU);c.moveTo(418.6,27);c.lineTo(416,36);c.lineTo(424,36);c.lineTo(421.4,27);c.stroke();c.restore()}
  reflect(c,k,546,125,36,47,'heroine-cold',1)}};
/* ----- stage 5 ----- */
for(const id of['hallR','hallM']){const p=lies(id,/letter piece|Look at the paper/);PSTATE[id]={p0:p(0),p1:p(1),p2:p(2)}}
PSTATE.hallR.aside=()=>!!T.moved;
Object.assign(PSTATE.hallM,{statue:()=>!T.moved,key:()=>!T.key,pl0:()=>!!(T.plates||T.pa),pl1:()=>!!(T.plates||T.pb)});
PMORE.hallR={back(c,k){reflect(c,k,275.5,9.5,89,45,'heroine-cold')}};
PMORE.hallM={back(c,k){reflect(c,k,275.5,9.5,89,45,'heroine-'+(k?'lamp':'amb'))}};
PSTATE.study={p3:lies('study',/letter piece/)(),shard:lies('study',/shard/)()};
/* ----- stage 6 ----- */
PSTATE.core={seals:()=>!!T.seals};
/* the heart behind the glass: its beat is only light */
const heartBeat=(x,y)=>(c,k)=>{const b=Math.pow(Math.max(0,Math.sin(time*2.4)),6)+.6*Math.pow(Math.max(0,Math.sin(time*2.4-.7)),8);rglow(c,x,y,30,'190,52,40',(k?.08:.16)+b*.26)};
function screen(c,k,x,y,w,h,on){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.globalAlpha=k?.4:.8;
  if(on)for(let i=0;i<4;i++)rect(c,x+3,y+1.6+i*h/4.4,(w-6)*(.5+(i*37%5)/10),.8,'#7fae8c');
  else{c.strokeStyle='#6f9f94';c.lineWidth=.8;c.beginPath();for(let i=0;i<=w;i+=1.5)c.lineTo(x+i,y+h/2+Math.sin(i*.5+time*6)*Math.sin(i*.09+time)*h*.36);c.stroke()}c.restore()}
PMORE.machine={
  back(c,k){heartBeat(320,105)(c,k);screen(c,k,290,164,60,9,T.mem)},
  figs:()=>ROOMS.machine.objs.filter(o=>o.label==='Touch the memory shard').map((o,i)=>[o.y+30.5,o.x+15,(c,k)=>{const t=(T.ms||[]).includes(i+1)||T.mem;c.globalAlpha=t?.35:1;piece(c,k,'crystal',o.x-130,o.y-190+Math.sin(time*1.6+i)*(OPT.calm?0:1.4));c.globalAlpha=1}])
};
/* in every room: eyes in the locker she hides in, and the sound that draws the thing away */
function paintedExtras(c){for(const o of room().objs){
  if(o.ink)o.draw(c,o); /* writing that only she can see; reading it also writes it in the journal */
  if(o.w===36&&o.h===56&&T.hide&&Math.abs(player.x-o.x-18)<60&&Math.abs(player.y-o.y-28)<70&&time%3.4>=.12)for(const x of[14.5,21.5])circ(c,o.x+x,o.y+7,.8,'rgba(236,214,178,.9)');
  if(T.lure>0&&!OPT.calm&&T.lx===o.x+18&&T.ly===o.y+32)for(let i=0;i<3;i++){const p=(time*.8+i/3)%1;c.strokeStyle='rgba(214,202,176,'+.2*(1-p)+')';c.lineWidth=1;c.beginPath();c.ellipse(o.x+18,o.y+14,8+p*34,(8+p*34)*.6,0,0,TAU);c.stroke()}}}
