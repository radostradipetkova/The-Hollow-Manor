/* ===== The reveal: the cylinder cracks, Mara steps out with your face and coat ===== */
const MARA_REVEAL=[
  ['MARA','You came when I called.',null,50],
  ['MARA','I made you from the part of me that could leave.',null,45],
  ['MARA','I have only ever wanted to be found.',null,50]];
const CRK=[[320,190,280,100],[320,190,365,110],[320,190,275,260],[320,190,368,280],[320,190,320,95],[300,150,272,140],[340,230,368,215]];
let RV={t:0,ev:{},sh:[],flash:0};
function startReveal(){revealArt();mode='reveal';RV={t:0,ev:{},sh:[],flash:0};$('msg').classList.remove('show');ghost.on=false}
function revealTick(dt){
  RV.t+=dt;const t=RV.t,ev=RV.ev,once=(k,at,f)=>{if(t>=at&&!ev[k]){ev[k]=1;f()}};
  once('hum',.2,()=>tone(55,3,'sine',.3));
  [3.2,4.1,4.9,5.6].forEach((a,i)=>once('c'+i,a,()=>{noise(.2,.25,3500);tone(900+i*140,.15,'square',.07,-300)}));
  once('shatter',6,()=>{noise(1,.6,6000);tone(1400,.6,'triangle',.2,-900);tone(70,1,'sine',.5,-30);RV.flash=1;for(let i=0;i<46;i++)RV.sh.push({x:320+(Math.random()-.5)*70,y:120+Math.random()*160,vx:(Math.random()-.5)*160,vy:-Math.random()*120,r:Math.random()*5+2,fl:232+Math.random()*92})});
  [7.4,8.4,9.4].forEach((a,i)=>once('st'+i,a,()=>sfx.step()));
  RV.sh.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;const fl=revealArt()?p.fl:306;if(p.y>fl){p.y=fl;p.vy=0;p.vx*=.6}});
  if(RV.flash>0)RV.flash=Math.max(0,RV.flash-dt*1.6);
  if(t>12.5&&!ev.done){ev.done=1;playCards(MARA_REVEAL,handPrompt)}
}
function drawReveal(){
  if(revealArt()){paintedReveal();return}
  const t=RV.t,c=ctx,k=t<6?1:Math.max(.35,1-(t-6)*.3);
  c.drawImage(roomBG('heart2'),0,0,W,H);rect(c,0,0,W,H,'rgba(2,8,10,.62)');
  c.save();c.globalCompositeOperation='lighter';rglow(c,320,190,260,'70,190,200',.3*k);rglow(c,320,300,210,'90,200,205',.16*k);c.restore();
  if(t<6){
    glassTank(c,272,92,96,204,2.5,1,'tankR');
    const p=clamp((t-3)/3,0,1);if(p>0){c.save();c.shadowColor='rgba(190,250,255,.9)';c.shadowBlur=6;CRK.forEach(([x1,y1,x2,y2],i)=>{const q=clamp(p*1.6-i*.08,0,1);if(!q)return;const mx=x1+(x2-x1)*.5*q+(i%2?6:-6)*q,my=y1+(y2-y1)*.5*q;line(c,[[x1,y1],[mx,my],[x1+(x2-x1)*q,y1+(y2-y1)*q]],'rgba(240,253,255,.95)',1.3);line(c,[[mx,my],[mx+(i%2?14:-12)*q,my+9*q]],'rgba(240,253,255,.6)',.8)});c.restore()}
  }else{
    block(c,266,290,108,14,'#46555a','metal',1);block(c,266,80,108,12,'#52636a','metal',1);for(let i=0;i<9;i++){const x=273+i*11;poly(c,[[x,290],[x+5,290-9-(i*37%13)],[x+10,290]],'rgba(170,220,226,.5)')}
    const w=clamp((t-6)*.7,0,1);c.globalAlpha=.4*w;oval(c,320,312,130*w,16*w,'#4f8f98');c.globalAlpha=1;
  }
  const you=190,mara=Math.max(240,320-(t-6.6)*22),walks=t>=6.6&&mara>240;
  for(const[x,on]of[[you,1],[mara,t>=6.6]])if(on)oval(c,x,302,24,6,'rgba(0,0,0,.55)');
  c.save();c.translate(you,302);c.scale(2.3,2.3);drawWalker(c,0,0,'right',0,false,'you',true);c.save();c.translate(...LAMP.right);lampBody(c,true);c.restore();c.restore();
  c.save();c.globalCompositeOperation='lighter';rglow(c,you+22,272,70,'255,180,96',.34);c.restore();
  if(t>=6.6){c.save();c.translate(mara,302);c.scale(2.3,2.3);drawWalker(c,0,0,'left',t*8,walks,'you',false);c.restore();
    for(let i=0;i<5;i++){const p=(t*.9+i*.21)%1;c.globalAlpha=1-p;rect(c,mara-14+i*7,232+p*68,1,3,'#bfe6ea')}c.globalAlpha=1}
  RV.sh.forEach(p=>{c.save();c.translate(p.x,p.y);c.rotate(p.r+(p.y<306?t*5:0));poly(c,[[-p.r,0],[0,-p.r],[p.r*.8,p.r*.5]],'rgba(206,240,246,.8)');c.restore()});
  c.drawImage(vig,0,0,W,H);rect(c,0,0,W,26,'#000');rect(c,0,H-44,W,44,'#000');
  c.textAlign='center';c.font='17px '+F_TEXT;c.fillStyle='#ebe3d3';
  const s=t<3?'The machine is unwinding.':t<6?'The glass begins to crack.':t>=9?'She is wearing your coat. She has your face.':'';if(s)c.fillText(s,W/2,H-17);
  if(RV.flash>0)rect(c,0,0,W,H,'rgba(226,250,252,'+RV.flash*(OPT.calm?.35:1)+')');
}
function handPrompt(){
  let el=$('hand');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='hand';
    el.innerHTML='<div class="card plain"><h2>She holds out her hand</h2><p>She wears your coat. She has your face. She does not ask you to save her. She waits.</p><div class="row"><button class="btn primary" id="hBtn" type="button">Take her hand</button></div></div>';
    $('view').appendChild(el);el.querySelector('#hBtn').onclick=()=>{closeModal();chooseFinal()};
  }
  openModal('hand',c=>{if(c==='Enter'||c==='Space'||c==='KeyE'){closeModal();chooseFinal()}});
}
function trueDeck(){
  const d=[
    ['MEMORY RESTORED // ORIGIN','There was a girl named Mara, in a house with one window. The machine took her loneliness and split it in two.',null,38],
    ['MEMORY RESTORED // THE SPLIT','One half stayed behind the glass and kept the memories. The other half could walk. It woke up at a gate, wearing a coat, with a reason to go in.',null,38]];
  if(hasNote('The game of hide-and-seek'))d.push(['THE GAME','Five dolls, five rounds of hide-and-seek. She hid as well as she could, and let you find her every time. She always let you win.',null,38]);
  if(hasNote('The letter you never sent'))d.push(['THE LETTER','"Whatever I am, I came when you called. I would have stayed." You wrote it to yourself.',null,38]);
  if(hasNote('Seance symbol'))d.push(['THE SIXTH CHAIR','"There are still six of us." Five holders, five chairs, and one place laid for the guest who was always you.',null,38]);
  d.push(['MEMORY RESTORED // YOU','You were never her friend. You were the part of her that could leave. Every cycle, you came back for the rest of yourself.',null,38]);
  d.push(['THE FRONT DOOR','It was never locked from the outside. It only waited for both of you to walk through it. A small piece of you stays behind, on purpose, so that someone can come looking.',null,38]);
  return d;
}
function chooseFinal(){
  if(fragCount()>=5){markEnding('remember');playCards(trueDeck(),()=>startEnding('remember'))}
  else{markEnding('rescue');playCards([['YOU TAKE HER HAND','She is warm. She is real. She is also, somehow, you.',null,40],['BUT','You walk out into the morning. Her voice stays behind your eyes, and the manor goes with it.',null,40]],()=>startEnding('rescue'))}
}
/* three more fragments in Cycle 02, so one missed fragment does not close the true ending (any 5 of 8) */
[['foyer2',400,320,'Pry up the loose board','Fragment 6','Under the board, a tag in your handwriting and in hers, the same loops, the same slant: "The handwriting on every wall is yours. And hers."'],
 ['library2',400,320,'Check behind the book','Fragment 7','A birthday card with no name, dated the day you remember arriving: "Mara, you will not remember this. But I will."'],
 ['dining2',330,320,'Look under the plate','Fragment 8','A note under a plate: "On the radio there are two people speaking. They breathe at the same moment."']
].forEach(([r,x,y,l,title,t])=>ROOMS[r].objs.push({x,y,w:30,h:16,label:l,when:()=>!hasNote(title),
  
  act:()=>{sfx.pick();addNote(title,t);showNote(title,t)}}));
