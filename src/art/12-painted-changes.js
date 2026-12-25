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
/* Corked glass and a ruled paper label, in the same light as the room. */
function paintBottle(c,k,i,x,y){
  const letter='ABC'[i];
  piece(c,k,'b'+letter,x-BPOS0[i][0],y-BPOS0[i][1],'lab');
  c.save();c.translate(x+8,y+27.5);
  for(const dy of [-3.3,3.5])line(c,[[-5,dy-.7],[0,dy],[5,dy-.7]],k?'#55341e':'#160f09',.45);
  txt(c,letter,0,2.5,8,k?'#201309':'#080603',F_OLD);
  c.restore();
}
PMORE.lab={back(c,k){
  for(let i=0;i<4;i++){letters(c,k,i+1,246+i*44,57,8.5,'#c3b48a',F_OLD,.35);if(brkOn(i)())rglow(c,257+i*44,22,9,'127,227,160',.5)}
  ROOMS.lab.objs.forEach(o=>{const t=labelOf(o),i=/^Pick up bottle/.test(t)?'ABC'.indexOf(t.slice(-1)):-1;if(i>=0&&visO(o))paintBottle(c,k,i,o.x,o.y)});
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
/* ----- cycle 02: the same house, and something wrong with it ----- */
const rocks=(id,still)=>()=>{const o=ROOMS[id].objs.find(q=>q.x===56&&q.y===286);if(!o)return[];
  return[[o.y+44,o.x+22,(c,k)=>{const q=(Math.sin(time*1.2)*(OPT.calm?.4:.8)+1)*2,i=Math.min(3,q|0);piece(c,k,'rock'+i,o.x-70,o.y-286);c.globalAlpha=q-i;piece(c,k,'rock'+(i+1),o.x-70,o.y-286);c.globalAlpha=1}]]};
PSTATE.foyer2={hall:()=>!!T.hall,b1:()=>!T.mnote,b2:lies('foyer2',/loose board/)(1)};PMORE.foyer2={figs:rocks('foyer2')};
PSTATE.library2={hand:()=>!T.hand1,card:lies('library2',/behind the book/)()};
PSTATE.dining2={hand:()=>!T.hand2,key:lies('dining2',/small key/)(),plate:lies('dining2',/under the plate/)()};
PMORE.dining2={back(c,k){if(!T.clock2)return;const x=560,y=30.5;c.save();c.lineCap='round';for(const[t,l,w]of[[130*Math.PI/180,5.2,1.1],[120*Math.PI/180,7.8,.7]])line(c,[[x,y],[x+Math.sin(t)*l,y-Math.cos(t)*l*.707]],k?'#17100b':'#050403',w);circ(c,x,y,.8,'#17100b');c.restore()}};
/* four screens: the time always, the letter once its recording has been heard */
PMORE.ctrl2={back(c,k){MON.forEach(([t,h],i)=>{const x=140+i*110,on=T.ctrl||(T.ms2||[]).includes(i),sn=T.ctrl||(T.seen||[])[i],q=on?'#a9dcb0':'#7fae9c';
  c.save();c.beginPath();c.roundRect(x-32.5,14.5,65,30,4);c.clip();c.globalAlpha=k?.5:1;rglow(c,x,28,44,on?'96,170,124':'70,128,122',on?.5:.3);
  for(let j=0;j<11;j++)rect(c,x-33,15+j*2.8,66,.9,'rgba(0,0,0,.34)');const p=(time*.22+i*.23)%1;if(!OPT.calm)rect(c,x-33,14+p*31,66,2.4,'rgba(170,220,205,.09)');
  c.globalAlpha=(k?.6:1)*(.86+.1*Math.sin(time*9+i*2));if(sn){txt(c,h.slice(-1),x,32,17,'#d9c48a',F_OLD);txt(c,t,x,42,8,q,'"Courier New",monospace')}else txt(c,t,x,34,13,q,'"Courier New",monospace');c.restore()})}};
PSTATE.cells={};for(let i=0;i<4;i++)PSTATE.cells['c'+i]=()=>!!(T.cell||[])[i];
PMORE.cells={back(c,k){for(let i=0;i<4;i++)letters(c,k,'ABCD'[i],132+i*110,75.6,9,(T.cell||[])[i]?'#2f5a3a':'#241a12',F_OLD,.8)}};
PSTATE.radio={tuned:()=>!!T.tuned};
PMORE.radio={back(c,k){const x=T.tuned?331.5:320+Math.sin(time*.5)*17;line(c,[[x,199.8],[x,205.6]],'#7d1f16',1)}};
PSTATE.thresh={seals:()=>!!T.seals3};for(let i=0;i<3;i++)for(const n of'suv')PSTATE.thresh[n+i]=()=>!!(T.sl||[])[i];
PMORE.thresh={back(c,k){SEALS.forEach((s,i)=>letters(c,k,s[0],160+i*160,148.4,6.6,(T.sl||[])[i]?'#2f5f45':'#2a241b',F_OLD,.75))}};
PSTATE.heart2={placed:()=>!!T.placed};for(let i=0;i<4;i++)PSTATE.heart2['t'+i]=()=>!T.placed&&(T.tags||0)>i;
PMORE.heart2={back:heartBeat(320,105),
  figs:()=>[[180.4,110,(c,k)=>{piece(c,k,'mara',0,OPT.calm?0:Math.sin(time*.7)*1.6);
    c.globalCompositeOperation='source-over';const a=k?.1:.06+(T.talk&&!T.mara?.05+.04*Math.sin(time*2):0);hgrad(c,84,98,52,66,[[0,'rgba(190,226,222,'+a*1.6+')'],[.1,'rgba(190,226,222,0)'],[.16,'rgba(220,240,236,'+a*1.8+')'],[.22,'rgba(190,226,222,0)'],[.9,'rgba(190,226,222,0)'],[1,'rgba(190,226,222,'+a+')']])}]]};
/* ----- the maze ----- */
const got=(k,i)=>()=>!!(T[k]||[])[i],ungot=(k,i)=>()=>!(T[k]||[])[i];
PMORE.m0={back(c,k){letters(c,k,'TEN ROOMS',320,30,7.4,'#2c1a0c',F_OLD,.6);letters(c,k,'TEN PARTS',320,41,6.6,'#741f1a',F_OLD,.6)}};
PSTATE.m1={};for(let i=0;i<4;i++){PSTATE.m1['cab'+i]=ungot('cab',i);PSTATE.m1['lit'+i]=()=>!!(T.p1||T.wire&&T.wire.includes(i))}
PSTATE.m2={};for(let i=0;i<4;i++)PSTATE.m2['fire'+i]=()=>(T.p2?3:Math.min(3,T.fed||0))===i;
PSTATE.m4={};for(let i=1;i<8;i++)PSTATE.m4['b'+i]=()=>sumPan()===i;for(let i=0;i<3;i++){PSTATE.m4['w'+i]=got('pan',i);PSTATE.m4['g'+i]=ungot('wt',i)}
PMORE.m4={back(c,k){letters(c,k,'VI',110,151.5,8,'#1d150b',F_OLD,.8);const n=(t,x,y)=>letters(c,k,t,x,y,7.5,'#17151a',F_TEXT,.75);
  WT.forEach((w,i)=>{if((T.pan||[])[i])n(w,248+i*70,203);if(!(T.wt||[])[i])n(w,[94,554,554][i],[312,312,122][i])})}};
PMORE.m5={
  back(c,k){['A  4 to 6 s','B  7 to 9 s','C  2 to 3.5 s'].forEach((s,i)=>letters(c,k,s,240,21+i*14,11,k?'#2c1a0c':'#120605',F_OLD,.95));
    [0,1,2].forEach(i=>letters(c,k,'ABC'[i],145+i*190,202,8,'#1d150b',F_OLD,.95));
    const a=((time%12)/12)*TAU,x=460,y=33;line(c,[[x-Math.sin(a)*5,y+Math.cos(a)*3.6],[x+Math.sin(a)*24,y-Math.cos(a)*17]],k?'#7d1f16':'#4a120c',1.5);circ(c,x,y,1.6,'#17100b')},
  figs:()=>[0,1,2].map(i=>[210.4,145+i*190,(c,k)=>{const t=(T.tr||[])[i]||{};if(t.s==null&&!t.ok)return;const e=t.ok?.8:clamp((time-t.s)/9,0,1);
    piece(c,k,'blank',i*190);c.globalAlpha=Math.min(1,e*1.25);piece(c,k,'print',i*190);c.globalAlpha=1;if(!t.ok&&e>.75){c.globalCompositeOperation='source-atop';rect(c,145+i*190-14,168,28,20,'rgba(12,6,6,'+(e-.75)*2.6+')');c.globalCompositeOperation='source-over'}}])
};
PSTATE.m6={};[1,3,2].forEach((n,k)=>{for(let i=1;i<=n;i++)PSTATE.m6['p'+k+i]=()=>((T.pw||[])[k]||0)===i});
PMORE.m6={
  back(c,k){c.save();c.globalAlpha=k?.9:.6;NEEDW.forEach((n,i)=>{const x=214+i*26;line(c,[[x,52],[x,43]],'#39482a',1.1);oval(c,x-3,45,3,1.4,'#44562f',.5);oval(c,x+3,44,3,1.4,'#44562f',-.5);
    for(let j=0;j<n;j++){const y=36-j*9;c.fillStyle='#33546b';c.beginPath();c.moveTo(x,y-5);c.bezierCurveTo(x+3.6,y,x+2.8,y+3,x,y+3);c.bezierCurveTo(x-2.8,y+3,x-3.6,y,x,y-5);c.fill()}if(i)line(c,[[x-13,16],[x-13,52]],'rgba(60,40,20,.35)',.6)});c.restore()},
  figs:()=>(T.can||0)>0?[[337,96,(c,k)=>piece(c,k,'can')]]:[]
};
PSTATE.m7={crank:()=>!T.cranked};
/* the statues wait with their faces covered, until you are close */
PMORE.m7={figs:()=>(T.st||STI).map(q=>[q[1]+22,q[0],(c,k)=>{const near=Math.hypot(player.x-q[0],player.y-14-q[1])<74;if(!k)herShade(c,q[0],q[1]+20);piece(c,k,near?'st1':'st0',q[0]-144,q[1]+14-183)}])};
PSTATE.m8={open:()=>!!T.p8,down:()=>(T.parts||[]).filter(Boolean).length>=10};
PSTATE.m9={gone:()=>!!T.p9,cw1:()=>!!T.cw,fuse1:()=>!!T.fuse,cw:()=>!T.cw,fuse:()=>!T.fuse};
PSTATE.m10={music:()=>!T.p10};
PSTATE.base={asm:()=>!!T.asm};
const BASEBEAT=heartBeat(320,105);
PMORE.base={back(c,k){if(T.asm||(T.parts||[]).filter(Boolean).length>=10)revealArt();BASEBEAT(c,k)},
  over(c){if(T.asm)return;for(let i=0;i<10;i++){const x=109+(i%5)*10.5,y=222+(i/5|0)*5;circ(c,x,y,1.7,'#0a0604');if((T.parts||[])[i])circ(c,x,y,1.25,i<4?'#b08d4c':'#6fa3a3')}}};
/* chalk on the doors already used */
function chalkMarks(c,k){
  if(!/^m\d/.test(roomId)||!T.vis)return;
  for(const[s,x,y]of[['W',44,152],['E',596,152],['N',366,56],['S',366,340]])if(T.vis[roomId+s]){const r=rng(x+y);c.save();c.globalAlpha=k?.85:.4;c.lineCap='round';
    for(const[a,b]of[[1,1],[1,-1]])for(let i=0;i<3;i++){const j=()=>(r()-.5)*1.4;line(c,[[x-5*a+j(),y-4*b+j()],[x+j(),y+j()],[x+5*a+j(),y+4*b+j()]],'rgba(206,200,184,.6)',.8+r()*.5)}c.restore()}
}
/* ways the maze can hurt you: the place is painted, this is only what moves. Always announced before it bites */
let PUFF=null,BEAM=null;
function steam(c,x,y,r,a){
  if(!PUFF){PUFF=document.createElement('canvas');PUFF.width=PUFF.height=128;const p=PUFF.getContext('2d'),g=p.createRadialGradient(64,64,0,64,64,64);for(const[q,v]of[[0,.9],[.35,.55],[.7,.16],[1,0]])g.addColorStop(q,'rgba(190,192,184,'+v+')');p.fillStyle=g;p.fillRect(0,0,128,128)}
  if(a<=.004)return;c.globalAlpha=Math.min(1,a);c.drawImage(PUFF,x-r,y-r,r*2,r*2);c.globalAlpha=1
}
/* the lantern painting of the room, cut to a soft upright strip */
function beam(c,x,w){
  if(!BEAM){BEAM=document.createElement('canvas');BEAM.height=576}
  const W2=Math.round(w*2),im=PIMG.m3.lit,q=im.width/W;if(BEAM.width!==W2)BEAM.width=W2;
  const b=BEAM.getContext('2d');b.globalCompositeOperation='copy';b.drawImage(im,x*q,64*q,w*q,288*q,0,0,W2,576);b.globalCompositeOperation='destination-in';
  const g=b.createLinearGradient(0,0,W2,0);for(const[p,a]of[[0,0],[.12,.12],[.3,.7],[.5,1],[.7,.7],[.88,.12],[1,0]])g.addColorStop(p,'rgba(0,0,0,'+a+')');b.fillStyle=g;b.fillRect(0,0,W2,576);
  c.drawImage(BEAM,x,64,w,288)
}
function hzSteam(c,h,st,vert){
  if(!st)return;const L=vert?h.h:h.w,calm=OPT.calm,at=(u,v)=>vert?[h.x+v,h.y+u]:[h.x+u,h.y+v],mid=(vert?h.w:h.h)/2;
  c.save();
  if(st===1){const b=calm?.8:.65+.35*Math.sin(time*TAU*2.2);
    c.strokeStyle='rgba(222,230,226,'+(.34*b).toFixed(2)+')';c.lineWidth=1.3;c.strokeRect(h.x+1.5,h.y+1.5,h.w-3,h.h-3);
    rect(c,h.x,h.y,h.w,h.h,'rgba(214,222,220,'+(.07*b).toFixed(3)+')');
    const n=Math.round(L/14);for(let i=0;i<n;i++){const p=calm?(i*.37)%1:(time*1.5+i*.37)%1,u=(i+.5)*L/n,[x,y]=at(u,mid+Math.sin(i*5.1)*mid*.5);
      steam(c,x,y-p*9,6+p*7,(.25+.3*Math.sin(p*Math.PI))*b*clamp((y-60)/20,0,1))}}
  else{rect(c,h.x,h.y,h.w,h.h,'rgba(226,232,230,.13)');
    const n=Math.round(L/8);for(let i=0;i<n;i++){const p=calm?(i*.618)%1:(time*1.1+i*.382)%1,u=(i*.618%1)*L,[x,y0]=at(u,vert?mid+Math.sin(i*7.3+time*2)*mid*.7:mid+Math.sin(i*5)*mid*.5),y=y0-p*26,r=(14+p*20)*(vert?1:.5+.5*Math.min(1,h.h/60));
      steam(c,x,y,r,Math.sin(p*Math.PI)*.42*clamp((y-r*.5-60)/26,0,1))}}
  c.restore()}
function hazards(c){
  const id=roomId,hz=HAZ[id];if(!hz)return;
  for(const h of hz()){
    const on=h.a===2,warn=h.a===1;
    if(id==='m1'){if(!on&&!warn)continue;c.save();c.globalCompositeOperation='lighter';
      if(warn){for(const x of[h.x+8,h.x+h.w-8])rglow(c,x,h.y+15,26,'255,196,110',.4);for(let i=0;i<6;i++){const x=h.x+20+Math.random()*(h.w-40),y=h.y+8+Math.round(Math.random())*14;line(c,[[x,y],[x+Math.random()*6-3,y-2-Math.random()*5]],'rgba(255,226,176,.75)',.7);rglow(c,x,y,9,'255,196,120',.3)}}
      else{vgrad(c,h.x,h.y-16,h.w,h.h+32,[[0,'rgba(110,150,210,0)'],[.5,'rgba(130,166,220,.26)'],[1,'rgba(110,150,210,0)']]);
        for(let q=0;q<3;q++){const p=[],y0=h.y+(q===2?15:8+q*14);for(let x=h.x+10;x<=h.x+h.w-10;x+=9)p.push([x,y0+(Math.random()-.5)*(q===2?20:7)]);line(c,p,'rgba(120,160,230,.28)',3.4);line(c,p,'rgba(226,236,255,.8)',.8)}}
      c.restore()}
    else if(id==='m2'||id==='m6')hzSteam(c,h,h.a,id==='m2');
    else if(id==='m3'){const cx=h.x+h.w/2; /* a real beam: it shows you the room */
      c.save();c.globalCompositeOperation='lighter';if(PIMG.m3&&PIMG.m3.lit)beam(c,h.x-9,h.w+18);
      const g=c.createLinearGradient(h.x-9,0,h.x+h.w+9,0);for(const[q,a]of[[0,0],[.2,.06],[.5,.22],[.8,.06],[1,0]])g.addColorStop(q,'rgba(206,212,198,'+a+')');c.fillStyle=g;c.fillRect(h.x-9,64,h.w+18,288);
      const b=c.createLinearGradient(0,10,0,64);b.addColorStop(0,'rgba(230,232,212,.3)');b.addColorStop(1,'rgba(206,212,198,.07)');poly(c,[[cx-5,12],[cx+5,12],[h.x+h.w-4,64],[h.x+4,64]],b);rglow(c,cx,11,15,'250,246,220',.5);c.restore();piece(c,1,'lamp',cx-320)}
    else if(id==='m9'){const cx=h.x+h.w/2;
      if(warn||on){const b=OPT.calm?.8:.7+.3*Math.sin(time*TAU*2);c.save();
        vgrad(c,h.x,h.y,h.w,h.h,[[0,'rgba(196,186,164,'+(on?.24:.1*b).toFixed(3)+')'],[1,'rgba(196,186,164,'+(on?.1:.03).toFixed(3)+')']]);
        c.strokeStyle='rgba(206,196,172,'+(on?.32:.22*b).toFixed(2)+')';c.lineWidth=1;for(const x of[h.x+1,h.x+h.w-1])line(c,[[x,h.y],[x,h.y+h.h]],c.strokeStyle,1);
        for(let i=0;i<(on?26:18);i++){const p=OPT.calm?(i*.137)%1:(time*(on?1.9:1.2)+i*.137)%1,x=h.x+4+(i*17%(h.w-8));line(c,[[x,h.y+p*h.h-6],[x,h.y+p*h.h]],'rgba(214,204,182,'+((1-p*.6)*(on?.7:.55)).toFixed(2)+')',on?1.4:1)}
        rglow(c,cx,h.y+6,h.w*.7,'210,200,176',on?.3:.18*b);c.restore()}
      if(on){for(let i=0;i<10;i++){const p=(time*1.9+i*.19)%1,x=h.x+6+(i*23%(h.w-12)),y=h.y-8+p*(h.h-6);c.save();const q=c.createLinearGradient(0,y-30,0,y);q.addColorStop(0,'rgba(150,144,128,0)');q.addColorStop(1,'rgba(150,144,128,.14)');poly(c,[[x-.4,y-30],[x+.4,y-30],[x+3,y],[x-3,y]],q);c.translate(x,y);c.rotate(p*7+i);piece(c,0,'rub'+i%3,-143,-194);c.globalAlpha=.4;piece(c,1,'rub'+i%3,-143,-194);c.restore()}steam(c,cx,h.y+h.h-12,34,.16)}}
  }
}
function hzWrap(id){const m=PMORE[id]=PMORE[id]||{};if(m.over&&m.over.hz)return;const f=m.over,g=c=>{if(f)f(c);hazards(c)};g.hz=1;m.over=g}
for(const id in HAZ)hzWrap(id);
/* ----- the reveal: the same glass, seen closer (art-source/reveal.py) ----- */
let RVP=null;
/* true once its pictures are here; until then, or if one is missing, the drawn version plays */
function revealArt(){
  if(!RVP){RVP={left:0,bad:false};for(const n of['a','b','mara','her']){const i=new Image();RVP.left++;i.onload=()=>{RVP.left--};i.onerror=()=>{RVP.bad=true};i.src='assets/reveal-'+n+'.webp';RVP[n]=i}}
  return !RVP.bad&&!RVP.left;
}
function paintedReveal(){
  const t=RV.t,c=ctx,q=64/30,calm=OPT.calm,X=x=>(x-170)*q,Y=y=>(y-24)*q,fl=calm?1:.93+.07*Math.sin(t*7.3)*Math.sin(t*3.1);
  c.save();c.imageSmoothingQuality='high';rect(c,0,0,W,H,'#000');
  if(t<6.3){
    c.globalAlpha=clamp(t/1.2,0,1);c.drawImage(RVP.a,0,0,W,H);
    c.save();c.beginPath();c.moveTo(266,110);c.quadraticCurveTo(320,152,374,110);c.lineTo(374,228);c.quadraticCurveTo(320,308,266,228);c.clip(); /* inside the glass */
    c.drawImage(RVP.mara,320-34*q*.86,87+(calm?0:Math.sin(t*.9)*3),76*q*.86,92*q*.86);
    /* the glass in front of her */
    hgrad(c,263,106,114,170,[[0,'rgba(190,228,224,.2)'],[.06,'rgba(190,228,224,.02)'],[.14,'rgba(214,240,236,.15)'],[.2,'rgba(190,228,224,.01)'],[.88,'rgba(190,228,224,.01)'],[.95,'rgba(206,236,232,.1)'],[1,'rgba(190,228,224,.18)']]);
    if(!calm)for(let i=0;i<7;i++){const p=(t*.16+i*.37)%1,x=284+(i*47%74)+Math.sin(t*1.7+i)*2;c.globalAlpha=.3*Math.sin(p*Math.PI);c.strokeStyle='#c6e8e4';c.lineWidth=.6;c.beginPath();c.arc(x,232-p*104,.8+i%3*.5,0,TAU);c.stroke()}
    c.globalAlpha=1;c.restore();
    const p=clamp((t-3)/3,0,1);if(p>0)CRK.forEach((k,i)=>{const r=clamp(p*1.6-i*.08,0,1);if(!r)return;const f=(x,y)=>[320+(x-320)*1.08,114+(y-95)*.6],a=f(k[0],k[1]),b=f(k[2],k[3]),g=rng(i*31+7),P=[a];
      for(let j=1;j<=6;j++){const u=j/6*r;P.push([a[0]+(b[0]-a[0])*u+(g()-.5)*7,a[1]+(b[1]-a[1])*u+(g()-.5)*7])}
      line(c,P.map(([x,y])=>[x+.7,y+.7]),'rgba(6,30,32,.6)',1.1);line(c,P,'rgba(226,246,244,.85)',.7);
      for(const j of[2,4])if(r>j/6)line(c,[P[j],[P[j][0]+(g()-.5)*24*r,P[j][1]+(g()-.5)*18*r]],'rgba(226,246,244,.45)',.5)});
  }
  if(t>=6){
    c.globalAlpha=clamp((t-6)/.3,0,1);c.drawImage(RVP.b,0,0,W,H);c.globalAlpha=1;
    RV.sh.forEach(p=>{const a=clamp(8.6-t,0,1);if(!a)return;c.save();c.globalAlpha=a;c.translate(p.x,p.y);c.rotate(p.r+(p.y<p.fl?t*5:0));c.scale(.7,p.y<p.fl?.7:.4);poly(c,[[-p.r,0],[0,-p.r],[p.r*.8,p.r*.5]],'rgba(170,206,208,.7)');c.restore()});
    if(t>=6.6){ /* she comes out of the dark of the tank and walks over: no sliding, one stride is 32 units */
      const x=Math.max(279,318-(t-6.6)*12.5),go=x>279,n=RVP.her.width/13,f=go?Math.floor((318-x)/31.7*12)%12:12,sx=X(x),sy=Y(178);
      const g=c.createRadialGradient(0,0,2,0,0,34);g.addColorStop(0,'rgba(2,5,6,.7)');g.addColorStop(1,'rgba(2,5,6,0)');c.save();c.translate(sx+4,sy-4);c.scale(1,.36);c.fillStyle=g;c.fillRect(-36,-36,72,72);c.restore();
      c.globalAlpha=clamp((t-6.6)/.9,0,1);c.drawImage(RVP.her,f*n,0,n,RVP.her.height,sx-27*q,sy-60*q,54*q,68*q);
      if(!calm&&go)for(let i=0;i<5;i++){const p=(t*.8+i*.21)%1;c.globalAlpha=(1-p)*.5;rect(c,sx-9+i*5,sy-52+p*50,.7,2.4,'#bfe0e0')}c.globalAlpha=1}
  }
  c.globalCompositeOperation='lighter';rglow(c,X(258.6),290,66,'255,170,88',.15*fl);c.globalCompositeOperation='source-over';
  c.restore();c.drawImage(vig,0,0,W,H);rect(c,0,0,W,26,'#000');rect(c,0,H-44,W,44,'#000');
  c.textAlign='center';c.font='17px '+F_TEXT;c.fillStyle='#ebe3d3';
  const s=t<3?'The machine is unwinding.':t<6?'The glass begins to crack.':t>=9?'She is wearing your coat. She has your face.':'';if(s)c.fillText(s,W/2,H-17);
  if(RV.flash>0)rect(c,0,0,W,H,'rgba(214,236,236,'+RV.flash*(calm?.3:.9)+')');
}
