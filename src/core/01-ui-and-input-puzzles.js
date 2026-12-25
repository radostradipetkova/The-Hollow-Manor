/* ================= MODALS ================= */
function openModal(id,keyfn){
  if(modal)$(modal.id).classList.remove('on');
  $(id).classList.add('on');modal={id,key:keyfn};mode='modal';
  for(const k in keys)keys[k]=false;
}
/* An animation must never close the next puzzle or menu. Stepping back
   during a success animation commits the solved puzzle exactly once. */
function modalDelay(fn,ms){
  const panel=modal;
  setTimeout(()=>{if(panel&&modal===panel)fn()},ms);
}
function finishModal(fn,ms){
  modal.finish=fn;modalDelay(closeModal,ms);
}
function closeModal(){
  const finish=modal&&modal.finish;
  if(modal&&modal.id==='note'&&noteCb){const f=noteCb;noteCb=null;afterPlay(f,300)}
  if(modal){$(modal.id).classList.remove('on');modal=null}
  if(mode==='modal')mode='play';
  if(finish){finish();saveGame()}
}
function showNote(title,text,cb){noteCb=cb||null;
  $('noteT').textContent=title;$('noteB').textContent=text;
  openModal('note',c=>{if(c==='KeyE'||c==='Escape'||c==='Enter'||c==='Space')closeModal()});
}
function openJournal(){
  $('jInv').textContent='Carrying: '+([S.brass&&'brass key',S.iron&&'iron key',chapter===3&&T.held!=null&&'bottle '+'ABC'[T.held]].filter(Boolean).join(', ')||'nothing but a lantern');
  const box=$('jNotes'),ix=$('jIndex');box.innerHTML=ix.innerHTML='';let at=notes.length-1;
  const turn=i=>{
    at=i;box.innerHTML='';const n=notes[i],b=document.createElement('b'),t=document.createElement('div');b.textContent=n.title;t.textContent=n.text;box.append(b,t);box.parentNode.scrollTop=0;
    [...ix.children].forEach((e,k)=>{e.setAttribute('aria-pressed',k===i);if(k===i)e.scrollIntoView({block:'nearest'})})};
  if(!notes.length){const p=document.createElement('p');p.textContent='No notes yet. Search the rooms.';box.appendChild(p)}
  notes.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.textContent=n.title;b.onclick=()=>{turn(i);sfx.page()};ix.appendChild(b)});
  openModal('journal',c=>{
    if(c==='KeyJ'||c==='Escape'||c==='KeyE'||c==='Tab')closeModal();
    else if((c==='ArrowDown'||c==='KeyS')&&at<notes.length-1){turn(at+1);sfx.page()}
    else if((c==='ArrowUp'||c==='KeyW')&&at>0){turn(at-1);sfx.page()}
  });
  if(notes.length)turn(at);sfx.page();
}

/* clock */
let clkH=12;
function drawClockSvg(){
  let s='<circle cx="100" cy="100" r="92" fill="#e8dfc8" stroke="#6b4a22" stroke-width="8"/>';
  for(let i=1;i<=12;i++){
    const a=i*Math.PI/6,x=100+Math.sin(a)*74,y=100-Math.cos(a)*74+6;
    s+='<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="middle" font-size="19" font-family="Georgia,serif" fill="#2b2117">'+i+'</text>';
  }
  const ha=(clkH%12)*30*Math.PI/180;
  s+='<line x1="100" y1="100" x2="'+(100+Math.sin(ha)*46).toFixed(1)+'" y2="'+(100-Math.cos(ha)*46).toFixed(1)+'" stroke="#1a120c" stroke-width="7" stroke-linecap="round"/>';
  s+='<line x1="100" y1="100" x2="100" y2="22" stroke="#1a120c" stroke-width="4" stroke-linecap="round"/>';
  s+='<circle cx="100" cy="100" r="6" fill="#8a1f1f"/>';
  $('clk').innerHTML=s;
  $('clkTxt').textContent=clkH+' o\u2019clock';
}
function clkTurn(d){clkH=((clkH-1+d+12)%12)+1;sfx.light();drawClockSvg()}
function openClock(){openClockFace()}
function setClock(){
  S.clockHour=clkH;closeModal();
  const n=clkH;
  for(let i=0;i<n;i++)afterPlay(sfx.bell,i*420);
  if(n===7){
    afterPlay(()=>{
      if(S.clock)return;
      S.clock=true;S.brass=true;heal();updateHUD();sfx.solve();shake=.3;
      say('After the seventh chime the case clicks. A hidden drawer slides open. Inside: a brass key. You take it.',6);
    },n*420+300);
  }else{
    afterPlay(()=>{lightsOut=.35;say('The clock strikes '+n+'. The lights gutter... then nothing else happens.',4)},n*420+200);
  }
}

/* dials (safe, frames, hidden lock) */
let dig=[],selD=0,dialCfg=null;
function renderSafe(){
  const w=$('wheels');w.innerHTML='';
  dig.forEach((d,i)=>{
    const el=document.createElement('div');el.className='wheel'+(i===selD?' sel':'');
    const up=document.createElement('button'),dn=document.createElement('button'),dd=document.createElement('div');
    up.className=dn.className='btn';up.type=dn.type='button';up.textContent='\u25B2';dn.textContent='\u25BC';dd.className='d';dd.textContent=d;dd.dataset.p=(d+9)%10;dd.dataset.n=(d+1)%10;
    up.setAttribute('aria-label','Increase dial '+(i+1));dn.setAttribute('aria-label','Decrease dial '+(i+1));
    up.onclick=()=>{selD=i;safeTurn(1)};dn.onclick=()=>{selD=i;safeTurn(-1)};
    el.appendChild(up);el.appendChild(dd);el.appendChild(dn);w.appendChild(el);
  });
}
function safeTurn(d){dig[selD]=(dig[selD]+d+10)%10;sfx.light();renderSafe()}
function openDial(title,n,target,ok,intro){
  dialCfg={target,ok};dig=Array(n).fill(0);selD=0;
  $('safe').querySelector('h2').textContent=title;$('safe').querySelector('p').textContent=intro;
  $('safeMsg').textContent='';renderSafe();
  openModal('safe',c=>{
    if(c==='KeyA'||c==='ArrowLeft'){selD=(selD+n-1)%n;renderSafe()}
    else if(c==='KeyD'||c==='ArrowRight'){selD=(selD+1)%n;renderSafe()}
    else if(c==='KeyW'||c==='ArrowUp')safeTurn(1);
    else if(c==='KeyS'||c==='ArrowDown')safeTurn(-1);
    else if(/^(Digit|Numpad)\d$/.test(c)){dig[selD]=+c.slice(-1);selD=Math.min(n-1,selD+1);renderSafe()}
    else if(c==='Enter')trySafe();
    else if(c==='Escape')closeModal();
  });
}
function trySafe(){
  if(dig.join('')===dialCfg.target){closeModal();dialCfg.ok()}
  else{sfx.bad();$('safeMsg').textContent='The dials click. Nothing moves.'}
}
function openSafe(){openRotary('The iron safe','763',safeOpened)}
const RHYME='First the blood that stained these stones,\nThen the bone that lies below,\nThen the moon that watched alone,\nLast the ash where embers go.';
function safeOpened(){
  S.safe=true;heal();sfx.solve();addNote('Vellum scrap',RHYME);shake=.25;
  showNote('Vellum scrap','The safe swings open. Inside lies a single scrap of vellum, written in a shaking hand:\n\n'+RHYME+'\n\nBelow the altar stand four candles, waiting.');
}


/* ================= CYCLE 02: CELL KEYPADS ================= */
let cellAnswer='',cellSuccess=null;
function openCellEntry(k,success){
  cellAnswer=CODES[k];cellSuccess=success;
  $('cellTitle').textContent='Cell '+ 'ABCD'[k];
  $('cellEntry').value='';$('cellFeedback').textContent='';
  openModal('cellEntryModal',code=>{
    if(code==='Escape'||code==='KeyE'){closeModal();return}
    if(code==='Enter'){tryCellEntry();return}
    if(/^(Digit|Numpad)[0-9]$/.test(code)) $('cellEntry').focus();
  });
  $('cellEntry').focus();
}
function tryCellEntry(){
  const val=$('cellEntry').value;
  if(val===cellAnswer){const fn=cellSuccess;closeModal();fn()}
  else{sfx.bad();$('cellFeedback').textContent=val.length!==3?'Enter the three-digit timestamp.':'ACCESS DENIED';}
}
$('cellSubmit').onclick=tryCellEntry;
$('cellCancel').onclick=closeModal;

/* ================= CYCLE 02: THREE ROTARY RADIO KNOBS ================= */
let radioDigits=[0,0,0],radioDrag=null,radioSuccess=null;
function radioKnobAngle(value){return (value/10)*Math.PI*2}
function drawRadio(){
  $('radioFrequency').textContent=radioDigits[0]+''+radioDigits[1]+'.'+radioDigits[2]+' MHz';
  for(let i=0;i<3;i++){
    const el=$('radioKnob'+i);
    el.style.setProperty('--rotation',(radioDigits[i]*36)+'deg');
    el.setAttribute('aria-valuenow',radioDigits[i]);
    el.setAttribute('aria-valuetext','Digit '+radioDigits[i]);
    el.querySelector('.radio-knob-number').textContent=radioDigits[i];
  }
}
function openRadioTuner(success){
  radioSuccess=success;radioDigits=[0,0,0];radioDrag=null;
  $('radioFeedback').textContent='';drawRadio();
  openModal('radioTuner',code=>{
    if(code==='Escape'||code==='KeyE')closeModal();
    else if(code==='Enter')tryRadioTuner();
  });
}
function updateRadioKnob(e,i){
  const box=$('radioKnob'+i).getBoundingClientRect();
  const x=e.clientX-(box.left+box.width/2),y=e.clientY-(box.top+box.height/2);
  const a=(Math.atan2(x,-y)+Math.PI*2)%(Math.PI*2);
  const digit=Math.round(a/(Math.PI*2)*10)%10;
  if(radioDigits[i]!==digit){radioDigits[i]=digit;sfx.light();drawRadio()}
}
for(let i=0;i<3;i++){
  const knob=$('radioKnob'+i);
  knob.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    radioDrag=i;knob.setPointerCapture(e.pointerId);updateRadioKnob(e,i);
  });
  knob.addEventListener('pointermove',e=>{if(radioDrag===i)updateRadioKnob(e,i)});
  knob.addEventListener('pointerup',()=>{radioDrag=null});
  knob.addEventListener('pointercancel',()=>{radioDrag=null});
  knob.addEventListener('keydown',e=>{
    if(e.key==='ArrowUp'||e.key==='ArrowRight'||e.key==='ArrowDown'||e.key==='ArrowLeft'){
      e.preventDefault();e.stopPropagation();
      radioDigits[i]=(radioDigits[i]+(e.key==='ArrowUp'||e.key==='ArrowRight'?1:9))%10;
      sfx.light();drawRadio();
    }
  });
}
function tryRadioTuner(){
  if(radioDigits.join('')==='917'){
    const fn=radioSuccess;closeModal();fn();
  }else{sfx.bad();$('radioFeedback').textContent='Only static answers.'}
}
$('radioSubmit').onclick=tryRadioTuner;
$('radioCancel').onclick=closeModal;

/* ================= TAPE LOCKER: TYPE PHOTO NUMBER ================= */
function openTapeLocker(){
  const input=$('tapeNumber');
  input.value='';
  $('tapeMsg').textContent='';
  openModal('tapeLocker',code=>{
    if(code==='Escape'||code==='KeyE'){closeModal();return}
    if(code==='Enter'){tryTapeLocker();return}
    if(/^(Digit|Numpad)[0-9]$/.test(code)) input.focus();
  });
  input.focus();
}
function tryTapeLocker(){
  const answer=$('tapeNumber').value.trim();
  if(answer==='4'){
    closeModal();
    T.tape=true;heal();sfx.solve();
    addNote('The tapes',TAPE);
    showNote('The tapes',TAPE,stageEnd);
  }else{
    $('tapeMsg').textContent=answer?'RECORD NOT FOUND':'ENTER A PHOTOGRAPH NUMBER';
    sfx.bad();
  }
}
$('tapeTry').addEventListener('click',tryTapeLocker);
$('tapeX').addEventListener('click',closeModal);

/* ================= DOLLHOUSE: DRAG THE FURNITURE INTO THE CORNERS ================= */
const DOLL_ITEMS=[{id:'cradle',name:'Cradle'},{id:'wardrobe',name:'Wardrobe'},{id:'bed',name:'Bed'}];
const DHW=560,DHH=400;
/* corner 1: hall by the stairs, corner 2: room with the window, corner 3: room under the roof */
const DROOM=[{x:122,y:178,w:156,h:116},{x:282,y:178,w:156,h:116},{x:206,y:96,w:148,h:66}];
const DTRAY=[[160,358],[280,358],[400,358]];
let dollSlots=[null,null,null];
const DH={cv:null,cx:null,raf:0,held:null,px:0,py:0,sx:0,sy:0,drag:false,moved:false,from:null,snap:[0,0,0],bounce:null};
function dollLabel(id){return DOLL_ITEMS.find(x=>x.id===id)?.name||''}
function dhDrawPiece(c,id,x,y,s,lift){
  const w=id==='wardrobe'?48:74,h=id==='wardrobe'?66:56,k=sprite('dh'+id,w,h,c=>{c.translate(w/2,h);
  if(id==='wardrobe'){
    block(c,-21,-58,42,57,'#5d3820');rect(c,-24,-63,48,6,'#7a4d2c');poly(c,[[-20,-63],[0,-66],[20,-63]],'#6d4327');
    for(const a of[-18,1.5]){panel(c,a,-54,16.5,22,'#74482a');panel(c,a,-30,16.5,24,'#74482a')}circ(c,-3,-31,1.5,'#e0b866');circ(c,3,-31,1.5,'#e0b866');rect(c,-20,-3,5,3,'#2c180c');rect(c,15,-3,5,3,'#2c180c');
  }else if(id==='cradle'){
    c.strokeStyle='#4f311c';c.lineWidth=4;c.beginPath();c.arc(0,-40,37,.85,2.29);c.stroke();
    poly(c,[[-27,-34],[27,-34],[20,-12],[-20,-12]],'#7b5231');for(let i=-3;i<4;i++)line(c,[[i*7,-34],[i*5.500,-12]],'rgba(30,16,6,.6)',1);rect(c,-29,-37,58,4,'#8d6240');
    c.fillStyle='#936a71';c.beginPath();c.moveTo(-28,-35);c.quadraticCurveTo(-34,-55,-6,-53);c.lineTo(-4,-35);c.fill();for(let i=0;i<4;i++)line(c,[[-26+i*6,-36],[-27+i*7,-49]],'rgba(50,20,30,.4)',1);
    c.fillStyle='#d9cdb2';c.beginPath();c.moveTo(-6,-36);c.quadraticCurveTo(10,-44,26,-36);c.fill();
  }else{
    rect(c,-37,-37,6,37,'#5a3820');circ(c,-34,-39,3.500,'#7a4f2d');rect(c,31,-24,6,24,'#5a3820');circ(c,34,-26,3.500,'#7a4f2d');block(c,-32,-17,64,9,'#6d4628');
    rr(c,-30,-25,17,9,3,'#d9cdb2');block(c,-14,-27,45,14,'#5b4a6b','cloth',.9);for(let i=0;i<5;i++)rect(c,-12+i*9,-26,4,12,'rgba(200,170,190,.22)');
  }},{res:3,pad:8,amt:.4});
  c.save();c.translate(x,y);c.scale(s,s);if(lift){c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=14;c.shadowOffsetY=10}else{c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(0,0,w*.46,3.500,0,0,TAU);c.fill()}
  c.drawImage(k.cv,-w/2-k.pad,-h-k.pad,k.w,k.h);c.restore();
}
/* the toy house: slate roof, papered rooms, a real draught of dust */
const dollArt=()=>tile('dollhouse',()=>{
  const cv=mkCv(DHW*2,DHH*2),c=cv.getContext('2d');c.scale(2,2);
  cover(c,'walnut',0,0,DHW,DHH,.6);pool1(c,DHW,DHH,280,190,330);
  rglow(c,280,306,210,'0,0,0',.8);
  /* chimneys, roof */
  for(const x of[150,392]){block(c,x,60,24,70,'#5a3b33','stone');rect(c,x-3,56,30,6,'#473029')}
  c.save();poly(c,[[88,172],[280,20],[472,172]],'#3d3a44');c.clip();for(let y=24;y<176;y+=10)for(let x=60+(y/10%2|0)*9;x<500;x+=18){const t=shade('#4a4652',((x*7+y*13)%11-5)*.035);rr(c,x,y,17,12,[0,0,5,5],t);c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.8;c.stroke()}grain(c,'grit',60,10,440,170,.8);vgrad(c,80,20,400,152,[[0,'rgba(255,220,170,.14)'],[1,'rgba(0,0,0,.35)']]);c.restore();
  line(c,[[84,174],[280,18],[476,174]],'#2a1b12',8);line(c,[[84,172],[280,16],[476,172]],'#7b573a',3);
  /* body */
  block(c,104,166,352,142,'#5b4632');rect(c,98,304,364,9,'#3a2818');rect(c,98,304,364,2,'#8a6642');
  const pat=[(x,y)=>{circ(c,x,y,2,'rgba(90,40,30,.5)');line(c,[[x,y+2],[x,y+7]],'rgba(60,70,40,.5)',1)},(x,y)=>{rect(c,x-1,y-6,1.600,14,'rgba(40,60,70,.4)')},(x,y)=>{poly(c,[[x,y-4],[x+3,y],[x,y+4],[x-3,y]],'rgba(90,40,60,.4)')}];
  DROOM.forEach((r,i)=>{c.save();c.beginPath();c.rect(r.x,r.y,r.w,r.h);c.clip();rect(c,r.x,r.y,r.w,r.h,['#a08a66','#7f9191','#9c7b83'][i]);
    for(let y=r.y+8;y<r.y+r.h;y+=15)for(let x=r.x+8+(y/15%2|0)*7;x<r.x+r.w;x+=15)pat[i](x,y);grain(c,'plaster',r.x,r.y,r.w,r.h,.8);stain(c,r.x,r.y,r.w,r.h,'#3a2412',.6,i+3,.7);
    block(c,r.x,r.y+r.h-15,r.w,15,'#6a4526');rect(c,r.x,r.y+r.h-18,r.w,3,'#4a2f1a');
    vgrad(c,r.x,r.y,r.w,r.h,[[0,'rgba(0,0,0,.6)'],[.3,'rgba(0,0,0,.08)'],[1,'rgba(0,0,0,.12)']]);hgrad(c,r.x,r.y,r.w,r.h,[[0,'rgba(0,0,0,.45)'],[.12,'rgba(0,0,0,0)'],[.88,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.45)']]);c.restore()});
  poly(c,[[206,96],[280,56],[354,96]],'#2c2320');line(c,[[206,96],[280,56],[354,96]],'#6e4b31',3);rect(c,200,92,160,5,'#6e4b31');
  /* stairs, windows */
  for(let s=0;s<7;s++){block(c,124+s*9,284-s*13,11,8+s*13,'#6d4626');rect(c,123+s*9,283-s*13,13,2,'#9a6d42')}line(c,[[126,262],[188,174]],'#3a2414',3);
  vgrad(c,390,192,38,44,[[0,'#16202e'],[1,'#3d5468']]);circ(c,418,202,5,'rgba(220,228,236,.8)');c.strokeStyle='#cdbfa2';c.lineWidth=3;c.strokeRect(390,192,38,44);line(c,[[409,192],[409,236]],'#cdbfa2',2);line(c,[[390,214],[428,214]],'#cdbfa2',2);
  circ(c,280,116,10,'#cdbfa2');circ(c,280,116,7.500,'#2c4052');line(c,[[280,108],[280,124]],'#cdbfa2',1.500);line(c,[[272,116],[288,116]],'#cdbfa2',1.500);
  rect(c,277,166,6,140,'#3f2a19');rect(c,277,166,1.500,140,'#7b573a');rect(c,104,164,352,13,'#4b3320');rect(c,104,164,352,1.500,'#8a6642');
  DROOM.forEach((r,i)=>{const x=r.x+15,y=i===0?r.y+16:r.y+15;brass(c,i===0?r.x+r.w-16:x,y,10);c.fillStyle='#231406';c.font='bold 13px '+F_OLD;c.textAlign='center';c.fillText(i+1,i===0?r.x+r.w-16:x,y+4.500)});
  /* a drawer lined with felt */
  rr(c,88,318,384,78,4,'#24150b');c.save();rr(c,94,323,372,68,2,'#26382d');c.clip();cover(c,'linen',94,323,372,68,.4);rect(c,94,323,372,68,'rgba(20,44,32,.82)');vgrad(c,94,323,372,68,[[0,'rgba(0,0,0,.7)'],[.3,'rgba(0,0,0,.1)'],[1,'rgba(0,0,0,.2)']]);c.restore();
  return cv;
});
function dhDraw(){
  const c=DH.cx,t=performance.now()/1000;c.drawImage(dollArt(),0,0,DHW,DHH);
  DROOM.forEach((r,i)=>{if(DH.held!==null&&dhRoomAt(DH.px,DH.py)===i){c.fillStyle='rgba(255,206,128,.16)';c.fillRect(r.x,r.y,r.w,r.h);c.strokeStyle='rgba(255,220,150,.9)';c.lineWidth=2.500;c.strokeRect(r.x+2,r.y+2,r.w-4,r.h-4)}});
  dollSlots.forEach((id,i)=>{if(!id||DH.held===id)return;const r=DROOM[i],sn=DH.snap[i]||0;dhDrawPiece(c,id,r.x+r.w/2+(i===0?20:i===1?-20:0),r.y+r.h-4-sn*8,i===2?.85:1)});
  DOLL_ITEMS.forEach((it,k)=>{if(dollSlots.includes(it.id)||DH.held===it.id)return;if(DH.bounce&&DH.bounce.id===it.id)return;const [x,y]=DTRAY[k];dhDrawPiece(c,it.id,x,y+28,.8)});
  if(DH.bounce){const b=DH.bounce,f=Math.min(1,(t-b.t)/.3),x=b.x+(b.tx-b.x)*f,y=b.y+(b.ty-b.y)*f-Math.sin(f*3.14)*20;dhDrawPiece(c,b.id,x,y,.8);if(f>=1)DH.bounce=null}
  if(DH.held!==null)dhDrawPiece(c,DH.held,DH.px,DH.py+26,1,true);
}
function dhLoop(){
  if(!modal||modal.id!=='dollhouse'){DH.raf=0;if(DH.held!==null)dhCancel();return}
  for(let i=0;i<3;i++)if(DH.snap[i]>0)DH.snap[i]=Math.max(0,DH.snap[i]-.1);
  dhDraw();DH.raf=requestAnimationFrame(dhLoop);
}
function dhRoomAt(x,y){for(let i=0;i<3;i++){const r=DROOM[i];if(x>=r.x&&x<=r.x+r.w&&y>=r.y-10&&y<=r.y+r.h+10)return i}return -1}
function dhPieceAt(x,y){
  for(let i=0;i<3;i++){const id=dollSlots[i];if(!id)continue;const r=DROOM[i];if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)return {id,from:i}}
  for(let k=0;k<3;k++){const id=DOLL_ITEMS[k].id;if(dollSlots.includes(id))continue;const [tx,ty]=DTRAY[k];if(Math.abs(x-tx)<50&&Math.abs(y-ty)<34)return {id,from:null}}
  return null;
}
function dhPos(e){const r=DH.cv.getBoundingClientRect();DH.px=(e.clientX-r.left)*DHW/r.width;DH.py=(e.clientY-r.top)*DHH/r.height}
function dhPick(id,from){DH.held=id;DH.from=from;if(from!=null)dollSlots[from]=null;sfx.lift();$('dollMsg').textContent='You lift the little '+dollLabel(id).toLowerCase()+'.'}
function dhCancel(){const id=DH.held;if(id===null)return;if(DH.from!=null&&!dollSlots[DH.from])dollSlots[DH.from]=id;DH.held=null;DH.from=null}
function dhToTray(id){const k=DOLL_ITEMS.findIndex(x=>x.id===id);DH.bounce={id,x:DH.px,y:DH.py+26,tx:DTRAY[k][0],ty:DTRAY[k][1]+28,t:performance.now()/1000}}
function dhDropAt(i){
  const id=DH.held;if(id===null)return;
  if(i<0){DH.held=null;DH.from=null;dhToTray(id);sfx.light();$('dollMsg').textContent='You set the '+dollLabel(id).toLowerCase()+' back on the felt.';return}
  const displaced=dollSlots[i];
  dollSlots[i]=id;DH.snap[i]=1;
  if(displaced){if(DH.from!=null)dollSlots[DH.from]=displaced;else{DH.px=DROOM[i].x+DROOM[i].w/2;DH.py=DROOM[i].y+40;dhToTray(displaced)}}
  DH.held=null;DH.from=null;sfx.light();
  $('dollMsg').textContent='The '+dollLabel(id).toLowerCase()+' goes into corner '+(i+1)+'.'+(dollSlots.every(Boolean)?' Turn the key when you are ready.':'');
}
function renderDollhouse(){
  if(DH.cv)return;
  const host=$('dollSlots');host.innerHTML='';host.className='';
  const cv=DH.cv=document.createElement('canvas');
  cv.className='bench';cv.style.cssText='aspect-ratio:560/400;--ar:1.4';
  host.appendChild(cv);const tray=$('dollTray');if(tray)tray.style.display='none';
  const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=DHW*dpr;cv.height=DHH*dpr;DH.cx=cv.getContext('2d');DH.cx.setTransform(dpr,0,0,dpr,0,0);
  cv.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;dhPos(e);
    if(DH.held!==null){dhDropAt(dhRoomAt(DH.px,DH.py));return}
    const p=dhPieceAt(DH.px,DH.py);if(!p)return;
    dhPick(p.id,p.from);DH.drag=true;DH.moved=false;DH.sx=DH.px;DH.sy=DH.py;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';
  });
  cv.addEventListener('pointermove',e=>{dhPos(e);if(DH.drag&&Math.hypot(DH.px-DH.sx,DH.py-DH.sy)>10)DH.moved=true});
  cv.addEventListener('pointerup',e=>{if(!DH.drag)return;DH.drag=false;cv.style.cursor='grab';dhPos(e);if(DH.moved)dhDropAt(dhRoomAt(DH.px,DH.py))});
  cv.addEventListener('pointercancel',()=>{DH.drag=false;dhCancel()});
}
function openDollhouse(){
  dollSlots=[null,null,null];DH.held=null;DH.from=null;DH.bounce=null;DH.snap=[0,0,0];
  $('dollMsg').textContent='Three tiny pieces of furniture, three empty corners.';
  renderDollhouse();
  openModal('dollhouse',c=>{
    if(c==='Escape'){closeModal();return}
    if(c==='Enter'){tryDollhouse();return}
    const m=/^(?:Digit|Numpad)([1-3])$/.exec(c);if(!m)return;const i=+m[1]-1;
    if(DH.held===null){const id=DOLL_ITEMS[i].id,from=dollSlots.indexOf(id);dhPick(id,from>=0?from:null);DH.px=DTRAY[i][0];DH.py=DTRAY[i][1]-40}
    else{DH.px=DROOM[i].x+DROOM[i].w/2;DH.py=DROOM[i].y+DROOM[i].h/2;dhDropAt(i)}
  });
  if(!DH.raf)DH.raf=requestAnimationFrame(dhLoop);
}
function tryDollhouse(){
  if(DH.held!==null)dhCancel();
  if(dollSlots.some(x=>!x)){$('dollMsg').textContent='Place all three pieces first.';sfx.bad();return}
  if(dollSlots.join(',')!=='wardrobe,cradle,bed'){
    $('dollMsg').textContent='The miniature lock refuses to turn. Try rearranging the furniture.';
    sfx.bad();return;
  }
  closeModal();T.house=true;heal();sfx.solve();
  say('Click. Across the room, the painted door in the east wall has become a real one.',6);
}
$('dollTry').addEventListener('click',tryDollhouse);
$('dollX').addEventListener('click',closeModal);

