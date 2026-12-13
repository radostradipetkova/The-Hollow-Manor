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
