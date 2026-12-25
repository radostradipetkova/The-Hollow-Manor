(()=>{
'use strict';
const W=640,H=384;
const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d');
/* display options live apart from the save, so an old save never loses them */
const OPT={bright:.5,calm:false,vol:.8,voice:true};
try{OPT.calm=matchMedia('(prefers-reduced-motion: reduce)').matches;const o=JSON.parse(localStorage.getItem('hmOpts'));if(o){if(Number.isFinite(o.bright))OPT.bright=Math.max(0,Math.min(1,o.bright));if(Number.isFinite(o.vol))OPT.vol=Math.max(0,Math.min(1,o.vol));for(const k of['calm','voice'])if(typeof o[k]==='boolean')OPT[k]=o[k]}}catch(e){}
function saveOpts(){try{localStorage.setItem('hmOpts',JSON.stringify(OPT))}catch(e){}}
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rdist=(px,py,o)=>Math.hypot(Math.max(o.x-px,0,px-(o.x+o.w)),Math.max(o.y-py,0,py-(o.y+o.h)));
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ================= AUDIO ================= */
let AC=null,master=null,bed=null,wet=null,muted=false,vol=OPT.vol;
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    master=AC.createGain();master.gain.value=muted?0:vol;
    /* a compressor keeps scares loud but never clipped; a short synthetic echo gives the rooms size */
    const sq=AC.createDynamicsCompressor();sq.threshold.value=-20;sq.ratio.value=5;sq.attack.value=.004;sq.release.value=.22;master.connect(sq);sq.connect(AC.destination);
    bed=AC.createGain();bed.connect(master);
    const n=AC.sampleRate*1.8|0,ib=AC.createBuffer(2,n,AC.sampleRate);for(let k=0;k<2;k++){const d=ib.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}
    const cv2=AC.createConvolver();cv2.buffer=ib;wet=AC.createGain();wet.gain.value=.1;wet.connect(cv2);cv2.connect(master);
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=170;lp.connect(bed);
    const g=AC.createGain();g.gain.value=0.07;g.connect(lp);
    [43,43.7,64.5].forEach((f,i)=>{const o=AC.createOscillator();o.type=i<2?'sawtooth':'triangle';o.frequency.value=f;o.connect(g);o.start()});
    const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=0.07;lg.gain.value=0.035;lfo.connect(lg);lg.connect(g.gain);lfo.start();
  }catch(e){AC=null}
}
function tone(f,d,type='sine',v=0.2,slide=0){
  if(!AC||muted)return;
  const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(g);g.connect(master);if(wet)g.connect(wet);o.start(t);o.stop(t+d+0.03);
}
function noise(d,v=0.2,freq=800){
  if(!AC||muted)return;
  const n=Math.floor(AC.sampleRate*d),b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
  const s=AC.createBufferSource();s.buffer=b;
  const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;
  const g=AC.createGain();g.gain.value=v;
  s.connect(f);f.connect(g);g.connect(master);if(wet)g.connect(wet);s.start();
}
const sfx={
  door(){noise(.06,.16,2600);tone(150,.55,'sawtooth',.022,90);setTimeout(()=>{noise(.4,.3,320);tone(64,.3,'sine',.3,-24)},330)},
  pick(){tone(660,.5,'sine',.15);tone(990,.7,'sine',.08)},
  solve(){[392,494,587,784].forEach((f,i)=>setTimeout(()=>tone(f,.8,'triangle',.12),i*140))},
  bad(){tone(120,.5,'sawtooth',.12,-60)},
  scare(){noise(.9,.5,3000);tone(70,1,'sawtooth',.25,-40);tone(900,.5,'square',.08,-600)},
  beat(){tone(62,.16,'sine',.5,-25);setTimeout(()=>tone(54,.18,'sine',.4,-20),170)},
  lift(){noise(.12,.07,900);tone(180,.07,'sine',.04,60)},
  light(){noise(.25,.12,2500)},
  step(){tone(60+Math.random()*25,.05,'square',.025)},
  page(){noise(.16,.1,3800);setTimeout(()=>noise(.1,.05,2600),70)},
  bell(){tone(520,.7,'sine',.16);tone(1040,.5,'sine',.05)}
};
function toggleMute(){
  muted=!muted;if(muted)stopVoice();if(master)master.gain.value=muted?0:vol;
  $('bSound').textContent='Sound: '+(muted?'off':'on');
}

/* ================= STATE ================= */
let mode='title',time=0,playTime=0,chapter=1,T={},redMode=false,noteCb=null;
let S,notes,hearts,lit,seq,roomId,player,ghost,invuln,shake,flash,fade,roomT,lightsOut,eventT,beatT,stepT,doorCool,near,msgT,modal;
const keys={};
const STANDS=[{col:'gray',c:'#8a8a92'},{col:'red',c:'#c0392b'},{col:'blue',c:'#6fa0e0'},{col:'white',c:'#ebe6d8'}];
const SOL=['red','white','blue','gray'];

function reset(){chapter=1;T={};redMode=false;
  S={diary:false,page:false,brass:false,safe:false,iron:false,clock:false,altar:false,clockHour:12};
  notes=[];hearts=3;lit=[false,false,false,false];seq=[];
  roomId='foyer';player={x:320,y:250,dir:'up',step:0,moving:false};
  ghost={on:false,x:0,y:0,a:0,ph:0,life:0,timer:Infinity};
  invuln=0;shake=0;flash=0;fade=1;roomT=2.5;lightsOut=0;eventT=30;beatT=0;stepT=0;doorCool=0;near=null;msgT=0;modal=null;playTime=0;
  updateHUD();refreshContinue();
}

/* ================= HUD & MESSAGES ================= */
const STN=['The Hollow Manor','The Forgotten Wing','The Underground Laboratory','The Nursery','The Mirror Realm','The Heart of the Manor'];
/* sanity is three candles: lit, or snuffed and smoking */
const candleSvg=on=>'<svg viewBox="0 0 15 34" class="'+(on?'':'off')+'" aria-hidden="true"><path d="M3 33V15q4.500-2.200 9 0v18z" fill="'+(on?'#d9caa2':'#8b8068')+'"/><path d="M3 18q1.300 4 1.700 0M12 33V15l-2.600-.8V33z" fill="rgba(60,36,14,.4)"/><path d="M7.500 14.500v-3.200" stroke="#1c120a" stroke-width="1.200"/>'+(on?'<g class="fl"><ellipse cx="7.500" cy="7" rx="9" ry="10" fill="#ff9a3c" opacity=".16"/><path d="M7.500 0c3.200 4.600 3.600 7 3.300 8.800a3.300 3.300 0 0 1-6.600 0C3.900 7 4.300 4.600 7.500 0z" fill="#ffae4a"/><path d="M7.500 5c1.600 2.400 1.700 3.500 1.600 4.500a1.600 1.600 0 0 1-3.200 0c-.1-1 0-2.100 1.600-4.500z" fill="#fff2c8"/></g>':'<path class="smoke" d="M7.500 10c-3-3 3-4 .4-7" stroke="#b8b0a0" stroke-width="1" fill="none"/>')+'</svg>';
const setHtml=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h}};
const HUDX=[]; /* rooms can add a chip of their own */
function updateHUD(){document.body.dataset.chapter=chapter;$('stageName').textContent=chapter===8?'The Maze Beneath':chapter===7?'Cycle 02: The Changed Hall':'Stage '+chapter+' of 6: '+STN[chapter-1];
  setHtml($('hearts'),[0,1,2].map(i=>candleSvg(i<hearts)).join(''));$('hearts').setAttribute('aria-label','Sanity: '+hearts+' of 3');
  let h='';
  if(S.brass)h+='<span class="chip key">Brass key</span>';
  if(S.iron)h+='<span class="chip key">Iron key</span>';
  {const fc=notes.filter(n=>n.title.startsWith('Fragment')).length;if(fc)h+='<span class="chip key">Fragments '+fc+'/8</span>'}
  if(typeof T!=='undefined'&&T&&T.tags)h+='<span class="chip key">Name tags '+T.tags+'/4</span>';
  if(typeof T!=='undefined'&&T&&T.lp&&!T.lpDone&&T.lp.some(Boolean))h+='<span class="chip key">Letter '+T.lp.filter(Boolean).length+'/4</span>';
  if(typeof T!=='undefined'&&T&&T.dolls&&!T.dollsDone&&T.dolls.some(Boolean))h+='<span class="chip key">Dolls '+T.dolls.filter(Boolean).length+'/5</span>';
  if(typeof T!=='undefined'&&T&&T.obj)h+='<span class="chip key">Objective: '+T.obj+'</span>';
  if(typeof T!=='undefined'&&T&&T.parts&&T.parts.filter(Boolean).length)h+='<span class="chip key">Maze finds '+T.parts.filter(Boolean).length+'/10</span>';
  if(typeof T!=='undefined'&&T&&chapter===3&&T.held!=null)h='<span class="chip key">Holding: bottle '+'ABC'[T.held]+'</span>'+h;
  for(const f of HUDX)h=(f()||'')+h;
  if(notes.length)h+='<span class="chip">'+notes.length+(notes.length>1?' notes':' note')+'</span>';
  const inventory=$('inv'),tags=h.replace(/class="chip( key)?"/g,'class="tag"');
  if(inventory._h!==tags){setHtml(inventory,tags);inventory.scrollLeft=0}
}
function say(t,sec=4){const m=$('msg');m.textContent=t;m.classList.add('show');msgT=sec}
function heal(){if(hearts<3){hearts++;updateHUD()}}
function addNote(title,text){if(!notes.some(n=>n.title===title))notes.push({title,text});updateHUD()}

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

/* ================= TEXT ================= */
const PORTRAIT_TEXT=[
  'A stern man in a black coat. The plate reads: Aldric Vane, master of the house. His eyes seem to follow you.',
  'A woman with a sad smile. Elara Vane. Dust covers every frame in the hall except hers.',
  'A little girl clutching a doll. The nameplate has been scraped away with something sharp.'
];
const DIARY='Aldric has lit the dining table again, candle after candle, as if a feast were coming.\n\nWhen the clock strikes the hour that matches their number, the house will listen. I have hidden the cellar key where time itself is kept.\n\nThe hearth remembers the order of the colored books beside it. Press them as it says, and the shelf will show you what I hid.\n\nIf you read this, do not let it see you hesitate.';
const PAGE='The vault beneath the house answers to three numbers, in this order:\n\nI. The hour the clock must show.\nII. The chairs that wait at the table.\nIII. The portraits in the entrance hall.\n\nSet them true and the iron safe will open.';
const WHISPERS=['"...stay..."','"She is still here."','"Count them. Count them all."','"It is so cold down here."','"Behind you."'];

function hint(){if(chapter===2)return hint2();if(chapter===3)return hint3();if(chapter===4)return hint4();if(chapter===5)return hint5();if(chapter===6)return hint6();if(chapter===7)return hint7();if(chapter===8)return hint8();
  let t;
  if(!S.brass){
    t=!S.diary?'Search the library. Desks and shelves keep secrets.':'The diary speaks of candles and a clock. Both are in the dining room. Count carefully.';
  }else if(!S.safe){
    t=!S.page?(S.books?'A book in the library now sticks out from the shelf. Look for a glint.':'The library hearth has a rhyme about the colored books on the left shelf. Press them in order.'):'Three numbers in order: the clock hour, the chairs, the portraits. The safe is in the cellar.';
  }else if(!S.iron){
    t='Read the vellum scrap in your journal (J). Light the four candles in the order of the rhyme.';
  }else{
    t='The iron key fits the front door in the entrance hall.';
  }
  say('Hint: '+t,6);
}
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
/* ================= ART: FURNITURE =================
   Each drawing keeps the footprint of the object it belongs to. Still parts are baked into sprites
   with stamp(); only what moves or changes is drawn every frame. */
const OAK='#6b452a',WAL='#4c2f1e',PINE='#8a6238',IRON='#4b5054',SLATE='#56606a';
/* a pickup: something small and real, with a glint to find it by */
const GLOW=[]; /* filled while objects draw, spent by the light pass, so glints survive the dark */
function gleam(c,x,y,ph=0,col='255,238,190'){if(c===ctx)GLOW.push([x,y,ph,col]);else gleamDraw(c,x,y,ph,col)}
function gleamDraw(c,x,y,ph,col){
  const p=(time*.7+ph)%1.9,k=p<.9?Math.sin(p/.9*Math.PI):0;
  c.save();c.globalCompositeOperation='lighter';rglow(c,x,y,15,col,.2+.2*k);
  if(k>0){c.globalAlpha=k;c.fillStyle='rgb('+col+')';c.translate(x,y);c.rotate(p*.5);for(let i=0;i<2;i++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(-6.5*k,0);c.quadraticCurveTo(0,0,0,-.9);c.quadraticCurveTo(0,0,6.5*k,0);c.quadraticCurveTo(0,0,0,.9);c.fill()}}
  c.restore();
}
/* state lamp: shape changes with state too, so it never relies on colour alone */
function lampDot(c,x,y,on,r=2.6,col){circ(c,x,y,r+1.1,'#0d0e10');const k=col||(on?'127,227,160':'190,66,52');circ(c,x,y,r,'rgba('+k+','+(on?.95:.6)+')');if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,x,y,r*5,k,.5);c.restore()}circ(c,x-r*.3,y-r*.35,r*.3,'rgba(255,255,255,.75)')}
const legs=(c,w,y,h,col,ins=3)=>{for(const x of[ins,w-ins-4])block(c,x,y,4,h,col,'wood',.6)};
/* ---------- manor ---------- */
function drawRocker(c,o){
  const x=o.x+22,y=o.y+40,a=Math.sin(time*(1.4+(T.dread||0)*.5))*(.04+(T.dread||0)*.018),pale=roomId==='nursery';
  oval(c,x,y+2,21,5,'rgba(0,0,0,.45)');c.save();c.translate(x,y);c.rotate(a);
  stamp(c,'rock'+pale,-20,-48,40,52,d=>{const k=pale?'#8f7359':'#5d3d26';d.translate(20,48);
    d.strokeStyle=shade(k,-.4);d.lineWidth=2.8;d.beginPath();d.moveTo(-19,-1);d.quadraticCurveTo(0,7,19,-1);d.stroke();
    for(const s of[-1,1]){line(d,[[s*13,-14],[s*14,2]],shade(k,-.25),3);line(d,[[s*14,-44],[s*13.4,-14]],k,3.4);circ(d,s*14,-45,2.3,k)}
    for(let i=-2;i<3;i++)line(d,[[i*4.6,-41],[i*4.6,-17]],shade(k,-.1),1.7);
    rr(d,-15,-46,30,6.4,3,k);block(d,-15.5,-18,31,8,shade(k,.06),'wood',.8);rect(d,-15.5,-10.4,31,2.4,shade(k,-.5));
    for(const s of[-1,1])line(d,[[s*14,-28],[s*18,-27],[s*17.5,-15]],shade(k,.05),2.6);
    rr(d,-11,-20.6,22,5,2.4,pale?'#a5848c':'#6a2a30');oval(d,0,-18.6,7,1.5,'rgba(0,0,0,.3)')},{pad:8});
  c.restore();
}
function drawPlant(c,o){
  stamp(c,'roses',o.x,o.y,40,40,(d)=>{oval(d,20,38,17,4,'rgba(0,0,0,.4)');
    oval(d,20,16,17,6,OAK);grain(d,'wood',3,10,34,12,.8);oval(d,20,15,15,4.8,shade(OAK,.1));line(d,[[20,20],[20,34]],shade(OAK,-.2),4);for(const s of[-1,0,1])line(d,[[20,32],[20+s*12,38]],shade(OAK,-.3),3);
    const g=d.createLinearGradient(12,0,28,0);g.addColorStop(0,'#2c3f4a');g.addColorStop(.35,'#8fa9b1');g.addColorStop(1,'#233039');d.fillStyle=g;d.beginPath();d.moveTo(16,-4);d.bezierCurveTo(9,4,12,14,16,16);d.lineTo(24,16);d.bezierCurveTo(28,14,31,4,24,-4);d.closePath();d.fill();line(d,[[22,-3],[19,4],[23,9],[21,15]],'#0c1216',.9);
    const r=rng(5);for(let i=0;i<8;i++){const a=-2.5+i*.62,l=14+r()*9,x=20+Math.sin(a*.62)*l*.9,y=-4-l*.75;d.strokeStyle='#3a3a26';d.lineWidth=1;d.beginPath();d.moveTo(20,-3);d.quadraticCurveTo(20,y+6,x,y);d.stroke();oval(d,x-3,y+5,2.6,1.2,'#39442b',.8);for(let k=0;k<5;k++)oval(d,x+Math.cos(k*1.3)*1.7,y+Math.sin(k*1.3)*1.4,2.2,1.6,k%2?'#4d1119':'#6e1e28',k);circ(d,x,y,1,'#2a0a0e')}
    for(const[x,y]of[[8,36],[30,37],[14,17]])oval(d,x,y,2,1,'#6e1e28',x)},{pad:26});
  const p=(time*.32)%1;if(p<.8){const k=p/.8;c.save();c.globalAlpha=Math.min(1,(1-k)*3);oval(c,o.x+28+Math.sin(k*9)*5,o.y-14+k*50,2,1.1,'#7d2630',k*8);c.restore()}
}
/* fire as rising, cooling gas: soft blobs that shrink, drift and redden */
const BLOB=[['255,236,170','255,170,60'],['255,176,66','255,96,20'],['236,84,22','150,30,8']].map(([a,b])=>()=>tile('blob'+a,()=>{const cv=mkCv(64,64),c=cv.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba('+a+',.95)');g.addColorStop(.4,'rgba('+b+',.5)');g.addColorStop(1,'rgba('+b+',0)');c.fillStyle=g;c.fillRect(0,0,64,64);return cv}));
function fireBody(c,x,y,w,h,k=1){
  for(let i=0;i<30;i++){const s=(i*.618)%1,p=(time*(.85+s*.5)+i*.37)%1,e=1-Math.abs(s-.5)*1.5,r=(9.5-p*6.4)*(.7+s*.5)*Math.min(1,w/40),px=x+(s-.5)*w*(1-p*.5)+Math.sin(time*4+i*2+p*5)*3*p,py=y-2-p*h*e*k;c.globalAlpha=(p<.12?p/.12:1-p)*.62;c.drawImage(BLOB[p<.28?0:p<.6?1:2](),px-r,py-r*1.5,r*2,r*3)}c.globalAlpha=1;
}
function drawFire(c){
  stamp(c,'grate',286,30,68,36,d=>{for(let i=0;i<3;i++){d.save();d.translate(14+i*17,25-(i%2)*3);d.rotate((i-1)*.12);block(d,-11,-4,24,7.5,'#2a1a12','wood',1);oval(d,13,0,2.2,3.7,'#5e4028');d.restore()}
    for(let x=8;x<62;x+=7.4)rect(d,x,17,2,14,'#17181b');rect(d,5,18,58,2.4,'#24262a');rect(d,5,28,58,2.6,'#24262a');for(const x of[5,61]){rect(d,x,10,3,24,'#2d3034');brass(d,x+1.5,9,2.6)}},{pad:4});
  c.save();c.beginPath();c.moveTo(288,64);c.lineTo(288,34);c.quadraticCurveTo(320,18,352,34);c.lineTo(352,64);c.clip();c.globalCompositeOperation='lighter';
  rglow(c,320,52,38,'255,96,24',.5+.08*Math.sin(time*7));
  fireBody(c,320,57,46,30);
  for(let i=0;i<6;i++){const p=(time*.6+i*.37)%1;c.globalAlpha=1-p;circ(c,302+i*7+Math.sin(p*9+i)*4,54-p*30,.7,'#ffc76a')}
  c.restore();
}
function drawBook(c,o){
  if(S.page){stamp(c,'bookgap',o.x,o.y,20,46,d=>{rect(d,1,6,16,30,'#060302')},{pad:2,tex:null,lit:0});return}
  stamp(c,'bookred',o.x,o.y,20,46,d=>{rect(d,3,40,17,3,'rgba(0,0,0,.6)');hgrad(d,2,2,15,39,[[0,'#3c0a14'],[.35,'#93253a'],[1,'#420b15']]);for(const y of[6,12,30,36])rect(d,2,y,15,1.4,'#c9a24a');damask(d,9.5,21,.62,'#c9a24a')},{pad:5,tex:'cloth'});
  gleam(c,o.x+14,o.y+9,.3);
}
function drawDesk(c,o){
  stamp(c,'desk',o.x,o.y,o.w,o.h,(d,w,h)=>{
    carcass(d,w,h,22,'#6f4527',{lift:4});for(const x of[5,w-41]){panel(d,x,h-20,36,8.4);panel(d,x,h-10,36,8);brass(d,x+18,h-16,1.4);brass(d,x+18,h-6,1.4)}rect(d,44,h-20,32,20,'#130a06');
    rr(d,20,0,62,24,1.5,'#2d4034');grain(d,'cloth',20,0,62,24,.6);d.strokeStyle='#a98440';d.lineWidth=.6;d.strokeRect(21.5,1.5,59,21);
    openBook(d,32,3,34,19);sheet(d,84,9,11,14,{rot:.3,lines:5});sheet(d,5,6,10,13,{rot:-.25,lines:4});
    circ(d,76,6,2.8,'#15171c');line(d,[[77,5],[86,-6]],'#cfc6ae',1);rect(d,91,12,9,2,'#8a6a34');rr(d,93,2,5,11,1,'#8a6a34')},{pad:10});
  rglow(c,o.x+95.5,o.y-5,16,'255,200,110',.35);flame(c,o.x+95.5,o.y-1,1);c.strokeStyle='rgba(220,235,240,.35)';c.lineWidth=.8;c.beginPath();c.ellipse(o.x+95.5,o.y-6,3.6,7.5,0,0,TAU);c.stroke();
}
function drawArmchair(c,o){
  stamp(c,'arm',o.x,o.y,o.w,o.h,(d,w,h)=>{const k='#6d2c33';
    for(const x of[2,w-7])rect(d,x,h-5,5,6,WAL);
    rr(d,3,-12,w-6,38,[15,15,4,4],shade(k,-.12));grain(d,'cloth',3,-12,w-6,38,.8);for(let j=0;j<3;j++)for(let i=0;i<4-j%2;i++){const x=14+i*9.4+(j%2)*4.7,y=-3+j*8.4;circ(d,x,y,3.6,'rgba(0,0,0,.2)');circ(d,x,y,1,'#b98f42')}
    d.strokeStyle='#4c2f1e';d.lineWidth=2.2;d.beginPath();d.roundRect(3,-12,w-6,38,[15,15,4,4]);d.stroke();
    rr(d,8,22,w-16,20,4,shade(k,.08));oval(d,w/2,30,13,6,'rgba(0,0,0,.26)');rr(d,6,39,w-12,14,2,shade(k,-.36));
    for(const x of[-4,w-9]){rr(d,x,12,13,h-16,6,k);rr(d,x+1.6,13,9.8,8,4,shade(k,.16));grain(d,'cloth',x,12,13,h-16,.7);rr(d,x+2,h-14,9,10,2,shade(k,-.4))}
    for(let x=8;x<w-8;x+=3)rect(d,x,h-5,1.4,4,'#b98f42')},{pad:18});
}
const TABLE_WAX=[0,3,1,4,2,3,1];
function drawTable(c,o){
  stamp(c,'table',o.x,o.y,o.w,o.h,(d,w,h)=>{
    rect(d,0,50,w,14,'#3a0f16');for(let x=0,i=0;x<w;x+=12,i++)hgrad(d,x,48,12,15+(i%2)*2,[[0,'#2a0a10'],[.45,'#7c2a33'],[1,'#2a0a10']]);
    rr(d,-3,-4,w+6,56,2,'#7a2932');grain(d,'cloth',-3,-4,w+6,56,1);d.strokeStyle='#b08d54';d.lineWidth=1;d.strokeRect(1,0,w-2,48);for(let x=12;x<w;x+=18)damask(d,x,24,.95,'rgba(176,90,80,.28)');
    for(let i=0;i<7;i++){const x=22+i*32;oval(d,x,41,11,5,'rgba(0,0,0,.35)');oval(d,x,40,10.4,4.6,'#c9c3b2');oval(d,x,39.6,7,3,'#a9a292');line(d,[[x-13,37],[x-13,44]],'#b9b7ac',.9);line(d,[[x+13,37],[x+13,44]],'#b9b7ac',.9)}
    for(const x of[38,102,166,214]){oval(d,x,8,10,4,'#6f6f72');oval(d,x,7,9,3.2,'#a3a2a0');for(let k=0;k<4;k++)circ(d,x-4+k*2.7,5.6,2,['#3c2a1a','#4d3a1e','#2b2a18'][k%3])}
    for(const x of[70,134,198]){poly(d,[[x-2.6,5],[x+2.6,5],[x+.6,12],[x-.6,12]],'rgba(200,215,215,.4)');line(d,[[x,12],[x,17]],'rgba(200,215,215,.5)',.8);oval(d,x,17,2.6,1,'rgba(200,215,215,.5)')}
    for(let i=0;i<7;i++){const x=22+i*32;oval(d,x,32,6.6,2.6,'#8a6a34');oval(d,x,31,4.6,1.7,'#d9ceb2');candle(d,x,14+TABLE_WAX[i],17-TABLE_WAX[i],'#e2d7ba',2.6)}},{pad:8});
  for(let i=0;i<7;i++)flame(c,o.x+22+i*32,o.y+13+TABLE_WAX[i],1.05);
}
function drawChair(c,o,bottom){
  stamp(c,'chair'+bottom,o.x,o.y,o.w,o.h,(d,w,h)=>{const k='#50301c';
    const back=(y)=>{rr(d,1,y,w-2,24,[7,7,1,1],k);rr(d,5,y+4,w-10,16,[4,4,0,0],'#6d2a31');grain(d,'cloth',5,y+4,w-10,16,.8);d.strokeStyle='rgba(255,220,170,.22)';d.lineWidth=.8;d.beginPath();d.roundRect(1.4,y+.4,w-2.8,23,[7,7,1,1]);d.stroke();circ(d,w/2,y-.4,2.4,shade(k,.2))};
    if(!bottom){back(-12);rr(d,2,10,w-4,15,3,'#7a323a');grain(d,'cloth',2,10,w-4,15,.8);rect(d,2,24,w-4,4,shade(k,-.2));for(const x of[2,w-6])rect(d,x,27,4,6,shade(k,-.35))}
    else{rr(d,2,0,w-4,14,3,'#7a323a');back(7);for(const x of[2,w-6])rect(d,x,30,4,4,shade(k,-.35))}},{pad:16});
}
function clockCase(c,hands,still){
  stamp(c,'lclock',536,6,48,104,(d,w,h)=>{oval(d,24,103,27,5,'rgba(0,0,0,.5)');
    block(d,3,88,42,15,WAL,'wood',.8);panel(d,8,91,32,8);block(d,8,42,32,48,shade(WAL,.08),'wood',.9,1);rr(d,13,47,22,40,2,'#0b0705');d.strokeStyle='#a98440';d.lineWidth=.8;d.strokeRect(13,47,22,40);
    block(d,4,4,40,40,WAL,'wood',.8);poly(d,[[2,5],[10,-5],[24,-9],[38,-5],[46,5]],shade(WAL,.1));brass(d,24,-10,2.8);brass(d,3,3,2);brass(d,45,3,2);
    circ(d,24,24,16.4,'#8a6a34');circ(d,24,24,14.8,'#e6dcc0');const g=d.createRadialGradient(24,24,5,24,24,15);g.addColorStop(0,'rgba(120,80,30,0)');g.addColorStop(1,'rgba(90,60,20,.45)');d.fillStyle=g;d.beginPath();d.arc(24,24,14.8,0,TAU);d.fill();
    d.fillStyle='#1c130b';d.font='bold 4.6px '+F_OLD;d.textAlign='center';d.textBaseline='middle';['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>{const a=i*TAU/12;d.save();d.translate(24+Math.sin(a)*11.6,24-Math.cos(a)*11.6);d.rotate(a);d.fillText(n,0,0);d.restore()})},{pad:14,lit:.3});
  const hand=(a,l,wd)=>{c.save();c.translate(560,30);c.rotate(a);poly(c,[[-wd,1.6],[0,-l],[wd,1.6]],'#140d08');c.restore()};
  if(hands){hand(hands[0],7,1.4);hand(hands[1],11,.9)}circ(c,560,30,1.3,'#8a6a34');
  const a=still?0:Math.sin(time*2.6)*.17;c.save();c.beginPath();c.rect(549,53.5,22,39);c.clip();c.translate(560,50);c.rotate(a);line(c,[[0,0],[0,33]],'#b98f42',1);brass(c,0,35,5);c.restore();
  hgrad(c,549,53.5,22,39,[[0,'rgba(255,255,255,.12)'],[.4,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.06)']]);
}
const drawClock=c=>clockCase(c,[(S.clockHour%12)*Math.PI/6,0]);
const drawClock2=c=>clockCase(c,T.clock2?[130*Math.PI/180,120*Math.PI/180]:null,!T.clock2);
function drawCabinet(c,o){
  stamp(c,'cabinet',o.x,o.y,o.w,o.h,(d,w,h)=>{
    block(d,2,-56,w-4,50,shade(OAK,-.15),'wood',.8);rect(d,7,-51,w-14,42,'#140b07');block(d,-2,-60,w+4,5.4,OAK,'wood',.7);
    for(const y of[-31,-11])block(d,7,y,w-14,2.6,shade(OAK,.05),'wood',.6);
    for(let i=0;i<5;i++){const x=15+i*16.6;if(i!==3){circ(d,x,-40,7.4,'#8d9390');circ(d,x,-40,6.4,'#c9c7b8');ring(d,x,-40,4.6,4.6,'#4d6a7a',.8)}if(i!==1){circ(d,x,-19,6.8,'#b3af9f');ring(d,x,-19,4.2,4.2,'#7a3a35',.8)}}
    circ(d,64.8,-40,6.6,'#f2efe4');ring(d,64.8,-40,4.6,4.6,'#4d6a7a',.8);
    hgrad(d,7,-51,w-14,42,[[0,'rgba(255,255,255,.1)'],[.2,'rgba(255,255,255,.02)'],[.24,'rgba(255,255,255,.12)'],[.5,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,.06)']]);rect(d,w/2-1.6,-51,3.2,42,OAK);
    carcass(d,w,h,28,OAK);panel(d,5,h-25,40,21);panel(d,w-45,h-25,40,21);brass(d,w/2-5,h-15,1.6);brass(d,w/2+5,h-15,1.6);
    oval(d,22,3,12,4,'#8e8b80');oval(d,22,1.6,11,3.4,'#c9c7b8');rr(d,62,-8,11,13,4,'#5d7079');circ(d,67.5,-9,2,'#5d7079');oval(d,48,4,7,2.6,'#8a6a34')},{pad:64});
}
function drawSafe(c){
  const op=!!S.safe;
  stamp(c,'safe'+op,48,32,72,80,(d,w,h)=>{
    oval(d,36,80,40,5,'rgba(0,0,0,.5)');block(d,0,0,w,h,'#4a5053','metal',1);rr(d,3,3,w-6,h-8,3,'#2c3033');for(const x of[5,w-11])rect(d,x,h-5,7,6,'#1a1c1e');
    if(op){rect(d,8,8,w-16,h-18,'#050607');block(d,10,38,w-20,3,'#3c4144','metal',.8);vgrad(d,8,8,w-16,12,[[0,'rgba(0,0,0,.9)'],[1,'rgba(0,0,0,0)']]);sheet(d,22,52,18,12,{rot:.2,lines:2,col:'#9a8d6b'});
      d.save();d.transform(1,.16,0,1,w-5,0);block(d,0,4,17,h-14,'#596064','metal',1);panel(d,3,9,11,h-26);for(const y of[18,36,54])rect(d,-2.4,y,4,4,'#a7abaa');d.restore()}
    else{block(d,7,7,w-14,h-16,'#5a6165','metal',1);panel(d,10,10,w-20,h-22);for(const[a,b]of[[10,10],[w-10,10],[10,h-12],[w-10,h-12]])screw(d,a,b,1.7);plate(d,w/2-13,13,26,6.4,'VANE',4.6);
      circ(d,36,39,14.4,'#15181a');circ(d,36,38.4,12.6,'#8b9092');circ(d,36,38.4,9.4,'#2a2e31');d.strokeStyle='#e0ded4';d.lineWidth=.7;for(let i=0;i<30;i++){const a=i*TAU/30,l=i%5?1.3:2.6;d.beginPath();d.moveTo(36+Math.cos(a)*12.2,38.4+Math.sin(a)*12.2);d.lineTo(36+Math.cos(a)*(12.2-l),38.4+Math.sin(a)*(12.2-l));d.stroke()}circ(d,36,38.4,4.4,'#a7abaa');circ(d,35.2,37.4,1.7,'#e8e8e4');poly(d,[[36,24],[34.4,21.4],[37.6,21.4]],'#b23a32');
      rr(d,46,55,17,4.6,2,'#a98440');brass(d,48,57.3,3.4)}},{pad:24,tex:'metal'});
}
function drawAltar(c,o){
  const op=!!S.altar;
  stamp(c,'altar'+op,o.x,o.y,o.w,o.h,(d,w,h)=>{
    block(d,5,24,w-10,h-24,'#5b5a58','stone',1);for(let i=0;i<5;i++){const x=12+i*30;d.fillStyle='#2a2a2a';d.beginPath();d.moveTo(x,h-2);d.lineTo(x,36);d.quadraticCurveTo(x+12,24,x+24,36);d.lineTo(x+24,h-2);d.fill();oval(d,x+12,38,3.6,4.4,'#77756f');poly(d,[[x+5,h-2],[x+8,42],[x+16,42],[x+19,h-2]],'#6a6863')}
    block(d,-3,h-4,w+6,6,'#4d4c4a','stone',1);block(d,-4,-3,w+8,28,'#85827b','stone',1);rect(d,-4,25,w+8,2,'rgba(0,0,0,.6)');
    d.strokeStyle='rgba(20,18,16,.6)';d.lineWidth=1.2;d.strokeRect(2,1,w-4,20);stain(d,44,0,80,24,'#2a0a0b',.85,8,.35);for(const x of[60,74,96,113])drip(d,x,22,12+x%11,'#4a1012',2.4);
    if(op){poly(d,[[54,3],[118,3],[112,19],[60,19]],'#050506');rect(d,60,15,52,4,'#1c1b1a');d.save();d.translate(134,10);d.rotate(.14);block(d,-20,-9,40,17,'#96938b','stone',1);d.restore()}
    else{line(d,[[84,2],[84,20]],'rgba(15,12,12,.85)',2.2);line(d,[[72,8],[96,8]],'rgba(15,12,12,.85)',2.2);ring(d,84,11,16,8,'rgba(15,12,12,.6)',1)}},{pad:12});
}
const WAX=['#85858c','#b23327','#5f8fd0','#eee8d8'],WAXF=['rgba(214,214,226,.95)','rgba(255,92,56,.95)','rgba(116,166,255,.95)','rgba(255,250,232,.95)'];
function drawStand(c,o,i){
  stamp(c,'stand'+i,o.x,o.y,24,42,d=>{const x=12;oval(d,x,40,11,3.6,'rgba(0,0,0,.5)');for(const s of[-1,0,1])line(d,[[x,32],[x+s*9,39]],'#26282b',2.4);line(d,[[x,36],[x,14]],'#33363a',3);ring(d,x,26,3.4,2.4,'#4b5054',1.4);oval(d,x,13,9,3.4,'#23252a');oval(d,x,12,8,2.8,'#5d6267');
    candle(d,x,-3,15.5,WAX[i],4);for(const[a,h]of[[-3.4,9],[2.4,6]])oval(d,x+a,8+h*.2,1.1,h*.45,shade(WAX[i],.1))},{pad:14,amt:.3});
  if(lit[i])flame(c,o.x+12,o.y-4,1.35,WAXF[i]);
}
function drawCrates(c,o){
  stamp(c,'crates',o.x,o.y,o.w,o.h,(d,w,h)=>{
    const crate=(x,y,cw,ch,k)=>{block(d,x,y,cw,11,shade(k,.14),'wood',1);block(d,x,y+11,cw,ch-11,shade(k,-.22),'wood',1);for(let i=1;i<4;i++){rect(d,x,y+11+i*(ch-11)/4,cw,1,'rgba(0,0,0,.6)');rect(d,x+i*cw/4,y,1,11,'rgba(0,0,0,.5)')}for(const a of[x,x+cw-5])block(d,a,y+11,5,ch-11,k,'wood',.8,1);line(d,[[x+6,y+ch-3],[x+cw-6,y+13]],shade(k,-.05),4);for(const a of[x+2.5,x+cw-2.5])for(const b of[y+14,y+ch-4])circ(d,a,b,.8,'#15100b')};
    crate(0,8,46,48,'#6a4a2c');crate(44,20,36,36,'#5a3f27');crate(10,-18,36,32,'#75522f');d.fillStyle='rgba(20,12,8,.7)';d.font='bold 7px '+F_TYPE;d.fillText('VANE',14,8)},{pad:24});
}
function drawBarrel(c,o){
  stamp(c,'barrel',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h-1,w*.55,5,'rgba(0,0,0,.5)');const body=()=>{d.beginPath();d.moveTo(3,2);d.quadraticCurveTo(-3,h/2,3,h-3);d.quadraticCurveTo(w/2,h+3,w-3,h-3);d.quadraticCurveTo(w+3,h/2,w-3,2);d.closePath()};
    d.save();body();d.clip();hgrad(d,-2,-4,w+4,h+8,[[0,'#26170d'],[.35,'#80572f'],[1,'#22140b']]);grain(d,'wood',-2,-4,w+4,h+8,1,0,0,1);for(let x=4;x<w;x+=6)rect(d,x,0,.9,h,'rgba(0,0,0,.45)');for(const y of[8,h-13])hgrad(d,-2,y,w+4,4,[[0,'#17181a'],[.35,'#777b7c'],[1,'#141517']]);d.restore();
    oval(d,w/2,2,w/2-2,5,'#5b3c22');oval(d,w/2,2.4,w/2-5,3.6,'#070403');line(d,[[12,4],[18,1]],'#b7ab8b',1.6);line(d,[[20,4],[25,2]],'#a39775',1.4)},{pad:10});
}
/* a child's bed seen from above and in front */
function crib(c,o,key,k,blanket){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,2,-10,w-4,12,k,'wood',.7);for(let x=5;x<w-3;x+=6)rect(d,x,-8,2.2,12,shade(k,.16));rr(d,2,0,w-4,h-14,3,'#cfc4b4');rr(d,6,3,20,h-22,5,'#e6ded0');oval(d,16,h/2-8,6,3.6,'rgba(0,0,0,.16)');
    rr(d,26,1,w-29,h-16,3,blanket);grain(d,'cloth',26,1,w-29,h-16,1);for(let x=32;x<w-4;x+=9)line(d,[[x,3],[x-2,h-17]],'rgba(0,0,0,.2)',1);oval(d,w*.62,h*.3,14,6,'rgba(0,0,0,.18)');
    block(d,0,h-16,w,4,shade(k,.1),'wood',.7);rect(d,2,h-12,w-4,9,'rgba(6,3,5,.8)');for(let x=3;x<w-2;x+=6)block(d,x,h-13,2.6,11,k,'wood',.5);block(d,0,h-3.4,w,4,shade(k,-.1),'wood',.7);for(const x of[0,w-4.4]){block(d,x,-13,4.4,h+12,shade(k,.05),'wood',.6,1);circ(d,x+2.2,-14,3,shade(k,.2))}},{pad:18});
}
function boards(c,o,key='board'){ /* loose floorboard, freshly disturbed */
  stamp(c,key,o.x,o.y,30,16,d=>{rect(d,-2,3,34,11,'#070403');d.save();d.translate(15,8);d.rotate(-.1);block(d,-18,-5,35,8.6,'#8d6440','wood',1);circ(d,-14,-1,.9,'#1a1009');circ(d,13,0,.9,'#1a1009');d.restore()},{pad:6});
  gleam(c,o.x+22,o.y+8,o.x*.013);
}
function scrap(c,o,mirror){ /* torn letter piece */
  stamp(c,'scrap'+(mirror?1:0),o.x,o.y,30,18,d=>{d.save();d.translate(15,10);d.rotate(-.14);poly(d,[[-14,-7],[-4,-8],[2,-6],[14,-8],[13,5],[6,7],[-3,5],[-13,8]],'#d9cba6');d.fillStyle=mirror?'rgba(48,34,24,.8)':'rgba(48,34,24,.26)';for(let i=0;i<4;i++)d.fillRect(-10,-4+i*2.9,18-i*2.4,.9);d.restore()},{pad:6,tex:'paper'});
  gleam(c,o.x+25,o.y+5,o.x*.01);
}
function writingDesk(c,o,key,k,extra){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{carcass(d,w,h,20,k,{lift:3});const n=w>90?3:2,pw=(w-8)/n;for(let i=0;i<n;i++){panel(d,4+i*pw,h-17,pw-4,11);brass(d,4+i*pw+(pw-4)/2,h-11.4,1.4)}extra(d,w,h)},{pad:12});
}
/* ---------- laboratory, machines ---------- */
function steelDesk(c,o,key,extra){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{carcass(d,w,h,20,'#667072',{k:'metal',lift:3});for(const x of[4,w-36]){panel(d,x,h-18,32,7);panel(d,x,h-10,32,7);rect(d,x+11,h-15.4,10,1.6,'#b9bfbc');rect(d,x+11,h-7.4,10,1.6,'#b9bfbc')}rect(d,39,h-18,w-78,18,'#0b0d0e');extra(d,w,h)},{pad:12,tex:'grit'});
}
function drawLocker(c,o){
  const hid=T.hide&&Math.abs(player.x-o.x-18)<60&&Math.abs(player.y-o.y-28)<70;
  stamp(c,'locker',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.6,4,'rgba(0,0,0,.5)');block(d,0,-26,w,h+26,'#4c5c5c','metal',1);rect(d,0,-26,w,5,'#667877');panel(d,3,-18,w-6,h+14);for(let i=0;i<5;i++){rect(d,8,-12+i*4,w-16,1.9,'#06090a');rect(d,8,-10.2+i*4,w-16,.6,'rgba(255,255,255,.18)')}rect(d,w-9,16,3,10,'#a7adab');rect(d,w-9,26,3,1.4,'rgba(0,0,0,.5)');plate(d,10,12,12,5,'',4,'#b9b294');drip(d,7,30,22,'#5a2f14',2);drip(d,24,40,14,'#5a2f14',2.4);rect(d,2,h-4,w-4,4,'#1c2324')},{pad:30,tex:'metal'});
  if(hid){const b=time%3.4<.12;for(const x of[14,21]){if(!b)circ(c,o.x+x,o.y-3.2,.9,'rgba(255,230,190,.95)')}}
}
function drawLure(c,o){
  const a=T.lure>0,j=a?Math.sin(time*40)*.8:0,kind=/valve/.test(o.label)?'valve':/bell/.test(o.label)?'bell':/tea/.test(o.label)?'tea':/bars/.test(o.label)?'bars':/pipes/.test(o.label)?'pipes':/bucket/.test(o.label)?'bucket':'radio';
  c.save();c.translate(j,0);
  stamp(c,'lure'+kind,o.x,o.y,36,32,(d,w,h)=>{
    if(kind==='radio'||kind==='tea'||kind==='bell'){oval(d,18,31,18,4,'rgba(0,0,0,.45)');oval(d,18,12,18,7,OAK);grain(d,'wood',0,5,36,14,.8);line(d,[[18,17],[18,28]],shade(OAK,-.2),4);for(const s of[-1,1])line(d,[[18,26],[18+s*11,31]],shade(OAK,-.3),3)}
    if(kind==='radio'){rr(d,4,-16,28,26,[12,12,2,2],'#6a4427');grain(d,'wood',4,-16,28,26,.9);circ(d,18,-5,7.4,'#2c1d12');for(let i=-6;i<7;i+=2.4)rect(d,18+i,-12,.8,14,'#8f7338');rect(d,9,4,18,3,'#d7b56a');circ(d,8,6,1.8,'#17100b');circ(d,28,6,1.8,'#17100b')}
    else if(kind==='bell'){oval(d,18,9,10,3.6,'#3b2416');const g=d.createLinearGradient(9,0,27,0);g.addColorStop(0,'#5d431a');g.addColorStop(.4,'#f0d592');g.addColorStop(1,'#4c3512');d.fillStyle=g;d.beginPath();d.moveTo(9,8);d.bezierCurveTo(9,-6,27,-6,27,8);d.closePath();d.fill();circ(d,18,-4,2,'#c9a24a')}
    else if(kind==='tea'){rr(d,11,-5,13,13,6,'#c9c7b8');line(d,[[24,0],[30,-4]],'#c9c7b8',2.4);ring(d,9,2,3.4,4,'#c9c7b8',1.6);circ(d,17.5,-6.4,1.8,'#7a3a35');for(const x of[5,31]){oval(d,x,11,4.4,1.8,'#b3af9f');rr(d,x-2.6,6,5.2,4.6,2,'#d8d5c8')}}
    else if(kind==='valve'||kind==='pipes'){vpipe(d,10,-26,h+26,5,'#75613f');vpipe(d,26,-26,h+26,4,'#5d5a52');block(d,2,h-6,32,6,'#3b4043','metal',.8);if(kind==='valve'){ring(d,18,6,10,10,'#a33a2c',3.2);for(let i=0;i<3;i++)line(d,[[18+Math.cos(i*TAU/3)*9,6+Math.sin(i*TAU/3)*9],[18,6]],'#a33a2c',2.4);circ(d,18,6,2.8,'#cdb27a')}else for(const y of[-14,8])rect(d,3,y,14,4,'#4c4130')}
    else if(kind==='bars'){block(d,0,h-8,w,8,'#4b5051','stone',1);for(let x=3;x<w;x+=7)vpipe(d,x+1,-20,h+14,1.8,'#7d8688');rect(d,0,-18,w,3.4,'#4c5457');rect(d,0,6,w,3.4,'#4c5457')}
    else{d.fillStyle='#4a5254';oval(d,18,30,14,4,'rgba(0,0,0,.5)');poly(d,[[6,6],[30,6],[26,30],[10,30]],'#6b7577');grain(d,'metal',6,6,24,24,.9);oval(d,18,6,12,4,'#2a3032');ring(d,18,6,12,4,'#9aa3a3',1.2);ring(d,18,-1,10,9,'#8a9292',1)}},{pad:30});
  if(kind==='radio')rect(c,o.x+9+((time*3)%16),o.y+4,1.2,3,a?'#ff8a6a':'#8d3a2a');
  c.restore();
  if(a){c.save();for(let i=0;i<3;i++){const p=(time*1.2+i/3)%1;c.strokeStyle='rgba(255,214,170,'+(1-p)*.5+')';c.lineWidth=1.2;c.beginPath();c.arc(o.x+18,o.y,8+p*38,0,TAU);c.stroke()}c.restore()}
}
function drawEngine(c,o){ /* the machine: a cabinet built around a heart */
  stamp(c,'engine',o.x,o.y,o.w,o.h,(d,w,h)=>{
    oval(d,w/2,h,w*.56,7,'rgba(0,0,0,.55)');for(const x of[-14,w-12]){vpipe(d,x+13,-64,h+60,12,'#4c5a5a');for(let y=-54;y<h;y+=22)rect(d,x,y,26,4,'#2c3737')}
    block(d,6,-60,w-12,44,'#3c484b','metal',1);for(let i=0;i<6;i++){const x=14+i*23;circ(d,x+8,-40,9.4,'#191f21');circ(d,x+8,-40,7.6,'#c9c2a4');line(d,[[x+8,-40],[x+8+Math.cos(i*1.7)*6,-40+Math.sin(i*1.7)*6]],'#8f2a22',.9);ring(d,x+8,-40,8.4,8.4,'#a98440',1.4)}
    block(d,0,-16,w,h+14,'#556468','metal',1);rect(d,0,-16,w,4,'#7d8d8f');for(const[a,b]of[[4,4],[w-48,4]]){panel(d,a,b-12,44,h-8);for(let j=0;j<6;j++)rect(d,a+6,b-5+j*8,32,3.4,'#0b1011')}
    rr(d,50,-12,60,h+6,[30,30,3,3],'#182022');d.strokeStyle='#a98440';d.lineWidth=2.4;d.stroke();for(const[a,b]of[[3,-12],[w-3,-12],[3,h-5],[w-3,h-5]])screw(d,a,b,1.8);plate(d,57,h-8,46,7,'MNEMOS',5)},{pad:74,tex:'metal',amt:.4});
  /* heart behind glass */
  const x=o.x+80,y=o.y+18,b=Math.pow(Math.max(0,Math.sin(time*2.4)),6)+.6*Math.pow(Math.max(0,Math.sin(time*2.4-.7)),8);
  c.save();c.beginPath();c.roundRect(o.x+53,o.y-9,54,o.h-2,[27,27,2,2]);c.clip();vgrad(c,o.x+53,o.y-9,54,o.h,[[0,'#0c2326'],[1,'#0f3a3e']]);
  c.globalCompositeOperation='lighter';rglow(c,x,y,34+b*8,'70,210,205',.5+b*.3);c.globalCompositeOperation='source-over';
  c.translate(x,y);c.scale(1+b*.07,1+b*.07);c.fillStyle='#6f3f48';c.beginPath();c.moveTo(0,17);c.bezierCurveTo(-18,7,-17,-13,-5,-12);c.bezierCurveTo(-1,-12,0,-9,0,-9);c.bezierCurveTo(2,-14,18,-12,15,2);c.bezierCurveTo(13,10,6,14,0,17);c.fill();
  for(const p of[[[-4,-11],[-7,-24]],[[4,-11],[9,-25]],[[-9,-6],[-24,-14]],[[12,-4],[26,-8]],[[0,16],[-2,34]]])line(c,p,'#4d2a33',3.4);
  for(const p of[[[-9,-5],[-3,3],[-6,11]],[[4,-7],[6,2],[1,12]],[[10,-3],[7,5]]])line(c,p,'rgba(150,235,230,'+(.35+b*.6)+')',1);c.restore();
  c.save();c.globalAlpha=.5;for(let i=0;i<7;i++){const p=(time*.22+i*.31)%1;circ(c,o.x+58+i*7.4,o.y+50-p*54,.9+i%2*.5,'rgba(190,245,240,'+(1-p)+')')}c.restore();
  hgrad(c,o.x+53,o.y-4,54,o.h-8,[[0,'rgba(255,255,255,.03)'],[.14,'rgba(255,255,255,.22)'],[.24,'rgba(255,255,255,.02)'],[1,'rgba(255,255,255,.05)']]);
  for(let i=0;i<8;i++){const k=i<4?o.x+8+i*10.4:o.x+120+(i-4)*10.4,on=Math.sin(time*3+i*1.9)>0;lampDot(c,k,o.y+57,on,1.7,on?'112,230,226':'30,74,76')}
}
function consoleBox(c,o,key,on){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.52,5,'rgba(0,0,0,.5)');block(d,3,h-16,w-6,16,'#2f3a3d','metal',1);poly(d,[[0,h-14],[4,-4],[w-4,-4],[w,h-14]],'#5b696c');grain(d,'metal',0,-4,w,h-8,.8);rect(d,0,h-15,w,2,'rgba(0,0,0,.6)');rr(d,10,0,w-20,13,2,'#07100f');d.strokeStyle='#8a9496';d.lineWidth=1;d.stroke();for(let i=0;i<(w-18)/8;i++)rr(d,9+i*8,16,6,4.4,1,i%3?'#c2bb9f':'#8d3a2a')},{pad:12,tex:'metal'});
  c.save();c.beginPath();c.rect(o.x+11,o.y+1,o.w-22,11);c.clip();if(on){rect(c,o.x+11,o.y+1,o.w-22,11,'#12402f');for(let i=0;i<4;i++)rect(c,o.x+14,o.y+3+i*2.4,(o.w-30)*(.5+(i*37%5)/10),1,'#8ff0b8')}
  else{c.strokeStyle='#58c9c2';c.lineWidth=.9;c.beginPath();for(let i=0;i<=o.w-22;i+=1.5)c.lineTo(o.x+11+i,o.y+6.5+Math.sin(i*.5+time*6)*Math.sin(i*.09+time)*4.4);c.stroke()}c.restore();
}
/* ================= ROOMS ================= */
const D=(x,y,w,h,to,sx,sy,lock,lockMsg)=>({door:true,x,y,w,h,to,sx,sy,lock,lockMsg});
function lightCandle(i){
  if(S.altar){say('The candles burn steadily now.');return}
  if(lit[i]){say('That candle is already burning.');return}
  lit[i]=true;seq.push(i);sfx.light();
  if(seq.length===4){
    const ok=seq.every((p,k)=>STANDS[p].col===SOL[k]);
    if(ok){
      S.altar=true;S.iron=true;heal();updateHUD();sfx.solve();shake=.5;
      say('The flames flare white. The altar grinds open and an iron key waits inside. You take it.',6);
    }else{
      lit.fill(false);seq=[];sfx.bad();shake=.3;lightsOut=.5;
      say('All four flames gutter and die at once. Something in the dark has noticed you.',4.5);
      spawnGhost(true);
    }
  }else say('The wick catches. A small flame trembles.',2);
}
const ROOMS={
  foyer:{name:'Entrance Hall',paint:PAINT.foyer,
    lights:()=>[{x:130,y:70,r:115,a:.75},{x:450,y:75,r:125,a:.5,col:'80,120,200'}],
    objs:[
      ...[0,1,2].map(i=>({x:48+i*72,y:4,w:56,h:56,label:'Look at portrait',draw:(c,o)=>drawPortrait(c,o,i),act:()=>say(PORTRAIT_TEXT[i],5)})),
      {x:56,y:286,w:44,h:44,solid:true,label:'Examine',draw:drawRocker,act:()=>say('The rocking chair is rocking by itself. When you look straight at it, it stops.',4)},
      {x:520,y:290,w:40,h:40,solid:true,label:'Examine',draw:drawPlant,act:()=>say('Dead roses in a cracked vase. A petal drifts down, though no air moves.',4)},
      D(32,170,22,60,'library',550,210),
      D(586,170,22,60,'dining',70,210),
      D(292,64,56,20,'cellar',320,322,()=>!S.brass,'The cellar door is locked. The keyhole is small and brass-colored.'),
      D(292,336,56,16,'EXIT',0,0,()=>!S.iron,'The front door is bolted with an iron lock. You need an iron key.')
    ]},
  library:{name:'Library',paint:PAINT.library,
    lights:()=>[{x:320,y:60,r:120,a:.9},{x:200,y:180,r:80,a:.8},{x:506,y:66,r:50,a:.65}],
    objs:[
      {x:496,y:12,w:20,h:46,label:'Pull the strange book',draw:drawBook,act:()=>{
        if(S.page){say('Only dust is left where the book sat.');return}
        S.page=true;sfx.pick();addNote('Torn page',PAGE);
        showNote('Torn page','Behind the book, a folded page falls out.\n\n'+PAGE);
      }},
      {x:48,y:4,w:200,h:54,label:'Search the shelves',act:()=>say('Rotting books, pages eaten away. One spine is still legible: On the Burying of the Dead.',4)},
      {x:392,y:4,w:200,h:54,label:'Search the shelves',act:()=>say('Dusty volumes, mostly hymnals. Something near the right end looks out of place.',4)},
      {x:272,y:14,w:96,h:50,label:'Examine',draw:drawFire,act:()=>{addNote('Hearth scratches',HEARTH);showNote('Hearth scratches',HEARTH)}},
      {x:96,y:170,w:120,h:54,solid:true,label:'Search the desk',draw:drawDesk,act:()=>{
        if(!S.diary){S.diary=true;sfx.pick();addNote('Elara\u2019s diary',DIARY)}
        showNote('Elara\u2019s diary',DIARY);
      }},
      {x:440,y:196,w:56,h:56,solid:true,label:'Examine',draw:drawArmchair,act:()=>say('The cushion is still dented, as if someone just stood up.',4)},
      D(586,170,22,60,'foyer',70,210)
    ]},
  dining:{name:'Dining Room',paint:PAINT.dining,
    lights:()=>[{x:320,y:205,r:150,a:.85},{x:560,y:60,r:50,a:.55}],
    objs:[
      {x:200,y:176,w:240,h:64,solid:true,label:'Examine the table',draw:drawTable,act:()=>say('A long table laid for a feast nobody attended. Candles burn and the wax pools on the cloth.',5)},
      ...[228,304,380].map(x=>({x,y:140,w:32,h:32,solid:true,draw:(c,o)=>drawChair(c,o,false)})),
      ...[228,304,380].map(x=>({x,y:244,w:32,h:32,solid:true,draw:(c,o)=>drawChair(c,o,true)})),
      {x:536,y:64,w:48,h:44,solid:true,label:'Set the clock',draw:drawClock,act:()=>{
        if(S.clock)say('The clock stands at seven. The empty drawer is still open.');else openClock();
      }},
      {x:56,y:64,w:96,h:40,solid:true,label:'Search the cabinet',draw:drawCabinet,act:()=>say('Stacked plates. One is spotless, as if someone ate from it tonight.',4)},
      D(32,170,22,60,'foyer',570,210)
    ]},
  cellar:{name:'Cellar',paint:PAINT.cellar,
    lights:()=>[{x:320,y:100,r:105,a:.6},{x:84,y:92,r:70,a:.55},...STANDS.map((s,i)=>lit[i]?{x:224+i*64,y:180,r:70,a:.85}:null).filter(Boolean)],
    objs:[
      {x:52,y:64,w:64,h:48,solid:true,label:'Open the safe',draw:drawSafe,act:()=>{
        if(S.safe)say('The safe is open and empty.');else openSafe();
      }},
      {x:236,y:72,w:168,h:52,solid:true,label:'Examine the altar',draw:drawAltar,act:()=>{
        say(S.altar?'The slab has slid aside. The hollow beneath is empty now.':'A stone altar, stained dark. Four candle stands wait before it, each a different color.',5);
      }},
      ...[0,1,2,3].map(i=>({x:212+i*64,y:168,w:24,h:42,solid:true,label:'Light the '+STANDS[i].col+' candle',draw:(c,o)=>drawStand(c,o,i),act:()=>lightCandle(i)})),
      {x:500,y:96,w:80,h:56,solid:true,label:'Examine',draw:drawCrates,act:()=>say('Rotted crates. Everything inside has turned to dust.',3)},
      {x:520,y:270,w:36,h:40,solid:true,label:'Examine',draw:drawBarrel,act:()=>say('Empty except for gnawed bones. Rats, you tell yourself.',4)},
      D(296,336,48,16,'foyer',320,110)
    ]}
};
const room=()=>ROOMS[roomId];


/* ================= STAGE 2: THE FORGOTTEN WING ================= */
const FAM=[{n:'Elara Vane',s:1},{n:'Gideon Vane',s:3},{n:'Wren Vane',s:2},{n:'Aldric Vane',s:0},{n:'Margaret Vane',s:4}];
const CN='The dark doors only lead in circles. The house moves them whenever you look away.\n\nFollow the light three times.';
const REG='Vane family register (water-stained)\n\nGideon Vane: born 1802.\nMargaret, his wife: seven years younger than Gideon.\nAldric, their son: born the year Margaret turned forty.\nElara, his bride: twelve years younger than Aldric.\nWren, their only child: born in 1889.\n\nHang them eldest first, from left to right, by swapping the frames on the wall, and the wall will give up what it keeps.';
const RHYME2='Tell it twice and it is true,\nA single word is lying to you.\nKeep them in the order they came,\nThen dial them into the hidden frame.';
const VOICE='Seven... two... seven... nine... four... nine... five... two... eight...';
let corr={xs:[110,310,510],good:0};
function setupCorr(){corr.xs=[90,200,310,420,530].sort(()=>Math.random()-.5).slice(0,3).sort((a,b)=>a-b);corr.good=Math.floor(Math.random()*3)}
function corrPick(i){
  if(i===corr.good){
    T.route++;
    if(T.route>=3){changeRoom('archive',320,300);say('The last door opens onto a long gallery. Behind you, the corridor is gone.',5);return}
    say('The corridor shifts as you pass. The doors have moved.',3.5);
  }else{T.route=0;say('You step through and find yourself back where you started. Was the corridor always this long?',4.5)}
  sfx.door();setupCorr();fade=1;player.x=320;player.y=310;doorCool=.6;
}
const cdoor=i=>({door:true,get x(){return corr.xs[i]-28},y:64,w:56,h:20,fn:()=>corrPick(i)});
const STAGE2={
  corr:{name:'The Forgotten Corridor',paint:PAINT.corr,lights:()=>[{x:corr.xs[corr.good],y:30,r:75,a:.9}],objs:[cdoor(0),cdoor(1),cdoor(2),
    {x:34,y:180,w:14,h:26,label:'Read the note',act:()=>{addNote('Pinned note',CN);showNote('Pinned note',CN)}}]},
  archive:{name:'The Gallery',paint:PAINT.archive,lights:()=>[{x:320,y:90,r:230,a:.6},{x:146,y:222,r:75,a:.85}],objs:[
    ...FAM.map((f,k)=>({x:100+k*88,y:4,w:56,h:56,label:'Read the plate',act:()=>say('Frame '+(k+1)+': '+f.n+'.',3)})),
    {x:540,y:4,w:48,h:56,label:'Look closer',act:()=>say(T.face?'The painted eyes follow you. You feel it knows your name.':'A bare patch of wall. Faint hooks, as if a frame once hung here.',5)},
    {x:96,y:200,w:100,h:44,solid:true,label:'Read the register',
      act:()=>{if(!T.reg){T.reg=true;sfx.pick();addNote('Vane register',REG)}showNote('Vane register',REG)}},
    {x:290,y:96,w:60,h:30,solid:true,label:'Rearrange the frames',
      act:()=>{if(T.port){say('The mechanism is spent. The frames hang in their true order.');return}openDial('The frame mechanism',5,'25413',portOk,'Five dials. Enter the frame numbers, eldest first.')}},
    {x:586,y:170,w:22,h:60,label:'Examine the wall',
      act:()=>{if(T.door)return;openDial('The hidden lock',3,'729',doorOk,'Three dials. The wall has no handle, only a lock.')}},
    D(32,170,22,60,'whisper',550,210)]},
  whisper:{name:'The Whispering Room',paint:PAINT.whisper,lights:()=>[{x:320,y:200,r:110,a:.6}],objs:[
    {x:290,y:170,w:44,h:44,solid:true,label:'Listen',
      act:()=>{sfx.bad();say('The doll\u2019s lips do not move, yet a voice whispers: "'+VOICE+'" Then it begins again.',9)}},
    {x:80,y:90,w:90,h:50,solid:true,label:'Examine',act:()=>say('A small crib. The blanket is still warm.',4)},
    D(586,170,22,60,'archive',70,210)]}
};

/* ================= STAGE 3: THE UNDERGROUND LABORATORY ================= */
const visO=o=>(!o.vis||(o.vis==='red')===redMode)&&(!o.when||o.when());
const EXP='Experiment log, Dr. Vane\n\nBottle A (red, acid): alone, nothing. With B, it eats the paper and the writing with it.\nBottle B (glass, base): alone, nothing.\nBottle C (yellow, reagent): alone, nothing. With B, only foam.\nA and C together: the paper glows faintly blue and the hidden ink rises.\nAll three: never. The fumes make you forget your own name.';
const INK='Written in invisible ink:\n\nRestore the power in this order: 3, 1, 4, 2.\nThe heart wakes last.';
const PAT='Patient files\n\nHarlow: severe myopia, full beard.\nPike: facial scar, head injury.\nAmes: severe myopia, facial scar.\nDunn: full beard, head injury.\n\nNight report: the restraint bed is empty and the ward door stands open. The missing patient is Ames.';
const TAPE='Tape 1 shows a corridor on a grey monitor. A figure walks through it: your coat, your hair, your face. The time stamp is last week.\n\nTape 2 is a voice you know, thin with static:\n"If you\u2019re hearing this, don\u2019t trust what you remember."';
const PH=[['scar','bandage'],['beard','bandage'],['glasses','beard'],['glasses','scar']];
const BOT=[{n:'red',c:'#b3262b'},{n:'glass',c:'#a8c8d8'},{n:'yellow',c:'#d8b83a'}];
const LK='The door is dead. Its electric lock needs power.';
const botObj=(i,x,y,vis)=>({x,y,w:16,h:30,vis,label:'Take the '+BOT[i].n+' bottle',
  
  act:()=>{if(T.b[i]){say('Nothing here now.');return}T.b[i]=true;sfx.pick();say('You take the '+BOT[i].n+' bottle (bottle '+'ABC'[i]+').',3)}});
const note3=(f,t,n)=>()=>{f();addNote(t,n);showNote(t,n)};
const STAGE3={
  lab:{name:'The Laboratory',paint:PAINT.lab,lights:()=>[{x:320,y:200,r:T.power?290:80,a:.7},{x:318,y:60,r:70,a:.6}],objs:[
    botObj(0,70,24),botObj(2,200,24,'red'),botObj(1,500,296),
    {x:96,y:200,w:100,h:44,solid:true,label:'Read the experiment log',act:note3(()=>{},'Experiment log',EXP)},
    {x:290,y:170,w:110,h:50,solid:true,label:'Mix the reagents',
      act:()=>{if(T.ink){say('The dish still glows faintly blue.');return}if(!T.b.every(Boolean)){say('Three empty slots for bottles. You are still missing some.',4);return}
        openDial('Reagent dish',3,'101',()=>{T.ink=true;heal();sfx.solve();say('The paper glows blue. Writing rises on the wall board... but your eyes only catch it under the red emergency light (R).',7)},'Dials are bottles A, B, C. 1 pours it in, 0 leaves it out.')}},
    {x:420,y:8,w:100,h:48,label:'Read the board',
      act:()=>{if(!T.ink)say('A blank grey board.');else if(!redMode)say('Faint residue. A different light might show it.',4);else{T.board=true;addNote('Invisible writing',INK);showNote('Invisible writing',INK)}}},
    {x:290,y:8,w:56,h:48,label:'Breaker panel',
      act:()=>{if(T.power)say('The panel hums.');else openDial('Breaker panel',4,'3142',()=>{T.power=true;heal();sfx.solve();shake=.4;say('Lights stutter on. Somewhere nearby, electric locks release.',5)},'Four breakers, numbered 1 to 4. Enter the order to switch them on.')}},
    D(32,170,22,60,'observe',550,210,()=>!T.power,LK),D(586,170,22,60,'records',70,210,()=>!T.power,LK)]},
  records:{name:'Patient Records',paint:PAINT.records,lights:()=>[{x:320,y:90,r:230,a:.6}],objs:[
    ...[0,1,2,3].map(k=>({x:110+k*100,y:4,w:56,h:56,label:'Look at photograph '+(k+1),act:()=>say('Photograph '+(k+1)+'. The subject stares past you.',3)})),
    {x:96,y:200,w:100,h:44,solid:true,label:'Read the patient files',act:note3(()=>{},'Patient files',PAT)},
    D(32,170,22,60,'lab',550,210)]},
  observe:{name:'Observation Chamber',paint:PAINT.observe,lights:()=>[{x:320,y:50,r:140,a:.7}],objs:[
    {x:200,y:8,w:240,h:50,label:'Look through the window',
      act:()=>{if(T.flick){say('The operating table is empty. The straps are still warm.',4);return}if(T.saw)return;T.saw=true;say('Behind the glass, someone lies strapped to an operating table. They are not moving.',4);
        afterPlay(()=>{T.flick=true;if(roomId!=='observe')return;lightsOut=.8;sfx.scare();say('The lights flicker. When they return, the table is empty.',5)},2800)}},
    {x:70,y:150,w:60,h:56,solid:true,label:'Open the tape locker',
      act:()=>{if(T.tape){say('The locker is empty. The tapes still play in your head.');return}openTapeLocker()}},
    D(586,170,22,60,'lab',70,210)]}
};
function beginStage3(){
  chapter=3;T={b:[false,false,false]};redMode=false;hearts=3;updateHUD();roomId='lab';player.x=320;player.y=310;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=3;sfx.door();
  say('The staircase ends in a cold laboratory. Glass, dust, a sour chemical smell. Press R to switch to emergency lighting.',7);
}
function hint3(){
  let t;
  if((T.pk||[]).filter(Boolean).length<3)t='Find the three reagent bottles in the lab and pick each one up at least once. One only shows under the red emergency light (R).';
  else if(!T.ink)t='Read the experiment log: only one pair works. Pick up a bottle, pour it into the beaker on the table, then another. If it goes wrong, empty the beaker at the sink. You can put a bottle down by pressing E away from objects.';
  else if(!T.board)t='Switch to red lighting (R) and read the board.';
  else if(!T.power)t='The breaker panel wants the order from the board.';
  else if(!T.valves)t='A new door south of the lab leads to the pressure room. Turn valves until all four tanks read 5.';
  else if(!T.exp4)t='Beyond the containment door, read the laboratory log. Rigs, hours and beds each follow a simple pattern. Work out the missing Experiment 4.';
  else t='Read the patient files east of the lab, match the traits to the photographs, then use that photo number at the tape locker west of the lab.';
  say('Hint: '+t,6);
}

/* ================= STAGE 4: THE NURSERY ================= */
const SCR=['The song begins on MI, the third step of the ladder.','Then it tumbles down to DO, the first step.','Then it climbs high to SOL, the fifth step. On the back, a little drawing: five candles in a ring.','And it goes to sleep where it began, on DO.'];
const FRG=['Wren\u2019s diary: "Papa says the dollhouse is a map of our house. The cradle always sits by the window, in the second corner. On cold nights the west wall whispers. Mama says it is only the draught."','Wren\u2019s diary: "The little wardrobe stays in the hall by the stairs, in the first corner. It hides the secret door. At the s\u00e9ance Mama laid a sixth place at the table. Papa said it was for the guest, but he never said which guest."','Wren\u2019s diary: "My bed is under the roof, in the third corner. When I sleep there the house goes quiet. When I want to hide, I use the little door at the bottom of my room. Nobody ever finds me there."'];
const BOXN='A folded slip inside the music box:\n\nTo wake the eye, the toys must face the way they did when Papa watched:\nthe bear looks right,\nthe rabbit looks up,\nthe horse looks left.';
const WREN='A letter in Aldric\u2019s hand, folded in the chest:\n\n"Wren did not vanish. She was our first success: a mind kept whole after the body failed. Every subject since has been an attempt to give her a new home."\n\nThe last line is scratched in pencil: "She is still listening."';
const dreadCol=()=>T.dread<2?'#e6c040':'#8a1a1a';
const scrapAct=i=>()=>{T.sc[i]=1;sfx.pick();const t='Torn sheet music, "Wren\u2019s Lullaby": '+SCR[i];addNote('Music scrap '+(i+1),t);showNote('Music scrap '+(i+1),t)};
const fragAct=i=>()=>{T.fr[i]=1;sfx.pick();addNote('Wren\u2019s diary '+(i+1),FRG[i]);showNote('Wren\u2019s diary '+(i+1),FRG[i])};
const STAGE4={
  nursery:{name:'The Nursery',paint:PAINT.nursery,lights:()=>[{x:320,y:200,r:210,a:.6}],objs:[
    {x:80,y:66,w:70,h:44,solid:true,label:'Look in the crib',act:fragAct(0)},
    {x:480,y:290,w:70,h:40,solid:true,label:'Open the toy chest',act:fragAct(1)},
    {x:400,y:4,w:120,h:54,label:'Search the bookshelf',act:scrapAct(1)},
    {x:200,y:6,w:130,h:50,label:'Look at the drawings',
      act:()=>say(['Cheerful crayon drawings of a house, a cat and a family of four. In one corner, a tiny pink door.','The family has only three faces now.','One figure is scribbled out hard enough to tear the paper.','Every drawing shows the same tall dark figure standing at the window.'][T.dread],5)},
    {x:300,y:100,w:56,h:34,solid:true,label:'Wind the music box',
      act:()=>{if(T.box){showNote('Music box slip',BOXN);return}if(!T.sc.every(Boolean)){say('The music box has four missing notes. Somewhere in this room are scraps of its song.',5);return}
        openKeys('The music box','3151',()=>{T.box=true;heal();sfx.solve();[330,262,392,262].forEach((f,i)=>setTimeout(()=>tone(f,.6,'triangle',.18),i*450));addNote('Music box slip',BOXN);showNote('Music box slip','The lullaby plays, slow and out of tune. A hidden drawer opens.\n\n'+BOXN)},'Eight keys: 1 do, 2 re, 3 mi, 4 fa, 5 sol, 6 la, 7 ti, 8 high do. Play the four notes of the song. You can also press 1 to 8 on your keyboard.')}},
    {x:470,y:150,w:76,h:70,solid:true,label:'Rearrange the dollhouse',
      act:()=>{if(T.house){say('The little rooms are arranged just as Wren left them. In the dollhouse nursery, a tiny door in the west wall hangs ajar.');return}openDollhouse()}},
    {x:96,y:230,w:84,h:44,solid:true,label:'Search the desk',act:fragAct(2)},
    {x:122,y:232,w:34,h:20,when:()=>T.dread>=2,label:'Look at the drawing',
      act:()=>showNote('Crayon drawing','A child\u2019s drawing of this very room: a girl beside a rocking chair, a lamp, a window. Behind the girl stands a tall black figure.\n\nThe girl is wearing your coat.',()=>{T.fig=5;lightsOut=.3;sfx.scare()})},
    {get x(){return 430-T.dread*40},y:250,w:24,h:28,label:'Pick up the teddy bear',act:scrapAct(0)},
    {get x(){return [70,140,220,300][T.dread]},y:290,w:44,h:44,label:'Look at the rocking chair',act:scrapAct(2)},
    {x:230,y:250,w:34,h:16,label:'Lift the rug corner',act:scrapAct(3)},
    D(586,170,22,60,'attic',70,210,()=>!T.house,'The door in the east wall is only painted on. In the dollhouse, the same door is blocked by a wardrobe.')]},
  attic:{name:'The Attic',paint:PAINT.attic,lights:()=>[{x:320,y:190,r:170,a:.65}],objs:[
    {x:270,y:200,w:100,h:40,solid:true,label:'Arrange the toys',
      act:()=>{if(T.shadow){say('Three shadows form a single open eye on the wall.');return}openDial('Toy shadows',3,'103',()=>{T.shadow=true;heal();sfx.solve();say('A lamp swings on. Three shadows slide together on the wall into an eye. Somewhere, a lock clicks.',6)},'Bear, rabbit, horse. Each faces 0 up, 1 right, 2 down or 3 left.')}},
    {x:400,y:100,w:60,h:44,solid:true,label:'Open the chest',
      act:()=>{if(!T.shadow){say('The chest\u2019s lock is carved in the shape of an eye.',4);return}if(T.done)return;T.done=true;heal();addNote('Aldric\u2019s letter',WREN);showNote('Aldric\u2019s letter',WREN,stageEnd)}},
    D(32,170,22,60,'nursery',566,210)]}
};
function beginStage4(){
  chapter=4;T={sc:[0,0,0,0],fr:[0,0,0],dread:0,dt:0,fig:0};redMode=false;hearts=3;updateHUD();roomId='nursery';player.x=320;player.y=310;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=3;sfx.door();
  say('The lab stairs end at a pastel door. Beyond it, a nursery, quiet and tidy. No monster here. Just the feeling of being watched. Not every door in this room is where it ought to be.',8);
}
function hint4(){
  let t;
  if(!T.sc.every(Boolean))t='Four scraps of the lullaby are hidden in toys and furniture around the nursery. Search everything.';
  else if(!T.box)t='Read the scraps in your journal (J) in order, then wind the music box.';
  else if(!T.fr.every(Boolean))t='Three diary pages are hidden in the crib, the toy chest and the desk.';
  else if(!T.house)t='The diary pages tell where the cradle, wardrobe and bed sit in the dollhouse. Their corner numbers are the code.';
  else if(!T.shadow)t='In the attic, face the toys the way the music box slip says: 0 up, 1 right, 2 down, 3 left.';
  else t='Open the chest in the attic.';
  if(!T.playIn)t+=' Optional: a small pink door is set into the bottom wall of the nursery.';
  if(!T.sec)t+=' Optional: cold air leaks from the west wall.';
  say('Hint: '+t,8);
}

/* ================= STAGE 5: THE MIRROR REALM ================= */
const FJ='The Journal of the Observer\n\nEntry 1: "The dining room clock had to show seven."\nEntry 2: "Wren was Aldric\u2019s eldest child, born in 1802."\nEntry 3: "The escaped patient was Ames, photograph four."\nEntry 4: "The lullaby ended on the fifth step, SOL."\n\nSome entries are lies the house wrote for you. Only the truths open the glass.';
const OBS='Observation log, Subject 07:\n\n"The copy is nearly complete. It has absorbed her memories of the manor: the clock, the safe, the tapes, the drawing.\n\nShe was not the first to arrive. Her friend met an earlier version of her at the door, and that version did not know it was a copy."';
const STAGE5={
  hallR:{name:'The Hall',paint:c=>PAINT.foyer(c,1),lights:()=>[{x:320,y:90,r:170,a:.6},{x:320,y:230,r:120,a:.5}],objs:[
    {x:270,y:4,w:100,h:56,label:'Touch the mirror',act:()=>switchWorld()},
    {x:150,y:150,w:44,h:56,solid:true,label:'Turn the statue',
      act:()=>{if(T.moved){say('The statue stands aside on its pedestal.');return}T.moved=true;sfx.door();say('The statue grinds around on its pedestal, a quarter turn.',4)}}]},
  hallM:{name:'The Hall, Reversed',paint:c=>PAINT.foyer(c,2),lights:()=>[{x:320,y:90,r:170,a:.6},{x:430,y:210,r:90,a:.7}],objs:[
    {x:270,y:4,w:100,h:56,label:'Touch the mirror',act:()=>switchWorld()},
    {x:400,y:200,w:70,h:40,solid:true,label:'Take the silver key',
      act:()=>{if(T.key){say('Only a faint outline of the key remains.');return}T.key=true;sfx.pick();updateHUD();say('A silver key lies on a table that does not exist in the real hall. You take it.',5)}},
    {x:40,y:165,w:50,h:70,solid:true,when:()=>!T.moved,label:'Examine the statue',act:()=>say('A statue blocks the door. In the real hall, one like it stands on a pedestal that turns.',5)},
    D(32,170,22,60,'study',550,210,()=>!T.key,'The door is locked. The keyhole is silver-bright.')]},
  study:{name:'The Observer\u2019s Study',paint:PAINT.study,lights:()=>[{x:200,y:210,r:130,a:.8}],objs:[
    {x:150,y:190,w:110,h:50,solid:true,label:'Read the journal',
      act:()=>{if(T.truth){say('The glass is already open.');return}addNote('The false journal',FJ);showNote('The false journal',FJ,()=>openSortJournal(()=>{T.truth=true;heal();sfx.solve();addNote('Observation log',OBS);showNote('Observation log',OBS,stageEnd)},'Four entries: 1 if true, 0 if false.'))}},
    D(586,170,22,60,'hallM',70,210)]}
};
function switchWorld(){
  roomId=roomId==='hallR'?'hallM':'hallR';fade=.8;roomT=1.5;sfx.door();
  if(blocked(player.x,player.y)){player.x=320;player.y=310}
  if(!T.fals){T.fals=1;T.dop=1;notes.forEach(n=>{n.text=n.text.replace('born in 1889','born in 1809').replace('the first step','the second step')});
    say('Something in your journal has changed. And across the hall, someone is copying your every move.',6)}
  saveGame();
}
function beginStage5(){
  chapter=5;T={h:[]};redMode=false;hearts=3;updateHUD();roomId='hallR';player.x=320;player.y=310;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=3;sfx.door();
  say('You climb out of the nursery into a hall you almost recognise. Everything is slightly wrong. The mirror on the far wall is the only way to tell.',7);
}
function hint5(){
  let t;
  if(!T.moved)t='Turn the statue in the real hall, then touch the mirror to cross over.';
  else if(!T.plates)t='In the reversed hall, stand on one glowing floor plate. Your copy mirrors you, one second late, and must stand on the other.';
  else if(!T.key)t='The mirror hall holds things the real one does not. Take the key from the table.';
  else if(!T.truth)t='Take the silver key to the locked door in the reversed hall. In the study, judge each journal entry against what you remember (1 true, 0 false). Your own notes may have changed.';
  else t='Read the observation log.';
  say('Hint: '+t,6);
}

/* ================= STAGE 6: THE HEART OF THE MANOR ================= */
const CREDIT_NAME='radostradi';
let E={t:0,len:36,kind:'destroy',i:0};
const SHARDS='Memory shards\n\n1. Your friend whispered "Count the candles" and you laughed.\n2. The lights turned red. Your friend pointed at an empty bed.\n3. You both reached the front door at dusk. It was already locked.\n4. Your friend stepped into the glass. You stood still and watched.\n\nPut them back in the order they happened.';
const LOGM='Restoration log, Subject 07\n\nAttempt 1: entered at dusk. Memory wiped at the front door.\nAttempt 2: reached the library. Memory wiped.\nAttempt 3: reached the laboratory. Memory wiped.\nAttempt 4: you are here now.\n\nYou have walked these halls before. Each time you failed, the machine gave you a clean mind and sent you back to the door. Your friend has been waiting in the heart of the manor the whole time.\n\nScratched under the last entry, in your own handwriting: "You have to accept the offer to remember who you are."';
const SYM=[['clock','A clock face with no hands. The seal of Time: the hour that mattered.'],['eye','An open eye. The seal of Blood: the photograph of the patient who escaped.'],['note','A musical note. The seal of Song: the step that begins the lullaby.'],['glass','A mirror. The seal of Truth: how many journal entries were true.']];
const lockerO=(x,y)=>({x,y,w:36,h:56,solid:true,label:()=>T.hide?'Leave the locker':'Hide in the locker',draw:drawLocker,act:()=>{if(T.hide){T.hide=0;say('You slip out of the locker.',2)}else{T.hide=1;say('You pull the door shut and hold your breath. Something drifts past, searching.',4)}}});
const lureO=(x,y,lab,msg)=>({x,y,w:36,h:32,solid:true,label:lab,
  act(){if(T.lure>0){say('It is still drawing the thing away.',2);return}T.lure=8;T.lx=this.x+18;T.ly=this.y+32;noise(.8,.25,1500);say(msg,4)}});
const sealO=k=>({x:[90,190,390,490][k],y:70,w:36,h:40,solid:true,label:'Examine the seal',
  act:()=>say(SYM[k][1],5)});
/* typed code for the four seals: one digit under each carved symbol */
const SEAL_SVG={
  clock:'<circle cx="0" cy="0" r="10"/>'+[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>{const a=i*Math.PI/6;return '<circle cx="'+(Math.sin(a)*7).toFixed(2)+'" cy="'+(-Math.cos(a)*7).toFixed(2)+'" r="'+(i%3?.6:1.1)+'" fill="currentColor" stroke="none"/>'}).join(''),
  eye:'<ellipse cx="0" cy="0" rx="12" ry="6"/><circle cx="0" cy="0" r="3" fill="currentColor"/>',
  note:'<circle cx="-3" cy="6" r="4.5"/><path d="M1.5 6V-10"/>',
  glass:'<rect x="-7" y="-10" width="14" height="20" rx="1"/>'};
let sealCfg=null;
const closeSeal=()=>{const a=document.activeElement;if(a&&a.blur)a.blur();closeModal()};
function openSealCode(title,target,ok,intro){
  let el=$('sealCode');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='sealCode';
    el.innerHTML='<div class="card wide"><h2></h2><p class="sub"></p><div class="thing"><div class="seals" id="sealRow"></div></div><div id="sealMsg" class="out" role="status" aria-live="polite"></div><div class="row"><button class="btn primary" id="sealTry" type="button">Try the code</button><button class="btn" id="sealX" type="button">Step back</button></div><p class="small">Type a number under each seal. Backspace goes back. Enter tries. Esc closes.</p></div>';
    $('view').appendChild(el);
    el.querySelector('#sealTry').onclick=trySealCode;el.querySelector('#sealX').onclick=closeSeal;
  }
  sealCfg={target,ok,busy:false};
  el.querySelector('h2').textContent=title;el.querySelector('p').textContent=intro||'';
  const row=$('sealRow');row.innerHTML='';row.classList.remove('shake');$('sealMsg').textContent='';
  SYM.slice(0,target.length).forEach(([n,desc],i)=>{
    const s=document.createElement('div');s.className='seal';
    s.innerHTML='<div class="seal-glyph" title="'+desc.split('.')[0]+'"><svg viewBox="-13 -13 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'+SEAL_SVG[n]+'</svg></div>';
    const inp=document.createElement('input');inp.type='text';inp.inputMode='numeric';inp.maxLength=1;inp.autocomplete='off';inp.placeholder='–';
    inp.setAttribute('aria-label','Number for the '+n+' seal');
    inp.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(!modal||modal.id!=='sealCode'){inp.blur();return}
      const all=[...row.querySelectorAll('input')];
      if(e.key==='Enter'){e.preventDefault();trySealCode()}
      else if(e.key==='Escape'){e.preventDefault();closeSeal()}
      else if(e.key==='Backspace'&&!inp.value&&i>0){e.preventDefault();all[i-1].value='';all[i-1].focus()}
      else if(e.key==='ArrowLeft'&&i>0){e.preventDefault();all[i-1].focus()}
      else if(e.key==='ArrowRight'&&i<all.length-1){e.preventDefault();all[i+1].focus()}
      else if(/^\d$/.test(e.key)){e.preventDefault();inp.value=e.key;sfx.light();s.classList.remove('bad');if(i<all.length-1)all[i+1].focus()}
      else if(e.key.length===1)e.preventDefault();
    });
    inp.addEventListener('input',()=>{const d=inp.value.replace(/\D/g,'').slice(-1);inp.value=d;if(d){sfx.light();const all=row.querySelectorAll('input');if(i<all.length-1)all[i+1].focus()}});
    inp.addEventListener('focus',()=>inp.select());
    s.appendChild(inp);row.appendChild(s);
  });
  openModal('sealCode',c=>{if(c==='Escape')closeSeal();else if(c==='Enter')trySealCode()});
  modalDelay(()=>{const f=row.querySelector('input');if(f)f.focus()},50);
}
function trySealCode(){
  if(!sealCfg||sealCfg.busy)return;
  const row=$('sealRow'),ins=[...row.querySelectorAll('input')],seals=[...row.querySelectorAll('.seal')],code=ins.map(x=>x.value).join('');
  if(code.length<ins.length){sfx.bad();$('sealMsg').textContent='Every seal needs a number.';const e=ins.find(x=>!x.value);if(e)e.focus();return}
  if(code===sealCfg.target){
    sealCfg.busy=true;ins.forEach(x=>x.disabled=true);$('sealMsg').textContent='The seals drink the numbers in.';
    seals.forEach((s,i)=>setTimeout(()=>{s.classList.add('lit');sfx.light()},i*260));
    finishModal(sealCfg.ok,seals.length*260+700);return}
  sfx.bad();row.classList.remove('shake');void row.offsetWidth;row.classList.add('shake');
  seals.forEach(s=>s.classList.add('bad'));setTimeout(()=>seals.forEach(s=>s.classList.remove('bad')),700);
  $('sealMsg').textContent='The symbols flare red, then go dark. Nothing moves.';ins.forEach(x=>x.value='');ins[0].focus();
}
const STAGE6={
  core:{name:'The Heart of the Manor',paint:PAINT.core,lights:()=>[{x:320,y:100,r:210,a:.55}],objs:[
    ...[0,1,2,3].map(sealO),
    {x:290,y:6,w:60,h:52,label:'Place the seals',
      act:()=>{if(T.seals){say('The great door stands open.');return}openSealCode('The four seals','7432',()=>{T.seals=true;heal();sfx.solve();shake=.5;say('The four symbols ignite. Deep in the walls, something enormous begins to turn.',6)},'Four seals, left to right. Each wants one number from your memories of the manor.')}},
    lockerO(60,110),lockerO(544,270),
    lureO(470,110,'Switch on the radio','The old radio crackles to life. The thing drifts toward the sound.'),
    D(292,64,56,20,'machine',320,310,()=>!T.seals,'The great door is sealed. Four symbols are carved above it.')]},
  machine:{name:'The Machine',paint:PAINT.machine,lights:()=>[{x:320,y:110,r:230,a:.65,col:'60,200,200'}],objs:[
    {x:240,y:66,w:160,h:66,solid:true,label:'Face the machine',
      act:()=>{if(!T.mem){say('The machine hums, waiting for one true memory.',4);return}openChoice()}},
    {x:280,y:160,w:80,h:40,solid:true,label:'Use the memory console',
      act:()=>{if(T.mem){say('The console is quiet. The truth is out.');return}addNote('Memory shards',SHARDS);showNote('Memory shards',SHARDS,()=>openDial('Memory sequence',4,'3124',()=>{T.mem=true;heal();sfx.solve();addNote('Restoration log',LOGM);showNote('Restoration log',LOGM,()=>{shake=.6;sfx.scare();say('You have been here before. More than once. Face the machine.',6)})},'Enter the shard numbers in the order it happened.'))}},
    lockerO(60,280),lureO(520,110,'Open the steam valve','Steam shrieks from a pipe. The thing lurches toward the noise.'),
    D(296,336,48,16,'core',320,110)]}
};
function beginStage6(){
  chapter=6;T={lure:0,hide:0};redMode=false;hearts=3;updateHUD();roomId='core';player.x=320;player.y=310;player.dir='up';
  ghost.on=false;ghost.timer=6;fade=1;roomT=3;sfx.door();
  say('The study floor opens onto a vast chamber. Something that wears your shape is already walking toward you. Hide in lockers (E) or lure it away with noise.',8);
}
function hint6(){
  let t;
  if(!T.seals)t='Each seal wants a number from earlier: the clock hour, the escaped patient\u2019s photo number, the lullaby\u2019s first step, and how many journal entries were true. Your journal (J) helps.';
  else if(!T.mem)t='Touch the four memory shards in the machine room in the order the night really happened.';
  else t='Face the machine and make your choice.';
  say('Hint: '+t+' Lockers hide you. Radios and valves lure the entity away.',7);
}
function openChoice(){
  let ch=$('choice');
  if(!ch){ch=document.createElement('div');ch.className='screen';ch.id='choice';
    ch.innerHTML='<div class="card plain"><h2>The Final Choice</h2><p>The machine hums. From a glass cylinder, your friend\u2019s voice: "Please. Choose."</p><div class="row stack"></div></div>';
    [['destroy','Destroy the machine'],['rescue','Rescue your friend'],['accept','Accept the manor\u2019s offer'],['remember','Remember who you are']].forEach(([k,l])=>{const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=l;b.onclick=()=>{closeModal();chooseEnding(k)};ch.querySelector('.row').appendChild(b)});
    $('view').appendChild(ch)}
  ch.querySelector('.row').children[3].hidden=true;
  openModal('choice',c=>{if(c==='Escape')closeModal()});
}
const CAP={destroy:'The machine falls silent. The wipes stop. Somewhere far below, something begins to laugh.',rescue:'Mara leans on your shoulder. The morning is cold and bright. Behind your eyes, a door stays open.',accept:'You walk back inside. The door closes gently behind you.',remember:'You remember everything. The front door was never locked from the outside.',together:'Five of you walk into the sunrise, and Mara is with you. Nobody is watching.'};
let capT=0;
function startEnding(kind){
  mode='end';E={t:0,len:36,kind,i:0};ghost.on=false;$('msg').classList.remove('show');sfx.solve();
  E.mus=setInterval(()=>{tone([262,330,392,523,392,330,294,349][E.i++%8],1.6,'triangle',kind==='accept'?.04:.08)},650);
}
function drawEnding(){
  const c=ctx,t=E.t,acc=E.kind==='accept',k=acc?0:clamp(t/12,0,1),night=exterior(0),dawn=acc?night:exterior(1);
  const mix=(a,b)=>mixc(a,b,k);vgrad(c,0,0,W,H,[[0,mix('#0a0f17','#4d6484')],[.45,mix('#1b2736','#b98a78')],[.7,mix('#39434b','#f0b87c')],[1,'#1a1412']]);
  if(!acc){const y=292-k*86;c.save();c.globalCompositeOperation='lighter';rglow(c,250,y,230,'255,176,96',.55*k);c.restore();circ(c,250,y,20,'rgba(255,238,196,'+k+')')}
  skyFog(0,210,.4,-5,2.6,acc?'#2a3644':'#a98478');
  c.drawImage(night.far,0,0,W,H);if(k>0){c.globalAlpha=k;c.drawImage(dawn.far,0,0,W,H);c.globalAlpha=1}
  /* the window: it stays lit only if you stayed */
  if(acc){const n=t>10;rect(c,359.5,147,11,24,n?'#f2b862':'#b9742f');if(n){circ(c,365,156,2.4,'#120a08');rr(c,361,159,8,12,[4,4,0,0],'#120a08')}rect(c,364.6,147,.8,24,'#1a100a');c.save();c.globalCompositeOperation='lighter';rglow(c,365,159,46,'255,170,80',.4);c.restore()}
  skyFog(236,84,.42,6,2.2,acc?'#93a3b4':'#e6b79a');
  /* the walk: down the drive and out, or back up to the door */
  const w=clamp(t/30,0,1),q=acc?1-w:w,px=462-Math.sin(q*3.1)*34-q*24,py=276+q*q*104,s=.36+q*q*1.5,pair=E.kind==='rescue'||E.kind==='remember'||E.kind==='together',dir=acc?'up':'down';
  const al=acc?clamp((1-w)*9,0,1):1;
  if(E.kind==='destroy'&&t>9)shade1(px+26,py-12,s*1.25,'cold',dir,.8);
  if(E.kind==='together')for(let i=1;i<=4;i++)shade1(px+(i-2.5)*20*s,py-8*s,s*.95,'you',dir);
  shade1(px,py,s,'you',dir,al);if(pair)shade1(px+15*s,py-2*s,s*.97,E.kind==='remember'?'you':'mara',dir);
  c.drawImage(night.near,0,0,W,H);if(k>0){c.globalAlpha=k;c.drawImage(dawn.near,0,0,W,H);c.globalAlpha=1}
  c.drawImage(vig,0,0,W,H);c.textAlign='center';
  if(t<14){c.globalAlpha=clamp(Math.min(t/2,(14-t)/2),0,1);vgrad(c,0,H-96,W,96,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.85)']]);c.fillStyle='#f6eee0';c.font='17px '+F_TEXT;wrapLines(c,CAP[E.kind],560).forEach((l,i,a)=>c.fillText(l,W/2,H-26-(a.length-1-i)*22));c.globalAlpha=1}
  else{
    rect(c,0,0,W,H,'rgba(3,2,4,'+Math.min(.72,(t-14)/3)+')');
    const L=['The Hollow Manor','','A game by '+CREDIT_NAME,'','The Hollow Manor','The Forgotten Wing','The Underground Laboratory','The Nursery','The Mirror Realm','The Heart of the Manor','Cycle 02','The Maze','','Thank you for playing'];
    L.forEach((l,i)=>{const y=H+20+i*30-(t-14)*24;c.globalAlpha=clamp((H-y)/40,0,1)*clamp((y-6)/40,0,1);c.font=(i===0?'38px '+F_OLD:i===2?'22px '+F_TEXT:'16px '+F_TEXT);c.fillStyle=i===0||i===2?'#f0dcae':'#d8cdb8';c.fillText(l,W/2,y)});c.globalAlpha=1;
  }
}
function wrapLines(c,s,w){const out=[];let l='';for(const q of s.split(' ')){const n=l?l+' '+q:q;if(c.measureText(n).width>w&&l){out.push(l);l=q}else l=n}if(l)out.push(l);return out}
function flashEnd(kind){
  mode='fin';
  let f=$('fin');
  if(!f){f=document.createElement('div');f.id='fin';$('view').appendChild(f)}
  f.innerHTML='';f.style.display='flex';if(!OPT.calm){f.style.background='#d8d2c2';setTimeout(()=>{f.style.background='#000'},90)}
  const L=kind==='together'?['SUBJECT 07','SUBJECTS 07-A TO 07-D: REINTEGRATED','CHOICE ORIGIN: SUBJECT','OBSERVATION CYCLE: TERMINATED','Nobody is watching.']:kind==='remember'?['SUBJECT 07','MEMORY RESTORATION: INCOMPLETE','Physical escape: SUCCESSFUL','Simulated escape: NOT REQUIRED','Observation cycle terminated.','\u00a0','Subject 08 has woken up.']:kind==='destroy'?['SUBJECT 07','MEMORY WIPES: TERMINATED','CONTAINMENT: FAILED','The thing the machine was holding is awake.']:['SUBJECT 07','MEMORY RESTORATION COMPLETE','Simulated escape: SUCCESSFUL','Physical escape: FAILED','Beginning next observation cycle...'];
  L.forEach((t,i)=>setTimeout(()=>{const d=document.createElement('div');d.textContent=t;f.appendChild(d);if(i===0)sfx.scare()},500+i*650));
  setTimeout(()=>{f.style.display='none';f.innerHTML='';reset();mode='title';$('title').classList.add('on')},500+L.length*650+2400);
}
Object.assign(ROOMS,STAGE2,STAGE3,STAGE4,STAGE5,STAGE6);
/* ===== Hands-on puzzles replacing three code dials ===== */
const dropObj=(r,re)=>{ROOMS[r].objs=ROOMS[r].objs.filter(o=>!(typeof o.label==='string'&&re.test(o.label)))};
/* Stage 2: swap the portraits on the wall */
dropObj('archive',/^(Read the plate|Rearrange the frames)$/);
const SOLP=[1,4,3,0,2],pp=()=>T.pp||(T.pp=[0,1,2,3,4]);
ROOMS.archive.objs.push(...[0,1,2,3,4].map(k=>({x:100+k*88,y:4,w:56,h:56,
  label:()=>T.port?'Look at the portrait':T.sel===k?'Hang the frame back':T.sel!=null?'Swap with the lifted frame':'Lift this frame down',
  
  act:()=>{
    const p=pp();
    if(T.port){say(FAM[p[k]].n+'.',3);return}
    if(T.sel==null){T.sel=k;sfx.light();say('You lift the portrait of '+FAM[p[k]].n+'. Choose another frame to swap it with.',4);return}
    if(T.sel===k){T.sel=null;say('You hang it back.',2);return}
    const t=p[k];p[k]=p[T.sel];p[T.sel]=t;T.sel=null;sfx.door();
    if(p.every((v,i)=>v===SOLP[i]))portOk();else say('The frames trade places.',2);
  }})));
/* Stage 3: flip four breakers in order */
dropObj('lab',/^Breaker panel$/);
ROOMS.lab.objs.push(...[0,1,2,3].map(i=>({x:230+i*44,y:8,w:32,h:48,label:'Flip breaker '+(i+1),
  
  act:()=>{
    if(T.power){say('The panel hums.');return}
    const b=T.bs=T.bs||[];
    if(b.includes(i+1)){say('That breaker is already down.');return}
    b.push(i+1);sfx.light();
    if(b.length<4){say('Breaker '+(i+1)+' clunks into place.',2);return}
    if(b.join('')==='3142'){T.power=true;heal();sfx.solve();shake=.4;say('Lights stutter on. Somewhere nearby, electric locks release.',5)}
    else{T.bs=[];sfx.bad();shake=.3;lightsOut=.4;say('Sparks. All four breakers snap back up. Wrong order.',4)}
  }})));
/* Stage 4: turn the toys to cast the right shadows */
dropObj('attic',/^Arrange the toys$/);
const TOYS=[['bear','#8a6a4a',1],['rabbit','#d8d0c0',0],['horse','#6a4a30',3]],DX=[0,1,0,-1],DY=[-1,0,1,0];
ROOMS.attic.objs.push(...TOYS.map(([n,col,want],i)=>({x:250+i*60,y:200,w:44,h:40,solid:true,label:'Turn the '+n,
  
  act:()=>{
    if(T.shadow){say('Three shadows form a single open eye on the wall.');return}
    const t=T.toy=T.toy||[2,2,2];t[i]=(t[i]+1)%4;sfx.light();
    say('The '+n+' now faces '+['up','right','down','left'][t[i]]+'.',2);
    if(TOYS.every((x,j)=>t[j]===x[2])){T.shadow=true;heal();sfx.solve();say('A lamp swings on. Three shadows slide together on the wall into an eye. Somewhere, a lock clicks.',6)}
  }})));
/* ===== Stage 3 extras: The Pressure Valves and The Missing Experiment ===== */
const LOGX='LABORATORY LOG, Dr. Vane\n\nExp 1: Rig 2, 01:00, bed 9. Patient: "I remember my mother\u2019s name."\nExp 2: Rig 4, 03:00, bed 8. Patient: "I remember the garden. Then I do not."\nExp 3: Rig 6, 05:00, bed 7. Patient: "Who is the woman at the window?"\nExp 4: [PAGE TORN OUT]\nExp 5: Rig 10, 09:00, bed 5. Patient: "I am not afraid anymore."\nExp 6: Rig 12, 11:00, bed 4. Patient: "Please stop. I know the way out."\n\nThe rigs, the hours and the beds each follow their own simple pattern. Fill in Experiment 4.';
const EXP4='The missing page is restored, in ink:\n\nExp 4: Rig 8, 07:00, bed 6.\nSubject: your own name, in your own handwriting.\nResult: consciousness copied, memory stored, subject returned to the gate for the next cycle.\n\nIt is dated three nights ago.';
const VEC=[[1,-1,0,0],[0,1,-1,0],[0,0,1,-1],[-1,0,0,1]],lv=()=>T.lv||(T.lv=[7,3,6,4]);
ROOMS.tanks={name:'The Pressure Room',paint:PAINT.tanks,lights:()=>[{x:320,y:100,r:230,a:.6}],objs:[
  ...[0,1,2,3].map(k=>({x:110+k*100,y:8,w:60,h:52,label:'Read the gauge',
    
    act:()=>say('Tank '+'ABCD'[k]+' reads '+lv()[k]+'. The safe level is 5.',3)})),
  {x:520,y:8,w:64,h:48,label:'Read the sign',act:()=>say('"Safe pressure in all four tanks: 5. The containment door releases when the system is balanced."',5)},
  ...[0,1,2,3].map(i=>({x:125+i*100,y:150,w:34,h:34,solid:true,label:'Turn valve '+(i+1),
    
    act:()=>{
      if(T.valves){say('The valves are locked open. The system is balanced.');return}
      const l=lv();VEC[i].forEach((d,k)=>{l[k]+=d});sfx.light();
      say('Valve '+(i+1)+' turns. Tank '+'ABCD'[i]+' rises and tank '+'ABCD'[(i+1)%4]+' falls.',3);
      if(l.every(v=>v===5)){T.valves=true;heal();sfx.solve();shake=.4;say('The pressure equalises with a long hiss. Somewhere east, the containment door unlocks.',6)}
    }})),
  {x:300,y:250,w:40,h:30,solid:true,label:'Pull the vent lever',act:()=>{if(T.valves){say('The vent is sealed.');return}T.lv=null;sfx.bad();say('Steam vents. All four tanks drop back to where they started.',4)}},
  D(296,336,48,16,'lab',320,310),
  D(586,170,22,60,'contain',70,210,()=>!T.valves,'The containment door is sealed until the pressure equalises.')]};
ROOMS.contain={name:'Containment',paint:PAINT.contain,lights:()=>[{x:320,y:200,r:200,a:.6}],objs:[
  {x:250,y:190,w:100,h:44,solid:true,label:'Read the laboratory log',
    act:()=>{
      if(T.exp4){showNote('Experiment 4',EXP4);return}
      addNote('Laboratory log',LOGX);
      showNote('Laboratory log',LOGX,()=>openLogForm(()=>{T.exp4=true;heal();sfx.solve();shake=.5;addNote('Experiment 4',EXP4);showNote('Experiment 4',EXP4,()=>{sfx.scare();say('Your name. In your handwriting.',5)})},'Three dials: rig number, hour, bed number.'))
    }},
  {x:80,y:100,w:90,h:50,solid:true,label:'Examine the cot',act:()=>say('A narrow cot with leather straps. A coat is draped across it. Your coat.',5)},
  D(32,170,22,60,'tanks',550,210)]};
ROOMS.lab.objs.push({x:288,y:344,w:64,h:36},D(296,336,48,16,'tanks',320,310,()=>!T.power,LK));
{const lk=ROOMS.observe.objs.find(o=>o.label==='Open the tape locker'),orig=lk.act;
 lk.act=()=>{if(!T.exp4){say('A label on the locker: "Tapes are released only after the Experiment 4 record is verified."',5);return}orig()}}
/* ===== More hands-on puzzles for Stages 1, 2, 4, 5 and 6 ===== */
/* Stage 1: the coloured books (the strange book only appears once they are solved) */
const BK=[{n:'black',c:'#222'},{n:'blue',c:'#3a5ac0'},{n:'green',c:'#2f8a4a'},{n:'red',c:'#b3262b'}],BKS=['blue','red','green','black'];
ROOMS.library.objs.unshift(...BK.map((b,i)=>({x:70+i*42,y:12,w:26,h:46,label:'Press the '+b.n+' book',
  
  act:()=>{
    if(S.books){say('The books are locked in place.');return}
    const q=S.bk=S.bk||[];if(q.includes(i)){say('That book is already pressed in.');return}
    q.push(i);sfx.light();
    if(q.length<4){say('The '+b.n+' book sinks into the shelf.',2);return}
    if(q.every((v,k)=>BK[v].n===BKS[k])){S.books=true;heal();sfx.solve();say('A click inside the wall. On the right-hand shelf, a book slides out an inch.',5)}
    else{S.bk=[];sfx.bad();say('The books slide back out. That was not the order.',3)}
  }})));
{const sb=ROOMS.library.objs.find(o=>o.label==='Pull the strange book');sb.when=()=>S.books}
/* Stage 2: the hidden lock is a plain 3-digit dial again */
{const w=ROOMS.archive.objs.find(o=>o.label==='Examine the wall');w.label='Use the hidden lock';
 w.act=()=>{if(T.door)return;openTypeCode('The hidden lock','729',doorOk,'Type the three numbers the doll said twice, in the order they first appeared.')}}
/* Stage 4: play the music box keys */
const KP={s:'',t:'',ok:null,
  press(n){tone([262,294,330,349,392,440,494,523][n-1],.7,'triangle',.2);{const k=$('kRow').children[n-1];k.classList.add('hit');setTimeout(()=>k.classList.remove('hit'),140)}this.s=(this.s+n).slice(-this.t.length);$('kOut').textContent=this.s.split('').map(d=>['do','re','mi','fa','sol','la','ti','high do'][d-1]).join('   ');if(this.s.replace(/8/g,'1')===this.t){const f=this.ok;closeModal();afterPlay(f,200)}},
  clear(){this.s='';$('kOut').textContent=''}};
function openKeys(title,target,ok,intro){
  let el=$('keys');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='keys';
    el.innerHTML='<div class="card wide"><h2></h2><p class="small" id="kIntro"></p><div class="row" id="kRow"></div><div id="kOut" role="status"></div><div class="row"><button class="btn" id="kClear" type="button">Clear</button><button class="btn" id="kX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const row=el.querySelector('#kRow');
    ['do','re','mi','fa','sol','la','ti','high do'].forEach((n,i)=>{const b=document.createElement('button');b.className='btn';b.type='button';b.style.setProperty('--i',i);b.innerHTML='<b>'+(i+1)+'</b><span>'+n+'</span>';b.onclick=()=>KP.press(i+1);row.appendChild(b)});
    el.querySelector('#kX').onclick=closeModal;el.querySelector('#kClear').onclick=()=>KP.clear();
  }
  el.querySelector('h2').textContent=title;$('kIntro').textContent=intro;
  KP.t=target;KP.ok=ok;KP.s='';$('kOut').textContent='';
  openModal('keys',c=>{if(c==='Escape')closeModal();else if(/^(Digit|Numpad)[1-8]$/.test(c))KP.press(+c.slice(-1));else if(c==='Backspace')KP.clear()});
}
/* Stage 5: use your own delayed copy to hold the second pressure plate */
ROOMS.hallM.objs.push(...[180,460].map((x,i)=>({x:x-28,y:268,w:56,h:34})));
{const k=ROOMS.hallM.objs.find(o=>o.label==='Take the silver key'),oa=k.act;
 k.act=()=>{if(!T.plates){say('The key sits under a glass dome. Two floor plates glow in front of the table, one on each side of the hall.',5);return}oa()}}
/* Stage 6: touch the memory shards in the order it happened */
const SH=['Your friend whispered "Count the candles" and you laughed.','The lights turned red. Your friend pointed at an empty bed.','You both reached the front door at dusk. It was already locked.','Your friend stepped into the glass. You stood still and watched.'],SHO='3124';
ROOMS.machine.objs.push(...[[130,190],[200,250],[450,250],[510,190]].map(([x,y],i)=>({x,y,w:30,h:30,solid:true,label:'Touch the memory shard',
  
  act:()=>{
    if(T.mem){say('The shard is dark and empty now.');return}
    const m=T.ms=T.ms||[];if(m.includes(i+1)){say('You have already touched this memory.');return}
    m.push(i+1);sfx.light();say('"'+SH[i]+'"',5);
    if(m.length<4)return;
    if(m.join('')===SHO){T.mem=true;heal();sfx.solve();addNote('Restoration log',LOGM);saveCheckpoint();showNote('Restoration log',LOGM,()=>{shake=.6;sfx.scare();say('You have been here before. More than once. Face the machine.',6)})}
    else{T.ms=[];sfx.bad();say('The memories scatter and re-form. That was not the order it happened.',5)}
  }})));
{const cs=ROOMS.machine.objs.find(o=>o.label==='Use the memory console');cs.act=()=>{if(T.mem){say('The console is quiet. The truth is out.');return}say('The console waits. Four memory shards drift around the room. Touch them in the order it happened.',7)}}
/* ===== Stage 1: make the safe clue easier to follow ===== */
const HEARTH='A tiny child\u2019s shoe lies in the embers. Scratched into the hearthstone:\n\n"Blue first.\nRed comes after blue.\nGreen comes right after red.\nBlack ends the tale."\n\nThe colored books on the left shelf must be pressed in this order.';
{const sf=ROOMS.cellar.objs.find(o=>o.label==='Open the safe');
 sf.act=()=>{if(S.safe){say('The safe is open and empty.');return}if(!S.page){say('Three dials and no idea what to enter. The code must be written down somewhere upstairs. The library shelves are worth another look.',6);return}openSafe()}}
/* ===== Stage 2 expansion: four corridors, a carried candle, and a light that must be abandoned ===== */
const SIB=[['Edmund',1851],['Corvin',1857],['Aldric',1849],['Silas',1853]];
const TN3='A torn note, pinned beside the doors:\n\nSome doors breathe. One steals the breath away.\nThe rest only pretend to.';
const N4='Scratched into the floorboards:\n\nThree times you followed what burned.\nNow follow what remains.';
const whisperCfg=()=>V(null,.8,.55,0,100,[["Don't turn around.",.85]]);
const cXs=()=>T.cor===2?[128,256,384,512]:[160,320,480];
const cDoor=i=>({door:true,get x(){return (cXs()[i]||-99)-28+((T.off||[])[i]||0)},y:64,w:56,h:20,when:()=>i<cXs().length,
  lock:()=>!T.candle,lockMsg:'It is too dark to choose a door. Take the candle from the wall first.',fn:()=>corrPick2(i)});
const sibObj=k=>({x:[128,256,384,512][k]-22,y:352,w:44,h:30,when:()=>T.cor===2,label:'Look at the damaged portrait',
  
  act:()=>say('A damaged portrait. The plate reads: '+SIB[k][0]+' Vane, born '+SIB[k][1]+'. The face has been scratched out.',5)});
const flameState=()=>T.fst||{s:1,dx:0,flick:0};
function playerLightR(){
  if(chapter===2&&roomId==='corr'){if(!T.candle)return 40;return 22+128*flameState().s}
  return chapter===8?115:150;
}
function drawFlame(x,y){
  if(!T.candle)return;const st=flameState();if(st.s<=.03)return;
  ctx.save();ctx.translate(x,y);ctx.transform(1,0,-st.dx*.09,1,0,0);flame(ctx,0,0,st.s*1.25+Math.sin(time*18)*.18*st.flick);ctx.restore();
}
function corrUpdate(dt){
  if(T.rl>0)T.rl-=dt;
  corrParanoia(dt);
  if(T.cor===4)T.t4=(T.t4||0)+dt;
  if(!T.candle){T.fst={s:0,dx:0,flick:0};return}
  const xs=cXs();let s=1,dx=0,fl=0;
  if(T.back>0){T.back-=dt;dx=-10;s=.9}
  else if(T.cor===1)dx=clamp((xs[T.good]-player.x)/70,-1,1)*7;
  else if(T.cor===2){
    const d=Math.hypot(player.x-320,player.y-60),a=clamp((140-d)/80,0,1);T.wa=a;
    if(a>.7&&!T.read){T.read=true;addNote('Writing in the wall','Where the third brother stood, the passage remains.');say('Faint writing glows in the stone: "Where the third brother stood, the passage remains."',6)}
    if(T.read&&d>210)T.chg=Math.min(1,(T.chg||0)+dt*.4);
  }else if(T.cor===3){
    if(T.fs==null)T.fs=1;
    if(!T.out){
      const n=xs.findIndex(x=>Math.abs(player.x-x)<70&&player.y<170);
      if(n===2)T.fs-=dt*.8;else T.fs=Math.min(1,T.fs+dt*1.2);
      if(n===0)fl=1;
      if(T.fs<=0){T.out=true;T.fs=0;sfx.bad();say('Don\u2019t turn around.',4);speak(whisperCfg())}
    }
    s=T.out?0:Math.max(.05,T.fs);
  }else if(T.cor===4)s=(T.rl>.55&&T.rl<1.1)?1:0;
  T.fst={s,dx,flick:fl};
}
function corrReset(){T.off=[0,0,0,0];T.para=0;T.good=Math.floor(Math.random()*3);player.x=320;player.y=310;player.dir='up';fade=1;doorCool=.6;sfx.door();T.t4=0;T.fs=T.out?0:1}
function corrNext(){
  if(T.cor>=4){T.route=3;changeRoom('archive',320,300);say('The last door opens onto a long gallery. Behind you, the corridor is gone.',5);return}
  T.cor++;corrReset();
  say(['','Another corridor, longer than the last. Four doors, all alike. The candle no longer leans.','A third corridor. Three doors, marked A, B and C.','The last corridor is almost completely dark.'][T.cor-1],5);
}
function corrPick2(i){
  const cor=T.cor,good=cor===2?3:cor===3?2:T.good;
  if(i!==good){
    say(['You step through and find yourself back at the start. Was the corridor always this long?','The door opens onto the same corridor. Nothing has changed except you.','The door opens onto the same corridor. The doors seem to lean closer.','Darkness, and then the same corridor again.'][cor-1],4.5);
    sfx.bad();corrReset();return;
  }
  if(cor===1){T.back=1.1;doorCool=3;sfx.door();say('The flame lies flat and bends backward, as though something on the other side is breathing toward you.',4);afterPlay(corrNext,1100);return}
  if(cor===4){T.rl=1.3;doorCool=3;say('The candle relights by itself. For one breath. Then it is gone again.',3);afterPlay(corrNext,1350);return}
  corrNext();
}
function examineCandle(){
  if(!(chapter===2&&roomId==='corr'&&T.candle))return;
  say([
    'The flame leans, restless, as if something is pulling at it.',
    'The flame stands still. Something here is waiting to be seen.',
    T.out?'The candle is dead. It will not relight.':'The flame reacts to the doors in different ways. Try standing near each one.',
    'The candle is cold wax. The wick is black and will not take a spark.'][T.cor-1],4);
}
function corrHint(){
  return [
    !T.candle?'Take the candle from the holder on the left wall. Then watch which way its flame leans as you walk, and go through that door.':'Watch which way the candle flame leans as you walk. Go through that door.',
    'Hold the candle near the wall between the doors to read the writing. Then study the four portraits on the bottom wall: sort the brothers by birth year.',
    'Stand near each door and watch what the candle does. Read the torn note on the wall.',
    'Your candle is no use here. The note said to follow the light. Look for a faint glow under one door.'][T.cor-1];
}
ROOMS.corr.objs=[
  cDoor(0),cDoor(1),cDoor(2),cDoor(3),
  {x:34,y:230,w:16,h:36,when:()=>T.cor===1&&!T.candle,label:'Take candle',
    
    act:()=>{T.candle=true;sfx.pick();say('You take the candle. Its small flame is the only light you have.',4)}},
  {x:34,y:170,w:14,h:26,when:()=>T.cor===1,label:'Read the note',act:()=>{addNote('Pinned note',CN);showNote('Pinned note',CN)}},
  {x:260,y:6,w:120,h:50,when:()=>T.cor===2},
  ...[0,1,2,3].map(sibObj),
  {x:34,y:170,w:14,h:26,when:()=>T.cor===3,label:'Read the torn note',act:()=>{addNote('Torn note',TN3);showNote('Torn note',TN3)}},
  {x:322,y:322,w:18,h:12,when:()=>T.cor===4,label:'Read the scratched message',act:()=>{addNote('Scratched message',N4);showNote('Scratched message',N4)}}
];
ROOMS.corr.lights=()=>{
  const L=[];
  if(T.cor===1&&!T.candle)L.push({x:46,y:246,r:150,a:.8});
  if(T.cor===4){const g=.12+.55*Math.min(1,(T.t4||0)/50);L.push({x:cXs()[T.good],y:76,r:30+g*50,a:g})}
  return L;
};
/* ===== Endings: checkpoint, per-ending screens, endings counter ===== */
const REMEMBER_CARDS=[
  ['MEMORY RESTORED // ORIGIN','You remember a house before it was a manor. A girl named Mara, alone in a room with one window. The first subject.',null,38],
  ['MEMORY RESTORED // THE FRIEND','She was lonely. She remembered a friend she had never had, and the machine, which keeps everything, made her one.',null,38],
  ['MEMORY RESTORED // YOU','That friend was you. Every memory of a life outside these walls was hers, never yours.',null,38],
  ['MEMORY RESTORED // THE DOOR','Mara was never missing. She was waiting. You were the only thing that ever came when she called.',null,38],
  ['THE FRONT DOOR','It was never locked from the outside. Together, for the first time, you open it.',null,38]
];
const ACCEPT_CARDS=[
  ['THE MANOR ACCEPTS','The screen goes black. In the dark, the static from the beginning crackles again.',null,40],
  ['THE HOLLOW MANOR','WELCOME BACK.\n\nYou have done this before.',null,60],
  ['CYCLE 02','You are back in the entrance hall.',null,45]
];
function markEnding(k){try{const e=JSON.parse(localStorage.getItem('hmEnd')||'{}');e[k]=1;localStorage.setItem('hmEnd',JSON.stringify(e))}catch(x){}}
const ACTIVE_ENDINGS=['accept','rescue','remember'];
function endingsFound(){try{const e=JSON.parse(localStorage.getItem('hmEnd')||'{}');return ACTIVE_ENDINGS.filter(k=>e[k]).length}catch(x){return 0}}
function saveCheckpoint(){try{localStorage.setItem('hmCP',JSON.stringify({n:notes}))}catch(e){}}
function playCards(deck,done){closeModal();$('msg').classList.remove('show');noise(.8,.2,2500);runIntro(deck,done)}
function chooseEnding(k){
  if(k==='accept'){markEnding('accept');playCards(ACCEPT_CARDS,startCycle2);return}
  if(k==='destroy'||k==='rescue'){playCards(k==='destroy'?FOOL_DESTROY:FOOL_RESCUE,()=>startCycle2(true));return}
  if(k==='remember'){markEnding(k);playCards(rememberDeck(),()=>startEnding('remember'));return}
  markEnding(k);startEnding(k);
}
function startFromCheckpoint(){
  let d=null;try{d=JSON.parse(localStorage.getItem('hmCP'))}catch(e){}
  if(!d)return;
  ['title','over','win'].forEach(i=>$(i).classList.remove('on'));
  reset();notes=Array.isArray(d.n)?d.n.filter(validNote):[];chapter=6;mode='play';initAudio();
  T={lure:0,hide:0,seals:true,mem:true};roomId='machine';player.x=320;player.y=300;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=2.5;hearts=3;updateHUD();
  say('Your memories are whole again. The machine waits. Face it when you are ready.',6);
  saveGame();
}
function refreshTitleExtras(){
  const row=document.querySelector('#title .row');if(!row)return;
  let b=$('bFinal');
  if(!b){b=document.createElement('button');b.id='bFinal';b.className='btn';b.type='button';b.textContent='Return to the final choice';b.onclick=startFromCheckpoint;row.appendChild(b)}
  let has=false;try{has=!!localStorage.getItem('hmCP')}catch(e){}
  b.hidden=!has;
  let b2=$('bCycle2');
  if(!b2){b2=document.createElement('button');b2.id='bCycle2';b2.className='btn';b2.type='button';b2.textContent='Enter Cycle 02';b2.onclick=startCycle2;row.appendChild(b2)}
  let acc=false;try{acc=!!JSON.parse(localStorage.getItem('hmEnd')||'{}').accept}catch(e){}
  b2.hidden=!acc;
  let c=$('endCount');
  if(!c){c=document.createElement('p');c.id='endCount';c.className='small';row.parentNode.appendChild(c)}
  const n=endingsFound();c.textContent=n?('Endings found: '+n+' of '+ACTIVE_ENDINGS.length):'';
}
/* ===== CYCLE 02: the changed entrance hall (side quests) ===== */
const MARA2='Mara\u2019s note, folded small:\n\n"I remember you saying yes. I wish you hadn\u2019t.\n\nThe clock gave its hands away. One went where the stories sleep. One went where the guests were never fed.\n\nFind them. Find the hour it wants. The wall is only a door that forgot itself."';
const DIARY2='The diary\u2019s last page is dated TOMORROW. In Elara\u2019s hand:\n\n"At twenty past four the clock stops being kind. Set it, and the wall remembers it was a door.\n\nI will not be here to see it. Or I will, and I will not remember."';
const EXPTXT='The four screens flicker into one.\n\nFOUR EXPERIMENTS. ONE SUBJECT.\n\nSomewhere beyond the glass, a steel door unlocks.';
const C2END=[['CYCLE 02','The machine below is awake. It remembers that you said yes, and so does she.\n\nThe second confrontation arrives in the next update.',null,45]];
const MON=[['04:48','EXPERIMENT 07-B','Subject 07 destroys the machine. Something far below begins to laugh. Result: containment failure.'],['01:05','EXPERIMENT 07-A','Subject 07 carries a woman into the sunrise. Result: escape confirmed. Physical escape: failed.'],['06:30','EXPERIMENT 07-D','Subject 07 remembers. Subject 08 wakes. Result: an unexpected variable.'],['03:12','EXPERIMENT 07-C','Subject 07 accepts the offer. The hall resets. Result: cycle 02.']],MSEQ='1302';
const glint=(x,y,label,flag,text)=>({x,y,w:30,h:16,label,when:()=>!T[flag],
  
  act:()=>{T[flag]=true;sfx.pick();say(text,5)}});
const lf=ROOMS.library.objs,fo=ROOMS.foyer.objs,dn=ROOMS.dining.objs;
ROOMS.foyer2={name:'The Entrance Hall',paint:PAINT.foyer,lights:()=>[{x:130,y:70,r:115,a:.75},{x:450,y:75,r:125,a:.5,col:'80,120,200'},...(T.hall?[{x:514,y:70,r:90,a:.8,col:'80,230,230'}]:[])],objs:[
  ...fo.filter(o=>!o.door&&(o.label==='Look at portrait'||o.solid)),
  {x:180,y:290,w:30,h:16,label:'Pry up the loose board',when:()=>!T.mnote,
    
    act:()=>{T.mnote=true;sfx.pick();addNote('Mara\u2019s note',MARA2);showNote('Mara\u2019s note',MARA2)}},
  {x:292,y:64,w:56,h:20,label:'Try the cellar door',act:()=>say('Bricked up. Whatever was beneath this house is not under it tonight.',5)},
  {...D(486,64,56,20,'ctrl2',320,310,()=>!T.hall,'The new door has no handle yet. The wall behind it is humming.')},
  D(32,170,22,60,'library2',550,210),
  D(586,170,22,60,'dining2',70,210)]};
ROOMS.library2={name:'The Library',paint:PAINT.library,lights:()=>[{x:320,y:60,r:120,a:.9},{x:200,y:180,r:80,a:.8},{x:195,y:300,r:50,a:.55}],objs:[
  {...lf.find(o=>o.draw===drawFire),act:()=>say('The fire burns low. The child\u2019s shoe is gone from the embers.',5)},
  {...lf.find(o=>o.draw===drawDesk),label:'Read the diary',act:()=>{T.diary2=true;addNote('Diary: tomorrow',DIARY2);showNote('Diary: tomorrow',DIARY2)}},
  lf.find(o=>o.draw===drawArmchair),
  glint(180,290,'Take the hour hand','hand1','You work a heavy brass hour hand free from a gap between the books. It is warm.'),
  D(586,170,22,60,'foyer2',70,210)]};
ROOMS.dining2={name:'The Dining Room',paint:PAINT.dining,lights:()=>[{x:320,y:205,r:150,a:.85},{x:560,y:60,r:50,a:.55},{x:135,y:300,r:50,a:.55}],objs:[
  dn.find(o=>o.label==='Examine the table'),
  ...dn.filter(o=>o.solid&&!o.label),
  {x:536,y:64,w:48,h:44,solid:true,label:'Set the clock',draw:drawClock2,act:()=>{
    if(T.clock2){say('The clock stands at twenty past four.');return}
    if(!(T.hand1&&T.hand2)){say('The clock face is bare. It needs both its hands.',5);return}
    openClockFace2()}},
  glint(120,290,'Take the minute hand','hand2','Behind a stack of plates lies the long minute hand. It points at you, then slowly away.'),
  D(32,170,22,60,'foyer2',570,210)]};
ROOMS.ctrl2={name:'The Control Room',paint:PAINT.ctrl2,lights:()=>[{x:320,y:100,r:240,a:.6,col:'60,200,200'}],objs:[
  ...MON.map(([t,h,txt],k)=>({x:100+k*110,y:8,w:80,h:48,label:'Replay the recording',
    draw:(c,o)=>{rect(c,o.x,o.y,o.w,o.h,'#2a3236');rect(c,o.x+5,o.y+5,o.w-10,o.h-10,'#07100f');const on=T.ctrl||(T.ms2||[]).includes(k);for(let i=0;i<7;i++){c.fillStyle=on?'rgba(90,230,160,.25)':'rgba(120,170,170,'+(.08+.1*Math.abs(Math.sin(time*7+i+k*2)))+')';c.fillRect(o.x+7,o.y+8+i*5,o.w-14,2)}c.fillStyle=on?'#8af0b0':'#6fbf8a';c.font='bold 11px "Courier New",monospace';c.textAlign='center';c.fillText(t,o.x+o.w/2,o.y+o.h-12)},
    act:()=>{
      if(T.ctrl){say('The screens show a single word: SUBJECT.',3);return}
      const q=T.ms2=T.ms2||[];if(q.includes(k)){say('That recording has already played.',2);return}
      q.push(k);sfx.light();say(h+' ['+t+']: '+txt,8);addNote('Recording '+h.slice(-4),h+': '+txt);
      if(q.length<4)return;
      if(q.join('')===MSEQ){T.ctrl=true;heal();sfx.solve();shake=.5;addNote('The four experiments',EXPTXT);showNote('The four experiments',EXPTXT,()=>say('At the east end of the room, a steel door unlocks with a heavy clunk.',6))}
      else{T.ms2=[];sfx.bad();say('The screens scramble. The recordings were not played in the order they happened.',5)}
    }})),
  D(32,170,22,60,'foyer2',514,110)]};
/* ===== Cycle 02 continued: the Cell Block, the Listening Room and the Threshold ===== */
const CODES=['105','448','312','630'];
const CELLTX=[
  'Cell A. A cot with leather straps. On it, a coat: your coat. A name tag in your handwriting: SUBJECT 07-A.\n\nScratched into the wall: "I carried her out. Mara was so light."\n\nPencilled along the frame of the cot, small and careful: "The signal began at 80. Nobody was listening yet."',
  'Cell B. A burned coat: your coat. A name tag in your handwriting: SUBJECT 07-B.\n\nScratched into the wall: "I broke it. It was holding something. I should have asked what."\n\nBurned into the floor beside the coat: "They increased it by 15. It screamed for a whole night."',
  'Cell C. A neatly made bed. On it, a coat: your coat. A name tag in your handwriting: SUBJECT 07-C.\n\nScratched into the wall: "I said yes. She sounded so relieved. Why was she relieved?"\n\nStitched into the pillowcase, in thread the colour of old blood: "Then they lowered it by 4, so it would sound kinder."',
  'Cell D. An empty cot, still warm. A coat beside it: your coat. A name tag in your handwriting: SUBJECT 07-D.\n\nScratched into the wall: "I remembered. They turned the dial once more: seven tenths higher. That was when I finally heard her voice. Listen."'];
const FOUR='Four cots. Four coats. Four name tags in your own handwriting.\n\nEvery one of them was you, and every one of them believed they were the only one.';
const TRANS='Static. Then Mara\u2019s voice, calm and kind:\n\n"Say yes. Say yes, my love, and I can keep you. I cannot keep the ones who say no. I cannot keep the ones who break things. Say yes."\n\nThe same words, again and again, to four different copies of you.';
const hasNote=t=>notes.some(n=>n.title===t);
/* older saves wrote the recording timestamps and the radio frequency into the journal; keep the story, drop the answers */
function scrubC2Notes(){
  const fix=l=>{if(!Array.isArray(l))return;for(const n of l){if(!n||typeof n.title!=='string'||typeof n.text!=='string')continue;
    if(/^Recording 07-[A-D]$/.test(n.title))n.text=n.text.replace(/ \[\d\d:\d\d\]:/,':');
    const m=/^Cell ([A-D])$/.exec(n.title);if(m)n.text=CELLTX['ABCD'.indexOf(m[1])]}};
  fix(notes);fix(JB);
}
ROOMS.ctrl2.objs.push({...D(586,170,22,60,'cells',70,210,()=>!T.ctrl,'The steel door is sealed. The recordings have not all played in the right order.')});
ROOMS.cells={name:'The Cell Block',paint:PAINT.cells,lights:()=>[{x:320,y:90,r:230,a:.55,col:'120,200,220'}],objs:[
  ...[0,1,2,3].map(k=>({x:100+k*110,y:8,w:64,h:48,label:'Open cell '+'ABCD'[k],
    
    act:()=>{
      const cl=T.cell=T.cell||[false,false,false,false],L='ABCD'[k];
      if(cl[k]){say('Cell '+L+' stands open. Its belongings are in your journal.',3);return}
      openCellEntry(k,()=>{
        cl[k]=true;sfx.pick();addNote('Cell '+L,CELLTX[k]);T.tags=(T.tags||0)+1;updateHUD();
        if(cl.every(Boolean)){T.cells=true;heal();sfx.solve();shake=.4;addNote('Four of you',FOUR);showNote('Cell '+L,CELLTX[k],()=>showNote('Four of you',FOUR,()=>say('Somewhere ahead, a steel door unlocks.',5)))}
        else showNote('Cell '+L,CELLTX[k]);
      },'Enter the timestamp of this experiment\u2019s recording, without the colon.');
    }})),
  lockerO(44,270),lureO(520,280,'Rattle the bars','The bars ring out down the corridor. The thing turns toward the sound.'),
  D(32,170,22,60,'ctrl2',550,210),
  D(586,170,22,60,'radio',70,210,()=>!T.cells,'The steel door ahead stays sealed until every cell is open.')]};
ROOMS.radio={name:'The Listening Room',paint:PAINT.radio,lights:()=>[{x:320,y:200,r:150,a:.6}],objs:[
  {x:280,y:170,w:80,h:50,solid:true,label:'Tune the radio',
    
    act:()=>{
      if(T.tuned){showNote('Mara\u2019s transmission',TRANS);return}
      openRadioTuner(()=>{T.tuned=true;heal();sfx.solve();addNote('Mara\u2019s transmission',TRANS);speak(V(null,.9,1.1,.02,220,[["Say yes.",.9],["Say yes, my love.",.95],["And I can keep you.",.9]]));showNote('Mara\u2019s transmission',TRANS)});
    }},
  lockerO(560,110),lureO(70,280,'Bang on the pipes','The pipes clang like a bell. The thing lurches toward the noise.'),
  D(32,170,22,60,'cells',550,210),
  D(586,170,22,60,'thresh',70,210,()=>!T.tuned,'The door is dead. Perhaps the radio can wake it.')]};
const SEALS=[['COPIES','Four of you','Four coats, four name tags. Each of them sure they were the only one.'],['VOICE','Mara\u2019s transmission','She asked every one of them to say yes.'],['OBSERVER','The four experiments','Someone watched all of it from this side of the glass.']];
ROOMS.thresh={name:'The Threshold',paint:PAINT.thresh,lights:()=>[{x:320,y:110,r:230,a:.65,col:'90,230,230'}],objs:[
  ...SEALS.map(([n,req,txt],k)=>({x:130+k*160,y:110,w:60,h:50,solid:true,label:'Touch the seal',
    
    act:()=>{
      const sl=T.sl=T.sl||[false,false,false];
      if(sl[k]){say('The seal glows. '+txt,3);return}
      if(!hasNote(req)){say('The seal stays dark. You have not understood this yet.',4);return}
      sl[k]=true;sfx.light();say('The seal accepts. '+txt,5);
      if(sl.every(Boolean)){T.seals3=true;heal();sfx.solve();shake=.5;setTimeout(()=>say('All three seals burn white. The machine door begins to open on its own.',6),1200)}
    }})),
  {x:290,y:8,w:60,h:52,label:'Open the machine door',
    act:()=>{if(!T.seals3){say('Three seals hold the door shut.',4);return}playCards(C2END,quitToTitle)}},
  D(32,170,22,60,'radio',550,210)]};
function hint7(){
  let t;
  if(T.wiped&&!T.jok)t='Your journal is gone. Mara\u2019s note under the loose board in this hall says where you hid it from yourself. Look in the dining room, then the library.';
  else if(!(T.hand1&&T.hand2))t='Mara\u2019s note says the clock gave its hands away: one where the stories sleep (the library), one where guests were never fed (the dining room). Look for glints. Ghosts wander these rooms now: use lockers and noise.';
  else if(!T.diary2)t='The desk in the library holds a diary with a date that should not exist. It says when the clock must stop.';
  else if(!T.hall)t='Set the clock in the dining room to the time in the diary: the hour, then the minutes.';
  else if(!T.ctrl)t='The new door in the entrance hall leads to the control room. The monitors do not say which experiment they hold until they play. Replay the four recordings in order: 07-A, then B, then C, then D. A wrong one resets the run, but the screens remember which letter each one is.';
  else if(!T.cells)t='Each cell opens with the timestamp of its own experiment, without the colon. Your journal does not keep the times, but the monitors in the control room still show each letter and its time. Go back and read them.';
  else if(!T.tuned)t=(T.rh=(T.rh||0)+1)<2?'The four cells each kept one part of the story of the signal. Read them in order, from Cell A to Cell D.':'Cell A says where the signal began. Each of the next three cells changes it, in order: B, then C, then D. Work out where it ended and set the radio\u2019s three dials to it.';
  else if(!T.seals3)t='Touch the three seals in the Threshold. Each one needs something you have already uncovered: the four of you, her voice, the observer. Then open the machine door.';
  else if(!T.talk)t='Face the machine.';
  else if(!T.mara)t='Speak to Mara in her glass cylinder.';
  else if(!T.placed)t='The panel at the base of the machine describes four experiments, but not which subject each was. Your journal holds what each recording showed. Match every tag to its description, then pull the lever.';
  else t='Face the machine. It has nothing left to offer you. Then go down, and end it.';
  say('Hint: '+t,8);
}
/* ===== Cycle 02: the second confrontation ===== */
const MACHINE_CARDS=[
  ['THE MACHINE','You said yes. I remember.',null,45],
  ['THE MACHINE','You were given four choices. You believed one of them would free you.',null,40],
  ['THE MACHINE','How many times must we repeat this experiment before you understand?',null,40],
  ['THE MACHINE','You were never the one choosing.',null,70],
  ['THE MACHINE','Look at her. She has been choosing for you the whole time.',null,45]];
const MARA_CARDS=[
  ['MARA, BEHIND THE GLASS','I remember you. Every one of you.',null,50],
  ['MARA','I did not know how to keep a friend. So I made one. And when he left, I made another.',null,40],
  ['MARA','I told them to say yes because yes was the only answer that stayed.',null,40],
  ['MARA','I am so tired of choosing for you. Please. Choose for yourself.',null,50]];
const YES_CARDS=[['YOU SAY YES','The machine hums. Mara smiles, relieved. The hall resets.',null,45],['CYCLE 03','You have done this before.',null,70]];
const NO_CARDS=[['YOU SAY NO','Mara cannot keep the ones who say no. The lights go out, one by one.',null,45],['TRY AGAIN','Nothing you remember is yours. Nothing you choose is final.',null,50]];
const TOGETHER_CARDS=[
  ['WE CHOOSE','Four coats. Four name tags. Four copies of you, standing behind you in the dark.',null,40],
  ['07-A, 07-B, 07-C, 07-D','"I carried her out." "I broke it." "I said yes." "I remembered."',null,40],
  ['ALL OF YOU','Not yes. Not no. Together: we choose to leave, and to take her with us.',null,45],
  ['THE MACHINE','Impossible. The subject cannot choose.',null,70]];
const backToPlay=()=>{mode='play'};
function openFinal5(){
  let ch=$('final5');
  if(!ch){
    ch=document.createElement('div');ch.className='screen';ch.id='final5';
    ch.innerHTML='<div class="card plain"><h2>The Last Choice</h2><p>The machine waits. Mara waits. Behind you, in the dark, so do the others.</p><div class="row stack"></div></div>';
    [['yes','Say yes, again'],['no','Say no'],['together','We choose together']].forEach(([k,l])=>{
      const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=l;
      b.onclick=()=>{closeModal();
        if(k==='yes')playCards(YES_CARDS,quitToTitle);
        else if(k==='no')playCards(NO_CARDS,quitToTitle);
        else{markEnding('together');playCards(TOGETHER_CARDS,()=>startEnding('together'))}};
      ch.querySelector('.row').appendChild(b)});
    $('view').appendChild(ch);
  }
  ch.querySelector('.row').children[2].hidden=!T.placed;
  openModal('final5',c=>{if(c==='Escape')closeModal()});
}
const mach=ROOMS.machine.objs.find(o=>o.label==='Face the machine');
ROOMS.heart2={name:'The Heart, Again',paint:PAINT.heart2,lights:()=>[{x:320,y:110,r:240,a:.65,col:'60,200,200'},{x:110,y:150,r:90,a:.6,col:'200,220,255'}],objs:[
  {...mach,act:()=>{
    if(!T.talk){playCards(MACHINE_CARDS,()=>{mode='play';T.talk=true;say('Her cylinder glows. She is watching you.',5)});return}
    if(!T.mara){say('Mara is waiting. Go to her.',4);return}
    openFinal5();
  }},
  {x:80,y:90,w:60,h:90,solid:true,label:'Speak to Mara',
    
    act:()=>{
      if(!T.talk){say('Mara looks at you through the glass. Her lips move. You cannot hear her yet.',5);return}
      if(T.mara){say('Mara watches you, and waits for you to choose.',4);return}
      playCards(maraDeck(),()=>{mode='play';T.mara=true;say('At the base of the machine, four slots glow. Each is shaped like a name tag.',6)});
    }},
  {x:280,y:230,w:80,h:40,solid:true,label:'Place the name tags',
    
    act:()=>{
      if(T.placed){say('The four tags glow in their slots. SUBJECT 07-A, B, C, D.',4);return}
      if((T.tags||0)<4){say('Four slots, each shaped like a name tag. You are carrying '+(T.tags||0)+'. The cells hold the rest.',5);return}
      T.placed=true;heal();sfx.solve();shake=.5;say('One by one you press the four name tags into the slots. 07-A. 07-B. 07-C. 07-D. The machine falls silent, as if listening.',8);
    }},
  D(296,336,48,16,'thresh',320,200)]};
{const md=ROOMS.thresh.objs.find(o=>o.label==='Open the machine door');
 md.act=()=>{if(!T.seals3){say('Three seals hold the door shut.',4);return}changeRoom('heart2',320,310);say('The machine is awake. It has been waiting for you.',5)}}
/* hiding places and distractions for the ghosts that are back in the library and dining room */
ROOMS.library2.objs.push(lockerO(44,250),lureO(500,110,'Ring the desk bell','A bell rings from the far corner. The thing drifts toward the sound.'));
ROOMS.dining2.objs.push(lockerO(44,240),lureO(520,260,'Knock over the tea set','Porcelain shatters across the floor. The thing glides toward the noise.'));
function startCycle2(wiped,retry=false){wiped=wiped===true;
  ['title','over','win'].forEach(i=>$(i).classList.remove('on'));
  if(wiped&&!retry){JB=notes.slice();try{localStorage.setItem('hmJB',JSON.stringify(JB))}catch(e){}}
  let nn=wiped&&!retry?[]:notes;try{const d=JSON.parse(localStorage.getItem('hmCP'));if(!wiped&&d&&Array.isArray(d.n)&&!nn.length)nn=d.n.filter(validNote)}catch(e){}
  reset();notes=nn;scrubC2Notes();chapter=7;T={wiped,jok:!wiped};mode='play';initAudio();roomId='foyer2';player.x=320;player.y=300;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=3;hearts=3;updateHUD();chapterPlate();
  say(wiped?'You are back in the entrance hall. Your journal is gone, and your head feels strangely empty, like a room someone has cleared. Something here must remember for you.':'You are back in the entrance hall. The portraits are still there. The library, the dining room. But something is different.',9);
  saveGame();
}
/* ===== Side quest: The Unfinished Seance (Stage 4, secret room) ===== */
const SQ_COL=['#c0392b','#ebe6d8','#4a7ad0','#2f8a4a','#222'],SQ_NAME=['red','white','blue','green','black'];
const SQ_SOL=[2,0,4,1,3],SQ_SEQ=[3,0,4,1],SQ_LAST=2;
const SQ_POS=[[310,160],[372,190],[352,246],[268,246],[248,190]];
const SQ_TEXT='The last flame does not go out. It burns white, and leans toward you.\n\nIn the smoke, three words:\n\n"There are still six of us."\n\nFive chairs. Five holders. And a sixth chair has appeared by the door, with a coat over its back. Your coat. A sixth portrait hangs among the Vanes, with your face. You were never a guest at this table.\n\nThe smoke draws a symbol on the wall: an open eye inside a ring of six dots. It stays burned into your mind. Somewhere in the manor, hidden writing will answer to it.';
function sqStartDemo(delay){
  const TT=T;T.sqp=1;T.fl=[1,1,1,1,1];T.sin=[];
  setTimeout(()=>{if(T!==TT)return;say('The flames catch by themselves. One by one, they begin to go out. Watch.',5);
    SQ_SEQ.forEach((h,i)=>setTimeout(()=>{if(T!==TT)return;T.fl[h]=0;sfx.light()},1800+i*1100));
    setTimeout(()=>{if(T!==TT)return;T.sqp=2;say('Silence. Four candles are dark, and one still burns. Touch the holders in the order they went out.',6)},1800+SQ_SEQ.length*1100+400)},delay||0);
}
function sqHolder(i){
  if(T.sqp===3){say('The holders are still. The last flame watches you.',3);return}
  if(T.sqp===1){say('Watch.',2);return}
  if(T.sqp===2){
    if(i===SQ_LAST){say('You pinch the wick. It does not go out. The flame only leans toward you.',4);return}
    const q=T.sin=T.sin||[];q.push(i);sfx.light();T.fl[i]=1;const TT=T;setTimeout(()=>{if(T===TT&&T.sqp===2)T.fl[i]=0},350);
    if(q[q.length-1]!==SQ_SEQ[q.length-1]){sfx.bad();say('The flames flare back to life. Not that order. Watch again.',4);sqStartDemo(1200);return}
    if(q.length===SQ_SEQ.length){
      T.sqp=3;heal();sfx.scare();lightsOut=.5;say('"There are still six of us."',8);
      T.fl=SQ_POS.map((_,k)=>k===SQ_LAST?1:0);addNote('Seance symbol',SQ_TEXT);
      afterPlay(()=>showNote('The Unfinished Seance',SQ_TEXT),1600);
    }
    return;
  }
  const cs=T.cs=T.cs||[0,0,0,0,0];cs[i]=(cs[i]+1)%6;sfx.light();
  say(cs[i]?'You set a '+SQ_NAME[cs[i]-1]+' candle in the holder.':'You take the candle out. The holder is empty.',2);
  if(cs.every((v,k)=>v===SQ_SOL[k]+1)){T.sqp=1;sfx.solve();say('The five candles stand in the shape of the diagram. The room goes cold.',4);sqStartDemo(1800)}
}
const sqHolderObj=i=>({x:SQ_POS[i][0],y:SQ_POS[i][1],w:20,h:26,solid:true,label:'Touch the candle holder',
  
  act:()=>sqHolder(i)});
ROOMS.seance={name:'The Seance Room',paint:PAINT.seance,lights:()=>{const L=[{x:320,y:210,r:130,a:.55}];(T.fl||[]).forEach((f,i)=>{if(f)L.push({x:SQ_POS[i][0]+10,y:SQ_POS[i][1],r:60,a:.8})});return L},objs:[
  {x:260,y:190,w:120,h:56},
  ...[[320,138],[392,180],[366,262],[274,262],[248,180]].map(([x,y])=>({x:x-12,y:y-10,w:24,h:20})),
  {x:290,y:290,w:30,h:26,when:()=>T.sqp===3},
  {x:240,y:8,w:160,h:52,label:'Study the ritual diagram',
    
    act:()=>say('A pentagon drawn in ash. Each point is marked with a colored candle. The top point is the holder nearest the wall; the rest follow clockwise.',7)},
  ...[0,1,2,3,4].map(sqHolderObj),
  D(586,170,22,60,'nursery',70,210)]};
/* secret entrance in the nursery's west wall */
{const nl=ROOMS.nursery.lights;ROOMS.nursery.lights=()=>[...nl(),...(T.sec?[]:[{x:40,y:200,r:70,a:.35}])];
 ROOMS.nursery.objs.push(
  {x:36,y:176,w:18,h:48,when:()=>!T.sec,label:'Feel the draught',
    act:()=>{T.sec=true;sfx.door();say('Cold air seeps through the wallpaper. It peels away like a scab, and behind it is a narrow door.',6)}},
  {...D(32,170,22,60,'seance',550,210,()=>!T.sec,'There is only wall here.')})}
/* the symbol answers: hidden writing in other rooms */
const hw=(id,x,y,w,h,text)=>({x,y,w,h,ink:true,draw:(c,o)=>{
  if(!hasNote('Seance symbol'))return;
  const d=Math.hypot(player.x-(o.x+o.w/2),(player.y-12)-(o.y+o.h/2)),a=clamp((120-d)/70,0,1),key='Hidden writing: '+id;
  if(a>.7&&!hasNote(key)){addNote(key,text);say('Faint writing glows in the dark: "'+text+'"',6)}
  if(a<=0)return;
  c.fillStyle='rgba(150,235,200,'+(a*.9).toFixed(2)+')';c.font='italic bold 11px Georgia';c.textAlign='center';
  let line='',ly=o.y+(o.h<30?10:14);
  text.split(' ').forEach(wd=>{if(c.measureText(line+wd).width>o.w-8){c.fillText(line,o.x+o.w/2,ly);ly+=14;line=''}line+=wd+' '});
  c.fillText(line,o.x+o.w/2,ly)}});
ROOMS.hallR.objs.push(hw('hall',120,6,140,50,'Five frames hung in the gallery. A sixth was always waiting for you.'));
ROOMS.foyer2.objs.push(hw('foyer',250,356,140,26,'Six chairs. Count yourself.'));
ROOMS.library2.objs.push(hw('library',250,356,140,26,'The last page was about you.'));
ROOMS.dining2.objs.push(hw('dining',250,356,140,26,'The table was set for six.'));
/* ===== Side quest: The Letter You Never Sent (Stage 5, readable only in the mirror world) ===== */
const LP=[
  'Dear Mara,\n\nI keep starting this and stopping. I think I know now what I am.',
  'You called me your friend. I believed every memory you gave me: the garden, the swing, the afternoon it rained and we laughed until we were sick.',
  'But I remember the swing from the wrong side. As if I was watching you from the window, not sitting beside you.',
  'Whatever I am, I came when you called. I would have stayed. I am sorry I never learned how to tell you.\n\nYours, whoever I am.'];
const LETTER=LP.join('\n\n');
const LETTER_CARD=['MARA','You wrote me a letter. You never sent it. I found a piece of it in every version of you. It says: "I would have stayed."',null,45];
const maraDeck=()=>hasNote('The letter you never sent')?[...MARA_CARDS.slice(0,3),LETTER_CARD,MARA_CARDS[3]]:MARA_CARDS;
function takeLP(i){
  const lp=T.lp=T.lp||[false,false,false,false];
  lp[i]=true;sfx.pick();addNote('Letter piece '+(i+1),LP[i]);updateHUD();
  if(lp.every(Boolean)){T.lpDone=true;heal();sfx.solve();addNote('The letter you never sent',LETTER);showNote('The letter you never sent',LETTER)}
  else showNote('Letter piece '+(i+1)+' of 4',LP[i]);
}
const lpObj=(i,x,y,mirror)=>({x,y,w:30,h:18,when:()=>!(T.lp||[])[i],label:mirror?'Read the letter piece':'Look at the paper',
  
  act:()=>{if(mirror)takeLP(i);else say('The page is covered in faint, reversed writing, as if it was meant to be read in a mirror. You cannot make it out.',6)}});
[[240,330],[560,290],[60,320]].forEach(([x,y],i)=>{ROOMS.hallR.objs.push(lpObj(i,x,y,false));ROOMS.hallM.objs.push(lpObj(i,x,y,true))});
ROOMS.study.objs.push(lpObj(3,420,290,true));
/* ===== Side quest: The Hide-and-Seek Dolls (Stage 4, the Playroom) ===== */
const DOLL=[
  'A cloth doll with button eyes, found under the bed. A paper tag on its wrist, in a child\u2019s writing:\n\n"Round 1. Under the bed. My friend looked everywhere and never found me. So I told her where I was."',
  'A porcelain doll in a faded dress, found in the wardrobe. Its tag:\n\n"Round 2. In the wardrobe. She counted to twenty out loud. I counted her answers in my head."',
  'A knitted doll with one ear, found behind the curtain. Its tag:\n\n"Round 3. Behind the curtain. I could see her shoes. I knew they were not there."',
  'A wooden doll with a chipped nose, found in the toy box. Its tag:\n\n"Round 4. In the toy box. I stayed until it was dark. She did not come. I said she had won."',
  'A tiny doll in a red coat, found under the little table. Its tag:\n\n"Round 5. Under the table. This time I hid the best, and I let her find me. I pretended her voice was warm."'];
const GAME='Five dolls, five rounds of hide-and-seek. A lonely girl, and a friend who was never there. Each time she hid as well as she could, and each time she let the friend find her. Each time, the friend won.\n\nOn the back of the last doll\u2019s tag, in pencil:\n\n"When I make a real friend, I will hide where he cannot find me, so that he has to come looking. Tell him I was easy to find."';
const GAME_CARD=['MEMORY RESTORED // THE GAME','She hid five dolls around the house and played seeker with a friend who was not there. When she found them all, she said the friend had won. She always let you win.',null,38];
const rememberDeck=()=>hasNote('The game of hide-and-seek')?[REMEMBER_CARDS[0],GAME_CARD,...REMEMBER_CARDS.slice(1)]:REMEMBER_CARDS;
function dollAct(i){
  const d=T.dolls=T.dolls||[0,0,0,0,0];
  if(d[i]){
    if(T.thud&&!T.sixth){
      if(i===1&&!T.drawing){T.drawing=true;addNote('The drawing',DRAW);showNote('The drawing',DRAW);return}
      say(EMPTYSPOT[i],4);return}
    say('The hiding place is empty now. Its doll sits on the shelf.',3);return}
  d[i]=1;sfx.pick();addNote('Doll '+(i+1)+' of 5',DOLL[i]);updateHUD();
  if(d.every(Boolean)){T.dollsDone=true;heal();sfx.solve();addNote('The game of hide-and-seek',GAME);showNote('The game of hide-and-seek',GAME,afterFifth)}
  else showNote('Doll '+(i+1)+' of 5',DOLL[i]);
}
ROOMS.playroom={name:'The Playroom',paint:PAINT.playroom,lights:()=>[{x:320,y:200,r:210,a:.6}],objs:[
  {x:200,y:8,w:90,h:48,label:'Read the paper sign',
    act:()=>say('A paper sign in crayon: "HIDE AND SEEK. Five of us are hiding. Come and find us." Underneath, smaller: "Look where a small girl would wait."',8)},
  {x:80,y:70,w:100,h:50,solid:true,label:'Look under the bed',act:()=>dollAct(0)},
  {x:230,y:64,w:70,h:50,solid:true,label:'Open the wardrobe',act:()=>dollAct(1)},
  {x:440,y:8,w:80,h:52,label:'Look behind the curtain',act:()=>dollAct(2)},
  {x:480,y:290,w:70,h:40,solid:true,label:'Open the toy box',act:()=>dollAct(3)},
  {x:100,y:250,w:80,h:40,solid:true,label:'Look under the little table',act:()=>dollAct(4)},
  {x:330,y:8,w:90,h:48,label:'Look at the shelf',
    act:()=>say('A shelf with five small gaps. '+((T.dolls||[]).filter(Boolean).length)+' of 5 dolls sit in them.',4)},
  D(292,64,56,20,'nursery',320,310)]};
ROOMS.nursery.objs.push({...D(296,336,48,16,'playroom',320,110)});
/* ===== Hide and Seek, Round 6: the sixth player ===== */
const EMPTYSPOT=['Nothing under the bed but dust, and the feeling of being counted.','Empty. The wardrobe door creaks, as if it expected someone else.','Only curtain and cold glass. Not here.','Just toys. Something is still missing.','Nothing under the table. Someone has been here recently.'];
const DRAW='Behind the wardrobe, a child\u2019s drawing: six children holding hands. Five have their names written underneath. The sixth has no face.\n\nUnder it, in crayon:\n\n"Why are you looking for yourself?"';
const ROUND6='Hide and Seek, Round 6.\n\nFive dolls on the shelf. A sixth space, empty.\n\n"There you are."\n"Found you."\n\nThe sixth player was never a doll.';
function thud(){noise(.45,.7,260);tone(48,.9,'sine',.7,-18);tone(90,.4,'triangle',.4,-40)}
function afterFifth(){
  const TT=T;say('Five dolls found.',2.4);
  setTimeout(()=>{if(T!==TT)return;thud();shake=.8;T.thud=true;T.thudAt=time;say('"That\u2019s five."',2.6);
    setTimeout(()=>{if(T!==TT)return;say('"But we were six."',4.5);T.obj='Find the sixth player';updateHUD()},2800)},2400);
}
function sixthScare(){
  const TT=T;T.sixth=true;T.obj=null;updateHUD();say('"There you are."',3);
  setTimeout(()=>{if(T!==TT)return;thud();sfx.door();shake=1;lightsOut=3.6;T.doorShut=true},1300);
  setTimeout(()=>{if(T!==TT)return;speak(V(null,1,1.9,0,100,[["Found you.",.9]]));say('"Found you."',3)},2900);
  setTimeout(()=>{if(T!==TT)return;T.doorShut=false;addNote('Round 6',ROUND6);say('The lights return. The door is open. The five dolls sit exactly where they were. On the shelf there is now a sixth space, and it is empty.',8)},5000);
}
ROOMS.playroom.objs.push({x:540,y:100,w:44,h:76,solid:true,label:'Look in the mirror',
  
  act:()=>{
    if(T.sixth){say('Your reflection looks back at you, a moment too late.',4);return}
    if(!T.thud){say('A tall mirror. Your reflection looks tired.',4);return}
    if(!(T.drawing||time-T.thudAt>40)){say('Your reflection looks back at you, a moment too late. Not here, you tell yourself. Keep looking.',5);return}
    sixthScare();
  }});
{const pd=ROOMS.playroom.objs.find(o=>o.door);pd.lock=()=>T.doorShut;pd.lockMsg='The door has slammed shut.'}
{const sh=ROOMS.playroom.objs.find(o=>o.label==='Look at the shelf');
 sh.draw=(c,o)=>{rect(c,o.x,o.y+30,o.w,6,'#6a4a30');const d=T.dolls||[];for(let i=0;i<5;i++){if(d[i]){c.fillStyle=['#d8c8a0','#e8dcd0','#c0b0a0','#a08060','#c03a3a'][i];c.beginPath();c.arc(o.x+10+i*14,o.y+20,4.5,0,6.3);c.fill();c.fillRect(o.x+6+i*14,o.y+23,8,7)}}if(T.sixth){c.strokeStyle='rgba(235,225,240,.55)';c.lineWidth=1;c.strokeRect(o.x+74,o.y+16,10,14)}};
 sh.act=()=>say(T.sixth?'A shelf with six small gaps. Five dolls sit in them. The sixth space is empty.':'A shelf with five small gaps. '+((T.dolls||[]).filter(Boolean).length)+' of 5 dolls sit in them.',5)}
/* a faint glow marks the Playroom door until the player has been inside */
{const nl2=ROOMS.nursery.lights;ROOMS.nursery.lights=()=>[...nl2(),...(T.playIn?[]:[{x:320,y:350,r:70,a:.35}])]}
/* ===== THE MAZE BENEATH (the Destroy path): ten rooms, ten parts of the Unwinder ===== */
const DESTROY_CARDS=[
  ['YOU CHOOSE TO DESTROY IT','The machine hums, patient, almost amused. "You cannot. It is not here. It is beneath the house, and the house is a maze that keeps what it loves."',null,40],
  ['THE MANOR','Ten mechanisms. Ten parts. Find them all, and the stairs will open.',null,45]];
const UNWIND_CARDS=[['THE MACHINE','No. Not that song. Not backwards.',null,50],['THE MACHINE','You do not understand what you are unwinding. It has been asleep inside me for so long.',null,40],['THE MACHINE','...thank you.',null,80]];
const UWTXT='You fit the casing around the cylinder. The comb meshes with the cylinder, the spring winds around the gear, the bell hangs from the key, the crank slides onto the axle, and the lullaby sheet curls in last.\n\nA music box. Ten parts. Somewhere inside it, a tune you know by heart is waiting.';
const MZP=[
  ['the casing','A warm brass casing, ticking as the current returns.','A dead switchboard. Collect the four loose cables and plug them back in. Sparks cross the floor in bands.'],
  ['the cylinder','A pinned brass cylinder, still hot from the furnace.','A boiler room. Carry three loads of coal to the furnace without crossing the steam.'],
  ['the comb','A steel comb, with teeth like tiny notes.','A hall of searchlights. Cross it to reach the locker at the far end.'],
  ['the spring','A coiled spring, tight with old hymns.','A chapel with a scale. Find three stone weights and balance the statue\u2019s offering.'],
  ['the gear','A small brass gear, still wet from the developer.','A darkroom. Develop three prints, taking each from its tray at the right moment.'],
  ['the bell','A tiny silver bell that rings when you breathe.','A greenhouse. Water the three plants exactly as much as the chart says. The can holds two.'],
  ['the crank','A worn wooden crank, shaped by a child\u2019s hand.','A hall of weeping statues. They move whenever you do not face them. Fetch the crank.'],
  ['the axle','A steel axle, cold and smooth.','A vault. Pick its lock by stopping the tumblers in the bright zone, three times running.'],
  ['the key','A winding key, heavy for its size.','An elevator shaft. Find the counterweight and a fuse, then run the lift. Debris falls in columns.'],
  ['the lullaby sheet','A single sheet of music, in Wren\u2019s handwriting.','A hall where something walks behind you. The sheet is at its far end.']];
const MZSIDE={W:{z:[32,170,22,60],sp:[70,210]},E:{z:[586,170,22,60],sp:[550,210]},N:{z:[292,64,56,20],sp:[320,110]},S:{z:[296,336,48,16],sp:[320,310]}};
const MZE=[['m0','N','m2','S'],['m0','W','m4','E'],['m0','E','m5','W'],['m0','S','m7','N'],['m2','W','m1','E'],['m2','E','m3','W'],['m1','S','m4','N'],['m3','S','m5','N'],['m4','S','m6','N'],['m5','S','m8','N'],['m6','E','m7','W'],['m6','S','m9','N'],['m7','E','m8','W'],['m7','S','m10','N'],['m9','E','m10','W']];
const MZD={},HAZ={};
MZE.forEach(([a,sa,b,sb])=>{(MZD[a]=MZD[a]||[]).push({side:sa,to:b,ts:sb});(MZD[b]=MZD[b]||[]).push({side:sb,to:a,ts:sa})});
const pulse=(per,on,ph)=>{const t=(time+ph)%per;return t<on?2:(t>per-.7?1:0)};
const mzDoor=(room,d)=>{const z=MZSIDE[d.side].z,sp=MZSIDE[d.ts].sp;
  return {...D(z[0],z[1],z[2],z[3],d.to,sp[0],sp[1]),
    fn:()=>{(T.vis=T.vis||{})[room+d.side]=1;changeRoom(d.to,sp[0],sp[1]);T.sp=[sp[0],sp[1]];invuln=1.3}}};
function mz(id,name,col,objs,opt){
  opt=opt||{};const ds=MZD[id]||[];if(opt.haz)HAZ[id]=opt.haz;
  ROOMS[id]={name,paint:PAINT[id],
    lights:()=>[{x:320,y:200,r:190,a:.5},...(opt.lights?opt.lights():[])],
    objs:[...(opt.haz?[{x:0,y:0,w:0,h:0}]:[]),...objs,...ds.map(d=>mzDoor(id,d))]};
}
const gl=(x,y,label,when,act,col)=>({x,y,w:28,h:18,label,when,act});
const slab=(c,o,col,top)=>{rect(c,o.x,o.y,o.w,o.h,col);rect(c,o.x,o.y,o.w,4,top||'#6a7478')};
function givePart(i){
  const p=T.parts=T.parts||[];if(p[i])return;p[i]=1;
  const n=p.filter(Boolean).length;heal();sfx.solve();shake=.3;updateHUD();addNote(i<4?'Unwinder part: '+MZP[i][0]:'Lullaby note '+(i+1),MZP[i][1]);
  say((i<4?'You take '+MZP[i][0]:'You find a note of Wren\u2019s lullaby')+'. '+n+' of 10.',5);
  if(i>=4)afterPlay(()=>showNote('Lullaby note '+(i+1),MZP[i][1]),900);
  if(n===10)afterPlay(()=>say('Deep in the maze, stone grinds against stone. A staircase has opened somewhere to the south-east.',9),2600);
}
function hurt(){
  if(invuln>0)return;
  hearts--;updateHUD();invuln=1.8;flash=.8;shake=.5;sfx.scare();T.coal=0;T.st=null;T.sc=null;
  if(hearts<=0){mode='over';$('over').classList.add('on');return}
  const sp=T.sp||[320,300];player.x=sp[0];player.y=sp[1];unstick();
}
const STI=[[130,170],[260,270],[420,150],[520,240]];
function mazeUpdate(dt){
  const hz=HAZ[roomId];
  if(hz&&invuln<=0){const L=player.x-9,R=player.x+9,Tp=player.y-12,B=player.y;for(const h of hz()){if(h.a===2&&L<h.x+h.w&&R>h.x&&Tp<h.y+h.h&&B>h.y){hurt();return}}}
  if(roomId==='m7')statueUpdate(dt);
  if(roomId==='m10')g5Update(dt);else G5at='';
  if(roomId==='m6')gardenUpdate();
  if(roomId==='m4')chapelUpdate(dt);
  if(roomId==='m8')vaultUpdate(dt);
  if(roomId==='m1')swUpdate(dt);
  hzSound(dt);
  if(/^e[1-4]$/.test(roomId))eUpdate(dt);
  swHud();
  if(roomId==='base'&&T.dsc!==2)T.dsc=2;  /* older saves that reached the basement never walk the descent */
}
/* timing mini-game for the vault lock */
const TM={i:null,hits:0,need:3,ok:null,z:40,p:0};
function tmZone(){TM.z=10+Math.random()*60;$('tZone').style.left=TM.z+'%';$('tZone').style.width='20%'}
function tmPress(){
  if(TM.p>=TM.z-3&&TM.p<=TM.z+20){TM.hits++;sfx.light();$('tOut').textContent='Click. '+TM.hits+' of '+TM.need+'.';
    if(TM.hits>=TM.need){clearInterval(TM.i);const f=TM.ok;closeModal();setTimeout(f,200);return}tmZone()}
  else{TM.hits=0;sfx.bad();$('tOut').textContent='Slipped. The tumblers reset.';tmZone()}
}
function openTiming(title,need,ok){
  let el=$('tim');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='tim';
    el.innerHTML='<div class="card"><h2></h2><p class="small">Press the button, or Space, when the white marker is inside the green zone. Do it three times in a row. The marker speeds up.</p><div class="thing tumbler"><div id="tZone"></div><div id="tMark"></div></div><div id="tOut" class="out" role="status"></div><div class="row"><button class="btn primary" id="tGo" type="button">Set the tumbler</button><button class="btn" id="tX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);el.querySelector('#tGo').onclick=tmPress;el.querySelector('#tX').onclick=closeModal;
  }
  el.querySelector('h2').textContent=title;TM.need=need;TM.ok=ok;TM.hits=0;tmZone();$('tOut').textContent='';
  clearInterval(TM.i);
  TM.i=setInterval(()=>{if(!modal||modal.id!=='tim'){clearInterval(TM.i);return}TM.p=(1+Math.sin(performance.now()/1000*(2.8+TM.hits*.7)))/2*94;$('tMark').style.left=TM.p+'%'},16);
  openModal('tim',c=>{if(c==='Escape')closeModal();else if(c==='Space'||c==='Enter'||c==='KeyE')tmPress()});
}
/* ---- the ten rooms ---- */
mz('m0','The Maze Entrance',['#26282c','#212327','#1a1c20','#141619','#0d0f12'],[
  {x:270,y:8,w:100,h:50,label:'Read the notice',
    act:()=>showNote('A notice, pinned to the wall','TEN ROOMS. TEN PARTS.\n\nEach room holds a mechanism that guards one part of the Unwinder. Complete the task, take the part.\n\nWhite chalk will mark the doors you have used. When all ten parts are yours, the way down will open.')}]);
mz('m1','The Dead Switchboard',['#2a2c30','#25272b','#1c1f24','#15181c','#0e1013'],[
  {x:270,y:8,w:100,h:50,label:'Fix the panel',act:()=>{}} /* the substations and the master circuit: src/maze/08-substations.js */
],{haz:()=>[{x:34,y:128,w:572,h:30,a:pulse(2.6,1.0,0)},{x:34,y:228,w:572,h:30,a:pulse(2.6,1.0,1.3)}]});
mz('m2','The Boiler Room',['#3a2a24','#33251f','#2a1d19','#201512','#150d0b'],[
  {x:60,y:280,w:70,h:40,solid:true,label:'Shovel coal',act:()=>{if(T.coal){say('Your shovel is already full.',2);return}T.coal=1;say('You shovel a load of coal. Keep it clear of the steam.',3)}},
  {x:270,y:8,w:100,h:56,label:'Feed the furnace',
    act:()=>{if(T.p2){say('The furnace roars.',2);return}if(!T.coal){say('The furnace is hungry. Fetch coal from the pile.',3);return}T.coal=0;T.fed=(T.fed||0)+1;sfx.light();say('You feed the furnace. '+T.fed+' of 3.',3);if(T.fed>=3){T.p2=1;afterPlay(()=>givePart(1),600)}}}
],{haz:()=>[{x:176,y:66,w:44,h:286,a:pulse(2.4,1.1,0)},{x:298,y:66,w:44,h:286,a:pulse(2.4,1.1,.8)},{x:420,y:66,w:44,h:286,a:pulse(2.4,1.1,1.6)}]});
mz('m3','The Searchlight Hall',['#262a30','#20242a','#191d22','#13161a','#0c0e11'],[
  {x:548,y:110,w:36,h:56,solid:true,label:'Open the locker',draw:drawLocker,act:()=>{if(T.p3){say('The locker is empty.',2);return}T.p3=1;givePart(2)}}
],{haz:()=>[{x:320+Math.sin(time*.36)*240-25,y:64,w:50,h:288,a:2},{x:320+Math.sin(time*.36+3.14)*240-25,y:64,w:50,h:288,a:2}]});
const WT=[1,2,4],sumPan=()=>WT.reduce((a,w,k)=>a+((T.pan||[])[k]?w:0),0);
mz('m4','The Chapel',['#2c2a34','#26242e','#1f1d28','#181620','#100f16'],[
  ...[[80,300],[540,300],[540,110]].map(([x,y],k)=>gl(x,y,'Take the stone weight',()=>!(T.wt||[])[k],()=>{(T.wt=T.wt||[])[k]=1;sfx.pick();say('A stone weight, marked '+WT[k]+'.',3)},'#8a8a92')),
  {x:80,y:90,w:60,h:70,solid:true,label:'Read the plinth',act:()=>say('On the plinth: "THE OFFERING WEIGHS SIX." The statue holds out a scale, waiting for its other pan to match.',6)},
  {x:400,y:90,w:100,h:56,solid:true,label:'Study the scales',
    act:()=>{const s=sumPan();say(T.p4?'The scales rest, perfectly level.':(s<6?'The offering side sinks. You need more weight.':s>6?'Your side sinks. Too much.':'Level.'),4)}},
  ...[0,1,2].map(k=>({x:230+k*70,y:200,w:36,h:30,solid:true,label:'Place or remove a stone weight',
    act:()=>{if(T.p4){say('The scales are balanced.',2);return}if(!(T.wt||[])[k]){say('You have not found the weight marked '+WT[k]+' yet.',3);return}(T.pan=T.pan||[])[k]=!T.pan[k];sfx.light();if(sumPan()===6){T.p4=1;say('The scales settle, level. Something in the altar clicks.',4);afterPlay(()=>givePart(3),700)}}}))
]);
const TRW=[[4,6],[7,9],[2,3.5]];
mz('m5','The Darkroom',['#3a1f24','#33191e','#2a1318','#200d11','#15070a'],[
  {x:200,y:8,w:170,h:50,label:'Read the chart',act:()=>say('A chart pinned over the sink: how long each print must stay in its tray. Any longer or shorter and the picture is lost.',6)},
  {x:420,y:8,w:80,h:50,label:'Read the clock',act:()=>say('A clock with one long hand that sweeps a full turn every twelve seconds. A tick for every second.',5)},
  ...[0,1,2].map(k=>({x:110+k*190,y:170,w:70,h:40,solid:true,label:'Use tray '+'ABC'[k],
    act:()=>{
      const tr=T.tr=T.tr||[{},{},{}],t=tr[k];
      if(t.ok){say('Print '+'ABC'[k]+' is developed and drying.',3);return}
      if(t.s==null){t.s=time;sfx.light();say('You slide the paper into tray '+'ABC'[k]+'. The image begins to surface. Watch the clock.',4);return}
      const e=time-t.s,w=TRW[k];t.s=null;
      if(e>=w[0]&&e<=w[1]){t.ok=1;sfx.pick();say('Print '+'ABC'[k]+' is perfect. '+tr.filter(x=>x.ok).length+' of 3.',3);if(tr.every(x=>x.ok)){T.p5=1;afterPlay(()=>givePart(4),700)}}
      else say(e<w[0]?'Pulled too soon. The image is a grey blur. Start again.':'Left too long. The paper has gone black. Start again.',4);
    }}))
]);
const NEEDW=[1,3,2];
mz('m6','The Greenhouse',['#1f3226','#1a2a20','#16241b','#101c14','#0b130e'],[
  {x:200,y:8,w:200,h:50,label:'Read the chart',act:()=>say('A chart of water drops, one group per plant, left to right. The can holds only two.',5)},
  {x:60,y:290,w:44,h:44,solid:true,label:'Fill the watering can',act:()=>{T.can=2;sfx.light();say('You fill the can. Two measures.',3)}},
  ...[0,1,2].map(k=>({x:230+k*130,y:90,w:44,h:50,solid:true,label:'Water the plant',
    act:()=>{
      if(T.p6){say('The plants are thriving.',2);return}
      if(!T.can){say('The can is empty. Fill it at the pump.',3);return}
      const pw=T.pw=T.pw||[0,0,0];T.can--;pw[k]++;sfx.light();
      if(pw[k]>NEEDW[k]){pw[k]=0;say('Too much. The roots rot and the pot resets.',4);return}
      say('You water the plant. The can has '+T.can+' left.',3);
      if(pw.every((v,i)=>v===NEEDW[i])){T.p6=1;afterPlay(()=>givePart(5),700)}
    }}))
],{haz:()=>[{x:34,y:178,w:572,h:30,a:pulse(3,1.2,0)}]});
mz('m7','The Weeping Statues',['#2a2a2e','#242428','#1d1d21','#16161a','#0e0e11'],[
  ...[0,1,2,3].map(k=>({get x(){return (T.st||STI)[k][0]-14},get y(){return (T.st||STI)[k][1]-22},w:28,h:44})),
  gl(560,300,'Take the crank',()=>!T.cranked,()=>{T.cranked=1;T.st=null;givePart(6);say('You take the crank. The statues stop. For now.',4)},'#8a6a3a')
]);
mz('m8','The Vault',['#2e2a24','#28241f','#201d18','#181612','#100e0b'],[
  {x:270,y:8,w:100,h:60,label:'Pick the vault lock',act:()=>{if(T.p8){say('The vault stands open and empty.',3);return}openTiming('The vault lock',3,()=>{T.p8=1;givePart(7)})}},
  ...[0,1,2].map(k=>({x:90+k*60,y:70,w:44,h:30,solid:true,label:'Open the lockbox',act:()=>say(['Empty. Only dust and one bent key.','Empty. A single tooth, pulled long ago.','Empty. Someone scratched "NOT HERE" inside the lid.'][k],4)})),
  {...D(296,336,48,16,'mstairs',320,110),when:()=>(T.parts||[]).filter(Boolean).length>=10}
]);
mz('m9','The Elevator Shaft',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  gl(80,300,'Take the counterweight',()=>!T.cw,()=>{T.cw=1;sfx.pick();say('A heavy iron counterweight. It drags at your arm.',3)},'#6a6a70'),
  gl(520,110,'Take the fuse',()=>!T.fuse,()=>{T.fuse=1;sfx.pick();say('A ceramic fuse, still intact.',3)},'#d8d0c0'),
  {x:270,y:8,w:100,h:56,label:'Run the lift',
    act:()=>{if(T.p9){say('The lift is down at the bottom of the shaft.',3);return}if(!T.cw||!T.fuse){say('The lift needs '+(!T.cw&&!T.fuse?'a counterweight and a fuse':!T.cw?'a counterweight':'a fuse')+'.',4);return}T.p9=1;sfx.door();say('The counterweight settles, the fuse sparks, and the lift drops away into the dark.',5);afterPlay(()=>givePart(8),900)}}
],{haz:()=>[{x:116,y:64,w:50,h:288,a:pulse(2.8,.9,0)},{x:290,y:64,w:50,h:288,a:pulse(2.8,.9,.9)},{x:464,y:64,w:50,h:288,a:pulse(2.8,.9,1.8)}]});
mz('m10','The Hall of Footsteps',['#22222a','#1d1d25','#17171e','#121217','#0b0b0f'],[
  lockerO(44,250),lockerO(560,110),lureO(180,100,'Drop the bucket','A bucket clatters across the stone. The footsteps turn toward the sound.'),
  gl(560,300,'Take the lullaby sheet',()=>!T.p10,()=>{T.p10=1;givePart(9)},'#e8dfc8')
],{lights:()=>[]});
/* the staircase down and the basement */
ROOMS.mstairs={name:'The Way Down',paint:PAINT.mstairs,lights:()=>[{x:320,y:230,r:200,a:.5}],objs:[
  {x:260,y:250,w:120,h:70,label:'Go down the staircase',act:()=>{changeRoom('base',320,310);say('The stairs go down, and down, and down. At the bottom, the air hums.',6)}},
  D(292,64,56,20,'m8',320,310)]};
ROOMS.base={name:'The Basement',paint:PAINT.base,lights:()=>[{x:320,y:110,r:240,a:.65,col:'60,200,200'},{x:130,y:230,r:90,a:.6}],objs:[
  {...mach,act:()=>{
    if(!T.asm){say('The machine hums, almost amused. Bare hands will not hurt it. You have ten parts and a workbench.',6);return}
    openKeys('The Unwinder','1513',()=>playCards(UNWIND_CARDS,startReveal),'Crank the Unwinder. Play Wren\u2019s lullaby backwards: the last note first. Press 1 to 8 or click the keys.');
  }},
  {x:80,y:200,w:100,h:50,solid:true,label:'Assemble the Unwinder',
    act:()=>{if(T.asm){say('The Unwinder sits on the bench, ready.',3);return}if((T.parts||[]).filter(Boolean).length<10){say('You are still missing parts of the Unwinder.',4);return}T.asm=true;sfx.solve();addNote('The Unwinder',UWTXT);showNote('The Unwinder',UWTXT,()=>say('Face the machine and play the lullaby backwards.',6))}}]};
function startMaze(keep){
  ['title','over','win'].forEach(i=>$(i).classList.remove('on'));
  const retry=keep===true&&chapter===8&&T.parts;
  // Retain solved rooms, but leave the locker and abandon the previous attempt's timers.
  T=retry?{...T,sp:[320,300],coal:0,st:null,sc:null,hide:0,lure:0}:{vis:{},parts:[],sp:[320,300]};
  near=null;
  chapter=8;mode='play';roomId='m0';player.x=320;player.y=300;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=3;hearts=3;invuln=0;updateHUD();chapterPlate();
  say('The machine is not here. It is beneath the house, and the house has built a maze around the stairs. Ten rooms. Ten parts.',8);
  if(retry)repairProgress();
  saveGame();
}
function hint8(){
  const p=T.parts||[],n=p.filter(Boolean).length;let t;
  if(roomId==='m4'&&!T.p4){T.h4=(T.h4||0)+1;const g=(T.cw4||[]).filter(Boolean).length;t=T.bal?'The altar has opened. Take what lies beneath the stone woman.':g<4?'Four stone weights stand on pedestals around the chapel. You have '+g+' of them.':['Read the altar, then study the drawing on the slate beside the scales.','The farther a weight hangs from the fulcrum, the more it pulls.','The outer hooks pull twice as hard as the inner ones. Hang all four stones, find an order where both sides pull the same, then pull the lever.'][Math.min(2,T.h4-1)]}
  else if(roomId==='m1'&&!T.p1){T.h1=(T.h1||0)+1;const v=swS(),n=v.ss.filter(Boolean).length,c=swCarry().length;t=T.mopen?'The compartment under the master cabinet is open. Take the casing.':n===4?'All four substations live. Open the master cabinet and set each heavy cable on the terminal marked with its numeral, then throw the breaker.':['Each exchange board on the north wall is a substation. Open one and read its plaque: it names the four wires it needs. '+n+' of 4 repaired.',c?'You carry '+c+' wires. If they are not all for one substation, the cable drum by the west wall lays them back where they lay.':'Wires on a live plate can only be taken standing on the plate while it is dead. A dead plate has dark corner lamps; amber pulses and sparks mean it wakes in a moment.','With the right four in hand, Begin repair, then plug each wire into the socket tagged with its code, and Energize.'][Math.min(2,T.h1-1)]}
  else if(roomId==='m8'&&!T.p8){T.h8=(T.h8||0)+1;const v=vState(),open=v.vb.map((b,k)=>b?-1:k).filter(k=>k>=0),lie=v.vb.findIndex(b=>b===1);t=T.vopen?'The vault is open. Take the steel axle from the cloth inside.':lie>=0?'The '+VBOX[lie]+' lockbox is open. Take its seal.':open.length?['Three lockboxes stand along the north wall. Each one hides a seal for the vault door.',{0:'The brass dial: match the rings to the small engraving on its lid, and to the notch at the top.',1:'The iron box: watch each lamp and listen. Press only when the pointer sits between the brass jaws.',2:'The banded box: follow the schematic. Slide the plates until one unbroken groove runs from the bolt housing to the catch, and leave the catch\u2019s square empty.'}[open[0]]][Math.min(1,T.h8-1)]:'Set each seal in the hollow of its own shape, then turn the wheel all the way round.'}
  else if((roomId==='m9'||/^e[1-4]$/.test(roomId))&&!T.p9)t=hint9();
  else if(roomId==='mstairs'&&T.dsc!==2&&(T.parts||[]).filter(Boolean).length>=10)t='Go down the staircase. She walks on her own: steer her around the gaps, and watch for cracks and falling stone ahead. Each landing is a fresh start.';
  else if(roomId==='m6'&&!T.p6){T.h6=(T.h6||0)+1;t=T.gdone?'The roots have let go of the stone chest by the north wall. Take what lies inside.':['Read the gardener’s notes on the north wall. Begin with the flower the notes are surest about.','White needs one. Red is twice white. All five are different and add up to fifteen, so the other three share what is left.','Purple, yellow and blue use the three amounts that remain. Blue is the largest of them: two more than purple, and yellow sits one below blue.'][Math.min(2,T.h6-1)]}
  else if(roomId==='m7'&&!T.cranked){T.h7=(T.h7||0)+1;t=T.stbox?'The iron box by the far wall is open. Walk to it and take the crank.':['They were never meant to leave their niches. Four along the north wall stand empty.','Stand in the mouth of an empty niche and let a statue come at you. When it stops creeping and lunges, it cannot stop.','Wait in front of an empty niche with your back turned. The moment a statue lunges, step sideways out of the way: it slides past you into the niche. Do it once for each of the four.'][Math.min(2,T.h7-1)]}
  else if(roomId==='base'||roomId==='mstairs')t='Use the workbench. Fit the four mechanism parts, then play Wren\u2019s whole lullaby backwards on the eight keys: ten notes, the last one first. The first four notes are the scraps you found in the nursery; the other six you found in the maze. Check your journal (J).';
  else if(n<10){const k=[0,1,2,3,4,5,6,7,8,9].find(j=>!p[j]);t='A part is still missing: '+MZP[k][0]+'. '+MZP[k][2]+' Chalk marks show the doors you have already used.'}
  else t='All ten parts are yours. A staircase has opened in the south-east of the maze, in the vault.';
  say('Hint: '+t,9);
}
/* ===== The Unwinder is played, not assembled: nine parts are instruments, played in reverse ===== */
const SONG=[5,6,2,8,3,7,4,1,0],UNW_TARGET=SONG.slice().reverse(),UNW_F=[262,294,330,349,392,440,494,523,587];
const SHEET='Wren\u2019s Lullaby, in her own hand. Each line is one instrument, to be played in this order:\n\n'+SONG.map((p,k)=>(k+1)+'. '+MZP[p][0]).join('\n')+'\n\nAt the bottom, in pencil: "To unwind it, play it the other way."';
const UW={s:[]};
function uwShow(){$('uOut').textContent=UW.s.map(i=>MZP[i][0].replace('the ','')).join('  >  ')}
function uwPress(i){
  tone(UNW_F[i],.9,'triangle',.22);UW.s.push(i);if(UW.s.length>9)UW.s.shift();uwShow();
  if(UW.s.length===9){
    if(UW.s.every((v,k)=>v===UNW_TARGET[k])){setTimeout(()=>{closeModal();playCards(UNWIND_CARDS,startReveal)},900)}
    else $('uHint').textContent='That is not the lullaby, forwards or backwards. Clear it and try again.';
  }
}
function openUnwinder(){
  let el=$('unw');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='unw';
    el.innerHTML='<div class="card" style="text-align:center"><h2>The Unwinder</h2><p class="small">Nine of the ten parts are instruments. Wren\u2019s sheet lists them in the order she played them. Play them the other way round. You can also press 1 to 9.</p><div class="row" id="uRow"></div><div id="uOut" style="min-height:2.4em;font:700 15px system-ui,sans-serif;letter-spacing:.04em;color:var(--gold)"></div><div id="uHint" class="small" style="min-height:1.4em"></div><div class="row"><button class="btn" id="uClear" type="button">Clear</button><button class="btn" id="uX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const row=el.querySelector('#uRow');
    for(let i=0;i<9;i++){const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=(i+1)+' '+MZP[i][0].replace('the ','');b.onclick=()=>uwPress(i);row.appendChild(b)}
    el.querySelector('#uClear').onclick=()=>{UW.s=[];uwShow();$('uHint').textContent=''};el.querySelector('#uX').onclick=closeModal;
  }
  UW.s=[];uwShow();$('uHint').textContent='';
  openModal('unw',c=>{if(c==='Escape')closeModal();else if(c==='Backspace'){UW.s=[];uwShow();$('uHint').textContent=''}else if(/^(Digit|Numpad)[1-9]$/.test(c))uwPress(+c.slice(-1)-1)});
}
{const bo=ROOMS.base.objs;
 const mc=bo.find(o=>o.label==='Face the machine');mc.act=()=>say('The machine hums, almost amused. The Unwinder on the bench is the only thing in this room that can hurt it.',6);
 const wb=bo.find(o=>o.label==='Assemble the Unwinder');
 wb.label='Play the Unwinder';
 wb.draw=(c,o)=>{rect(c,o.x,o.y,o.w,o.h,'#4a3a2a');rect(c,o.x,o.y,o.w,5,'#6a5a40');rect(c,o.x+14,o.y+10,72,30,'#8a6a2a');rect(c,o.x+18,o.y+14,64,22,'#2a1c0a');for(let i=0;i<10;i++){c.fillStyle=(T.parts||[])[i]?'#e5c279':'#4a3a20';c.beginPath();c.arc(o.x+23+i*6,o.y+25,2,0,6.3);c.fill()}};
 wb.act=()=>{
   const n=(T.parts||[]).filter(Boolean).length;
   if(n<10){say('The Unwinder is still missing parts. You have '+n+' of 10.',4);return}
   openUnwinder();
 }}
/* ===== The maze finishes the lullaby: 4 mechanism parts + the notes 5 to 10 of Wren's song ===== */
/* notes 1-4 (mi, do, sol, do) are the scraps from the nursery; the maze holds the second verse */
const VERSE2=[['LA, the sixth step of the ladder'],['SOL, the fifth step'],['MI, the third step'],['RE, the second step'],['DO, the first step'],['high DO, the eighth step']];
VERSE2.forEach((v,k)=>{const i=4+k;MZP[i]=['note '+(i+1)+' of the lullaby','Wren\u2019s lullaby has a second verse. Note '+(i+1)+' of the whole song is '+v[0]+'.',MZP[i][2]]});
/* the whole song is 3 1 5 1 | 6 5 3 2 1 8, so played backwards it is 8 1 2 3 5 6 1 5 1 3 (high do counts as do) */
const UW2='You fit the casing around the cylinder, set the comb against its pins, and wind the spring behind them. A music box with eight keys, one for each step of the ladder.\n\nIt is waiting for a song. Wren\u2019s song. Played the other way.';
{const wb=ROOMS.base.objs.find(o=>o.label==='Play the Unwinder');
 wb.label='Use the Unwinder';
 wb.draw=(c,o)=>{rect(c,o.x,o.y,o.w,o.h,'#4a3a2a');rect(c,o.x,o.y,o.w,5,'#6a5a40');rect(c,o.x+14,o.y+10,72,30,T.asm?'#8a6a2a':'#3a3024');rect(c,o.x+18,o.y+14,64,22,'#2a1c0a');for(let i=0;i<10;i++){c.fillStyle=(T.parts||[])[i]?(i<4?'#e5c279':'#7ad8e0'):'#4a3a20';c.beginPath();c.arc(o.x+23+i*6,o.y+25,2,0,6.3);c.fill()}};
 wb.act=()=>{
   const p=T.parts||[],mech=[0,1,2,3].filter(i=>p[i]).length,nts=[4,5,6,7,8,9].filter(i=>p[i]).length;
   if(mech+nts<10){say('The Unwinder needs its four mechanism parts and the six notes of the second verse. You have '+mech+' of 4 parts and '+nts+' of 6 notes.',6);return}
   if(!T.asm){openAssemble(()=>{if(T.asm)return;T.asm=true;sfx.solve();addNote('The Unwinder',UW2);showNote('The Unwinder',UW2,()=>say('Use the Unwinder again to play the lullaby. Nothing here plays itself.',6))});return}
   openKeys('The Unwinder','1123561513',()=>playCards(UNWIND_CARDS,startReveal),'Eight keys, one for each step of the ladder: 1 do, 2 re, 3 mi, 4 fa, 5 sol, 6 la, 7 ti, 8 high do. Play Wren\u2019s whole lullaby backwards: ten notes, the last one first. Your journal has the first four notes from the nursery and the other six from the maze.');
 }}
/* ===== Assembling the Unwinder by hand: four mechanism parts, then the six notes pinned to its rack ===== */
const AW=640,AH=380;
const ASM_PARTS=[ /* name, target centre, tray centre, why it must wait */
  ['casing',[300,212],[86,88],''],
  ['cylinder',[300,176],[86,162],'The cylinder has nothing to sit in yet. The casing goes down first.'],
  ['comb',[300,222],[86,228],'The comb has to sit against the cylinder’s pins. Fit the cylinder first.'],
  ['spring',[396,250],[86,290],'The spring winds behind the comb. Fit the comb first.']];
const ASM_NOTE=[['LA',440],['SOL',392],['MI',330],['RE',294],['DO',262],['high DO',523]];
const asmSlot=k=>[468+(k%2)*84,96+(k/2|0)*64];
const AS={el:null,cv:null,cx:null,raf:0,ok:null,held:null,px:0,py:0,sx:0,sy:0,drag:false,moved:false,pile:[],snap:[],done:0,bounce:null};
function asmPilePos(j){const i=AS.pile.indexOf(j);return [222+i*68,346]}
function asmDrawPart(c,k,x,y,s,ghost){
  c.save();c.translate(x,y);c.scale(s,s);
  if(ghost){c.setLineDash([5,4]);c.strokeStyle='rgba(229,194,121,.35)';c.lineWidth=1.5}
  const brass=(a,b)=>{const g=c.createLinearGradient(0,a,0,b);g.addColorStop(0,'#f0d08a');g.addColorStop(.45,'#c9a24a');g.addColorStop(1,'#6a4a1a');return g};
  if(k===0){ /* casing: open brass box */
    if(ghost){c.strokeRect(-100,-62,200,124);c.restore();return}
    c.fillStyle='#3a2410';c.fillRect(-100,-62,200,124);
    c.fillStyle=brass(-62,62);c.fillRect(-100,-62,200,10);c.fillRect(-100,52,200,10);c.fillRect(-100,-62,10,124);c.fillRect(90,-62,10,124);
    c.fillStyle='#1d1208';c.fillRect(-90,-52,180,104);
    c.fillStyle='#8a6a2a';for(const [fx,fy] of [[-94,-56],[94,-56],[-94,56],[94,56]]){c.beginPath();c.arc(fx,fy,3,0,6.3);c.fill()}
  }else if(k===1){ /* cylinder with pins */
    if(ghost){c.strokeRect(-66,-17,132,34);c.restore();return}
    c.fillStyle=brass(-17,17);c.beginPath();c.roundRect(-66,-17,132,34,8);c.fill();
    c.fillStyle='#4a3010';c.fillRect(-74,-4,8,8);c.fillRect(66,-4,8,8);
    c.fillStyle='#fff3c8';for(let i=0;i<22;i++){c.beginPath();c.arc(-58+i*5.5,-10+((i*7)%5)*5,1.3,0,6.3);c.fill()}
  }else if(k===2){ /* steel comb */
    if(ghost){c.strokeRect(-66,-9,132,18);c.restore();return}
    const g=c.createLinearGradient(0,-9,0,9);g.addColorStop(0,'#e8eef2');g.addColorStop(1,'#6a7478');
    c.fillStyle=g;c.fillRect(-66,0,132,9);
    for(let i=0;i<18;i++)c.fillRect(-64+i*7.3,-9,4.5,10);
  }else{ /* spring: spiral */
    if(ghost){c.beginPath();c.arc(0,0,20,0,6.3);c.stroke();c.restore();return}
    c.fillStyle='#2a2a2e';c.beginPath();c.arc(0,0,21,0,6.3);c.fill();
    c.strokeStyle='#c8ced2';c.lineWidth=2;c.beginPath();for(let a=0;a<6.3*4;a+=.15){const r=2+a*.7;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.stroke();
  }
  c.restore();
}
function asmDrawScrap(c,j,x,y,lift){
  c.save();c.translate(x,y);c.rotate(lift?0:((j*37)%9-4)*.02);
  if(lift){c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=12;c.shadowOffsetY=6}
  c.fillStyle=c.createPattern(TILE['sw-paper'],'repeat');c.beginPath();c.moveTo(-30,-20);c.lineTo(28,-21);c.lineTo(31,19);c.lineTo(-29,21);c.closePath();c.fill();c.shadowColor='transparent';hgrad(c,-29,-19,58,38,[[0,'rgba(70,40,12,.4)'],[.3,'rgba(70,40,12,0)'],[1,'rgba(70,40,12,.3)']]);
  c.strokeStyle='rgba(43,33,23,.25)';c.lineWidth=1;for(let i=-10;i<=10;i+=5){c.beginPath();c.moveTo(-24,i);c.lineTo(24,i);c.stroke()}
  c.fillStyle='#2b2117';c.textAlign='center';c.font='bold 15px '+F_OLD;c.fillText(ASM_NOTE[j][0],0,3);
  c.font='11px '+F_OLD;c.fillText('note '+(j+5),0,15);
  c.restore();
}
const benchArt=()=>tile('bench',()=>{
  const cv=mkCv(AW*2,AH*2),c=cv.getContext('2d');c.scale(2,2);
  for(let i=0;i<5;i++){block(c,0,i*76,AW,75,shade('#4a3019',(i%2?.04:-.05)),'wood',1);rect(c,0,i*76+75,AW,1.400,'#0c0704')}
  stain(c,0,0,AW,AH,'#0d0703',.8,33,1.2);for(const[x,y,r]of[[236,96,15],[398,318,11]])ring(c,x,y,r,r*.96,'rgba(20,10,4,.5)',2);
  const r=rng(8);for(let i=0;i<40;i++){const x=r()*AW,y=r()*AH;line(c,[[x,y],[x+r()*26-13,y+r()*10-5]],'rgba(255,220,170,.09)',.8)}
  /* tool tray, green baize mat, pin rack */
  rr(c,10,22,152,306,4,'#1b1009');c.save();c.beginPath();c.rect(16,44,140,278);c.clip();cover(c,'leather',16,44,140,278,.5);vgrad(c,16,44,140,278,[[0,'rgba(0,0,0,.6)'],[.12,'rgba(0,0,0,.1)'],[1,'rgba(0,0,0,.3)']]);c.restore();
  c.save();c.beginPath();c.rect(182,52,240,236);c.clip();cover(c,'linen',182,52,240,236,.5);rect(c,182,52,240,236,'rgba(16,40,32,.84)');c.restore();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.500;c.strokeRect(182,52,240,236);
  block(c,434,50,174,216,'#5b3a20');panel(c,434,50,174,216);
  plate(c,51,27,70,14,'Parts',10);plate(c,248,30,104,15,'The Unwinder',10);plate(c,470,30,82,15,'Song rack',10);
  pool1(c,AW,AH,310,180,430);return cv;
});
function asmDraw(){
  const c=AS.cx,t=performance.now()/1000,P=T.asmP,N=T.asmN;
  c.clearRect(0,0,AW,AH);
  /* workbench wood */
  c.drawImage(benchArt(),0,0,AW,AH);
  /* ghost outlines for the next missing parts */
  for(let k=0;k<4;k++)if(!P[k]){const [x,y]=ASM_PARTS[k][1];asmDrawPart(c,k,x,y,1,true)}
  /* placed parts, in build order */
  for(let k=0;k<4;k++)if(P[k]){const [x,y]=ASM_PARTS[k][1],sn=AS.snap[k]||0;asmDrawPart(c,k,x,y-sn*6,1)}
  /* tray parts */
  for(let k=0;k<4;k++)if(!P[k]&&AS.held!==k){const [x,y]=ASM_PARTS[k][2];asmDrawPart(c,k,x,y,k===0?.6:.9)}
  /* rack with six numbered pins */
  for(let s=0;s<6;s++){const [x,y]=asmSlot(s);
    if(N[s])asmDrawScrap(c,s,x,y);
    else{c.setLineDash([4,3]);c.strokeStyle=AS.held!==null&&AS.held>=4&&Math.hypot(AS.px-x,AS.py-y)<34?'rgba(255,240,190,.9)':'rgba(229,194,121,.3)';c.lineWidth=1.5;c.strokeRect(x-30,y-21,60,42);c.setLineDash([]);
      c.fillStyle='rgba(229,194,121,.5)';c.font='20px '+F_OLD;c.textAlign='center';c.fillText(s+5,x,y+6)}
    c.fillStyle='#b48a3e';c.beginPath();c.arc(x,y-17,2.5,0,6.3);c.fill()}
  /* loose note scraps along the front of the bench */
  for(const j of AS.pile)if(AS.held!==j+4){const [x,y]=asmPilePos(j);asmDrawScrap(c,j,x,y)}
  /* bounce-back animation */
  if(AS.bounce){const b=AS.bounce,f=Math.min(1,(t-b.t)/.35),x=b.x+(b.tx-b.x)*f,y=b.y+(b.ty-b.y)*f-Math.sin(f*3.14)*24;
    if(b.k<4)asmDrawPart(c,b.k,x,y,b.k===0?.6:.9);else asmDrawScrap(c,b.k-4,x,y);if(f>=1)AS.bounce=null}
  /* held piece */
  if(AS.held!==null){const k=AS.held;if(k<4)asmDrawPart(c,k,AS.px,AS.py,k===0?.75:1);else asmDrawScrap(c,k-4,AS.px,AS.py,true)}
  if(AS.done){c.fillStyle='rgba(255,230,160,'+(.1+.06*Math.sin(t*14)).toFixed(2)+')';c.fillRect(0,0,AW,AH)}
}
function asmLoop(){
  if(!modal||modal.id!=='asm'){AS.raf=0;AS.held=null;return}
  for(let k=0;k<4;k++)if(AS.snap[k]>0)AS.snap[k]=Math.max(0,AS.snap[k]-.08);
  asmDraw();AS.raf=requestAnimationFrame(asmLoop);
}
function asmMsg(s){$('aOut').textContent=s}
function asmNextPart(){return [0,1,2,3].find(k=>!T.asmP[k])}
function asmPos(e){const r=AS.cv.getBoundingClientRect();AS.px=(e.clientX-r.left)*AW/r.width;AS.py=(e.clientY-r.top)*AH/r.height}
function asmHome(k){return k<4?ASM_PARTS[k][2]:asmPilePos(k-4)}
function asmPick(k){if(AS.done)return;AS.held=k;sfx.lift();asmMsg(k<4?'You pick up the '+ASM_PARTS[k][0]+'.':'You pick up the scrap marked '+ASM_NOTE[k-4][0]+'.')}
function asmBack(k,msg){const [x,y]=asmHome(k);AS.bounce={k,x:AS.px,y:AS.py,tx:x,ty:y,t:performance.now()/1000};AS.held=null;if(msg)asmMsg(msg)}
function asmDrop(){
  const k=AS.held;if(k===null)return;
  if(k<4){const [x,y]=ASM_PARTS[k][1];
    if(Math.hypot(AS.px-x,AS.py-y)>(k===0?110:60)&&!(AS.px>200&&AS.px<410&&AS.py>140&&AS.py<285)){asmBack(k,'You set the '+ASM_PARTS[k][0]+' back down.');return}
    asmPlacePart(k);return}
  const j=k-4;let s=-1;for(let i=0;i<6;i++){const [x,y]=asmSlot(i);if(Math.abs(AS.px-x)<36&&Math.abs(AS.py-y)<28)s=i}
  if(s<0){asmBack(k,'You put the scrap back on the bench.');return}
  asmPinNote(j,s);
}
function asmPlacePart(k){
  const nx=asmNextPart();
  if(k!==nx){sfx.bad();asmBack(k,ASM_PARTS[k][3]||'That does not fit yet.');return}
  AS.held=null;T.asmP[k]=1;AS.snap[k]=1;sfx.door();sfx.light();
  asmMsg(['The casing settles onto the bench.','The cylinder drops into the casing and turns, once.','The comb slides home. Its teeth catch on the pins.','You wind the spring. It ticks, tight with old hymns.'][k]);
  asmCheck();
}
function asmPinNote(j,s){
  if(T.asmN[s]){asmBack(j+4,'Another scrap is already pinned there.');return}
  if(s!==j){sfx.bad();asmBack(j+4,'The pin will not take it. That is not note '+(s+5)+'.');return}
  AS.held=null;T.asmN[s]=1;AS.pile=AS.pile.filter(v=>v!==j);tone(ASM_NOTE[j][1],.9,'triangle',.2);
  asmMsg('You pin note '+(j+5)+', '+ASM_NOTE[j][0]+'. It hums faintly.');asmCheck();
}
function asmCheck(){
  if(T.asmP.every(Boolean)&&T.asmN.every(Boolean)){
    AS.done=1;asmMsg('The last piece is in. Somewhere inside the box, a tune you know is waiting.');
    finishModal(AS.ok,1500);
  }else if(T.asmP.every(Boolean)&&!T.asmN.some(Boolean))modalDelay(()=>{if(!AS.done&&!T.asmN.some(Boolean))asmMsg('The mechanism is whole. Now pin the six notes of the second verse to the rack.')},1600);
}
function openAssemble(ok){
  let el=$('asm');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='asm';
    el.innerHTML='<div class="card" style="max-width:900px"><h2>The workbench</h2><canvas id="aCv" class="bench" style="aspect-ratio:640/380;--ar:1.684"></canvas><div id="aOut" class="out" role="status" aria-live="polite"></div><p class="small">Drag the parts into the Unwinder, or tap a part and then tap where it goes. Build it from the bottom up. Then pin each note to its number on the rack. Keys: 1–4 for the parts, 5–9 and 0 for the notes.</p><div class="row"><button class="btn" id="aX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const cv=AS.cv=el.querySelector('#aCv'),dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=AW*dpr;cv.height=AH*dpr;AS.cx=cv.getContext('2d');AS.cx.setTransform(dpr,0,0,dpr,0,0);
    el.querySelector('#aX').onclick=closeModal;
    cv.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;asmPos(e);
      if(AS.held!==null){asmDrop();return}
      let hit=null;
      for(let k=0;k<4;k++)if(!T.asmP[k]){const [x,y]=ASM_PARTS[k][2];if(Math.abs(AS.px-x)<66&&Math.abs(AS.py-y)<32)hit=k}
      for(const j of AS.pile){const [x,y]=asmPilePos(j);if(Math.abs(AS.px-x)<32&&Math.abs(AS.py-y)<24)hit=j+4}
      if(hit===null)return;
      asmPick(hit);AS.drag=true;AS.moved=false;AS.sx=AS.px;AS.sy=AS.py;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';
    });
    cv.addEventListener('pointermove',e=>{asmPos(e);if(AS.drag&&Math.hypot(AS.px-AS.sx,AS.py-AS.sy)>10)AS.moved=true});
    cv.addEventListener('pointerup',e=>{if(!AS.drag)return;AS.drag=false;cv.style.cursor='grab';asmPos(e);if(AS.moved)asmDrop()});
    cv.addEventListener('pointercancel',()=>{AS.drag=false;AS.held=null});
  }
  if(!T.asmP)T.asmP=[0,0,0,0];
  if(!T.asmN)T.asmN=[0,0,0,0,0,0];
  AS.pile=[0,1,2,3,4,5].filter(j=>!T.asmN[j]);
  for(let i=AS.pile.length-1;i>0;i--){const r=Math.random()*(i+1)|0;[AS.pile[i],AS.pile[r]]=[AS.pile[r],AS.pile[i]]}
  AS.ok=ok;AS.held=null;AS.done=0;AS.bounce=null;AS.drag=false;AS.snap=[0,0,0,0];
  asmMsg(T.asmP.some(Boolean)||T.asmN.some(Boolean)?'The half-built Unwinder waits where you left it.':'Ten pieces lie on the bench. Start with the one everything else sits inside.');
  openModal('asm',code=>{
    if(code==='Escape'){closeModal();return}
    const m=/^(?:Digit|Numpad)(\d)$/.exec(code);if(!m||AS.done)return;const d=+m[1];
    AS.held=null;
    if(d>=1&&d<=4){const k=d-1;if(T.asmP[k]){asmMsg('The '+ASM_PARTS[k][0]+' is already in.');return}[AS.px,AS.py]=ASM_PARTS[k][2];asmPlacePart(k)}
    else{const j=d===0?5:d-5;if(T.asmN[j]){asmMsg('Note '+(j+5)+' is already pinned.');return}[AS.px,AS.py]=asmPilePos(j);asmPinNote(j,j)}
  });
  if(!AS.raf)AS.raf=requestAnimationFrame(asmLoop);
}
/* ===== Restructured route: every path leads into Cycle 02; refusing the offer wipes your journal ===== */
let JB=null;
const FOOL_DESTROY=[
  ['YOU CHOOSE TO DESTROY IT','The machine hums, patient, almost amused.',null,45],
  ['THE MACHINE','You cannot destroy what you do not remember.',null,50],
  ['THE MACHINE','You fool. You were never the one choosing.',null,70],
  ['THE HOLLOW MANOR','WELCOME BACK.\n\nYou have done this before.',null,55],
  ['CYCLE 02','Your journal is gone.',null,60]];
const FOOL_RESCUE=[
  ['YOU CHOOSE TO RESCUE HER','Mara presses a hand against the glass.',null,45],
  ['THE MACHINE','You cannot rescue someone you have forgotten.',null,50],
  ['THE MACHINE','You fool. You were never the one choosing.',null,70],
  ['THE HOLLOW MANOR','WELCOME BACK.\n\nYou have done this before.',null,55],
  ['CYCLE 02','Your journal is gone.',null,60]];
const JOURNAL_CARDS=[
  ['YOUR JOURNAL','The pages come back one by one. Candles. A clock. A lullaby. A face you did not recognise at first.',null,45],
  ['YOUR JOURNAL','You remember. Not everything. But the shape of it.',null,55]];
const C2MAZE=[
  ['THE MACHINE','Then end me, if you can. I am not in this room. I am beneath the house, where the stairs go down.',null,40],
  ['THE MANOR','Ten rooms. Ten mechanisms. Find them, and the way down will open.',null,45]];
function restoreJournal(){
  const old=JB||[],cur=notes.slice();
  notes=[...old,...cur.filter(n=>!old.some(o=>o.title===n.title))];scrubC2Notes();
  T.jok=true;updateHUD();sfx.solve();heal();
  playCards(JOURNAL_CARDS,()=>{mode='play';say('Your journal is whole again, in your own handwriting.',6)});
}
{const lb=ROOMS.foyer2.objs.find(o=>o.label==='Pry up the loose board');
 lb.act=()=>{T.mnote=true;sfx.pick();const tx=MARA2+(T.wiped&&!T.jok?'\n\nShe has added a line at the bottom, in a hurry: "You will ask where your journal is. You hid it from yourself, so the next you could not read it. The key is in the dining room, taped where the guests never sat. The drawer is in the library."':'');addNote('Mara\u2019s note',tx);showNote('Mara\u2019s note',tx)}}
ROOMS.dining2.objs.push({...glint(500,300,'Take the small key','jkey','You find a small brass key taped under the lip of the table.'),when:()=>T.wiped&&!T.jkey});
ROOMS.library2.objs.push({x:230,y:222,w:40,h:30,solid:true,label:'Search the little drawer',
  
  act:()=>{
    if(!T.wiped||T.jok){say('A little drawer. Empty.',3);return}
    if(!T.jkey){say('Locked. The lock is tiny and brass. The key must be somewhere in this house.',5);return}
    restoreJournal();
  }});
{const md=ROOMS.thresh.objs.find(o=>o.label==='Open the machine door');
 md.act=()=>{
   if(!T.seals3){say('Three seals hold the door shut.',4);return}
   if(T.wiped&&!T.jok){say('You stand before the door with a mind full of holes. You cannot face the machine without your memories. Find your journal.',7);return}
   changeRoom('heart2',320,310);say('The machine is awake. It has been waiting for you.',5)}}
{const mc=ROOMS.heart2.objs.find(o=>o.label==='Face the machine');
 mc.act=()=>{
   if(!T.talk){playCards(MACHINE_CARDS,()=>{mode='play';T.talk=true;say('Her cylinder glows. She is watching you.',5)});return}
   if(!T.mara){say('Mara is waiting. Go to her.',4);return}
   if(!T.placed){say('The four slots at its base are empty. You have nothing to answer it with.',5);return}
   playCards(C2MAZE,startMaze);
 }}
/* ===== Cycle 02 control room: the recordings must be played in order A, B, C, D ===== */
{const mons=ROOMS.ctrl2.objs.filter(o=>o.label==='Replay the recording');
 mons.forEach((o,k)=>{
  const [t,h,txt]=MON[k],L=h.slice(-1);
  o.draw=(c,m)=>{
    rect(c,m.x,m.y,m.w,m.h,'#2a3236');rect(c,m.x+5,m.y+5,m.w-10,m.h-10,'#07100f');
    const on=T.ctrl||(T.ms2||[]).includes(k),sn=T.ctrl||(T.seen||[])[k];
    for(let i=0;i<7;i++){c.fillStyle=on?'rgba(90,230,160,.25)':'rgba(120,170,170,'+(.08+.1*Math.abs(Math.sin(time*7+i+k*2))).toFixed(2)+')';c.fillRect(m.x+7,m.y+8+i*5,m.w-14,2)}
    c.textAlign='center';c.fillStyle=on?'#8af0b0':'#6fbf8a';c.font='bold 11px "Courier New",monospace';c.fillText(t,m.x+m.w/2,m.y+m.h-9);
    if(sn){c.fillStyle='#ffe9a8';c.font='bold 22px Georgia';c.fillText(L,m.x+m.w/2,m.y+30)}};
  o.act=()=>{
    if(T.ctrl){say('The screen loops its last frame: '+h+', recorded at '+t+'.',6);return}
    (T.seen=T.seen||[])[k]=true;
    const q=T.ms2=T.ms2||[];
    if(q.includes(k)){say('That recording has already played in this run.',2);return}
    sfx.light();addNote('Recording '+h.slice(-4),h+': '+txt);
    if(L!=='ABCD'[q.length]){T.ms2=[];sfx.bad();say('That was experiment 07-'+L+'. The recordings only play in order, starting with A. The screens reset, but they remember their letters.',7);return}
    q.push(k);say(h+' ['+t+']: '+txt,8);
    if(q.length===4){T.ctrl=true;heal();sfx.solve();shake=.5;addNote('The four experiments',EXPTXT);showNote('The four experiments',EXPTXT,()=>say('At the east end of the room, a steel door unlocks with a heavy clunk.',6))}
  };
 });
 ROOMS.ctrl2.objs.push({x:300,y:150,w:44,h:22,label:'Read the plate',act:()=>say('A brass plate under the monitors: "EXPERIMENTS 07-A TO 07-D. REPLAY IN ORDER." The screens do not say which is which until they play.',8)})}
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
/* ===== Cycle 02: Reconstruct the Experiments, the identification panel at the base of the machine ===== */
/* slot descriptions by experiment, A to D; which slot shows which is shuffled per game and kept in T.tagSlots */
const NT_DESC=['She reached the sunlight. Yet she never left.','The machine was broken. What it contained was released.','She accepted the offer. The cycle began again.','She remembered. Another subject awakened.'];
const NTW=600,NTH=360,ntX=i=>86+i*118,NT_SLOT_Y=132,NT_TRAY_Y=304,NT_LEV={x:556,y:238};
const NT={el:null,cv:null,cx:null,raf:0,held:null,from:-1,px:0,py:0,sx:0,sy:0,drag:false,moved:false,anim:null,shk:0,flick:0,beatT:0,lev:0,dust:[],last:0};
const ntShuffle=a=>{for(let i=a.length-1;i>0;i--){const r=Math.random()*(i+1)|0;[a[i],a[r]]=[a[r],a[i]]}return a};
function ntSetup(){
  const ok=a=>Array.isArray(a)&&a.length===4&&[0,1,2,3].every(v=>a.includes(v));
  if(!ok(T.tagSlots))T.tagSlots=ntShuffle([0,1,2,3]);
  if(!ok(T.tagTray)){do T.tagTray=ntShuffle([0,1,2,3]);while(T.tagTray.every((v,i)=>v===T.tagSlots[i]))}
  if(!Array.isArray(T.tagPos)||T.tagPos.length!==4||T.tagPos.some(v=>!Number.isInteger(v)||v<-1||v>3)||new Set(T.tagPos.filter(v=>v>=0)).size!==T.tagPos.filter(v=>v>=0).length)T.tagPos=[-1,-1,-1,-1];
}
/* where a tag rests: in its slot, or at its own place in the tray */
const ntHome=k=>T.tagPos[k]>=0?[ntX(T.tagPos[k]),NT_SLOT_Y]:[ntX(T.tagTray.indexOf(k)),NT_TRAY_Y];
const ntInSlot=s=>T.tagPos.indexOf(s);
function ntGear(c,x,y,r,n,a,col){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.beginPath();
  for(let i=0;i<n*2;i++){const q=i/(n*2)*TAU,R=i%2?r:r*1.16,w=TAU/(n*4);c.lineTo(Math.cos(q-w)*R,Math.sin(q-w)*R);c.lineTo(Math.cos(q+w)*R,Math.sin(q+w)*R)}
  c.closePath();c.fill();c.fillStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(0,0,r*.62,0,TAU);c.fill();
  c.strokeStyle='rgba(255,226,160,.18)';c.lineWidth=1.2;for(let i=0;i<5;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(i*TAU/5)*r*.6,Math.sin(i*TAU/5)*r*.6);c.stroke()}
  c.fillStyle=col;c.beginPath();c.arc(0,0,r*.2,0,TAU);c.fill();c.restore();
}
function ntWrap(c,s,w){const out=[];let line='';for(const word of s.split(' ')){const t=line?line+' '+word:word;if(c.measureText(t).width>w&&line){out.push(line);line=word}else line=t}if(line)out.push(line);return out}
/* the static face of the panel, painted once */
const ntArt=()=>tile('tagpanel',()=>{
  const cv=mkCv(NTW*2,NTH*2),c=cv.getContext('2d');c.scale(2,2);
  cover(c,'iron',0,0,NTW,NTH,.7);rect(c,0,0,NTW,NTH,'rgba(6,8,9,.55)');stain(c,0,0,NTW,NTH,'#5a2e14',.55,31,1.1);stain(c,0,0,NTW,NTH,'#020304',.7,8,1.4);
  /* heavy brass frame */
  c.save();c.lineWidth=12;c.strokeStyle='#5b4320';c.strokeRect(6,6,NTW-12,NTH-12);c.lineWidth=2;c.strokeStyle='rgba(240,205,130,.28)';c.strokeRect(1.5,1.5,NTW-3,NTH-3);c.strokeStyle='rgba(0,0,0,.6)';c.strokeRect(12.5,12.5,NTW-25,NTH-25);c.restore();
  for(let x=24;x<NTW-10;x+=48)for(const y of[6,NTH-6])screw(c,x,y,2.4);
  for(let y=54;y<NTH-30;y+=48)for(const x of[6,NTW-6])screw(c,x,y,2.4);
  /* the gear window, behind glass */
  c.save();c.beginPath();c.roundRect(208,32,184,50,6);c.fillStyle='#050607';c.fill();c.restore();
  /* exposed wiring along the bottom of the slot rail */
  c.lineCap='round';for(let i=0;i<5;i++){c.strokeStyle=['#3b2a1c','#2c3330','#4a2a22','#26282c','#3a3424'][i];c.lineWidth=3;c.beginPath();c.moveTo(18,104+i*3);
    for(let x=18;x<=490;x+=30)c.quadraticCurveTo(x+15,108+i*3+Math.sin(x*.07+i)*5,x+30,104+i*3);c.stroke()}
  /* slot rail and the four recessed sockets */
  rr(c,26,110,476,52,4,'#1a1611');rr(c,28,112,472,48,4,'#26201a');
  for(let i=0;i<4;i++){const x=ntX(i);
    rr(c,x-46,NT_SLOT_Y-17,92,34,3,'#090807');rr(c,x-44,NT_SLOT_Y-15,88,30,2,'#14110d');
    c.fillStyle='rgba(255,226,160,.12)';c.fillRect(x-44,NT_SLOT_Y+13,88,1.2);
    for(const s of[-1,1])screw(c,x+s*40,NT_SLOT_Y-11,1.8);
    /* engraved numeral above each socket */
    txt(c,['I','II','III','IV'][i],x-12,99,11,'rgba(214,180,110,.6)',F_OLD);
    /* aged description plate */
    c.save();c.beginPath();c.roundRect(x-52,172,104,74,3);c.clip();cover(c,'brass',x-52,172,104,74,.55);rect(c,x-52,172,104,74,'rgba(40,24,8,.22)');stain(c,x-52,172,104,74,'#2b1a08',.7,11+i,1.2);c.restore();
    c.strokeStyle='rgba(20,12,4,.8)';c.lineWidth=1.2;c.strokeRect(x-51.5,172.5,103,73);
    for(const[a,b]of[[-47,177],[47,177],[-47,241],[47,241]])screw(c,x+a,b,1.6);
  }
  /* tray: a felt-lined steel drawer */
  rr(c,26,272,476,64,5,'#0b0a09');c.save();c.beginPath();c.roundRect(30,276,468,56,4);c.clip();cover(c,'leather',30,276,468,56,.45);rect(c,30,276,468,56,'rgba(0,0,0,.35)');c.restore();
  for(let i=0;i<4;i++)txt(c,String(i+1),ntX(i)-40,331,9,'rgba(200,170,110,.45)',F_OLD);
  /* lever housing */
  rr(c,522,198,68,140,6,'#15120e');rr(c,526,202,60,132,5,'#211b14');c.save();c.beginPath();c.roundRect(551,210,10,118,4);c.fillStyle='#050505';c.fill();c.restore();
  plate(c,528,312,56,14,'ENGAGE',7,'#8a6a32','#1c1206');
  plate(c,214,15,172,13,'IDENTIFICATION. SUBJECT 07',7,'#9a7638','#1d1306');
  pool1(c,NTW,NTH,NTW/2,NTH*.42,420);return cv;
});
function ntTag(c,k,x,y,lift,sel){
  c.save();c.translate(x,y);
  if(lift){c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=16;c.shadowOffsetY=9}
  const g=c.createLinearGradient(0,-13,0,13);g.addColorStop(0,'#b9bcb6');g.addColorStop(.45,'#8d918d');g.addColorStop(1,'#565b5a');
  c.fillStyle=g;c.beginPath();c.roundRect(-40,-13,80,26,4);c.fill();c.shadowColor='transparent';
  c.strokeStyle='rgba(20,22,22,.75)';c.lineWidth=1.2;c.stroke();
  c.strokeStyle='rgba(255,255,255,.12)';for(let i=0;i<7;i++){c.beginPath();c.moveTo(-36+i*11,-11);c.lineTo(-30+i*11,11);c.stroke()}
  c.fillStyle='#1b1d1d';for(const s of[-1,1]){c.beginPath();c.arc(s*35,0,2.4,0,TAU);c.fill()}
  c.textAlign='center';c.textBaseline='middle';
  for(const[o,col]of[[.6,'rgba(255,255,255,.35)'],[0,'#16191a']]){c.fillStyle=col;c.font='bold 6.5px '+F_TYPE;c.fillText('SUBJECT',o,-6+o);c.font='bold 12px '+F_TYPE;c.fillText('07-'+'ABCD'[k],o,4.5+o)}c.textBaseline='alphabetic';
  if(sel){c.strokeStyle='rgba(255,226,150,.95)';c.lineWidth=2;c.beginPath();c.roundRect(-43,-16,86,32,5);c.stroke()}
  c.restore();
}
function ntDraw(){
  const c=NT.cx,t=performance.now()/1000,a=NT.anim,run=a&&a.k==='run',lock=a&&a.k==='lock'||T.placed,calm=OPT.calm;
  const ap=a?Math.min(1,(t-a.t0)/a.d):0;
  c.save();c.clearRect(0,0,NTW,NTH);
  if(NT.shk>0&&!calm)c.translate((Math.random()-.5)*NT.shk*8,(Math.random()-.5)*NT.shk*6);
  c.drawImage(ntArt(),0,0,NTW,NTH);
  /* gears turn while the machine weighs the answer */
  const spin=(NT.spin=(NT.spin||0)+(run?.09+ap*.18:lock?.004:0));
  c.save();c.beginPath();c.roundRect(208,32,184,50,6);c.clip();
  ntGear(c,250,58,26,12,spin,'#6b5530');ntGear(c,300,46,18,9,-spin*1.45+.2,'#7d6a46');ntGear(c,345,60,28,13,spin*.93+.1,'#5d4a29');
  /* heartbeat lamp in the middle of the window */
  const bp=run?1.1+ap*2.6:lock?.9:.75,beat=Math.max(0,Math.sin(t*TAU*bp))**8;
  rglow(c,300,58,40,'190,40,30',(.12+beat*.5)*(lock&&!run?.6:1));c.fillStyle='rgba(255,255,255,.05)';c.fillRect(208,32,184,8);c.restore();
  c.strokeStyle='rgba(240,205,130,.35)';c.lineWidth=1.5;c.beginPath();c.roundRect(208,32,184,50,6);c.stroke();
  /* engraved descriptions, legible whatever the light */
  c.font='italic 11px '+F_OLD;c.textAlign='center';
  for(let s=0;s<4;s++){const x=ntX(s),lines=ntWrap(c,NT_DESC[T.tagSlots[s]],90);
    lines.forEach((l,i)=>{const y=208-(lines.length-1)*6.5+i*13;c.fillStyle='rgba(255,236,190,.22)';c.fillText(l,x+.5,y+.6);c.fillStyle='#120902';c.fillText(l,x,y)})}
  /* indicator lamps above the slots */
  for(let s=0;s<4;s++){const x=ntX(s)-12+22,y=95,f=NT.flick>0&&!calm?Math.random():1;
    const on=lock?1:run?(.35+.65*Math.max(0,Math.sin(t*(9+s*3.1)+s))*f):ntInSlot(s)>=0?.45:.08;
    c.fillStyle='#0b0b0a';c.beginPath();c.arc(x,y,5.5,0,TAU);c.fill();
    c.save();c.globalAlpha=on;c.fillStyle=lock?'#e9c071':'#d98b3f';c.shadowColor=c.fillStyle;c.shadowBlur=14*on;c.beginPath();c.arc(x,y,3.8,0,TAU);c.fill();c.restore()}
  /* tags at rest, then the one in hand */
  for(let k=0;k<4;k++){if(NT.held===k)continue;const[x,y]=ntHome(k);ntTag(c,k,x,y,false,false)}
  /* locking bolts slide across each slot */
  if(lock){const p=T.placed&&!a?1:Math.min(1,ap*1.6);for(let s=0;s<4;s++){const x=ntX(s);for(const d of[-1,1]){const bx=x+d*(52-12*p);rr(c,bx-7,NT_SLOT_Y-4,14,8,2,'#7d6334');c.fillStyle='rgba(255,230,170,.4)';c.fillRect(bx-6,NT_SLOT_Y-3,12,1.5)}}}
  if(NT.held!==null)ntTag(c,NT.held,NT.px,NT.py,true,true);
  /* the lever: rest at -0.55 rad, thrown at +0.75 */
  const ly=238+NT.lev*68;
  c.fillStyle='rgba(0,0,0,.5)';c.fillRect(NT_LEV.x-22,ly+10,44,8);
  rr(c,NT_LEV.x-20,ly-6,40,12,3,'#4b3c22');c.fillStyle='rgba(255,230,170,.3)';c.fillRect(NT_LEV.x-18,ly-5,36,2);
  rr(c,NT_LEV.x-4,ly-22,8,20,2,'#3a3328');
  const kg=c.createRadialGradient(NT_LEV.x-3,ly-29,2,NT_LEV.x,ly-26,13);kg.addColorStop(0,'#4a2016');kg.addColorStop(.7,'#1c0c08');kg.addColorStop(1,'#080303');c.fillStyle=kg;c.beginPath();c.ellipse(NT_LEV.x,ly-26,15,10,0,0,TAU);c.fill();
  for(const sx of[-14,14])screw(c,NT_LEV.x+sx,ly,2);
  /* dust shaken loose */
  for(const d of NT.dust){c.fillStyle='rgba(190,170,140,'+Math.min(.6,d.l).toFixed(2)+')';c.fillRect(d.x,d.y,1.6,1.6)}
  if(NT.flick>0&&!calm){c.fillStyle='rgba(0,0,0,'+(.25+Math.random()*.45).toFixed(2)+')';c.fillRect(0,0,NTW,NTH)}
  else if(NT.flick>0){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,NTW,NTH)}
  c.restore();
}
function ntLoop(){
  if(!modal||modal.id!=='tagMachine'){NT.raf=0;ntDropHeld();return}
  const now=performance.now()/1000,dt=Math.min(.05,now-(NT.last||now));NT.last=now;
  NT.shk=Math.max(0,NT.shk-dt*2.2);NT.flick=Math.max(0,NT.flick-dt);
  for(const d of NT.dust){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=60*dt;d.l-=dt*.6}NT.dust=NT.dust.filter(d=>d.l>0&&d.y<NTH);
  const a=NT.anim;
  if(a){const p=(now-a.t0)/a.d;
    if(a.k==='run'){NT.lev=Math.min(1,NT.lev+dt*4);if(now>NT.beatT){sfx.beat();NT.beatT=now+Math.max(.28,.85-p*.6)}
      if(p>=1){if(T.tagSlots.every((e,s)=>ntInSlot(s)===e))ntAccept();else ntReject()}}
    else if(a.k==='lock'&&p>=1){NT.anim=null;const f=NT.ok;closeModal();if(f)afterPlay(f,250)}
    else if(a.k==='no'&&p>=1)NT.anim=null}
  else NT.lev=Math.max(0,NT.lev-dt*2.5);
  ntDraw();NT.raf=requestAnimationFrame(ntLoop);
}
function ntMsg(s){$('ntOut').textContent=s;ntList()}
/* the plates again as plain text, for small screens and screen readers */
function ntList(){const l=$('ntList');if(!l||!T.tagSlots)return;l.innerHTML='';T.tagSlots.forEach((e,s)=>{const li=document.createElement('li'),k=T.tagPos.indexOf(s);li.textContent=['I','II','III','IV'][s]+'. '+NT_DESC[e]+(k>=0?' (07-'+'ABCD'[k]+')':'');l.appendChild(li)})}
function ntClunk(){noise(.08,.18,700);tone(110,.18,'square',.05,-40)}
function ntPick(k){if(NT.anim||T.placed)return;NT.held=k;NT.from=T.tagPos[k];sfx.lift();ntMsg('You lift SUBJECT 07-'+'ABCD'[k]+'. Choose a slot for it.')}
/* put the held tag into slot s; a tag already there goes back where the held one came from */
function ntPlace(s){
  const k=NT.held;if(k===null)return;NT.held=null;
  const o=ntInSlot(s);if(o>=0&&o!==k)T.tagPos[o]=NT.from;
  T.tagPos[k]=s;ntClunk();
  const n=T.tagPos.filter(v=>v>=0).length;
  ntMsg(n<4?'The tag drops into slot '+['I','II','III','IV'][s]+' with a dull clank. '+n+' of 4 slots filled.':'Every slot holds a tag. The lever is waiting.');
}
function ntToTray(){const k=NT.held;if(k===null)return;NT.held=null;T.tagPos[k]=-1;sfx.lift();ntMsg('SUBJECT 07-'+'ABCD'[k]+' goes back into the tray.')}
function ntDropHeld(){if(NT.held!==null){NT.held=null}NT.drag=false}
function ntSlotAt(x,y){for(let s=0;s<4;s++)if(Math.abs(x-ntX(s))<54&&y>NT_SLOT_Y-30&&y<250)return s;return -1}
function ntTagAt(x,y){for(let k=3;k>=0;k--){const[hx,hy]=ntHome(k);if(Math.abs(x-hx)<44&&Math.abs(y-hy)<18)return k}return -1}
function ntPull(){
  if(NT.anim||T.placed)return;ntDropHeld();
  if(T.tagPos.some(v=>v<0)){NT.lev=.25;tone(90,.12,'square',.06,-20);noise(.1,.12,1200);ntMsg('The lever jerks against its catch. It will not move until every slot holds a tag.');return}
  NT.anim={k:'run',t0:performance.now()/1000,d:1.7};NT.beatT=0;ntMsg('You haul the lever down. Somewhere behind the panel, gears bite.');
  noise(.5,.2,500);tone(70,1.4,'sawtooth',.06,30);
}
function ntReject(){
  NT.anim={k:'no',t0:performance.now()/1000,d:.9};NT.shk=OPT.calm?0:1;NT.flick=OPT.calm?.25:.7;
  noise(.7,.32,260);tone(58,.7,'sawtooth',.14,-22);setTimeout(()=>tone(46,.5,'square',.05,-10),220);
  if(!OPT.calm)for(let i=0;i<26;i++)NT.dust.push({x:40+Math.random()*520,y:20+Math.random()*30,vx:(Math.random()-.5)*20,vy:Math.random()*20,l:.8+Math.random()*.6});
  ntMsg('The gears grind and stop. The lamps gutter. "You still do not remember."');
}
function ntAccept(){
  NT.anim={k:'lock',t0:performance.now()/1000,d:1.5};T.placed=true;
  [0,1,2,3].forEach(s=>setTimeout(ntClunk,120+s*140));setTimeout(()=>{tone(64,1.1,'sine',.25,-10);noise(.3,.15,400)},760);
  ntMsg('Bolts slide across the four tags and lock them in. The lamps steady. The machine falls silent, as if listening.');
}
function openTagMachine(ok){
  let el=$('tagMachine');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='tagMachine';
    el.innerHTML='<div class="card" style="max-width:900px"><h2>Reconstruct the experiments</h2><canvas id="ntCv" class="bench" role="img" style="aspect-ratio:600/360;--ar:1.667"></canvas><ol id="ntList" class="nt-list" aria-label="Slot descriptions"></ol><div id="ntOut" class="out" role="status" aria-live="polite"></div><p class="small">Drag each name tag into the slot whose description fits it, or tap a tag and then a slot. Then pull the lever. Keys: 1–4 picks up the tag at that place in the tray, 1–4 again puts it in a slot, 0 returns it, L pulls the lever.</p><div class="row"><button class="btn" id="ntX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const cv=NT.cv=el.querySelector('#ntCv'),dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=NTW*dpr;cv.height=NTH*dpr;NT.cx=cv.getContext('2d');NT.cx.setTransform(dpr,0,0,dpr,0,0);
    el.querySelector('#ntX').onclick=closeModal;
    const pos=e=>{const r=cv.getBoundingClientRect();NT.px=(e.clientX-r.left)*NTW/r.width;NT.py=(e.clientY-r.top)*NTH/r.height};
    cv.addEventListener('pointerdown',e=>{
      if(e.button!==0||NT.anim||T.placed)return;pos(e);
      if(NT.px>520&&NT.py>196&&NT.py<340){ntPull();return}
      if(NT.held!==null){const s=ntSlotAt(NT.px,NT.py);if(s>=0)ntPlace(s);else if(NT.py>262)ntToTray();return}
      const k=ntTagAt(NT.px,NT.py);if(k<0)return;
      ntPick(k);NT.drag=true;NT.moved=false;NT.sx=NT.px;NT.sy=NT.py;cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove',e=>{pos(e);if(NT.drag&&Math.hypot(NT.px-NT.sx,NT.py-NT.sy)>8)NT.moved=true});
    const up=e=>{if(!NT.drag)return;NT.drag=false;pos(e);if(!NT.moved)return;const s=ntSlotAt(NT.px,NT.py);if(s>=0)ntPlace(s);else if(NT.py>262)ntToTray();else{const k=NT.held;NT.held=null;T.tagPos[k]=NT.from;ntMsg('The tag slides back where it was.')}};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{NT.drag=false;if(NT.held!==null){T.tagPos[NT.held]=NT.from;NT.held=null}});
  }
  ntSetup();
  NT.cv.setAttribute('aria-label','Identification panel. '+T.tagSlots.map((e,s)=>'Slot '+(s+1)+': '+NT_DESC[e]+(ntInSlot(s)>=0?' Holds SUBJECT 07-'+'ABCD'[ntInSlot(s)]+'.':' Empty.')).join(' '));
  NT.ok=ok;NT.held=null;NT.anim=null;NT.drag=false;NT.dust=[];NT.shk=0;NT.flick=0;NT.lev=0;NT.last=0;
  const n=T.tagPos.filter(v=>v>=0).length;
  ntMsg(n?n+' of 4 slots still hold the tags you left in them.':'Four empty slots, four engraved plates, and four name tags in your own handwriting.');
  openModal('tagMachine',code=>{
    if(NT.anim)return;
    if(code==='Escape'){closeModal();return}
    if(code==='KeyL'||code==='Enter'){ntPull();return}
    if(code==='Digit0'||code==='Numpad0'||code==='Backspace'){ntToTray();return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m)return;const i=+m[1]-1;
    if(NT.held===null){const k=T.tagTray[i];ntPick(k);NT.px=ntX(i);NT.py=NT_TRAY_Y-34}else ntPlace(i);
  });
  if(!NT.raf)NT.raf=requestAnimationFrame(ntLoop);
}
{const tg=ROOMS.heart2.objs.find(o=>o.label==='Place the name tags');
 tg.act=()=>{
   if(T.placed){say('The four tags are bolted into their slots. The machine is listening.',4);return}
   if((T.tags||0)<4){say('Four slots, each shaped like a name tag. You are carrying '+(T.tags||0)+'. The cells hold the rest.',5);return}
   openTagMachine(()=>{heal();sfx.solve();say('The four name tags are locked into the machine. It falls silent, as if listening.',7)});
 }}
/* ===== A real rotary safe dial: spin it, right then left then right ===== */
const RD={th:0,step:0,dir:0,moved:0,lastTick:0,code:'000',ok:null,raf:0,drag:null,t0:0};
const rdVal=()=>(((Math.round(RD.th/36))%10)+10)%10;
const RDTXT=['Step 1 of 3: turn the dial RIGHT (clockwise) to the first number, then lock it in.','Step 2 of 3: now turn the dial LEFT (counterclockwise) to the second number.','Step 3 of 3: turn the dial RIGHT again to the third number.'];
function rdStatus(msg){$('rdS').textContent=msg||RDTXT[Math.min(RD.step,2)];$('rdP').textContent=[0,1,2].map(i=>i<RD.step?'\u25CF':'\u25CB').join('  ')}
function rdTurn(d){
  RD.th+=d;if(Math.abs(d)>.01)RD.dir=d>0?1:-1;RD.moved+=Math.abs(d);
  const v=Math.round(RD.th/36);if(v!==RD.lastTick){RD.lastTick=v;tone(1100,.03,'square',.05)}
}
function rdLock(){
  const need=[1,-1,1][RD.step],val=rdVal();
  if(RD.moved<34){rdStatus('Turn the dial first. It will not lock where it already is.');return}
  const fail=m=>{RD.step=0;RD.moved=0;sfx.bad();rdStatus(m)};
  if(RD.dir!==need){fail('The mechanism catches: you turned the wrong way. The tumblers fall back. Start again.');return}
  if(val!==+RD.code[RD.step]){fail('The dial grinds and nothing gives. The tumblers fall back. Start again.');return}
  RD.step++;RD.moved=0;sfx.light();
  if(RD.step>=3){rdStatus('Click. The handle turns.');sfx.solve();finishModal(RD.ok,700)}
  else rdStatus();
}
/* the dial itself is baked once; only its rotation is live */
const dialArt=()=>tile('safedial',()=>{
  const cv=mkCv(600,600),c=cv.getContext('2d');c.scale(2,2);c.translate(150,150);
  circ(c,0,0,128,'#15120f');let g=c.createRadialGradient(-40,-50,10,0,0,128);g.addColorStop(0,'#3a3430');g.addColorStop(.7,'#191513');g.addColorStop(1,'#060504');c.fillStyle=g;c.beginPath();c.arc(0,0,126,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(0,0,126,0,TAU);c.clip();grain(c,'metal',-130,-130,260,260,.5);c.restore();
  for(let i=0;i<100;i++){c.save();c.rotate(i*TAU/100);const n=i%10?i%5?5:8:13;rect(c,i%10?-.4:-1,-123,i%10?.9:2,n,i%10?'rgba(224,210,180,.6)':'#eadfc2');c.restore()}
  c.fillStyle='#eadfc2';c.font='30px '+F_OLD;c.textAlign='center';c.textBaseline='middle';for(let n=0;n<10;n++){c.save();c.rotate(-n*TAU/10);c.fillText(n,0,-91);c.restore()}
  ring(c,0,0,71,71,'rgba(224,210,180,.28)',1);
  /* milled brass knob */
  for(let i=0;i<60;i++){c.save();c.rotate(i*TAU/60);hgrad(c,-3.4,-64,6.8,14,[[0,'#3c290e'],[.45,'#dcb76c'],[1,'#4a3313']]);c.restore()}
  g=c.createLinearGradient(-50,-50,50,50);g.addColorStop(0,'#e7c988');g.addColorStop(.45,'#8a6630');g.addColorStop(1,'#4b3312');c.fillStyle=g;c.beginPath();c.arc(0,0,55,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(0,0,55,0,TAU);c.clip();grain(c,'metal',-60,-60,120,120,.8);c.restore();ring(c,0,0,40,40,'rgba(40,24,6,.55)',1.4);
  return cv;
});
const safeDoor=()=>tile('safedoor',()=>{
  const cv=mkCv(600,600),c=cv.getContext('2d');c.scale(2,2);cover(c,'iron',0,0,300,300,.7);vgrad(c,0,0,300,300,[[0,'rgba(255,255,255,.1)'],[1,'rgba(0,0,0,.5)']]);
  panel(c,9,9,282,282);stain(c,0,0,300,300,'#5c2f16',.6,9,1);for(const[x,y]of[[20,20],[280,20],[20,280],[280,280]])screw(c,x,y,4.5);
  rglow(c,150,158,146,'0,0,0',.85);circ(c,150,150,134,'#1c1a18');const g=c.createLinearGradient(20,20,280,280);g.addColorStop(0,'#a9a69c');g.addColorStop(.5,'#4c4a46');g.addColorStop(1,'#8b877c');c.fillStyle=g;c.beginPath();c.arc(150,150,134,0,TAU);c.arc(150,150,128,0,TAU,true);c.fill();return cv;
});
function rdDraw(){
  const c=$('rdC').getContext('2d');c.setTransform(2,0,0,2,0,0);c.drawImage(safeDoor(),0,0,300,300);
  c.save();c.translate(150,150);c.rotate(RD.th*Math.PI/180);c.drawImage(dialArt(),-150,-150,300,300);c.restore();
  c.save();c.globalCompositeOperation='soft-light';const g=c.createLinearGradient(40,30,260,270);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.5,'rgba(128,128,128,0)');g.addColorStop(1,'rgba(0,0,0,.7)');c.fillStyle=g;c.beginPath();c.arc(150,150,127,0,TAU);c.fill();c.restore();
  c.fillStyle='#2a1c08';c.font='34px '+F_OLD;c.textAlign='center';c.textBaseline='middle';c.fillText(rdVal(),150,152);
  poly(c,[[150,36],[141,10],[159,10]],'#2a0a06');poly(c,[[150,33],[143,11.500],[157,11.500]],'#c2452c');
}
function rdLoop(ts){
  if(!modal||modal.id!=='rotary'){RD.raf=0;return}
  const dt=Math.min(.05,((ts||0)-RD.t0)/1000||0);RD.t0=ts||0;
  if(keys.KeyD||keys.ArrowRight)rdTurn(150*dt);
  if(keys.KeyA||keys.ArrowLeft)rdTurn(-150*dt);
  rdDraw();RD.raf=requestAnimationFrame(rdLoop);
}
function openRotary(title,code,ok){
  let el=$('rotary');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='rotary';
    el.innerHTML='<div class="card wide"><h2></h2><div class="side"><canvas id="rdC" class="dial sq" width="600" height="600"></canvas><div><div id="rdP" class="out" style="font-size:26px;margin:0"></div><div id="rdS" role="status" style="min-height:4.6em"></div><div class="stack"><button class="btn primary" id="rdL" type="button">Lock in this number</button><button class="btn" id="rdR" type="button">Start over</button><button class="btn" id="rdX" type="button">Step back</button></div><p class="small">Drag the dial with the mouse, or hold A / D. Enter locks the number.</p></div></div></div>';
    $('view').appendChild(el);
    const cvs=el.querySelector('#rdC');
    const ang=e=>{const r=cvs.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI};
    cvs.addEventListener('pointerdown',e=>{RD.drag=ang(e);cvs.setPointerCapture(e.pointerId);cvs.style.cursor='grabbing'});
    cvs.addEventListener('pointermove',e=>{if(RD.drag==null)return;const a=ang(e);let d=a-RD.drag;if(d>180)d-=360;if(d<-180)d+=360;RD.drag=a;rdTurn(d)});
    const up=()=>{RD.drag=null;cvs.style.cursor='grab'};cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
    el.querySelector('#rdL').onclick=rdLock;el.querySelector('#rdR').onclick=()=>{RD.step=0;RD.moved=0;rdStatus()};el.querySelector('#rdX').onclick=closeModal;
  }
  el.querySelector('h2').textContent=title;
  Object.assign(RD,{code,ok,step:0,moved:0,dir:0,drag:null,th:RD.th||0});RD.lastTick=Math.round(RD.th/36);
  rdStatus();
  openModal('rotary',c=>{if(c==='Escape')closeModal();else if(c==='Enter'||c==='Space'||c==='KeyE')rdLock();else if(c==='Backspace'){RD.step=0;RD.moved=0;rdStatus()}});
  if(!RD.raf){RD.t0=0;RD.raf=requestAnimationFrame(rdLoop)}
}
/* ===== The grandfather clock: drag the hour hand around a worn clock face ===== */
const CK={th:0,tg:0,drag:false,raf:0,t0:0,lastTick:0};
const ckHour=()=>{const h=((Math.round(CK.th/30)%12)+12)%12;return h===0?12:h};
function ckStatus(){$('ckS').textContent='The hour hand points at '+ckHour()+' o\u2019clock.'}
function ckDraw(){
  const c=$('ckC').getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,300,300);c.drawImage(faceArt(),0,0,300,300);
  clockHand(c,0,104,5,false);clockHand(c,CK.th,74,8,CK.drag);brass(c,150,150,7);
}
function ckLoop(ts){
  if(!modal||modal.id!=='clockx'){CK.raf=0;return}
  const dt=Math.min(.05,((ts||0)-CK.t0)/1000||0);CK.t0=ts||0;
  const L=keys.KeyA||keys.ArrowLeft,R=keys.KeyD||keys.ArrowRight;
  if(R||L){CK.th+=(R?1:-1)*95*dt;CK.tg=CK.th}
  else if(CK.drag){const d=((CK.tg-CK.th+540)%360)-180;CK.th+=d*Math.min(1,dt*9)}
  else{const sn=Math.round(CK.th/30)*30;CK.th+=(sn-CK.th)*Math.min(1,dt*10)}
  const tk=Math.round(CK.th/30);if(tk!==CK.lastTick){CK.lastTick=tk;tone(170,.05,'square',.09)}
  ckStatus();ckDraw();CK.raf=requestAnimationFrame(ckLoop);
}
function openClockFace(){
  let el=$('clockx');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='clockx';
    el.innerHTML='<div class="card wide"><h2>The grandfather clock</h2><div class="side"><canvas id="ckC" class="dial" width="600" height="600"></canvas><div><div id="ckS" class="out" role="status"></div><div class="stack"><button class="btn primary" id="ckSet" type="button">Set the clock</button><button class="btn" id="ckX" type="button">Step back</button></div><p class="small">Drag the hour hand around the face, or hold A / D. Let go and it settles on an hour. Enter sets the clock.</p></div></div></div>';
    $('view').appendChild(el);
    const cvs=el.querySelector('#ckC');
    const ang=e=>{const r=cvs.getBoundingClientRect(),a=Math.atan2(e.clientX-(r.left+r.width/2),-(e.clientY-(r.top+r.height/2)))*180/Math.PI;return a<0?a+360:a};
    const near=a=>{const d=((a-CK.th)%360+540)%360-180;return d};
    cvs.addEventListener('pointerdown',e=>{CK.drag=true;CK.tg=CK.th+near(ang(e));cvs.setPointerCapture(e.pointerId);cvs.style.cursor='grabbing'});
    cvs.addEventListener('pointermove',e=>{if(CK.drag)CK.tg=CK.th+near(ang(e))});
    const up=()=>{CK.drag=false;cvs.style.cursor='grab'};cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
    el.querySelector('#ckSet').onclick=()=>{clkH=ckHour();setClock()};el.querySelector('#ckX').onclick=closeModal;
  }
  CK.th=CK.tg=((S.clockHour%12)*30);CK.drag=false;CK.lastTick=Math.round(CK.th/30);
  openModal('clockx',c=>{if(c==='Escape')closeModal();else if(c==='Enter'||c==='Space'||c==='KeyE'){clkH=ckHour();setClock()}});
  ckStatus();ckDraw();
  if(!CK.raf){CK.t0=0;CK.raf=requestAnimationFrame(ckLoop)}
}
/* ===== Cycle 02 clock: independent hour and minute hands ===== */
const C2CK={hour:0,minute:0,drag:null};
const c2Hour=()=>{const h=Math.round(C2CK.hour/30)%12;return h||12};
const c2Minute=()=>((Math.round(C2CK.minute/6)%60)+60)%60;
function c2Status(){
  $('c2ckS').textContent='The hands point to '+c2Hour()+':'+String(c2Minute()).padStart(2,'0')+'.';
}
function c2Draw(){
  const c=$('c2ckC').getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,300,300);c.drawImage(faceArt(),0,0,300,300);
  clockHand(c,C2CK.hour,74,8,C2CK.drag==='hour');clockHand(c,C2CK.minute,107,5,C2CK.drag==='minute');brass(c,150,150,7);
}
function openClockFace2(){
  let el=$('clock2face');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='clock2face';
    el.innerHTML='<div class="card wide"><h2>The grandfather clock</h2><div class="side"><canvas id="c2ckC" class="dial" width="600" height="600" aria-label="Clock with draggable hour and minute hands"></canvas><div><div id="c2ckS" class="out" role="status"></div><div class="stack"><button class="btn primary" id="c2ckSet" type="button">Set the clock</button><button class="btn" id="c2ckX" type="button">Step back</button></div><p class="small">Drag the short hand to set the hour and the long hand to set the minutes.</p><p id="c2ckMsg" class="out" role="status"></p></div></div></div>';
    $('view').appendChild(el);
    const cvs=el.querySelector('#c2ckC');
    const pos=e=>{
      const r=cvs.getBoundingClientRect();
      return {x:(e.clientX-r.left)*300/r.width-150,y:(e.clientY-r.top)*300/r.height-150};
    };
    const angle=p=>(Math.atan2(p.x,-p.y)*180/Math.PI+360)%360;
    const distance=(a,b)=>Math.abs(((a-b+540)%360)-180);
    const setFromPointer=e=>{
      const a=angle(pos(e));
      if(C2CK.drag==='hour')C2CK.hour=(Math.round(a/30)%12)*30;
      else if(C2CK.drag==='minute')C2CK.minute=(Math.round(a/30)%12)*30;
      c2Status();c2Draw();
    };
    cvs.addEventListener('pointerdown',e=>{
      const p=pos(e),r=Math.hypot(p.x,p.y),a=angle(p);
      if(r<12||r>117)return;
      const dh=distance(a,C2CK.hour),dm=distance(a,C2CK.minute);
      // Select the hand nearest the pointer; long-hand tip takes priority.
      if(r>79)C2CK.drag='minute';
      else if(r<48)C2CK.drag='hour';
      else C2CK.drag=dh<=dm?'hour':'minute';
      cvs.setPointerCapture(e.pointerId);cvs.style.cursor='grabbing';setFromPointer(e);
    });
    cvs.addEventListener('pointermove',e=>{if(C2CK.drag)setFromPointer(e)});
    const release=()=>{C2CK.drag=null;cvs.style.cursor='grab';c2Draw()};
    cvs.addEventListener('pointerup',release);cvs.addEventListener('pointercancel',release);
    el.querySelector('#c2ckSet').onclick=tryClockFace2;
    el.querySelector('#c2ckX').onclick=closeModal;
  }
  C2CK.hour=0;C2CK.minute=0;C2CK.drag=null;
  $('c2ckMsg').textContent='';
  openModal('clock2face',code=>{
    if(code==='Escape'||code==='KeyE')closeModal();
    else if(code==='Enter')tryClockFace2();
  });
  c2Status();c2Draw();
}
function tryClockFace2(){
  if(c2Hour()!==4||c2Minute()!==20){
    $('c2ckMsg').textContent='The clock shudders, but nothing opens.';
    sfx.bad();return;
  }
  closeModal();T.clock2=true;T.hall=true;heal();sfx.solve();shake=.4;
  say('The hands snap into place. In the entrance hall, something opens with a long, tired sigh.',6);
}
/* ===== Stage 2 paranoia: doors that drift when you look away, and footsteps that are not yours ===== */
function corrParanoia(dt){
  if(!T.candle)return;
  const away=player.dir!=='up';
  T.away=away?(T.away||0)+dt:0;
  if(away&&T.away>1.3){
    T.pt=(T.pt==null?2:T.pt)-dt;
    if(T.pt<=0){
      T.pt=2.2+Math.random()*2.2;
      const n=cXs().length,i=Math.floor(Math.random()*n),off=T.off=T.off||[0,0,0,0];
      let d=(Math.random()<.5?-1:1)*(4+Math.random()*7);
      if(Math.abs(off[i]+d)>18)d=-d;
      off[i]=Math.max(-18,Math.min(18,off[i]+d));
      tone(90+Math.random()*30,.3,'sawtooth',.03,-25);
      if(!T.para){T.para=1;say('Behind you, wood creaks, as if a door has shifted.',3.5)}
    }
  }
}
function archiveParanoia(dt){
  if(player.moving){
    T.still=0;T.foot=0;T.echo=(T.echo==null?.4:T.echo)-dt;
    if(T.echo<=0){T.echo=.34;if(Math.random()<.45)setTimeout(()=>{if(roomId==='archive'&&mode==='play')tone(46+Math.random()*12,.07,'square',.03)},560)}
  }else{
    T.still=(T.still||0)+dt;
    if(T.still>3.5&&!T.foot&&time-(T.footAt||-99)>25){
      T.foot=1;T.footAt=time;
      [0,600,1200].forEach((ms,i)=>setTimeout(()=>{if(roomId==='archive')tone(44+i*2,.08,'square',.025+i*.012)},ms));
      if(!T.footMsg){T.footMsg=1;setTimeout(()=>{if(roomId==='archive')say('Footsteps. Not yours. You have not moved.',4)},1500)}
    }
  }
}
/* ===== Experiment 04: a form on the facility's archive screen (selects, not counters) ===== */
const LF={ok:null,done:false};
function lfGo(){
  const rig=$('lfRig').value,tm=$('lfTime').value,bed=$('lfBed').value,f=$('lfF');
  if(LF.done)return;
  if(!rig||!tm||!bed){f.textContent='Fill every field before restoring the record.';f.style.color='#6b4a12';sfx.bad();return}
  if(rig==='08'&&tm==='07:00'&&bed==='BED 6'){
    LF.done=true;f.textContent='Archive integrity: restored';f.style.color='#27502c';sfx.solve();
    finishModal(LF.ok,900);
  }else{f.textContent='Entry rejected: it does not fit the pattern of the other records.';f.style.color='#8e2413';sfx.bad();shake=.2}
}
function openLogForm(ok){
  let el=$('logform');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='logform';
    const opt=a=>'<option value="">Select</option>'+a.map(v=>'<option value="'+v+'">'+v+'</option>').join('');
    const rigs=[...Array(12)].map((_,i)=>String(i+1).padStart(2,'0')),times=[...Array(12)].map((_,i)=>String(i+1).padStart(2,'0')+':00'),beds=[...Array(10)].map((_,i)=>'BED '+(i+1));
    el.innerHTML='<div class="card lf"><div class="lf-top"><span>Vane Research Facility</span><span class="lf-tools"><button class="lf-x" id="lfX" type="button" aria-label="Step back" title="Step back">\u00d7</button></span></div><div class="lf-body"><h2>Experiment 04</h2><p class="lf-sub">Reconstruct the missing patient record.</p><div class="lf-panel"><div class="lf-row"><label for="lfRig">Rig assignment</label><select id="lfRig" class="lf-sel">'+opt(rigs)+'</select></div><div class="lf-row"><label for="lfTime">Session time</label><select id="lfTime" class="lf-sel">'+opt(times)+'</select></div><div class="lf-row"><label for="lfBed">Patient bed</label><select id="lfBed" class="lf-sel">'+opt(beds)+'</select></div></div><details class="lf-ex"><summary>Archive extract</summary><pre>EXP 1   RIG 02   01:00   BED 9\nEXP 2   RIG 04   03:00   BED 8\nEXP 3   RIG 06   05:00   BED 7\nEXP 4   [ PAGE TORN OUT ]\nEXP 5   RIG 10   09:00   BED 5\nEXP 6   RIG 12   11:00   BED 4</pre></details><button class="lf-btn" id="lfGo" type="button">Restore record</button><div class="lf-foot" id="lfF">Archive integrity: compromised</div></div></div>';
    $('view').appendChild(el);
    el.querySelector('#lfGo').onclick=lfGo;el.querySelector('#lfX').onclick=closeModal;
  }
  LF.ok=ok;LF.done=false;['lfRig','lfTime','lfBed'].forEach(i=>{$(i).value=''});
  $('lfF').textContent='Archive integrity: compromised';$('lfF').style.color='';
  openModal('logform',c=>{if(c==='Escape')closeModal();else if(c==='Enter')lfGo()});
}
/* ===== Stage 3: carry the bottles to the table and pour them into the beaker (no counters) ===== */
const BPOS0=[[70,24],[500,296],[200,24]],BLBL=['Acid. Handle with care.','Base. Clear as water.','Reagent. Yellow as old teeth.'];
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* Keep the free hand opposite the lantern as she turns. */
const GRIP={up:[-10,-30],down:[9,-30],left:[6,-29],right:[-6,-29]};
function drawHeld(c=ctx,k){
  const [x,y]=GRIP[player.dir],swing=player.moving?Math.sin(player.step):0;
  c.save();c.translate(player.x+x,player.y+y-Math.abs(swing));c.rotate(swing*.08);
  const lab=PIMG.lab;
  if(k!=null&&lab&&!lab.left&&!lab.bad){
    c.scale(.72,.72);paintBottle(c,k,T.held,-8,-7);
  }else flask(c,T.held,-5.2,-2,.65);
  c.restore();
}
function dropBottle(){
  if(T.held==null)return;
  const i=T.held;(T.bp=T.bp||BPOS0.map(a=>a.slice()))[i]=[clamp(player.x-8,40,570),clamp(player.y-18,70,320)];
  T.held=null;sfx.light();say('You put bottle '+'ABC'[i]+' down.',2);updateHUD();
}
function pickBottle(i){
  if(T.held!=null){say('Your hands are full. Step away from everything and press E to put your bottle down first.',4);return}
  T.held=i;(T.pk=T.pk||[])[i]=1;sfx.pick();updateHUD();
  say('You pick up bottle '+'ABC'[i]+' ('+BOT[i].n+'). A label in faded ink: "'+BLBL[i]+'" Press E away from objects to put it down.',6);
}
function pourBottle(){
  if(T.ink){say('The beaker glows faintly blue. It has done its work.',3);return}
  if(T.held==null){say('A reagent table with a glass beaker. Pick up a bottle, then pour it in. Pour a second one in the order the log suggests. A sink at the end of the table empties the beaker.',5);return}
  const i=T.held,m=T.mix=T.mix||[];
  if(m.includes(i)){say('You have already poured bottle '+'ABC'[i]+' into this beaker.',3);return}
  m.push(i);sfx.light();say('You pour bottle '+'ABC'[i]+' into the beaker.',3);
  const has=k=>m.includes(k);
  if(has(0)&&has(1)){T.mix=[];sfx.bad();shake=.3;say('Acid meets base. The mixture hisses, the paper in the beaker eats itself, and the writing goes with it. You empty the beaker and start again.',7);return}
  if(m.length===2&&has(0)&&has(2)){T.ink=true;heal();sfx.solve();say('The mixture glows faintly blue. Across the room, writing rises on the board... but your eyes only catch it under the red emergency light (R).',8);return}
  if(m.length===2&&has(1)&&has(2))say('Foam rises, then settles. Nothing else happens.',5);
}
ROOMS.lab.objs=ROOMS.lab.objs.filter(o=>!(typeof o.label==='string'&&/^(Take the (red|glass|yellow) bottle|Mix the reagents)$/.test(o.label)));
ROOMS.lab.objs.unshift(
  ...[0,1,2].map(i=>({get x(){return (T.bp=T.bp||BPOS0.map(a=>a.slice()))[i][0]},get y(){return (T.bp=T.bp||BPOS0.map(a=>a.slice()))[i][1]},w:16,h:30,
    get vis(){return i===2?'red':undefined},when:()=>T.held!==i,label:()=>'Pick up bottle '+'ABC'[i],
    
    act:()=>pickBottle(i)})),
  {x:410,y:176,w:36,h:40,solid:true,label:'Empty the beaker',act:()=>{if(T.ink){say('The beaker is not to be emptied. The mixture is working.',3);return}if(!(T.mix||[]).length){say('The beaker is already empty.',2);return}T.mix=[];sfx.light();say('You tip the beaker into the sink. It is empty again.',3)}},
  {x:290,y:170,w:110,h:50,solid:true,label:'Pour into the beaker',act:pourBottle}
);
/* ===== A lock you type on the keyboard (used for the hidden lock in Stage 2) ===== */
const TC={code:'',ok:null,s:'',done:false};
function tcShow(msg,col){
  const sl=$('tcSlots').children;
  for(let i=0;i<TC.code.length;i++){const ch=TC.s[i];sl[i].textContent=ch||'';sl[i].classList.toggle('sel',i===TC.s.length&&!TC.done)}
  $('tcM').textContent=msg||'';$('tcM').style.color=col||'';
}
function tcKey(n){
  if(TC.done||TC.s.length>=TC.code.length)return;
  TC.s+=n;sfx.light();tone(300+TC.s.length*40,.06,'square',.05);tcShow();
  if(TC.s.length===TC.code.length)$('tcM').textContent='Press Enter to try it.';
}
function tcSubmit(){
  if(TC.done)return;
  if(TC.s.length<TC.code.length){tcShow('Type all '+TC.code.length+' numbers first.','');return}
  if(TC.s===TC.code){TC.done=true;tcShow('The stone grinds open.','var(--good)');sfx.solve();finishModal(TC.ok,800)}
  else{sfx.bad();shake=.15;TC.s='';tcShow('Nothing moves. The wall stays cold. Try again.','var(--bad)')}
}
function openTypeCode(title,code,ok,intro){
  let el=$('typecode');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='typecode';
    el.innerHTML='<div class="card"><h2></h2><p class="sub" id="tcI"></p><div id="tcSlots" class="thing"></div><div id="tcM" class="out" role="status"></div><div id="tcPad" role="group" aria-label="Number keys"></div><div class="row"><button class="btn primary" id="tcGo" type="button">Try it</button><button class="btn" id="tcBk" type="button">Delete</button><button class="btn" id="tcX" type="button">Step back</button></div><p class="small">Type the numbers on your keyboard or press them here. Backspace deletes. Enter tries.</p></div>';
    $('view').appendChild(el);
    /* phones have no keyboard here, so the numbers can be pressed too */
    for(const n of '1234567890'){const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=n;b.onclick=()=>tcKey(n);el.querySelector('#tcPad').appendChild(b)}
    el.querySelector('#tcGo').onclick=tcSubmit;el.querySelector('#tcX').onclick=closeModal;
    el.querySelector('#tcBk').onclick=()=>{if(!TC.done){TC.s=TC.s.slice(0,-1);tcShow()}};
  }
  el.querySelector('h2').textContent=title;$('tcI').textContent=intro;
  const sl=$('tcSlots');sl.innerHTML='';
  for(let i=0;i<code.length;i++){const d=document.createElement('div');d.className='drum';sl.appendChild(d)}
  Object.assign(TC,{code,ok,s:'',done:false});tcShow();
  openModal('typecode',c=>{
    if(c==='Escape')closeModal();
    else if(c==='Enter')tcSubmit();
    else if(c==='Backspace'){if(!TC.done){TC.s=TC.s.slice(0,-1);tcShow()}}
    else if(/^(Digit|Numpad)\d$/.test(c))tcKey(c.slice(-1));
  });
}
/* ===== The false journal: drag each entry into the TRUE or FALSE box ===== */
const FJS=['Entry 1: "The dining room clock had to show seven."','Entry 2: "Wren was Aldric\u2019s eldest child, born in 1802."','Entry 3: "The escaped patient was Ames, photograph four."','Entry 4: "The lullaby ended on the fifth step, SOL."'],FJT=[true,false,true,false];
const SJ={ok:null,sel:null,done:false,drag:null};
function sjMove(el,box){
  box.querySelector('.sjlist').appendChild(el);el.style.position='';el.style.left='';el.style.top='';el.style.width='';el.style.zIndex='';
  el.classList.remove('sel');SJ.sel=null;sfx.light();
}
function sjAllPlaced(){return $('sjTray').children.length===0}
function sjGo(){
  if(SJ.done)return;
  const m=$('sjM');
  if(!sjAllPlaced()){m.textContent='Sort every entry into a box first.';m.style.color='';return}
  const ok=[...$('sjT').querySelectorAll('.sjslip')].every(e=>FJT[+e.dataset.i])&&[...$('sjF').querySelectorAll('.sjslip')].every(e=>!FJT[+e.dataset.i]);
  if(ok){SJ.done=true;m.textContent='The glass clears. The lies fall away.';m.style.color='var(--good)';sfx.solve();finishModal(SJ.ok,900)}
  else{sfx.bad();shake=.2;m.textContent='The pages shudder and slide apart. The house does not like that answer.';m.style.color='var(--bad)';[...document.querySelectorAll('#sortj .sjslip')].forEach(e=>$('sjTray').appendChild(e))}
}
function openSortJournal(ok){
  let el=$('sortj');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='sortj';
    el.innerHTML='<div class="card"><h2>The false journal</h2><p class="small">Drag each entry into the box where it belongs: TRUE or FALSE. (Or click an entry, then click a box.) The house wrote some of these lies.</p><div id="sjTray"></div><div class="sjrow"><div class="sjbox" id="sjT"><div class="sjlab">TRUE</div><div class="sjlist"></div></div><div class="sjbox" id="sjF"><div class="sjlab">FALSE</div><div class="sjlist"></div></div></div><div id="sjM" class="out" role="status"></div><div class="row"><button class="btn primary" id="sjGo" type="button">Seal the journal</button><button class="btn" id="sjX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    el.querySelector('#sjGo').onclick=sjGo;el.querySelector('#sjX').onclick=closeModal;
    [...el.querySelectorAll('.sjbox')].forEach(b=>b.addEventListener('click',()=>{const s=SJ.sel;if(s&&!SJ.done)sjMove(s,b)}));
  }
  SJ.ok=ok;SJ.sel=null;SJ.done=false;
  const tray=$('sjTray');tray.innerHTML='';el.querySelectorAll('.sjlist').forEach(l=>l.innerHTML='');
  $('sjM').textContent='';$('sjM').style.color='';
  FJS.forEach((t,i)=>{
    const sl=document.createElement('div');sl.className='sjslip';sl.dataset.i=i;sl.textContent=t;sl.style.transform='rotate('+((i%2?1:-1)*(.3+i*.15))+'deg)';
    let st=null;
    sl.addEventListener('pointerdown',e=>{if(SJ.done)return;const r=sl.getBoundingClientRect();st={x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,w:r.width,h:r.height,moved:false};sl.setPointerCapture(e.pointerId)});
    sl.addEventListener('pointermove',e=>{
      if(!st)return;
      if(!st.moved&&Math.hypot(e.clientX-st.x,e.clientY-st.y)<5)return;
      if(!st.moved){st.moved=true;st.ph=document.createElement('div');st.ph.style.height=st.h+'px';sl.parentNode.insertBefore(st.ph,sl);sl.style.position='fixed';sl.style.width=st.w+'px';sl.style.zIndex=60;sl.style.transform='rotate(0deg)';sl.style.cursor='grabbing';sl.style.left='0px';sl.style.top='0px';const r0=sl.getBoundingClientRect();st.ox=r0.left;st.oy=r0.top}
      sl.style.left=(e.clientX-st.dx-st.ox)+'px';sl.style.top=(e.clientY-st.dy-st.oy)+'px';
    });
    const end=e=>{
      if(!st)return;const was=st;st=null;sl.style.cursor='';
      if(!was.moved){const s=SJ.sel;if(s&&s!==sl)s.classList.remove('sel');sl.classList.toggle('sel');SJ.sel=sl.classList.contains('sel')?sl:null;return}
      const hit=document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.classList&&x.classList.contains('sjbox'));
      if(was.ph)was.ph.remove();
      sl.style.position='';sl.style.left='';sl.style.top='';sl.style.width='';sl.style.zIndex='';sl.style.transform='';
      if(hit)sjMove(sl,hit);else{$('sjTray').appendChild(sl);sfx.light()}
    };
    sl.addEventListener('pointerup',end);sl.addEventListener('pointercancel',end);
    tray.appendChild(sl);
  });
  openModal('sortj',c=>{if(c==='Escape')closeModal();else if(c==='Enter')sjGo()});
}
/* ===== Hidden lore fragments (collect all 5 to unlock the secret ending) ===== */
const hasFrag=i=>notes.some(n=>n.title==='Fragment '+(i+1));
const fragCount=()=>notes.filter(n=>n.title.startsWith('Fragment')).length;
const FRAG=[['foyer',180,290,'Pry up the loose board','Under the loose board, a page in your own handwriting:\n\n"If you are reading this again, the front door is not the exit. Do not trust the lock. Look for Mara."'],
 ['archive',500,290,'Check the loose tile','A scrap tucked under a cracked tile:\n\n"Your friend\u2019s name is Mara. She left you a message in every room, in a code only you would understand."'],
 ['records',500,300,'Pick up the dropped tape label','A tape label, smudged:\n\n"The face on the monitor is not a stranger. It is the face you wear after each wipe."'],
 ['attic',200,300,'Pick up the crayon scrap','A crayon scrap in a child\u2019s hand:\n\n"The girl keeps coming back. She never remembers me, but the dog always does. She has her friend\u2019s eyes."'],
 ['study',400,300,'Pick up the mirror shard','A shard of glass etched with tiny letters:\n\n"The copy is not your enemy. It is what is left of every attempt. It has been trying to warn you."']
];
FRAG.forEach(([r,x,y,l,t],i)=>ROOMS[r].objs.push({x,y,w:30,h:16,label:l,
  
  act:()=>{if(hasFrag(i)){say('Nothing more here.');return}sfx.pick();addNote('Fragment '+(i+1),t);showNote('Fragment '+(i+1)+' of 8',t);if(fragCount()===5)afterPlay(()=>say('Five fragments. Something deep in you begins to remember.',6),500)}}));
function portOk(){T.port=true;heal();sfx.solve();shake=.3;addNote('Nursery rhyme',RHYME2);showNote('Nursery rhyme','The frames click into place. Behind the middle one a panel slides open. Inside, in a child\u2019s handwriting:\n\n'+RHYME2)}
function doorOk(){T.door=true;heal();sfx.solve();shake=.5;say('The wall splits open. Beyond it, a staircase winds down into the dark.',5);afterPlay(stageEnd,3200)}
function beginStage(n){near=null;const result=n===2?beginStage2():n===3?beginStage3():n===4?beginStage4():n===5?beginStage5():beginStage6();chapterPlate();saveGame();return result}
function beginStage2(){
  chapter=2;T={route:0,cor:1,good:Math.floor(Math.random()*3)};hearts=3;updateHUD();roomId='corr';player.x=320;player.y=310;player.dir='up';
  ghost.on=false;ghost.timer=Infinity;fade=1;roomT=3;sfx.door();
  say('The iron key turns, but the door opens onto a corridor you have never seen. The air smells of old dust. A single candle burns in a holder on the left wall.',7);
}
function stageEnd(){if(chapter>=2&&chapter<=5){beginStage(chapter+1);return}
  mode='win';sfx.solve();const c=$('win').querySelector('.card'),p=c.querySelectorAll('p');
  c.querySelector('h2').textContent='Stage 5 complete';
  p[0].textContent='The thing in the glass has been copying your memories. Your friend may have met an earlier version of you.';
  p[1].textContent='Stage 6, The Heart of the Manor, is coming next.';
  $('winStats').textContent='';$('win').classList.add('on');
}
function hint2(){
  let t;
  if(T.route<3)t=corrHint();
  else if(!T.reg)t='The desk in the gallery holds the family register.';
  else if(!T.port)t='Work out each birth year from the register, then swap the frames on the wall until they hang eldest first, from left to right.';
  else t='Read the rhyme (J), then listen to the doll in the whispering room. The hidden lock is in the gallery wall, on the right. Enter the numbers the doll said twice, in the order they first appeared.';
  say('Hint: '+t,6);
}

/* ================= ART: DRESSING THE ROOMS =================
   Runs after every stage, puzzle and maze section. It gives existing objects their final drawing
   and nothing else: positions, sizes, labels, conditions and actions are never touched here. */
/* find by label text (or predicate), optionally limited to some rooms; complain loudly in tests */
const ART_MISS=[];
function dress(rooms,who,draw){
  const f=typeof who==='function'?who:o=>(typeof o.label==='string'?o.label:'')===who||who instanceof RegExp&&typeof o.label==='string'&&who.test(o.label);
  let n=0;for(const id of[].concat(rooms)){let k=0;ROOMS[id].objs.forEach(o=>{if(f(o)){const i=k++;o.draw=(c,m)=>draw(c,m,i);n++}})}
  if(!n)ART_MISS.push(rooms+' / '+who);
}
const at=(x,y)=>o=>o.x===x&&o.y===y;
const txt=(c,s,x,y,size,col,f=F_OLD,al='center')=>{c.font=size+'px '+f;c.textAlign=al;c.fillStyle=col;c.fillText(s,x,y)};
const pinned=(c,key,o,fn,rot=0)=>stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{d.save();d.translate(w/2,h/2);d.rotate(rot);d.translate(-w/2,-h/2);rect(d,1.5,2.5,w,h,'rgba(0,0,0,.45)');rect(d,0,0,w,h,'#d8c9a2');const g=d.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,w*.62);g.addColorStop(0,'rgba(120,80,30,0)');g.addColorStop(1,'rgba(88,52,20,.5)');d.fillStyle=g;d.fillRect(0,0,w,h);fn(d,w,h);d.restore();for(const x of[4,w-4])brass(d,x,3.4,1.6)},{pad:6,tex:'paper',lit:.15});
const doorLike=(x0,w,st,open)=>(c)=>{c.save();c.translate(x0,0);stamp(c,'dr'+st+w+open,0,0,w,64,d=>doorElev(d,w,st,open),{pad:2,flat:1,tex:null,lit:0});c.restore()};

/* which door style hangs in which frame */
const DSTYLE={foyer:{B:'front',T:'walnut'},cellar:'arch',lab:'steel',records:'steel',observe:'steel',tanks:'steel',contain:'steel',nursery:{R:'pink',L:'black',B:'pink'},playroom:'pink',seance:'black',hallR:'oak',hallM:'mirror',study:'mirror',core:'steel',machine:'steel',heart2:'steel',ctrl2:'steel',cells:'cell',radio:'cell',thresh:'cell',mstairs:'vault',foyer2:{B:'front',T:'walnut'}};
/* every painted door comes from a real one, so scenery can never promise an exit that is not there */
function roomDoors(id){
  const out=DOORS[id]=[],st=s=>{const d=DSTYLE[id];return typeof d==='string'?d:d&&d[s]||(/^m\d/.test(id)?'arch':'oak')};
  if(id==='corr')return;
  ROOMS[id].objs.forEach(o=>{if(!o.door)return;
    if(o.when&&!/^m\d/.test(id)||id==='m8'&&o.to==='mstairs')return;
    if(id==='foyer2'&&o.y===64)return;
    if((id==='nursery'&&(o.x===32||o.y===336))||(id==='lab'&&o.y===336)||(id==='ctrl2'&&o.x===586))return;
    const s=o.x===32?'L':o.x===586?'R':o.y===64?'T':'B';
    out.push({side:s,pos:s==='L'||s==='R'?162:284,w:s==='L'||s==='R'?76:72,st:st(s),o})});
  if(id==='foyer2')out.push({side:'T',pos:284,w:72,st:'walnut'},{side:'B',pos:284,w:72,st:'front'});
}
/* a door that only exists sometimes is drawn live, folded onto its wall */
const liveDoor=(side,pos,w,st)=>c=>{const k='ld'+side+st;const s=sprite(k,W,H,d=>onWall(d,side,pos,x=>doorElev(x,w,st)),{pad:0,flat:1,tex:null,lit:0});c.drawImage(s.cv,0,0,W,H)};

ROOMS.foyer2.paint=c=>{PAINT.foyer(c);stain(c,0,0,W,H,'#06161a',.55,39,1.2);for(let i=0;i<5;i++)cable(c,[[500+i*9,64],[470+i*22,110+i*9],[540-i*6,150+i*14],[608,130+i*16]],'#14191b',2.4)};
ROOMS.library2.paint=c=>{PAINT.library(c);stain(c,0,0,W,H,'#06161a',.5,41,1.2);litter(c,9,77)};
ROOMS.dining2.paint=c=>{PAINT.dining(c);stain(c,0,0,W,H,'#06161a',.5,43,1.2);splat(c,200,300,18,'#2a0c10',19,.5)};

/* ----- stage 1 and its changed copies ----- */
const SHELFBOOK=['#191a1e','#33528a','#2f6b45','#9c2f2c'];
['Press the black book','Press the blue book','Press the green book','Press the red book'].forEach((l,i)=>dress('library',l,(c,o)=>{
  const p=(S.bk||[]).includes(i)||S.books,k=SHELFBOOK[i];
  stamp(c,'press'+i+!!p,o.x,o.y,26,46,d=>{d.save();d.translate(0,p?6:0);rect(d,2,42,24,3,'rgba(0,0,0,.7)');hgrad(d,0,0,25,43,[[0,shade(k,-.5)],[.3,shade(k,.24)],[.7,k],[1,shade(k,-.6)]]);for(const y of[5,10,32,37])rect(d,0,y,25,1.5,'#cfa856');rr(d,5,14,15,13,1,shade(k,-.4));damask(d,12.5,21,.62,'#e0c07a');d.restore()},{pad:4,tex:'cloth'});
}));
dress('cellar',/^Light the/,(c,o,i)=>drawStand(c,o,i));

/* ----- stage 2 ----- */
ROOMS.corr.objs.filter(o=>o.door).forEach((o,i)=>{o.draw=(c,m)=>{
  stamp(c,'cdoor',m.x,0,56,64,d=>doorElev(d,56,'walnut'),{pad:4,tex:null,lit:0});
  if(T.cor===3){plate(c,m.x+20,14,16,13,'ABC'[i],10)}
  if(T.cor===4&&i===T.good){const g=.14+.6*Math.min(1,(T.t4||0)/50);c.save();c.globalCompositeOperation='lighter';rect(c,m.x+7,61.6,42,1.6,'rgba(255,214,140,'+g+')');vgrad(c,m.x+5,63,46,26,[[0,'rgba(255,196,110,'+g*.8+')'],[1,'rgba(255,196,110,0)']]);c.restore()}
}});
dress('corr','Take candle',(c,o)=>{stamp(c,'wallcandle',o.x,o.y,16,36,d=>{rr(d,0,16,10,18,2,'#8a6a34');line(d,[[4,26],[9,24]],'#b98f42',2.4);oval(d,9,23,6.6,2.4,'#a98440');candle(d,9,9,13)},{pad:6});flame(c,o.x+9,o.y+8,1.2)});
const wallNote=seed=>(c,o)=>stamp(c,'wn'+seed,o.x,o.y,14,26,d=>{d.save();d.transform(1,.12,0,1,0,0);sheet(d,0,0,14,24,{lines:7,seed,col:seed===2?'#c9b98f':'#dccda6'});d.restore();brass(d,7,2.4,1.3)},{pad:4,tex:'paper',lit:.1});
dress('corr','Read the note',wallNote(1));dress('corr','Read the torn note',wallNote(2));
dress('corr','Look at the damaged portrait',(c,o,k)=>{
  stamp(c,'sib'+k,o.x,o.y,44,30,(d,w,h)=>{gilt(d,w,h,3.4,'#7a5a2a');rect(d,4,4,w-8,h-13,'#1e1811');oval(d,22,20,12,7,'#26211c');oval(d,22,12,5.6,7,'#b7a78c');oval(d,22,6,6,3.4,'#3a2d20');d.save();d.beginPath();d.rect(4,4,w-8,h-13);d.clip();for(const[a,b,e,f]of[[14,4,30,20],[30,4,14,20],[17,3,27,21],[12,11,32,14],[27,4,19,21]])line(d,[[a,b],[e,f]],'#d9cbb0',1);line(d,[[15,7],[29,19]],'#5a1a16',1.2);d.restore();plate(d,10,h-9,24,8,SIB[k][1],7.4)},{pad:4,lit:.15});
});
dress('corr',at(260,6),c=>{const a=T.wa||0,ch=T.chg||0;if(a<=.01)return;c.save();c.shadowColor='rgba(255,190,90,.8)';c.shadowBlur=6;txt(c,'Where the third brother stood,',320,28,11.5,'rgba(240,222,176,'+a*(1-ch)+')');txt(c,'the passage remains.',320,42,11.5,'rgba(240,222,176,'+a*(1-ch)+')');txt(c,'He knows you saw it.',320,37,14,'rgba(206,66,52,'+a*ch+')');c.restore()});
dress('corr','Read the scratched message',(c,o)=>stamp(c,'scratch',o.x,o.y,18,12,d=>{const r=rng(4);for(let j=0;j<3;j++)for(let i=0;i<9;i++)line(d,[[-6+i*3.4,j*4],[-6+i*3.4+r()*3-1,j*4+3]],'#c2a988',.8)},{pad:10,tex:null,flat:1}));
dress('archive',o=>typeof o.label==='function',(c,o,k)=>{const f=FAM[pp()[k]].s,up=T.sel===k;if(up){c.save();c.shadowColor='rgba(255,210,130,.95)';c.shadowBlur=14;rect(c,o.x,o.y-2,o.w,o.h,'#e5c279');c.restore()}drawPortrait(c,up?{x:o.x,y:o.y-2,w:o.w,h:o.h}:o,f);plate(c,o.x+22,o.y+60,12,8,k+1,7)});
dress('archive','Read the register',(c,o)=>writingDesk(c,o,'regdesk',OAK,(d)=>{openBook(d,30,-1,40,23,'#2c3a30');line(d,[[76,12],[88,-2]],'#d9d0b8',1);circ(d,82,14,2.6,'#15171c')}));
dress('archive',at(540,4),(c,o)=>{if(T.face)drawPortrait(c,o,5);else stamp(c,'ghostframe',o.x,o.y,o.w,o.h,(d,w,h)=>{rect(d,2,4,w-4,h-14,'rgba(255,225,200,.07)');for(const x of[14,w-14])circ(d,x,6,1.3,'#8a6a34')},{pad:2,flat:1,tex:null})});
dress('archive','Use the hidden lock',c=>{if(T.door)liveDoor('R',162,76,'arch')(c);else{c.save();c.transform(0,1,-.5,0,W,170);rect(c,6,10,50,54,'rgba(0,0,0,.16)');c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1;c.strokeRect(6,10,50,54);for(let i=0;i<3;i++){rr(c,20+i*8,34,6.4,9,1,'#a98440');rect(c,21+i*8,36,4.4,5,'#1c130a')}c.restore()}});
dress('whisper','Listen',(c,o)=>{stamp(c,'doll',o.x,o.y,44,44,d=>{oval(d,22,43,18,4,'rgba(0,0,0,.5)');block(d,8,16,28,5,WAL,'wood',.7);for(const x of[8,32])rect(d,x,-8,4,52,WAL);rr(d,8,-10,28,7,3,WAL);for(let i=0;i<3;i++)rect(d,15+i*6,-4,2,20,shade(WAL,.1));rect(d,8,32,28,4,shade(WAL,-.2));
    poly(d,[[13,16],[31,16],[35,36],[9,36]],'#b9aea0');grain(d,'cloth',9,16,26,20,.9);for(let x=12;x<34;x+=4)line(d,[[22+(x-22)*.5,17],[x,36]],'rgba(0,0,0,.2)',.8);for(const x of[17,27]){line(d,[[x,34],[x+(x-22)*.2,41]],'#d8cbb8',2.6);oval(d,x+(x-22)*.25,42,2.6,1.6,'#17110f')}for(const s of[-1,1])line(d,[[22+s*7,18],[22+s*10,27]],'#d8cbb8',2.4);
    oval(d,22,6,10.6,12,'#3a2416');oval(d,22,7,8,9.4,'#e3d6c4');poly(d,[[14,2],[22,-3],[30,2],[26,1],[22,3],[18,1]],'#3a2416');line(d,[[26,0],[24,5],[27,9],[25,13]],'#1a1210',.8);oval(d,18.6,6.4,2.1,2.4,'#0a0808');oval(d,25.6,6.4,2.1,2.4,'#0a0808');oval(d,22,12.6,1.8,.8,'#8a2f30');oval(d,17.2,10.4,1.8,1.1,'rgba(190,80,80,.35)');oval(d,27,10.4,1.8,1.1,'rgba(190,80,80,.35)')},{pad:16});
  const a=clamp((player.x-o.x-22)/90,-1,1)*.7;for(const x of[18.6,25.6])circ(c,o.x+x+a,o.y+6.2,.7,'#f3ead8')});
dress('whisper',at(80,90),(c,o)=>crib(c,o,'crib2','#6d5544','#6d5f78'));

/* ----- stage 3 ----- */
const GLASS=['#b3262b','#a8c8d8','#d8b83a'];
function flask(d,i,x=0,y=0,s=1){d.save();d.translate(x,y);d.scale(s,s);const k=GLASS[i];oval(d,8,30,9,2.6,'rgba(0,0,0,.45)');d.fillStyle=rgba(k,.28);d.beginPath();d.moveTo(5,1);d.lineTo(5,9);d.bezierCurveTo(0,12,-.6,15,-.6,18);d.lineTo(-.6,28);d.quadraticCurveTo(8,32,16.6,28);d.lineTo(16.6,18);d.bezierCurveTo(16.6,15,16,12,11,9);d.lineTo(11,1);d.closePath();d.fill();
  d.save();d.clip();vgrad(d,-1,11,18,20,[[0,shade(k,.25)],[.4,k],[1,shade(k,-.45)]]);sheen(d,-.6,0,17.2,31);d.restore();d.strokeStyle='rgba(235,245,245,.6)';d.lineWidth=.8;d.stroke();rr(d,4,-4,8,6,1.4,'#7a5636');rr(d,1.4,16,13.2,11,.8,'#e8dfc4');txt(d,'ABC'[i],8,25,10.5,'#1c120a',F_TEXT);d.restore()}
ROOMS.lab.objs.filter(o=>typeof o.label==='function').forEach((o,i)=>{o.draw=(c,m)=>{stamp(c,'flask'+i,m.x,m.y,16,30,d=>flask(d,i),{pad:8,tex:null,lit:.1});if(!(T.pk||[])[i])gleam(c,m.x+13,m.y+4,i*.4)}});
dress('lab','Empty the beaker',(c,o)=>stamp(c,'sink',o.x,o.y,36,40,(d,w,h)=>{vpipe(d,18,-12,20,2.2,'#a9b0ae');line(d,[[18,-11],[18,-15],[10,-15],[10,-8]],'#a9b0ae',3);carcass(d,w,h,18,'#aab0aa',{k:'metal'});rr(d,5,3,26,15,4,'#39413f');oval(d,18,12,3,1.6,'#0a0c0c');rr(d,5,3,26,4,2,'rgba(0,0,0,.4)')},{pad:18,tex:'grit'}));
function drawBeaker(c,o){
  const m=T.mix||[],x=o.x+7,y=o.y-4;c.save();
  c.strokeStyle='#5d676a';c.lineWidth=2;c.beginPath();c.moveTo(x-6,y+33);c.lineTo(x-6,y-6);c.stroke();line(c,[[x-6,y+8],[x,y+8]],'#8b9596',2);oval(c,x+11,y+32,13,3.4,'rgba(0,0,0,.4)');
  if(m.length||T.ink){const cs=T.ink?[[100,170,255]]:m.map(k=>hexRgb(BOT[k].c)),q=j=>Math.round(cs.reduce((a,v)=>a+v[j],0)/cs.length),h=T.ink?20:8+m.length*8,col=q(0)+','+q(1)+','+q(2);
    c.fillStyle='rgba('+col+',.88)';c.beginPath();c.roundRect(x+1,y+31-h,20,h,[0,0,4,4]);c.fill();oval(c,x+11,y+31-h,10,2.4,'rgba('+col+',1)');oval(c,x+11,y+31-h,10,2.4,'rgba(255,255,255,.2)');
    for(let i=0;i<4;i++){const p=(time*.5+i*.27)%1;circ(c,x+4+i*4.6,y+30-p*h,.8,'rgba(255,255,255,'+(1-p)*.6+')')}
    if(T.ink){c.globalCompositeOperation='lighter';rglow(c,x+11,y+20,34,'110,175,255',.5+.1*Math.sin(time*3))}}
  c.globalCompositeOperation='source-over';sheen(c,x,y,22,32);c.strokeStyle='rgba(214,236,242,.8)';c.lineWidth=1.1;c.beginPath();c.moveTo(x-2,y);c.lineTo(x,y+2);c.lineTo(x,y+28);c.quadraticCurveTo(x,y+32,x+4,y+32);c.lineTo(x+18,y+32);c.quadraticCurveTo(x+22,y+32,x+22,y+28);c.lineTo(x+22,y+2);c.lineTo(x+24,y);c.stroke();for(let i=0;i<4;i++)line(c,[[x+15,y+9+i*5],[x+20,y+9+i*5]],'rgba(255,255,255,.6)',.7);c.restore();
}
dress('lab','Pour into the beaker',(c,o)=>{stamp(c,'bench',o.x,o.y,o.w,o.h,(d,w,h)=>{carcass(d,w,h,20,'#7d8a88',{k:'metal',lift:3});for(let i=0;i<3;i++){panel(d,5+i*34,h-17,31,13);rect(d,15+i*34,h-13,11,1.8,'#c3c9c5')}
    rect(d,64,12,30,3,'#6a5033');for(let i=0;i<4;i++){rr(d,66+i*7,-3,4.4,18,2,rgba(['#7fa39b','#a86a3a','#8aa0b0','#7a8a4a'][i],.75));sheen(d,66+i*7,-3,4.4,18)}rect(d,62,3,34,2.4,'#7d5f3c');sheet(d,6,6,14,15,{rot:-.2,lines:5})},{pad:14,tex:'grit'});drawBeaker(c,{x:o.x+28,y:o.y+2})});
dress('lab','Read the experiment log',(c,o)=>steelDesk(c,o,'logdesk',d=>{openBook(d,30,-1,40,22,'#26343a');rr(d,78,0,9,12,2,'#b9b9ac');line(d,[[81,1],[84,-9]],'#c9a24a',1.2)}));
dress('lab','Read the board',(c,o)=>{stamp(c,'blackboard',o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,0,0,w,h,'#6a4a2c','wood',.8);rect(d,4,4,w-8,h-10,'#1b2a27');grain(d,'plaster',4,4,w-8,h-10,1);stain(d,4,4,w-8,h-10,'#c9d5cf',.2,9,.4);d.strokeStyle='rgba(225,232,225,.22)';d.lineWidth=.8;d.strokeRect(10,9,18,12);for(let i=0;i<3;i++)line(d,[[34,11+i*4],[70+i*7,11+i*4]],'rgba(225,232,225,.16)',.8);rect(d,30,h-6,14,2.4,'#e4e2d8');rect(d,50,h-6,8,2.4,'#c98a7a')},{pad:4});
  if(T.ink&&redMode){c.save();c.shadowColor='#ff7a5a';c.shadowBlur=12;txt(c,'3  1  4  2',o.x+50,o.y+31,22,'#ffb09a');c.restore()}else if(T.ink){txt(c,'· · · ·',o.x+50,o.y+31,18,'rgba(130,180,255,.35)')}});
dress('lab',/^Flip breaker/,(c,o,i)=>{const on=!!(T.power||(T.bs||[]).includes(i+1));stamp(c,'brk'+i+on,o.x,o.y,32,48,(d,w,h)=>{block(d,0,0,w,h,'#57605f','metal',1);panel(d,3,3,w-6,h-6);rr(d,11,8,10,27,3,'#0b0d0d');for(const y of[11,31])rect(d,8,y,16,3,'#b07c3e');const y=on?7:23;rr(d,12.6,y,6.8,14,2,on?'#3f9a5c':'#8f2f28');rect(d,12.6,y+(on?1:11),6.8,2,'rgba(255,255,255,.3)');plate(d,9,h-12,14,8.6,i+1,7.6)},{pad:4,tex:'metal'});lampDot(c,o.x+26,o.y+6,on,1.6);});
dress('lab',at(288,344),liveDoor('B',284,72,'steel'));
function drawPhoto(c,o,k){
  stamp(c,'photo'+k,o.x,o.y,o.w,o.h,(d,w,h)=>{const t=PH[k];rect(d,2,3,w,h,'rgba(0,0,0,.45)');rect(d,0,0,w,h,'#cfc6ae');rect(d,4,4,w-8,h-14,'#23262a');d.save();d.beginPath();d.rect(4,4,w-8,h-14);d.clip();const g=d.createRadialGradient(28,20,4,28,28,34);g.addColorStop(0,'#7d7f7e');g.addColorStop(1,'#1c1e21');d.fillStyle=g;d.fillRect(0,0,w,h);
    d.fillStyle='#3f4346';d.beginPath();d.moveTo(6,48);d.bezierCurveTo(8,38,16,36,22,34);d.lineTo(34,34);d.bezierCurveTo(40,36,48,38,50,48);d.fill();rect(d,23,28,10,9,'#8d8a83');
    const f=d.createRadialGradient(25,18,2,28,22,15);f.addColorStop(0,'#d3cfc4');f.addColorStop(1,'#85827a');d.fillStyle=f;d.beginPath();d.ellipse(28,21,9.4,12,0,0,TAU);d.fill();
    if(t.includes('bandage')){d.fillStyle='#eceae2';d.beginPath();d.ellipse(28,12.4,10.4,6,0,0,TAU);d.fill();for(const a of[9,12.4,15.4])line(d,[[18,a+1.4],[38,a-1]],'rgba(90,90,85,.6)',.7);splat(d,33,13,3,'#4a1c1a',2,.7)}else{d.fillStyle='#33312e';d.beginPath();d.ellipse(28,12.6,10,6,0,Math.PI,0);d.fill();rect(d,18,12,2.6,7,'#33312e');rect(d,35.4,12,2.6,7,'#33312e')}
    if(t.includes('beard')){d.fillStyle='#2b2926';d.beginPath();d.moveTo(18.6,22);d.bezierCurveTo(18,36,24,39,28,39);d.bezierCurveTo(32,39,38,36,37.4,22);d.bezierCurveTo(34,27,31,26,28,26);d.bezierCurveTo(25,26,22,27,18.6,22);d.fill();rect(d,25.6,29,4.8,.9,'#77716a')}else{line(d,[[25,29],[31,29]],'#57524c',1)}
    for(const x of[24.4,31.6]){oval(d,x,20.4,2.1,1.5,'#e9e6dc');circ(d,x,20.4,1.1,'#121212')}line(d,[[28,21],[28.8,25]],'#6d6961',.8);
    if(t.includes('glasses')){for(const x of[24,32]){ring(d,x,20.4,3.8,3.6,'#0d0d0d',1.5);oval(d,x-1,19.2,1.2,.7,'rgba(255,255,255,.7)')}line(d,[[27.6,20],[28.4,20]],'#0d0d0d',1.3);line(d,[[20.2,19.6],[18.4,19]],'#0d0d0d',1.1);line(d,[[35.8,19.6],[37.6,19]],'#0d0d0d',1.1)}
    if(t.includes('scar')){line(d,[[31,23],[37,33]],'#5e211c',1.7);for(let i=0;i<4;i++)line(d,[[30.6+i*1.5,25.6+i*2.2],[33.6+i*1.5,24.2+i*2.2]],'#5e211c',.8)}
    d.restore();plate(d,w/2-7,h-9,14,8,k+1,7.4,'#b9ad8a')},{pad:5,lit:.15,amt:.35});
}
dress('records',/^Look at photograph/,(c,o,k)=>drawPhoto(c,o,k));
dress('records','Read the patient files',(c,o)=>steelDesk(c,o,'filedesk',d=>{for(const[x,y,r]of[[12,1,-.1],[40,2,.06],[68,0,.12]]){d.save();d.translate(x+10,y+9);d.rotate(r);rect(d,-11,-9,23,18,'rgba(0,0,0,.4)');rect(d,-12,-10,23,18,'#b79a66');rect(d,-12,-12,9,3,'#b79a66');rect(d,-9,-7,17,12,'#dacfb0');for(let i=0;i<4;i++)rect(d,-7,-5+i*2.6,12,.8,'rgba(40,30,20,.6)');d.restore()}}));
dress('observe','Look through the window',(c,o)=>{
  stamp(c,'obsroom',o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,-4,-4,w+8,h+8,'#4c585c','metal',1);rect(d,0,0,w,h,'#0e1b22');vgrad(d,0,0,w,h,[[0,'#1b3038'],[.6,'#14252c'],[1,'#0a1216']]);for(let x=0;x<w;x+=15)rect(d,x,0,.8,h,'rgba(150,190,200,.1)');rglow(d,120,-4,90,'170,215,225',.45);rect(d,92,-1,56,4,'#d7e6e4');
    rect(d,30,30,180,8,'#8b9696');rect(d,30,38,180,3,'#3f494b');rect(d,34,27,172,5,'#cfd0c4');for(const x of[38,198])rect(d,x,41,4,9,'#5d676a');rect(d,24,18,6,24,'#5d676a');for(const x of[70,120,165])rect(d,x,25,6,14,'#6a4427')},{pad:8});
  if(!T.flick)stamp(c,'obsbody',o.x,o.y,o.w,o.h,d=>{d.fillStyle='#c9cdc4';d.beginPath();d.moveTo(48,30);d.bezierCurveTo(60,18,90,20,110,17);d.bezierCurveTo(130,14,150,15,160,20);d.lineTo(162,30);d.closePath();d.fill();for(let x=60;x<155;x+=13)line(d,[[x,21],[x-5,30]],'rgba(60,80,84,.4)',1);oval(d,171,23,8,6.4,'#cdbcaa');oval(d,175,20,8,5,'#3a2418');oval(d,170,24,1,.8,'#171010');line(d,[[120,28],[132,37],[130,43]],'#cdbcaa',3)},{pad:4});
  c.save();c.globalCompositeOperation='lighter';for(const[x,w]of[[18,14],[38,5],[180,22]])poly(c,[[o.x+x,o.y],[o.x+x+w,o.y],[o.x+x+w-20,o.y+o.h],[o.x+x-20,o.y+o.h]],'rgba(160,205,215,.06)');c.restore();
  /* and the watcher, faintly, in the glass */
  c.save();c.globalAlpha=.16;c.beginPath();c.rect(o.x,o.y,o.w,o.h);c.clip();drawWalker(c,clamp(player.x,o.x+14,o.x+o.w-14),o.y+62,'down',0,false,'cold',false);c.restore();
});
dress('observe','Open the tape locker',(c,o)=>stamp(c,'tapelocker',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.55,5,'rgba(0,0,0,.5)');block(d,0,-14,w,h+14,'#566468','metal',1);block(d,-2,-16,w+4,8,'#7b8a8c','metal',.8);panel(d,5,-3,w-10,h-4);for(let i=0;i<3;i++){const x=15+i*15;circ(d,x,7,6,'#15181a');circ(d,x,7,4.4,'#5d4a38');circ(d,x,7,1.5,'#c9c4b0')}rr(d,w/2-10,22,20,15,2,'#1a1e20');rect(d,w/2-7,25,14,5,'#d7b56a');for(let i=0;i<4;i++)circ(d,w/2-5.4+i*3.6,33.6,1.1,'#b9bfbc')},{pad:20,tex:'metal'}));
dress('tanks',/^Read the gauge/,(c,o,k)=>{const v=lv()[k],ok=v===5;
  stamp(c,'gauge'+k,o.x,o.y,60,52,(d,w,h)=>{block(d,0,0,w,h,'#6d5837','metal',1);rr(d,3,3,w-6,h-6,3,'#33383a');for(const[a,b]of[[4,4],[w-4,4],[4,h-4],[w-4,h-4]])screw(d,a,b,1.5);rr(d,19,5,22,h-10,6,'#0c1417')},{pad:4,tex:'metal'});
  const h=clamp(v,0,10)*3.9;c.save();c.beginPath();c.roundRect(o.x+20,o.y+6,20,o.h-12,5);c.clip();vgrad(c,o.x+20,o.y+46-h,20,h,ok?[[0,'#8fe6a8'],[1,'#27734a']]:[[0,'#86c5d6'],[1,'#235b73']]);oval(c,o.x+30,o.y+46-h+Math.sin(time*2+k)*.5,10,1.8,ok?'#c3f7d0':'#bfe5ee');sheen(c,o.x+20,o.y+6,20,40);c.restore();
  for(let i=0;i<=10;i+=1)rect(c,o.x+(i%5?43:42),o.y+46-i*3.9,i%5?3:6,.8,'#d8cfae');poly(c,[[o.x+14,o.y+46-19.5],[o.x+9,o.y+23.5],[o.x+9,o.y+29.5]],'#e0b64a');
  plate(c,o.x+8,o.y+56,44,13,'ABCD'[k]+': '+v,11,ok?'#8fb08a':'#b9a26a');});
dress('tanks','Read the sign',(c,o)=>stamp(c,'safe5',o.x,o.y,64,48,(d,w,h)=>{rr(d,0,0,w,h,2,'#d8cba2');d.strokeStyle='#7a1f18';d.lineWidth=2.4;d.strokeRect(3.5,3.5,w-7,h-7);txt(d,'PRESSURE',w/2,15,7.6,'#7a1f18',F_TYPE);txt(d,'SAFE: 5',w/2,33,14,'#1c130b',F_TEXT);for(const[a,b]of[[4,4],[w-4,4],[4,h-4],[w-4,h-4]])screw(d,a,b,1.2);drip(d,12,4,26,'#6a3414',2)},{pad:4}));
const VTURN=[];
dress('tanks',/^Turn valve/,(c,o,i)=>{stamp(c,'valveb'+i,o.x,o.y,34,34,d=>{oval(d,17,36,13,4,'rgba(0,0,0,.45)');vpipe(d,17,12,25,4,'#75613f');rect(d,9,31,16,5,'#3b4043');plate(d,9,38,16,11,i+1,9)},{pad:20,tex:'metal'});
  const to=lv()[i]*.7;VTURN[i]=VTURN[i]==null?to:VTURN[i]+(to-VTURN[i])*.12;const a=VTURN[i];c.save();c.translate(o.x+17,o.y+12);c.rotate(a);ring(c,0,0,13,13,'#4c1812',4.6);ring(c,0,0,13,13,'#b2402f',3);for(let k=0;k<4;k++)line(c,[[0,0],[Math.cos(k*TAU/4+.5)*12,Math.sin(k*TAU/4+.5)*12]],'#a33a2c',2.4);brass(c,0,0,3.6);c.restore()});
dress('tanks','Pull the vent lever',(c,o)=>stamp(c,'vent'+!!T.valves,o.x,o.y,40,30,(d,w,h)=>{oval(d,20,30,20,4,'rgba(0,0,0,.5)');block(d,0,12,w,18,'#4c5457','metal',1);rr(d,12,15,16,4,2,'#050606');const a=T.valves?.6:-.5;line(d,[[20,17],[20+Math.sin(a)*18,17-Math.cos(a)*18]],'#9aa3a3',3);circ(d,20+Math.sin(a)*19,17-Math.cos(a)*19,3.8,'#a8352a');plate(d,12,22,16,6,'VENT',4.6)},{pad:14,tex:'metal'}));
dress('contain','Read the laboratory log',(c,o)=>steelDesk(c,o,'lablog',d=>{openBook(d,28,-1,42,23,'#5a1f1c');rect(d,66,2,4,20,'#8f2a22');rr(d,80,-2,12,14,2,'#1c2123');circ(d,86,4,4,'#c9c2a4')}));
dress('contain','Examine the cot',(c,o)=>stamp(c,'cot',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.52,5,'rgba(0,0,0,.5)');for(const x of[2,w-5])vpipe(d,x,-12,h+12,2,'#8b9391');rect(d,0,-12,4,2,'#8b9391');rr(d,3,0,w-6,h-14,4,'#a7a493');grain(d,'cloth',3,0,w-6,h-14,1);rr(d,7,4,20,h-22,5,'#cfcbb9');splat(d,18,14,5,'#4a241c',3,.6);rect(d,3,h-15,w-6,4,'#69706e');
    d.fillStyle='#5d4a74';d.beginPath();d.moveTo(32,5);d.bezierCurveTo(50,0,66,6,82,4);d.lineTo(84,28);d.bezierCurveTo(66,33,50,26,34,30);d.closePath();d.fill();for(let i=0;i<5;i++)line(d,[[38+i*9,6],[36+i*10,28]],'rgba(0,0,0,.3)',1.1);line(d,[[40,17],[80,16]],'rgba(138,118,163,.8)',1);for(const x of[30,60])rect(d,x,-1,4,h-12,'#6a4a2c');for(const x of[30,60])rect(d,x-.4,12,5,4,'#b9b9ac')},{pad:16}));

/* ----- stage 4 ----- */
dress('nursery','Look in the crib',(c,o)=>crib(c,o,'crib1','#b3a48c','#8d84a6'));
function toybox(c,o,key,k,stars){stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{carcass(d,w,h,22,k,{over:1});for(const x of[8,w-13]){rect(d,x,0,5,h,'#8a6a34');rect(d,x,0,5,h,'rgba(0,0,0,.15)');screw(d,x+2.5,h-6,1)}rr(d,w/2-6,h-22,12,10,2,'#b98f42');circ(d,w/2,h-18,1.6,'#1a1009');rect(d,w/2-.6,h-18,1.2,4,'#1a1009');if(stars)for(const[x,y]of[[22,10],[48,8],[35,12]]){d.save();d.translate(x,y);d.beginPath();for(let i=0;i<10;i++){const r=i%2?1.6:4;d.lineTo(Math.sin(i*TAU/10)*r,-Math.cos(i*TAU/10)*r)}d.closePath();d.fillStyle='#d8c48a';d.fill();d.restore()}},{pad:8})}
dress('nursery','Open the toy chest',(c,o)=>toybox(c,o,'toychest','#8a4e38'));dress('playroom','Open the toy box',(c,o)=>toybox(c,o,'toybox2','#4c6a82',1));
dress('nursery','Search the bookshelf',(c,o)=>stamp(c,'kidshelf',o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,0,0,w,h+4,'#8d7860','wood',.8);for(const y of[4,30]){rect(d,4,y,w-8,23,'#1c1310');let x=5;const r=rng(y+3);while(x<w-12){const bw=4+r()*5,bh=13+r()*8,k=['#a34f45','#4f7590','#c0a052','#5d8560','#7d5f86'][r()*5|0];if(r()<.12){oval(d,x+6,y+18,5,5,'#a5856a');circ(d,x+6,y+11,3.6,'#a5856a');x+=13;continue}hgrad(d,x,y+23-bh,bw,bh,[[0,shade(k,-.4)],[.4,shade(k,.15)],[1,shade(k,-.4)]]);rect(d,x,y+26-bh,bw,1,'rgba(255,240,200,.5)');x+=bw+.5}block(d,2,y+23,w-4,3,'#9d8870','wood',.5)}},{pad:5}));
/* children's drawings: their number, colour and the figure behind them follow T.dread exactly as before */
dress('nursery','Look at the drawings',(c,o)=>{const n=4-Math.min(T.dread,1),late=T.dread>=3,k=dreadCol();
  stamp(c,'kids'+n+k+late,o.x,o.y,o.w,o.h,(d,w,h)=>{const r=rng(8);for(let i=0;i<4;i++){if(late&&i===3)continue;d.save();d.translate(18+i*31,h/2);d.rotate((r()-.5)*.14);rect(d,-13,-21,28,44,'rgba(0,0,0,.4)');rect(d,-14,-22,28,44,'#e4dbc6');rect(d,-14,16,28,6,'rgba(96,130,70,.45)');if(i<n){d.strokeStyle=k;d.fillStyle=k;d.lineWidth=1.3;d.globalAlpha=.85;for(let q=0;q<7;q++){d.beginPath();d.arc((r()-.5)*1.4,-7+(r()-.5)*1.4,5+r(),r()*6,r()*6+5);d.stroke()}d.globalAlpha=1;line(d,[[0,-1],[0,10]],k,1.6);line(d,[[-6,4],[0,1],[6,3]],k,1.3);line(d,[[-4,17],[0,10],[4,17]],k,1.3);circ(d,-2,-8,.8,'#241a16');circ(d,2,-8,.8,'#241a16');line(d,[[-2,-5],[2,-5.4]],'#241a16',.8)}d.restore();brass(d,18+i*31,3,1.2)}
    if(late){rect(d,98,0,28,h,'#e4dbc6');d.save();d.beginPath();d.rect(98,0,28,h);d.clip();d.strokeStyle='#0c0a0c';d.lineWidth=1.3;for(let q=0;q<60;q++){const x=103+r()*17;d.beginPath();d.moveTo(x,6+r()*8);d.lineTo(x+(r()-.5)*5,h);d.stroke()}circ(d,109,12,.9,'#e4dbc6');circ(d,115,12,.9,'#e4dbc6');d.restore()}},{pad:6,tex:'paper',lit:.1})});
dress('nursery','Wind the music box',(c,o)=>{stamp(c,'musicbox',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,30,4,'rgba(0,0,0,.45)');block(d,-2,12,w+4,4,OAK,'wood',.8);legs(d,w,16,18,shade(OAK,-.2),4);rr(d,6,-16,44,14,2,'#5d3a22');rect(d,9,-14,38,10,'#31566a');for(let i=0;i<5;i++)circ(d,13+i*7.4,-9+(i%2)*2,.9,'#e8dcae');block(d,6,-2,44,15,'#7d4f2e','wood',.8);rect(d,9,0,38,5,'#a98440');for(let i=0;i<18;i++)rect(d,10+i*2.1,1,.8,3,'#5c431b');damask(d,28,9,.42,'#d8b86a');rect(d,50,3,5,2,'#a98440');circ(d,56,4,2.6,'#a98440')},{pad:20});
  c.save();c.translate(o.x+28,o.y-3);const t=Math.sin(time*1.5);c.scale(t||.01,1);poly(c,[[-4,0],[0,-5],[4,0]],'#e6cdd2');line(c,[[0,-5],[0,-10]],'#e6cdd2',2);circ(c,0,-12,1.7,'#e3cdb6');line(c,[[0,-9],[4,-13],[1,-16]],'#e3cdb6',.8);c.restore()});
dress('nursery','Rearrange the dollhouse',(c,o)=>stamp(c,'dhouse',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.55,5,'rgba(0,0,0,.5)');block(d,0,12,w,h-12,'#9a8da0','wood',.6);for(let y=16;y<h;y+=4)rect(d,0,y,w,.7,'rgba(0,0,0,.18)');poly(d,[[-6,15],[w/2,-16],[w+6,15]],'#6d3c3a');d.save();poly(d,[[-6,15],[w/2,-16],[w+6,15]]);d.clip();for(let y=-14,j=0;y<16;y+=5,j++)for(let x=-8-(j%2)*4;x<w+8;x+=8)rr(d,x+.4,y,7.2,5.6,2,['#7d4743','#6d3c3a','#5d3230'][(x+j*3)%3<0?0:((x+j*3)%3|0)]);d.restore();block(d,54,-16,8,14,'#7d6a5c','stone',.7);line(d,[[-6,15],[w/2,-16],[w+6,15]],'#d3c7bb',1.8);
    const room=(x,y,a,b,k,f)=>{rect(d,x-1.4,y-1.4,a+2.8,b+2.8,'#d3c7bb');rect(d,x,y,a,b,k);vgrad(d,x,y,a,6,[[0,'rgba(0,0,0,.5)'],[1,'rgba(0,0,0,0)']]);f&&f(x,y)};room(7,21,27,19,'#3d4a5a',(x,y)=>{rect(d,x+4,y+11,12,5,'#c9b9a8');rect(d,x+4,y+8,2,9,'#7d5f3c')});room(42,21,27,19,'#5a3d42',(x,y)=>{circ(d,x+9,y+11,2,'#d8c8b0');rect(d,x+7.4,y+13,3.4,5,'#8a5a66')});room(7,46,27,20,'#4a4636',(x,y)=>{rect(d,x+6,y+11,14,2,'#8a6238');rect(d,x+7,y+13,1.4,6,'#8a6238');rect(d,x+17,y+13,1.4,6,'#8a6238')});room(42,46,12,24,'#2a1c16',(x,y)=>brass(d,x+10,y+13,1));room(58,48,12,13,'#e0b45e')},{pad:26}));
dress('nursery','Search the desk',(c,o)=>writingDesk(c,o,'kiddesk','#8d6846',d=>{sheet(d,6,0,15,18,{rot:-.1,lines:5});for(let i=0;i<5;i++)line(d,[[64+i*3,16],[67+i*2.6,2+i%2*3]],['#a5524a','#547684','#b4974b','#5d8560','#7d5f86'][i],1.8);rr(d,61,10,18,9,2,'#5d7079')}));
dress('nursery','Look at the drawing',(c,o)=>{stamp(c,'sixthdraw',o.x,o.y,34,20,d=>{sheet(d,0,0,34,20,{rot:.08,col:'#e4dbc6'});for(let i=0;i<6;i++){const x=6+i*4.6,k=i===5?'#0c0a0c':'#8a3a30';circ(d,x,7+i%2,1.7,k);line(d,[[x,8],[x,14]],k,1.1)}},{pad:5,tex:'paper'});gleam(c,o.x+29,o.y+4,.2)});
dress('nursery','Pick up the teddy bear',(c,o)=>stamp(c,'teddy',o.x,o.y,24,28,d=>{const k='#9b7248';oval(d,12,27,12,3,'rgba(0,0,0,.45)');for(const x of[4,20])oval(d,x,23,4.4,4,shade(k,-.15));oval(d,12,18,8.4,9,k);oval(d,12,19,5,6,shade(k,.22));for(const x of[3.4,20.6])oval(d,x,16,3,5,shade(k,-.1),x<12?.5:-.5);for(const x of[5,19]){circ(d,x,0,3.6,k);circ(d,x,0,1.9,shade(k,.2))}circ(d,12,6,8.4,k);oval(d,12,9,4,3.2,shade(k,.3));oval(d,12,7.6,1.5,1.1,'#1a120c');circ(d,8.6,4.6,1.2,'#0d0907');line(d,[[14,3],[17,6]],'#1a120c',.9);line(d,[[17,3],[14,6]],'#1a120c',.9);line(d,[[12,12],[12,25]],shade(k,-.4),.7)},{pad:8,tex:'cloth',amt:.9}));
dress('nursery','Look at the rocking chair',(c,o)=>drawRocker(c,o));
dress('nursery','Lift the rug corner',(c,o)=>{stamp(c,'rugcorner',o.x,o.y,34,16,d=>{poly(d,[[0,0],[28,0],[10,15],[0,14]],'#0b0605');poly(d,[[28,0],[34,4],[16,17],[10,15]],'#8a7f68');poly(d,[[28,0],[34,4],[31,6]],'#5f5672')},{pad:5,tex:'cloth'});gleam(c,o.x+12,o.y+8,.7)});
dress('nursery','Feel the draught',c=>{c.save();c.transform(0,1,.5,0,0,170);line(c,[[8,60],[12,30],[7,12]],'rgba(0,0,0,.7)',1.4);line(c,[[52,60],[49,34],[54,12]],'rgba(0,0,0,.7)',1.4);c.restore();for(let i=0;i<4;i++){const p=(time*.5+i/4)%1;c.strokeStyle='rgba(214,222,236,'+Math.sin(p*Math.PI)*.35+')';c.lineWidth=1;c.beginPath();const y=180+i*12;c.moveTo(32+p*20,y);c.quadraticCurveTo(44+p*24,y-4,52+p*28,y+Math.sin(time*2+i)*3);c.stroke()}});
{const sd=liveDoor('L',162,76,'black');dress('nursery',at(32,170),c=>{if(T.sec)sd(c)})}
dress('nursery',at(296,336),liveDoor('B',284,72,'pink'));
dress('attic','Open the chest',(c,o)=>{stamp(c,'trunk',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.55,5,'rgba(0,0,0,.5)');block(d,0,16,w,h-16,'#5c3a24','wood',1);d.save();rr(d,-1,-6,w+2,24,[9,9,1,1],'#74492c');d.clip();grain(d,'wood',-1,-6,w+2,24,1);vgrad(d,-1,-6,w+2,24,[[0,'rgba(255,230,190,.2)'],[1,'rgba(0,0,0,.35)']]);d.restore();for(const x of[7,w-13]){rect(d,x,-6,6,h+6,'#3b3f42');grain(d,'metal',x,-6,6,h+6,.8);for(const y of[0,12,24,36])screw(d,x+3,y,1)}rect(d,0,16,w,1.8,'rgba(0,0,0,.6)');rr(d,w/2-7,13,14,13,2,'#8a6a34')},{pad:12});lampDot(c,o.x+30,o.y+20,!!T.shadow,2.3,T.shadow?null:'201,162,74')});
{const bearS=d=>{const k='#8f5f36';for(const[x,y]of[[-9,9],[9,9]])oval(d,x,y,4.4,4.6,shade(k,-.12));for(const s of[-1,1])oval(d,s*11.4,-1,3.6,4.6,shade(k,-.1),s*.5);oval(d,0,2,9.6,11,k);oval(d,0,3,5.4,6.6,'#c39a6a');for(const s of[-1,1]){circ(d,s*6,-17,3.3,k);circ(d,s*6,-17,1.7,'#c39a6a')}circ(d,0,-11,7.8,shade(k,.07));oval(d,0,-14.6,3.6,3,'#cfa878');oval(d,0,-16,1.5,1.1,'#17100b');for(const s of[-1,1])circ(d,s*3.2,-11.4,1.1,'#0d0907');line(d,[[0,4],[0,11]],shade(k,-.5),.7)},
 rabS=d=>{const k='#ded6c6';for(const s of[-1,1])oval(d,s*6,10,3.2,4.8,shade(k,-.12));oval(d,0,2,8.4,11,k);circ(d,0,13,4,'#f1ece0');for(const s of[-1,1]){oval(d,s*3.6,-20,2.8,8.2,k,s*.16);oval(d,s*3.6,-20,1.2,6,'#c58f98',s*.16)}circ(d,0,-10,6.6,k);oval(d,0,-15.4,1.4,1,'#b46c76');for(const s of[-1,1])circ(d,s*3,-10.6,1,'#17100b')},
 horS=d=>{const k='#a06a38';for(const[x,y]of[[-9,-5],[9,-5],[-9,9],[9,9]])rr(d,x-2,y-4,4,9,1.4,shade(k,-.4));oval(d,0,3,8,14,k);rr(d,-7,-2,14,10,2,'#8f2a26');rect(d,-7,0,14,1.4,'#cfa856');oval(d,0,-14,5.4,9,k);oval(d,0,-21.4,4,4.6,'#dcc39a');oval(d,0,-14,1.4,6,'#efe6d2');for(const s of[-1,1]){poly(d,[[s*2.6,-19],[s*6.4,-24.4],[s*5,-16]],shade(k,-.2));circ(d,s*3.6,-15,1,'#120c08');circ(d,s*1.4,-23.4,.7,'#120c08')}rr(d,-1.7,-19,3.4,18,1.4,'#33200f');for(let i=0;i<5;i++)oval(d,0,-16+i*4,3.4,1.7,'#33200f',.3);d.fillStyle='#33200f';d.beginPath();d.moveTo(-3,16);d.quadraticCurveTo(0,30,3,16);d.fill()},F={bear:bearS,rabbit:rabS,horse:horS};
 ['bear','rabbit','horse'].forEach((n,i)=>dress('attic','Turn the '+n,(c,m)=>{const d=(T.toy||[2,2,2])[i],cx=m.x+22,cy=m.y+18;
  stamp(c,'turntable',m.x,m.y,44,40,(q)=>{oval(q,22,36,23,6,'rgba(0,0,0,.5)');oval(q,22,24,22,15,shade(OAK,-.35));oval(q,22,20,22,15,OAK);grain(q,'wood',0,4,44,32,.9);ring(q,22,20,19,12.6,'rgba(230,190,120,.5)',.8);q.strokeStyle='rgba(0,0,0,.4)';for(let k=0;k<4;k++){const a=k*TAU/4;line(q,[[22+Math.cos(a)*15,20+Math.sin(a)*10],[22+Math.cos(a)*20,20+Math.sin(a)*13.6]],'#d8b86a',1.6)}},{pad:8});
  c.save();c.translate(cx,cy);c.rotate(d*Math.PI/2);stamp(c,'toy'+n,-22,-34,44,68,q=>{q.translate(22,34);F[n](q)},{pad:4,tex:'cloth',amt:.8});c.restore();
  const px=-DY[d],py=DX[d],b=26+Math.sin(time*3)*1;poly(c,[[cx+DX[d]*(b+6),cy+DY[d]*(b+6)],[cx+DX[d]*b+px*4,cy+DY[d]*b+py*4],[cx+DX[d]*b-px*4,cy+DY[d]*b-py*4]],'rgba(240,206,130,.95)');
  if(T.shadow&&!i){c.save();c.fillStyle='rgba(4,2,6,.72)';c.beginPath();c.ellipse(330,40,30,15,0,0,TAU);c.ellipse(362,30,12,11,0,0,TAU);c.fill();poly(c,[[354,22],[356,8],[363,20]],'rgba(4,2,6,.72)');poly(c,[[366,20],[372,8],[372,24]],'rgba(4,2,6,.72)');circ(c,365,29,1.8,'#d8402f');c.restore()}}))}
const SQC=['#b23327','#e8e1d0','#4a78c4','#2f7d48','#1c1c20'];
dress('seance',at(260,190),c=>stamp(c,'stable',250,176,140,84,d=>{d.translate(70,42);oval(d,0,14,68,34,'rgba(0,0,0,.55)');oval(d,0,8,62,33,'#2a1a14');oval(d,0,1,62,33,'#5c3d29');grain(d,'wood',-62,-33,124,70,1);ring(d,0,1,60,31.4,'rgba(230,190,130,.3)',1);oval(d,0,1,46,23,'#3a1c30');grain(d,'cloth',-46,-23,92,48,.9);ring(d,0,1,44,21.6,'#a98440',1);ring(d,0,1,22,11,'rgba(200,170,110,.5)',.7);circ(d,0,-3,6.4,'#26303c');const g=d.createRadialGradient(-2,-6,.5,0,-3,7);g.addColorStop(0,'rgba(220,235,245,.95)');g.addColorStop(.4,'rgba(90,120,140,.5)');g.addColorStop(1,'rgba(10,14,20,.2)');d.fillStyle=g;d.beginPath();d.arc(0,-3,6.4,0,TAU);d.fill();oval(d,0,4,5,1.8,'#8a6a34')},{pad:6}));
const stool=(k,key)=>(c,o)=>stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.5,3.4,'rgba(0,0,0,.45)');rect(d,3,h*.5,3,h*.5,WAL);rect(d,w-6,h*.5,3,h*.5,WAL);rr(d,0,0,w,h*.66,6,WAL);rr(d,2.4,1.6,w-4.8,h*.5,5,k);grain(d,'cloth',2,1,w-4,h*.5,1);oval(d,w/2,h*.28,w*.28,h*.12,'rgba(0,0,0,.25)')},{pad:8});
dress('seance',o=>!o.label&&o.w===24,stool('#6d3a3c','stool'));dress('seance',at(290,290),stool('#5d4a74','stool6'));
dress('seance','Study the ritual diagram',(c,o)=>pinned(c,'ritual',o,(d,w,h)=>{const cx=w/2,cy=27,pts=[-90,-18,54,126,198].map(a=>[cx+19*Math.cos(a*Math.PI/180),cy+19*Math.sin(a*Math.PI/180)]);ring(d,cx,cy,24,24,'rgba(70,40,20,.5)',.8);line(d,[0,2,4,1,3,0].map(i=>pts[i]),'rgba(70,40,20,.45)',.7);line(d,[...pts,pts[0]],'#4a3016',1.2);pts.forEach((p,i)=>{circ(d,p[0],p[1],5.2,'#24160c');circ(d,p[0],p[1],4.2,SQC[SQ_SOL[i]])});d.fillStyle='rgba(60,36,18,.6)';const r=rng(6);for(const x of[10,112])for(let i=0;i<8;i++)d.fillRect(x,10+i*4.6,24+r()*14,.9)}));
dress('seance','Touch the candle holder',(c,o,i)=>{const st=(T.cs||[])[i]||0;stamp(c,'holder'+st,o.x,o.y,20,26,d=>{oval(d,10,25,9,3,'rgba(0,0,0,.5)');oval(d,10,23,8,3,'#5c4320');oval(d,10,21.6,7.4,2.6,'#a98440');rect(d,8,14,4,8,'#8a6a34');oval(d,10,14,5.4,1.9,'#b98f42');if(st)candle(d,10,0,13.4,SQC[st-1],3.6)},{pad:10,amt:.3});
  if(st&&(T.fl||[])[i]){const big=T.sqp===3&&i===SQ_LAST;flame(c,o.x+10,o.y-1,big?1.9:1.15,big?'rgba(186,216,255,.95)':null)}});
dress('playroom','Read the paper sign',(c,o)=>pinned(c,'hidesign',o,(d,w)=>{d.save();d.rotate(-.02);txt(d,'HIDE AND SEEK',w/2,19,11.4,'#96342a');txt(d,'five of us are hiding',w/2,35,8.6,'#4a2a20');d.restore();for(let i=0;i<5;i++)circ(d,w/2-16+i*8,41,1.4,'#96342a')}));
dress('playroom','Look under the bed',(c,o)=>stamp(c,'kidbed',o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,0,-18,6,h+16,'#a99a84','wood',.8,1);for(const y of[-19])circ(d,3,y,3.6,'#b9aa94');block(d,w-5,-6,5,h+6,'#a99a84','wood',.8,1);rr(d,4,2,w-8,26,4,'#cfc6bc');rr(d,8,4,25,20,6,'#e8e1d4');oval(d,20,14,8,4,'rgba(0,0,0,.14)');rr(d,34,1,w-39,30,3,'#7d5a6c');grain(d,'cloth',34,1,w-39,30,1);for(let i=0;i<4;i++)for(let j=0;j<2;j++)rect(d,38+i*14,4+j*13,11,11,['#94707f','#6b5a78','#a08a72'][(i+j)%3]);rect(d,4,31,w-8,5,'#8d7e69');rect(d,5,36,w-10,13,'#050304');for(const x of[0,w-5])rect(d,x,34,5,16,'#8d7e69')},{pad:22}));
dress('playroom','Open the wardrobe',(c,o)=>stamp(c,'wardrobe',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.54,4,'rgba(0,0,0,.5)');block(d,0,-4,w,h+4,'#735037','wood',1,1);block(d,-3,-9,w+6,7,'#82603f','wood',.8);for(const x of[5,w/2+2])panel(d,x,2,w/2-8,h-9);rect(d,w/2-.8,-2,1.6,h,'#0c0604');brass(d,w/2-4,22,1.8);brass(d,w/2+4,22,1.8);rect(d,0,h-4,w,4,'#4d3422')},{pad:62}));
dress('playroom','Look behind the curtain',(c,o)=>{stamp(c,'curtwin',o.x,o.y,o.w,o.h,(d,w,h)=>{block(d,10,0,w-20,h,'#7d7363','wood',.7);rect(d,14,4,w-28,h-8,'#16283e');vgrad(d,14,4,w-28,h-8,[[0,'#1a2e48'],[1,'#5d7a94']]);rglow(d,44,15,18,'220,232,246',.7);circ(d,44,15,4.6,'#eef1ea');rect(d,w/2-1,4,2,h-8,'#7d7363');rect(d,14,24,w-28,2,'#7d7363')},{pad:4});
  const s=Math.sin(time*.8)*.8;for(const k of[0,1]){c.save();c.translate(k?o.x+o.w:o.x,o.y-3);c.scale(k?-1:1,1);for(let i=0;i<5;i++)hgrad(c,-2+i*5.4+s*i*.3,0,5.8,o.h+8,[[0,'#3d1d28'],[.4,'#96586a'],[1,'#3a1a25']]);c.restore()}rect(c,o.x-6,o.y-5,o.w+12,2.6,'#a98440')});
dress('playroom','Look under the little table',(c,o)=>stamp(c,'teatable',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h-2,w*.48,5,'rgba(0,0,0,.45)');rect(d,8,12,w-16,h-16,'rgba(3,2,3,.75)');for(const x of[5,w-11])block(d,x,10,6,h-10,'#8a6a4a','wood',.7,1);block(d,-2,-4,w+4,15,'#a5825a','wood',.9);rect(d,-2,11,w+4,2,'rgba(0,0,0,.55)');for(const x of[14,40,64]){oval(d,x,4,6,2.4,'#b3af9f');rr(d,x-3,-2,6,5,2,'#e1ddcf');oval(d,x,-1.6,2.6,1,'#4a2c1a')}rr(d,24,-9,9,10,4,'#8d9fb0')},{pad:14}));
const DOLLC=['#d8c8a0','#e8dcd0','#c0b0a0','#a08060','#a83a35'];
dress('playroom','Look at the shelf',(c,o)=>{const a=(T.dolls||[]).map(Boolean);stamp(c,'dshelf'+[0,1,2,3,4].map(i=>a[i]?1:0).join('')+!!T.sixth,o.x,o.y,o.w,o.h,(d,w,h)=>{rect(d,0,38,w,6,'rgba(0,0,0,.4)');block(d,0,32,w,5.4,'#8a6a4a','wood',.9);for(const x of[10,w-14])poly(d,[[x,37],[x+5,37],[x,46]],'#6a4a30');
    for(let i=0;i<5;i++){const x=10+i*14;if(a[i]){const k=DOLLC[i];poly(d,[[x-2,17],[x+2,17],[x+5.4,32],[x-5.4,32]],k);line(d,[[x-2,19],[x-6,26]],k,1.8);line(d,[[x+2,19],[x+6,26]],k,1.8);circ(d,x,11.6,4.6,i===4?'#d8b48e':shade(k,.22));d.fillStyle=['#5a3a22','#2a1a14','#8a6a3a','#3a2a1c','#1c1412'][i];d.beginPath();d.arc(x,10.4,4.9,Math.PI,0);d.fill();circ(d,x-1.5,12,.7,'#100b09');circ(d,x+1.5,12,.7,'#100b09')}else oval(d,x,32,4.4,1,'rgba(230,220,200,.25)')}
    if(T.sixth){d.strokeStyle='rgba(235,225,240,.75)';d.lineWidth=.9;d.setLineDash([2,1.6]);d.beginPath();d.arc(81,11,4.6,0,TAU);d.moveTo(79,16);d.lineTo(75.6,32);d.lineTo(86.4,32);d.lineTo(83,16);d.stroke()}},{pad:6})});

/* ----- mirrors: they show the room, and they are a moment late ----- */
function mirror(c,o,key,stand,who){
  stamp(c,key,o.x,o.y,o.w,o.h,(d,w,h)=>{if(stand){oval(d,w/2,h,w*.6,4,'rgba(0,0,0,.5)');for(const x of[-1,w-3])block(d,x,10,4,h-8,WAL,'wood',.7)}gilt(d,w,h,5,'#8d6c36');rect(d,5,5,w-10,h-10,'#16262b')},{pad:8});
  const ix=o.x+6,iy=o.y+6,iw=o.w-12,ih=o.h-12,turn=T.refl>0&&!stand;
  c.save();c.beginPath();c.rect(ix,iy,iw,ih);c.clip();vgrad(c,ix,iy,iw,ih,[[0,'#263c42'],[.6,'#1a2c31'],[1,'#0b1417']]);poly(c,[[ix,iy+ih],[ix+iw,iy+ih],[ix+iw*.8,iy+ih*.62],[ix+iw*.2,iy+ih*.62]],'#22201d');
  const near=clamp(1-(player.y-o.y-o.h)/190,.35,1),rx=turn?o.x+o.w/2:clamp(o.x+o.w/2+(player.x-o.x-o.w/2)*(stand?.16:.34),ix+6,ix+iw-6),s=(stand?1.15:.72)+near*.3;
  c.save();c.translate(rx,iy+ih+(stand?3:6));c.scale(s,s);c.globalAlpha=.9;drawWalker(c,0,0,turn?'up':player.dir==='up'?'down':player.dir==='down'?'up':player.dir,player.step,player.moving&&!turn,who,false,{face:turn||T.reflx?0:1});
  if(turn){c.globalAlpha=Math.min(1,T.refl);for(const x of[-1.8,1.8])circ(c,x,-40.5,.8,'#ffe7c2')}c.restore();
  const k=Math.sin(time*.7)*6;c.globalCompositeOperation='lighter';for(const[a,b]of[[.18,9],[.34,3],[.74,14]])poly(c,[[ix+iw*a+k,iy],[ix+iw*a+b+k,iy],[ix+iw*a+b-12+k,iy+ih],[ix+iw*a-12+k,iy+ih]],'rgba(170,215,220,.09)');c.restore();
  line(c,[[ix+iw*.72,iy],[ix+iw*.66,iy+ih*.3],[ix+iw*.78,iy+ih*.52],[ix+iw*.7,iy+ih]],'rgba(210,235,238,.3)',.7);line(c,[[ix+iw*.66,iy+ih*.3],[ix+iw*.48,iy+ih*.4]],'rgba(210,235,238,.22)',.6);
}
dress('hallR','Touch the mirror',(c,o)=>mirror(c,o,'mirA',0,'cold'));dress('hallM','Touch the mirror',(c,o)=>mirror(c,o,'mirB',0,'you'));
dress('playroom','Look in the mirror',(c,o)=>mirror(c,o,'mirC',1,'cold'));
/* ----- stage 5 ----- */
function statue(d,x,y,s,k,pose){ /* veiled stone mourner; origin at the feet */
  d.save();d.translate(x,y);d.scale(s,s);const g=d.createLinearGradient(-11,0,11,0);g.addColorStop(0,shade(k,-.5));g.addColorStop(.4,shade(k,.18));g.addColorStop(1,shade(k,-.45));
  d.fillStyle=g;d.beginPath();d.moveTo(-10.6,0);d.bezierCurveTo(-9,-12,-6,-18,-8.6,-25);d.bezierCurveTo(-9,-31,-5,-32,-3.6,-33);d.bezierCurveTo(-6.6,-38,-5,-45,0,-45.4);d.bezierCurveTo(5,-45,6.6,-38,3.6,-33);d.bezierCurveTo(5,-32,9,-31,8.6,-25);d.bezierCurveTo(6,-18,9,-12,10.6,0);d.closePath();d.fill();
  for(let i=-3;i<=3;i++)line(d,[[i*1.5,-26],[i*3.1,-1]],i%2?'rgba(0,0,0,.35)':'rgba(255,255,255,.14)',1);
  if(pose){for(const q of[-1,1]){line(d,[[q*7.6,-28],[q*8.4,-34],[q*2.6,-38.6]],shade(k,q>0?-.2:.1),3.2)}rr(d,-4.4,-42,8.8,5.4,2.4,shade(k,.06));for(let i=-3;i<4;i+=2)line(d,[[i,-42],[i,-37]],'rgba(0,0,0,.4)',.6)}
  else{oval(d,0,-38.4,3.4,4.4,shade(k,.1));oval(d,-1.4,-39,1,.7,'#15151a');oval(d,1.6,-39,1,.7,'#15151a');line(d,[[-1.4,-38],[-1.6,-33]],'rgba(20,24,30,.8)',.7);line(d,[[1.6,-38],[1.9,-32]],'rgba(20,24,30,.8)',.7);line(d,[[-1,-35.6],[1.2,-35.6]],'#26262c',.7);line(d,[[-7,-28],[-2,-22],[3,-24]],shade(k,-.08),3);line(d,[[7,-28],[2,-21],[-3,-24]],shade(k,.05),3)}
  d.restore();
}
dress('hallR','Turn the statue',(c,o)=>stamp(c,'statA'+!!T.moved,o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.6,5,'rgba(0,0,0,.5)');block(d,2,h-20,w-4,20,'#77767a','stone',1);block(d,-1,h-23,w+2,6,'#929096','stone',1);d.save();if(T.moved){d.translate(w,0);d.scale(-1,1)}statue(d,w/2,h-22,1.08,'#a9a7ab',0);d.restore()},{pad:24,tex:'stone',amt:.5}));
dress('hallM','Examine the statue',(c,o)=>stamp(c,'statB',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.6,5,'rgba(0,0,0,.5)');block(d,2,h-24,w-4,24,'#4f6f70','stone',1);block(d,-1,h-27,w+2,6,'#678a8a','stone',1);statue(d,w/2,h-26,1.2,'#8db3b1',0)},{pad:24,tex:'stone',amt:.5}));
dress('hallM','Take the silver key',(c,o)=>{stamp(c,'domet'+!!T.key,o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.5,4,'rgba(0,0,0,.5)');carcass(d,w,h,20,'#35585a');for(const x of[5,w/2+2])panel(d,x,h-17,w/2-8,13);if(!T.key){oval(d,34,10,20,6,'#173032');ring(d,22,9,4.6,3.4,'#e4e8ee',2);line(d,[[27,9],[46,9]],'#e4e8ee',2);line(d,[[42,9],[42,13]],'#e4e8ee',1.8);line(d,[[46,9],[46,12]],'#e4e8ee',1.8)}},{pad:22});
  if(!T.key){c.save();c.strokeStyle='rgba(210,236,238,.6)';c.lineWidth=1;c.fillStyle='rgba(170,220,225,.1)';c.beginPath();c.moveTo(o.x+13,o.y+12);c.bezierCurveTo(o.x+12,o.y-20,o.x+56,o.y-20,o.x+55,o.y+12);c.closePath();c.fill();c.stroke();circ(c,o.x+34,o.y-13,2,'#c9d8da');c.restore();gleam(c,o.x+44,o.y+6,.1,'214,232,255')}});
dress('hallM',o=>o.w===56&&o.h===34,(c,o,i)=>{const on=!!(T.plates||(i?T.pb:T.pa));stamp(c,'pplate'+on,o.x,o.y,56,34,(d,w,h)=>{rect(d,-2,-2,w+4,h+4,'#050a0b');block(d,0,on?1:-3,w,h,on?'#5f8f80':'#587374','stone',1);ring(d,w/2,h/2-(on?0:3),18,10,'rgba(210,236,230,.5)',1);ring(d,w/2,h/2-(on?0:3),12,6.4,'rgba(210,236,230,.4)',.8);if(!on)rect(d,0,h-3,w,4,'#1b2b2c')},{pad:6,tex:'stone'});if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,o.x+28,o.y+17,44,'138,240,192',.4);c.restore()}});
for(const[id,m]of[['hallR',0],['hallM',1],['study',1]])dress(id,/letter piece|Look at the paper/,(c,o)=>scrap(c,o,m));
dress('study','Read the journal',(c,o)=>writingDesk(c,o,'studydesk','#4c3540',(d)=>{openBook(d,30,-1,44,26,'#23304a');rr(d,84,-10,5,13,1,'#8a6a34');sheet(d,8,3,14,17,{rot:-.2,lines:5});ring(d,96,8,5,4,'#b98f42',1.4)}));
/* ----- stage 6 ----- */
dress('core','Examine the seal',(c,o,k)=>{const on=!!T.seals,n=SYM[k][0];stamp(c,'seal'+k+on,o.x,o.y,36,40,(d,w,h)=>{oval(d,18,40,20,4,'rgba(0,0,0,.5)');poly(d,[[2,40],[7,14],[29,14],[34,40]],'#4d5a58');grain(d,'stone',2,14,32,26,1);circ(d,18,6,15,'#39423f');circ(d,18,5,13.6,'#6f7d78');grain(d,'stone',4,-9,28,28,1);ring(d,18,5,11.4,11.4,'rgba(0,0,0,.5)',1.2);
    const k2=on?'#9ff0c0':'#1a2220';d.strokeStyle=k2;d.fillStyle=k2;d.lineWidth=1.8;d.beginPath();const x=18,y=5;if(n==='clock'){d.arc(x,y,7,0,TAU);d.stroke();for(let i=0;i<12;i++)circ(d,x+Math.sin(i*TAU/12)*5,y-Math.cos(i*TAU/12)*5,.7,k2)}else if(n==='eye'){d.moveTo(x-9,y);d.quadraticCurveTo(x,y-9,x+9,y);d.quadraticCurveTo(x,y+9,x-9,y);d.stroke();circ(d,x,y,2.8,k2)}else if(n==='note'){oval(d,x-2.4,y+5,3.4,2.6,k2,-.3);line(d,[[x+.6,y+4.6],[x+.6,y-7],[x+5,y-4]],k2,1.8)}else{d.ellipse(x,y-1.6,5.4,7.4,0,0,TAU);d.stroke();line(d,[[x,y+6],[x,y+10]],k2,2);line(d,[[x-2,y-4],[x+2,y+1]],k2,1)}},{pad:16,tex:'stone',amt:.4});
  if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,o.x+18,o.y+5,30,'120,235,180',.4+.1*Math.sin(time*2+k));c.restore()}});
dress('core','Place the seals',(c,o)=>{if(T.seals){doorLike(284,72,'steel',.9)(c);c.save();c.globalCompositeOperation='lighter';rglow(c,320,44,40,'70,205,200',.5);c.restore()}else for(let i=0;i<4;i++){circ(c,o.x+12+i*12,o.y+9,4,'#0c1010');ring(c,o.x+12+i*12,o.y+9,3.6,3.6,'#a98440',1)}});
dress(['machine','heart2','base'],'Face the machine',(c,o)=>drawEngine(c,o));
dress('machine','Use the memory console',(c,o)=>consoleBox(c,o,'mcon',T.mem));
dress('machine','Touch the memory shard',(c,o,i)=>{const t=!!((T.ms||[]).includes(i+1)||T.mem);stamp(c,'shardbase',o.x,o.y,30,30,d=>{oval(d,15,29,13,4,'rgba(0,0,0,.5)');block(d,5,20,20,9,'#465255','metal',.9);oval(d,15,20,10,3,'#66777a')},{pad:6});const y=o.y+6+Math.sin(time*2+i)*3;c.save();c.globalCompositeOperation='lighter';rglow(c,o.x+15,y+2,t?14:26,'110,232,230',t?.15:.5);c.restore();c.save();c.translate(o.x+15,y);c.rotate(Math.sin(time*.8+i)*.2);c.globalAlpha=t?.4:1;poly(c,[[0,-12],[7,-2],[2,11],[-7,3]],'#7fdcdc');poly(c,[[0,-12],[7,-2],[0,1]],'#d3fafa');poly(c,[[0,1],[7,-2],[2,11]],'#4aa9ae');c.restore()});
/* every locker and every noisemaker, wherever they stand */
for(const id in ROOMS)ROOMS[id].objs.forEach(o=>{
  const l=typeof o.label==='string'?o.label:'';
  if(o.w===36&&o.h===56)o.draw=drawLocker;
  else if(o.w===36&&o.h===32&&/radio|valve|bell|tea set|bars|pipes|bucket/.test(l))o.draw=drawLure;
  else if(o.w===30&&o.h===16&&l)o.draw=/shard|crayon|label|plate|hand|key|book/.test(l)?smallFind:(c,m)=>{if(!fragGone(m))boards(c,m)};
});
/* fragments stay in the list after they are taken; their own rule hides them */
const fragGone=o=>{const i=FRAG.findIndex(f=>f[0]===roomId&&f[1]===o.x&&f[2]===o.y);return i>=0&&hasFrag(i)};
function smallFind(c,o){
  if(fragGone(o))return;const l=o.label;
  stamp(c,'find'+l,o.x,o.y,30,16,d=>{oval(d,15,13,12,3,'rgba(0,0,0,.45)');
    if(/shard/.test(l)){poly(d,[[4,12],[13,0],[24,5],[18,14]],'#8fb6bd');poly(d,[[13,0],[24,5],[14,8]],'#d7eef0')}
    else if(/crayon/.test(l)){sheet(d,2,1,18,13,{rot:-.2,col:'#e1d7bf'});line(d,[[6,9],[10,4],[14,10]],'#a5524a',1.2);line(d,[[20,12],[28,7]],'#547684',3)}
    else if(/label/.test(l)){rr(d,3,3,24,10,1,'#dccda6');rect(d,3,3,24,3,'#a5423a');rect(d,6,8,15,.9,'#3a2a1c');rect(d,6,10.4,11,.9,'#3a2a1c')}
    else if(/hour|minute/.test(l)){const L=/hour/.test(l)?10:14;d.save();d.translate(15,8);d.rotate(1.2);poly(d,[[-1.8,L*.6],[-2.6,0],[0,-L],[2.6,0],[1.8,L*.6]],'#c9a24a');circ(d,0,L*.5,2.4,'#e6c784');d.restore()}
    else if(/key/.test(l)){ring(d,8,8,3.8,3.4,'#d3a94e',2);line(d,[[12,8],[25,8]],'#d3a94e',2);line(d,[[22,8],[22,12]],'#d3a94e',1.8);line(d,[[25,8],[25,11]],'#d3a94e',1.8)}
    else if(/plate/.test(l)){oval(d,15,8,12,5.4,'#c9c7b8');oval(d,15,8,8,3.4,'#a9a698');sheet(d,17,5,12,8,{rot:.2,lines:2})}
    else{block(d,3,3,22,9,'#4a5a44','cloth',.8);rect(d,5,3,1.4,9,'#c9a24a');sheet(d,18,1,9,8,{rot:.3,lines:2})}},{pad:8,tex:'grit'});
  gleam(c,o.x+24,o.y+4,o.x*.017);
}
/* ----- cycle 02 ----- */
dress('foyer2',at(486,64),c=>{const on=!!T.hall;doorLike(478,72,on?'steel':'cell',on?.82:0)(c);if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,514,48,34,'110,230,230',.5);vgrad(c,486,64,56,34,[[0,'rgba(110,230,230,.35)'],[1,'rgba(110,230,230,0)']]);c.restore()}});
dress('library2','Search the little drawer',(c,o)=>stamp(c,'ldrawer',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.52,4,'rgba(0,0,0,.45)');carcass(d,w,h,20,'#7a5232');panel(d,4,h-17,w-8,13);brass(d,w/2,h-10.6,2);circ(d,w/2,h-6.6,.8,'#140b06')},{pad:8}));
{ROOMS.ctrl2.objs.filter(o=>o.label==='Replay the recording').forEach((o,k)=>{const old=o.draw;o.draw=(c,m)=>{
  stamp(c,'crt',m.x,m.y,80,48,(d,w,h)=>{block(d,-2,-3,w+4,h+7,'#4d5a5c','metal',1);rr(d,3,2,w-6,h-7,7,'#060c0c');for(let i=0;i<3;i++)circ(d,w-9-i*6,h-.4,1.6,'#b9ad8a');screw(d,1,0,1.2);screw(d,w-1,0,1.2)},{pad:6,tex:'metal'});
  c.save();c.beginPath();c.roundRect(m.x+4,m.y+3,72,39,6);c.clip();old(c,m);const g=c.createRadialGradient(m.x+40,m.y+22,10,m.x+40,m.y+22,46);g.addColorStop(0,'rgba(120,220,200,.1)');g.addColorStop(1,'rgba(0,0,0,.75)');c.fillStyle=g;c.fillRect(m.x,m.y,80,48);const p=(time*.35+k*.23)%1;rect(c,m.x,m.y+p*48,80,4,'rgba(190,240,230,.1)');poly(c,[[m.x+8,m.y+4],[m.x+30,m.y+4],[m.x+14,m.y+30],[m.x+6,m.y+30]],'rgba(255,255,255,.05)');c.restore()}})}
dress('ctrl2',at(586,170),liveDoor('R',162,76,'steel'));
dress('ctrl2','Read the plate',(c,o)=>stamp(c,'ctrlplate',o.x,o.y,o.w,o.h,(d,w,h)=>{plate(d,0,0,w,h,'',6);for(let i=0;i<3;i++)rect(d,6,6+i*4,w-12-i*5,1,'#3a2608');for(const[a,b]of[[3,3],[w-3,3],[3,h-3],[w-3,h-3]])screw(d,a,b,1)},{pad:5,tex:'metal'}));
dress('cells',/^Open cell/,(c,o,k)=>{const op=!!(T.cell||[])[k];stamp(c,'cell'+k+op,o.x,o.y,64,48,(d,w,h)=>{block(d,-4,-6,w+8,h+14,'#4a5354','stone',1);rect(d,0,0,w,h+6,'#040607');vgrad(d,0,0,w,h+6,[[0,'#020303'],[1,'#131a1b']]);if(op){rect(d,10,34,30,6,'#3b4241');rect(d,10,40,3,9,'#2c3231');d.save();d.transform(1,.12,0,1,-4,0);for(let i=0;i<3;i++)vpipe(d,2+i*5,0,h+4,1.5,'#8b9596');rect(d,0,2,14,3,'#6a7476');rect(d,0,h-6,14,3,'#6a7476');d.restore()}else{for(let i=0;i<7;i++)vpipe(d,5+i*9,0,h+6,1.9,'#8b9596');for(const y of[3,24,h])rect(d,0,y,w,3.4,'#667072');rr(d,w-18,18,13,14,2,'#3b4345');circ(d,w-11.5,24,1.6,'#050606')}plate(d,w/2-9,h+10,18,12,'ABCD'[k],10,op?'#8fb08a':'#b9ad8a')},{pad:18,tex:'metal',amt:.4});
  if(!op){const b=Math.sin(time*.6+k*2);if(b>.86)for(const x of[-2.6,2.6])circ(c,o.x+26+x,o.y+20,.8,'rgba(220,235,235,'+(b-.86)*6+')')}});
dress('radio','Tune the radio',(c,o)=>{const t=!!T.tuned;stamp(c,'bigradio'+t,o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.55,5,'rgba(0,0,0,.5)');rr(d,0,-26,w,h+26,[22,22,3,3],'#6a4427');grain(d,'wood',0,-26,w,h+26,1);d.strokeStyle='rgba(255,220,170,.3)';d.lineWidth=1;d.stroke();for(const[x,r]of[[w/2,14]]){circ(d,x,-7,r,'#24170d');for(let i=-12;i<13;i+=3)rect(d,x+i,-20,.9,26,'#96783c');ring(d,x,-7,r,r,'#a98440',1.6)}rr(d,8,11,w-16,13,2,t?'#e2bd6c':'#6d552c');for(let i=0;i<10;i++)rect(d,13+i*6,13,.9,i%3?4:7,'#1c120a');for(const x of[18,w-18]){circ(d,x,35,6.6,'#140d08');circ(d,x,34.4,5.2,'#8a6a34');line(d,[[x,34],[x+2,30.4]],'#1c120a',1.1)}rect(d,0,h-6,w,6,shade(WAL,-.2))},{pad:30});rect(c,o.x+(t?52:14+(Math.sin(time*.7)+1)*24),o.y+12,1.3,11,'#b2392c');if(t){c.save();c.globalCompositeOperation='lighter';rglow(c,o.x+40,o.y+17,40,'255,196,104',.4);c.restore()}});
dress('thresh','Touch the seal',(c,o,k)=>{const on=!!(T.sl||[])[k];stamp(c,'tseal'+k+on,o.x,o.y,60,50,(d,w,h)=>{oval(d,30,50,32,5,'rgba(0,0,0,.5)');poly(d,[[2,50],[9,20],[51,20],[58,50]],'#465456');grain(d,'stone',2,20,56,30,1);block(d,5,12,50,10,'#62736f','stone',1);circ(d,30,36,10,'#171f1f');ring(d,30,36,9,9,'#a98440',1.4)},{pad:14,tex:'stone',amt:.4});
  if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,o.x+30,o.y+36,30,'120,240,180',.55);c.restore();circ(c,o.x+30,o.y+36,5,'#c9ffe0')}else{circ(c,o.x+30,o.y+36,5,'#0a1010');circ(c,o.x+30,o.y+36,1.6,'#3f5552')}
  plate(c,o.x+3,o.y-1,54,13,SEALS[k][0],9,on?'#93b89a':'#a98440')});
dress('thresh','Open the machine door',(c,o)=>{doorLike(284,72,'steel',T.seals3?.9:0)(c);if(T.seals3){c.save();c.globalCompositeOperation='lighter';rglow(c,320,42,44,'90,225,225',.6);c.restore()}});
/* the tank: she floats, and her hair moves against the current */
function tankFigure(c,x,y,s=1){c.save();c.translate(x,y+Math.sin(time*.8)*2);c.scale(s,s);
  /* her hair drifts upward as if she were sinking */
  c.lineCap='round';for(let i=0;i<34;i++){const a=(i/33-.5)*2,l=13+(i*7%6)*1.700,w=Math.sin(time*.7+i*.7)*2.600,x=a*4.800,y=-44+Math.abs(a)*5;c.strokeStyle=i%3?'#2a1912':'#4a2f20';c.lineWidth=i%2?.9:.55;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+a*4,y-l*.4,x+a*5+w,y-l*.6,x+a*8+w*1.500,y-l*(1.100-Math.abs(a)*.35));c.stroke()}
  drawWalker(c,0,0,'down',0,false,'mara',false);c.restore()}
function glassTank(c,x,y,w,h,k,fig,key){
  stamp(c,key,x,y,w,h,(d)=>{oval(d,w/2,h+8,w*.66,7,'rgba(0,0,0,.55)');block(d,-6,h-2,w+12,13,'#46555a','metal',1);block(d,-6,-10,w+12,12,'#52636a','metal',1);for(const a of[4,w/2,w-4]){screw(d,a,-4,1.4);screw(d,a,h+5,1.4)}for(const a of[8,w-8])cable(d,[[a,-10],[a+(a<w/2?-9:9),-24],[a,-40]],'#1a2224',3)},{pad:44,tex:'metal',amt:.4});
  c.save();c.beginPath();c.rect(x,y+1,w,h-2);c.clip();vgrad(c,x,y,w,h,[[0,'#173b44'],[.5,'#2a6670'],[1,'#133139']]);c.globalCompositeOperation='lighter';rglow(c,x+w/2,y+h*.5,w*.9,'130,220,225',.35);c.globalCompositeOperation='source-over';
  if(fig)tankFigure(c,x+w/2,y+h*.86,k);for(let i=0;i<9;i++){const p=(time*.17+i*.37)%1;ring(c,x+6+(i*29%(w-12)),y+h-p*h,1+i%3*.6,1+i%3*.6,'rgba(220,250,250,'+(1-p)*.6+')',.7)}
  hgrad(c,x,y,w,h,[[0,'rgba(255,255,255,.2)'],[.08,'rgba(255,255,255,.05)'],[.16,'rgba(255,255,255,.28)'],[.24,'rgba(255,255,255,.03)'],[.85,'rgba(0,0,0,.12)'],[1,'rgba(255,255,255,.16)']]);c.restore();
}
dress('heart2','Speak to Mara',(c,o)=>glassTank(c,o.x,o.y-8,o.w,o.h,1.35,1,'tankM'));
dress('heart2','Place the name tags',(c,o)=>{stamp(c,'tagtable',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.52,5,'rgba(0,0,0,.5)');carcass(d,w,h,18,'#566366',{k:'metal'});for(let i=0;i<4;i++){rr(d,5+i*18.4,4,15,14,2,'#0a1011')}},{pad:8,tex:'metal'});for(let i=0;i<4;i++){const x=o.x+5+i*18.4,y=o.y+4;if(T.placed||(T.tags||0)>i){plate(c,x+1.6,y+3,11.8,8,'',6,T.placed?'#8fc4a0':'#b9ad8a');if(T.placed){c.save();c.globalCompositeOperation='lighter';rglow(c,x+7.5,y+7,12,'120,235,170',.4);c.restore()}}}});
/* ----- the maze ----- */
for(const id in MZART){ROOMS[id].objs.forEach(o=>{if(!o.door||o.to==='mstairs')return;const d=o.x===32?[40,148]:o.x===586?[600,148]:o.y===64?[370,52]:[370,344];
  o.draw=c=>{const s={32:'W',586:'E'}[o.x]||(o.y===64?'N':'S');if(!(T.vis||{})[id+s])return;stamp(c,'chalk',d[0]-8,d[1]-8,16,16,q=>{const r=rng(4);for(let i=0;i<5;i++){const j=()=>(r()-.5)*1.6;line(q,[[1+j(),1+j()],[15+j(),15+j()]],'rgba(240,238,226,.7)',1.1);line(q,[[15+j(),1+j()],[1+j(),15+j()]],'rgba(240,238,226,.7)',1.1)}},{pad:4,flat:1,tex:'grit'})}})}
dress('m8',o=>o.to==='mstairs',liveDoor('B',284,72,'vault'));
/* hazards: each trade has its own way to hurt you, always announced before it bites */
function drawHaz(id,c){
  for(const h of HAZ[id]()){
    const on=h.a===2,warn=h.a===1,seed=h.x+h.y;
    if(id==='m1'){for(const x of[h.x,h.x+h.w-12]){rr(c,x,h.y-4,12,h.h+8,2,'#2b3032');for(let i=0;i<3;i++)circ(c,x+6,h.y+4+i*11,3,on||warn?'#ffe2a0':'#7a5a2a')}
      if(warn){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const x=h.x+20+Math.random()*(h.w-40);line(c,[[x,h.y+6+Math.random()*18],[x+Math.random()*12-6,h.y+6+Math.random()*18]],'rgba(255,220,130,.8)',.9)}rect(c,h.x,h.y,h.w,h.h,'rgba(255,200,90,.09)');c.restore()}
      if(on){c.save();c.globalCompositeOperation='lighter';rect(c,h.x,h.y,h.w,h.h,'rgba(120,170,255,.16)');for(let k=0;k<3;k++){const p=[];for(let x=h.x+12;x<=h.x+h.w-12;x+=13)p.push([x,h.y+h.h/2+(Math.random()-.5)*h.h*.95]);line(c,p,'rgba(150,190,255,.5)',4);line(c,p,'rgba(240,246,255,.95)',1.2)}c.restore()}}
    else if(id==='m2'||id==='m6'){const vert=id==='m2',n=vert?8:15;
      for(let i=0;i<(vert?9:19);i++){const x=vert?h.x+5:h.x+i*30+6,y=vert?h.y+i*32+8:h.y+10;for(let k=0;k<3;k++)rect(c,vert?x:x+k*7,vert?y+k*5:y,vert?h.w-10:4,vert?2.6:12,'#0b0a0a')}
      if(warn)for(let i=0;i<n;i++){const p=(time*1.4+i*.17)%1;oval(c,vert?h.x+h.w/2+Math.sin(i*5+time*3)*9:h.x+(i+.5)*h.w/n,vert?h.y+(i+.5)*h.h/n-p*12:h.y+16-p*14,5+p*6,3+p*3,'rgba(220,225,220,'+(1-p)*.3+')')}
      if(on){c.save();for(let i=0;i<n*3;i++){const p=(time*1.1+i*.213)%1,x=vert?h.x+6+(i*13%(h.w-12)):h.x+((i*41)%h.w),y=vert?h.y+((i*47)%h.h):h.y+4+(i*11%(h.h-8));const r=9+p*15,g=c.createRadialGradient(x,y-p*10,1,x,y-p*10,r);g.addColorStop(0,'rgba(236,240,236,'+(1-p)*.55+')');g.addColorStop(1,'rgba(236,240,236,0)');c.fillStyle=g;c.fillRect(x-r,y-p*10-r,r*2,r*2)}rect(c,h.x,h.y,h.w,h.h,id==='m2'?'rgba(255,190,150,.12)':'rgba(210,240,200,.1)');c.restore()}}
    else if(id==='m3'){c.save();c.globalCompositeOperation='lighter';hgrad(c,h.x-10,64,h.w+20,288,[[0,'rgba(236,242,220,0)'],[.17,'rgba(236,242,220,.4)'],[.5,'rgba(255,255,240,.55)'],[.83,'rgba(236,242,220,.4)'],[1,'rgba(236,242,220,0)']]);const cx=h.x+h.w/2;poly(c,[[cx-5,10],[cx+5,10],[h.x+h.w,64],[h.x,64]],'rgba(245,246,222,.45)');rglow(c,cx,10,24,'255,255,235',.9);c.restore();rr(c,cx-9,2,18,11,4,'#3a4144')}
    else if(id==='m9'){const r=rng(seed);rect(c,h.x,h.y,h.w,h.h,'rgba(0,0,0,.26)');for(let i=0;i<14;i++){const a=h.x+6+r()*(h.w-14),b=h.y+10+r()*(h.h-24);poly(c,[[a,b],[a+5,b-3],[a+8,b+2],[a+3,b+5]],'#5f5b52')}
      if(warn){for(let i=0;i<16;i++){const p=(time*1.5+i*.137)%1;circ(c,h.x+4+(i*17%(h.w-8)),h.y+p*h.h,1,'rgba(200,190,170,'+(1-p)+')')}rect(c,h.x,h.y,h.w,h.h,'rgba(255,200,120,.07)')}
      if(on)for(let i=0;i<9;i++){const p=(time*1.9+i*.19)%1,x=h.x+5+(i*23%(h.w-14)),y=h.y+p*h.h;c.save();c.translate(x,y);line(c,[[0,-26],[0,-6]],'rgba(200,190,170,.25)',5);c.rotate(p*7+i);poly(c,[[-7,-3],[-1,-8],[7,-4],[6,5],[-3,7]],'#77736a');poly(c,[[-7,-3],[-1,-8],[7,-4],[0,-1]],'#a09b8f');c.restore()}}
  }
}
for(const id in HAZ){const o=ROOMS[id].objs[0];if(o.w===0)o.draw=c=>drawHaz(id,c)}
const FINDS={cable:(d,k)=>{d.lineCap='round';for(const[w,q]of[[4,shade(k,-.4)],[2.4,k]]){d.strokeStyle=q;d.lineWidth=w;d.beginPath();d.ellipse(13,9,9,5,0,0,5.4);d.stroke();d.beginPath();d.moveTo(19,5);d.quadraticCurveTo(26,3,27,9);d.stroke()}rect(d,25,9,4,6,'#c9a24a')},
  weight:(d,k,n)=>{poly(d,[[4,17],[7,5],[21,5],[24,17]],'#8b8a90');grain(d,'stone',4,5,20,12,1);ring(d,14,4,3.4,3,'#6a696f',2);txt(d,n,14,15,9,'#17171a',F_TEXT)},
  crank:(d)=>{line(d,[[3,14],[16,14],[16,5],[25,5]],'#4c3018',4.6);line(d,[[3,14],[16,14],[16,5],[25,5]],'#a0703e',3);rr(d,22,2,7,6,2,'#7a4f2a')},
  iron:(d)=>{rr(d,6,3,17,14,3,'#686d70');grain(d,'metal',6,3,17,14,1);ring(d,14.5,2,4,3,'#8b9092',1.8)},
  fuse:(d)=>{rr(d,5,6,18,8,3,'#ddd5c2');rect(d,2,7,5,6,'#b98f42');rect(d,21,7,5,6,'#b98f42');rect(d,9,9.4,10,1,'#7a6a4a')},
  music:(d)=>{sheet(d,3,0,21,17,{rot:-.15});for(let i=0;i<3;i++)for(let j=0;j<3;j++)line(d,[[6,4+i*4.4+j*1.1],[21,2.6+i*4.4+j*1.1]],'rgba(50,34,20,.6)',.4);for(const[x,y]of[[9,5],[14,8],[18,11],[11,12]]){circ(d,x,y,1.1,'#1c120a');line(d,[[x+1,y],[x+1,y-3.4]],'#1c120a',.6)}}};
const find=(room,label,kind,k,n)=>dress(room,label,(c,o,i)=>{const m=Array.isArray(n)?n[i]:n;stamp(c,'mf'+kind+(k||'')+(m||''),o.x,o.y,28,18,d=>{oval(d,14,16,13,3,'rgba(0,0,0,.45)');FINDS[kind](d,k,m)},{pad:6});gleam(c,o.x+24,o.y+4,o.x*.01)});
find('m4','Take the stone weight','weight','',WT);find('m7','Take the crank','crank');find('m9','Take the counterweight','iron');find('m9','Take the fuse','fuse');find('m10','Take the lullaby sheet','music');
dress('m0','Read the notice',(c,o)=>pinned(c,'tenrooms',o,(d,w)=>{txt(d,'TEN ROOMS',w/2,23,13,'#2c1a0c');txt(d,'TEN PARTS',w/2,39,11,'#7a231c')},-.02));
dress('m1','Fix the panel',(c,o)=>{stamp(c,'switchb',o.x,o.y,100,50,(d,w,h)=>{block(d,0,0,w,h,'#5d6667','metal',1);panel(d,3,3,w-6,h-6);for(let i=0;i<4;i++){rr(d,10+i*22,20,14,20,2,'#121416');brass(d,17+i*22,30,4);circ(d,17+i*22,30,2,'#050505')}plate(d,30,42,40,6,'EXCHANGE',4.4)},{pad:5,tex:'metal'});for(let i=0;i<4;i++)lampDot(c,o.x+17+i*22,o.y+12,!!(T.p1||(T.wire&&T.wire.includes(i))),2.6)});
dress('m2','Shovel coal',(c,o)=>stamp(c,'coal',o.x,o.y,70,40,(d,w,h)=>{oval(d,w/2,h,w*.56,6,'rgba(0,0,0,.6)');const r=rng(9);for(let i=0;i<90;i++){const k=r(),y=h-k*k*38-2,s=(1-(h-y)/42)*34,x=w/2+(r()-.5)*2*s,q=3+r()*4;d.save();d.translate(x,y);d.rotate(r()*6);poly(d,[[-q,-q*.3],[0,-q],[q,-q*.2],[q*.5,q*.8],[-q*.7,q*.6]],['#141416','#1f2023','#0c0c0e'][r()*3|0]);poly(d,[[-q,-q*.3],[0,-q],[q*.2,0]],'rgba(170,180,195,.25)');d.restore()}line(d,[[52,20],[64,-18]],'#7d5a38',3);poly(d,[[46,16],[58,20],[54,33],[42,29]],'#5d6466')},{pad:24}));
dress('m2','Feed the furnace',(c,o)=>{stamp(c,'furnace',o.x,o.y,100,56,(d,w,h)=>{vpipe(d,16,-8,24,7,'#4d4a46');vpipe(d,84,-8,24,7,'#4d4a46');rr(d,0,-4,w,h+6,[26,26,2,2],'#3c3a3a');grain(d,'metal',0,-4,w,h+6,1);d.strokeStyle='#5d5954';d.lineWidth=2;d.stroke();for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;screw(d,50+Math.cos(a)*45,30+Math.sin(a)*28,1.6)}rr(d,18,12,64,40,[14,14,2,2],'#050303');d.strokeStyle='#7a746a';d.lineWidth=2.6;d.stroke()},{pad:16,tex:'metal',amt:.5});
  const g=T.p2?1:(T.fed||0)/3;c.save();c.beginPath();c.roundRect(o.x+20,o.y+14,60,37,[12,12,1,1]);c.clip();c.globalCompositeOperation='lighter';rglow(c,o.x+50,o.y+46,42,'255,'+(70+60*g|0)+',24',.3+.6*g);for(let i=0;i<7;i++){const x=o.x+25+i*8.4,h=(6+g*22)*(.7+.3*Math.sin(time*7+i*2));c.fillStyle='rgba(255,'+(110+i%2*70)+',40,.5)';c.beginPath();c.moveTo(x-6,o.y+51);c.quadraticCurveTo(x-3,o.y+51-h,x+Math.sin(time*6+i)*3,o.y+51-h*1.3);c.quadraticCurveTo(x+4,o.y+51-h*.6,x+6,o.y+51);c.fill()}c.restore();for(let i=0;i<5;i++)rect(c,o.x+26+i*11.5,o.y+16,2.6,35,'#141313');if(g>.1){c.save();c.globalCompositeOperation='lighter';rglow(c,o.x+50,o.y+60,90*g,'255,120,40',.3*g);c.restore()}});
dress('m4','Read the plinth',(c,o)=>stamp(c,'plinth',o.x,o.y,o.w,o.h,(d,w,h)=>{oval(d,w/2,h,w*.56,5,'rgba(0,0,0,.5)');block(d,3,30,w-6,40,'#7a7784','stone',1);block(d,-1,26,w+2,7,'#9590a0','stone',1);plate(d,11,44,38,14,'VI',9.4,'#8d8a7c');statue(d,w/2,28,1,'#b1acba',0);line(d,[[12,2],[48,2]],'#a98440',1.6);for(const x of[14,46]){line(d,[[x,2],[x-4,10]],'#8a6a34',.7);line(d,[[x,2],[x+4,10]],'#8a6a34',.7);oval(d,x,11,5.4,2,'#b98f42')}},{pad:24,tex:'stone',amt:.5}));
dress('m4','Study the scales',(c,o)=>{const t=clamp((sumPan()-6)*.25,-1,1),a=t*.3;stamp(c,'scalebase',o.x,o.y,100,56,(d,w,h)=>{oval(d,50,56,30,5,'rgba(0,0,0,.5)');block(d,30,48,40,8,'#7a7784','stone',1);rect(d,47.6,-8,5,57,'#a98440');rect(d,47.6,-8,1.4,57,'#ecd08a');brass(d,50,-10,4)},{pad:20});
  c.save();c.translate(o.x+50,o.y-4);c.save();c.rotate(a);line(c,[[-42,0],[42,0]],'#5c431b',4.4);line(c,[[-42,-.6],[42,-.6]],'#cfa856',2.6);c.restore();for(const s of[-1,1]){const x=Math.cos(a)*42*s,y=Math.sin(a)*42*s;line(c,[[x,y],[x-13,y+25]],'#b98f42',.8);line(c,[[x,y],[x+13,y+25]],'#b98f42',.8);c.fillStyle=T.p4?'#7fb48a':'#b98f42';c.beginPath();c.ellipse(x,y+25,15,4.6,0,0,Math.PI);c.fill();oval(c,x,y+25,15,3,T.p4?'#b3dcb8':'#e2bf74');if(s<0){rr(c,x-8,y+14,16,11,2,'#8b8a90');txt(c,'6',x,y+23,9,'#17171a',F_TEXT)}else{let q=0;WT.forEach((w,k)=>{if((T.pan||[])[k]){rr(c,x-11+q*8,y+25-(6+k*2.4),7,6+k*2.4,1,'#8b8a90');q++}})}}brass(c,0,0,3.4);c.restore();lampDot(c,o.x+50,o.y+52,!!T.p4,2)});
dress('m4','Place or remove a stone weight',(c,o,k)=>{const on=!!(T.pan||[])[k];stamp(c,'wslot'+k+on,o.x,o.y,36,30,(d,w,h)=>{oval(d,18,30,19,4,'rgba(0,0,0,.5)');block(d,0,12,w,18,'#68646f','stone',1);block(d,-1,8,w+2,7,'#8a8594','stone',1);oval(d,18,11.4,12,2.8,'#1b1920');if(on){poly(d,[[7,12],[10,-4],[26,-4],[29,12]],'#a3a1aa');grain(d,'stone',7,-4,22,16,1);ring(d,18,-5,3.4,3,'#77757d',2);txt(d,WT[k],18,9,12,'#141417',F_TEXT)}},{pad:12,tex:'stone',amt:.4})});
dress('m5','Read the chart',(c,o)=>pinned(c,'devchart',o,(d,w)=>{['A: 4 to 6 seconds','B: 7 to 9 seconds','C: 2 to 3.5 seconds'].forEach((s,i)=>txt(d,s,w/2,16+i*14,11,'#2c1a0c',F_TEXT))}));
dress('m5','Read the clock',(c,o)=>{stamp(c,'dkclock',o.x,o.y,80,50,d=>{const x=40,y=26;circ(d,x,y,26,'#1c1514');circ(d,x,y,24,'#8a6a34');circ(d,x,y,22,'#e8dfc8');for(let i=0;i<12;i++){const a=i*TAU/12;line(d,[[x+Math.sin(a)*21,y-Math.cos(a)*21],[x+Math.sin(a)*(i%3?18.6:16.6),y-Math.cos(a)*(i%3?18.6:16.6)]],'#1a120c',i%3?1:2)}[12,3,6,9].forEach((n,i)=>{const a=i*TAU/4;d.textBaseline='middle';txt(d,n,x+Math.sin(a)*12.4,y-Math.cos(a)*12.4+.5,7,'#1a120c',F_TEXT);d.textBaseline='alphabetic'})},{pad:6,lit:.2});const a=((time%12)/12)*TAU;c.save();c.translate(o.x+40,o.y+26);c.rotate(a);poly(c,[[-1.3,5],[0,-20],[1.3,5]],'#8f2a22');c.restore();brass(c,o.x+40,o.y+26,2)});
dress('m5',/^Use tray/,(c,o,k)=>{const t=(T.tr||[])[k]||{},ok=!!t.ok,on=t.s!=null;stamp(c,'tray'+k+ok,o.x,o.y,70,40,(d,w,h)=>{oval(d,w/2,h,w*.52,4,'rgba(0,0,0,.5)');carcass(d,w,h,16,'#6d5f5a',{k:'metal'});rr(d,5,0,w-10,21,3,'#ddd3c4');rr(d,8,2.4,w-16,16,2,ok?'#355244':'#4d2226');vgrad(d,8,2.4,w-16,16,[[0,'rgba(0,0,0,.4)'],[1,'rgba(255,200,180,.12)']]);plate(d,w/2-8,h-13,16,10,'ABC'[k],8.6)},{pad:8});
  if(on||ok){const e=on?clamp((time-t.s)/9,0,1):.6;c.save();c.globalAlpha=.95;rect(c,o.x+20,o.y+4,30,13,'#ded5c2');c.globalAlpha=Math.min(1,e*1.4);rect(c,o.x+22,o.y+5.4,26,10,'#4d4642');oval(c,o.x+35,o.y+10,2.6,3.4,'#b9ac9c');oval(c,o.x+35,o.y+15,6,3,'#2a2624');c.restore();if(on){const p=(time*1.4)%1;ring(c,o.x+35,o.y+10,8+p*18,3+p*6,'rgba(255,220,210,'+(1-p)*.4+')',.8)}}});
dress('m6','Read the chart',(c,o)=>pinned(c,'waterchart',o,(d,w,h)=>{for(let k=0;k<3;k++){const gx=34+k*66;line(d,[[gx+6,44],[gx+6,34]],'#3f5a2a',1.4);oval(d,gx+2,36,4,1.8,'#4c6e33',.5);oval(d,gx+10,36,4,1.8,'#4c6e33',-.5);for(let j=0;j<NEEDW[k];j++){const x=gx+j*12,y=21;d.fillStyle='#2c6a9c';d.beginPath();d.moveTo(x,y-8);d.bezierCurveTo(x+6,y,x+4.6,y+5,x,y+5);d.bezierCurveTo(x-4.6,y+5,x-6,y,x,y-8);d.fill();circ(d,x-1.4,y+1,1,'rgba(255,255,255,.6)')}if(k)line(d,[[gx-22,8],[gx-22,44]],'rgba(60,40,20,.4)',.7)}}));
dress('m6','Fill the watering can',(c,o)=>{stamp(c,'pump',o.x,o.y,44,44,(d,w,h)=>{oval(d,22,44,24,5,'rgba(0,0,0,.5)');rr(d,0,18,w,26,4,'#5d6a5f');grain(d,'stone',0,18,w,26,1);oval(d,22,20,19,6,'#12302f');oval(d,18,19,9,2,'rgba(170,220,215,.35)');vpipe(d,32,-18,40,4,'#4a5a4c');rect(d,14,-6,18,4,'#4a5a4c');rect(d,14,-6,4,9,'#4a5a4c');line(d,[[32,-16],[46,-24]],'#7d8a7c',3)},{pad:26});if((T.can||0)>0)stamp(c,'cann',o.x+6,o.y+4,20,20,d=>{rr(d,2,4,13,13,2,'#8a9aa0');line(d,[[15,8],[22,2]],'#8a9aa0',2.6);ring(d,8,3,5,4,'#8a9aa0',1.4)},{pad:6})});
dress('m6','Water the plant',(c,o,k)=>{const n=(T.pw||[])[k]||0,f=T.p6?1:0;stamp(c,'pot'+k+n+f,o.x,o.y,44,50,(d)=>{oval(d,22,50,20,5,'rgba(0,0,0,.5)');poly(d,[[7,30],[37,30],[33,50],[11,50]],'#97583a');grain(d,'stone',7,28,30,22,.9);hgrad(d,7,30,30,20,[[0,'rgba(0,0,0,.4)'],[.35,'rgba(255,220,190,.15)'],[1,'rgba(0,0,0,.45)']]);rr(d,5,26,34,6,2,'#a96745');oval(d,22,28,14,3,n?'#1c120c':'#4c3a2a');
    const h=8+n*9,lc=['#6d6a3a','#587a3c','#3f7d3c','#2f8a44'][n],r=rng(k+4);d.strokeStyle='#44602c';d.lineWidth=2;d.beginPath();d.moveTo(22,28);d.bezierCurveTo(20,28-h*.5,25,28-h*.8,22,28-h);d.stroke();for(let i=0;i<3+n*3;i++){const t=.3+.7*i/(2+n*3),s=i%2?1:-1,y=28-h*t,l=6+r()*4+n;oval(d,22+s*l*.8,y-1+(n?0:3),l*.8,2.4,shade(lc,(r()-.5)*.3),s*(n?-.4:.5))}if(f||n===NEEDW[k]){for(let i=0;i<5;i++)oval(d,22+Math.cos(i*TAU/5)*3.4,24-h+Math.sin(i*TAU/5)*2.8,3,2.2,['#b96a7c','#d9c27a','#a58ac0'][k],i*TAU/5);circ(d,22,24-h,2,'#5d3a1c')}},{pad:34})});
dress('m7',o=>o.w===28&&o.h===44,(c,o)=>{const seen=T.st?0:1,d=Math.hypot(player.x-o.x-14,player.y-14-o.y-22),near=d<74;oval(c,o.x+14,o.y+43,14,4,'rgba(0,0,0,.5)');stamp(c,'weeper'+near,o.x,o.y,28,44,(q)=>{block(q,3,39,22,5,'#74737a','stone',1);statue(q,14,41,.94,'#b5b4ba',!near);if(near){line(q,[[6,14],[-3,6],[-6,-2]],'#b5b4ba',3);line(q,[[22,14],[31,6],[34,-2]],'#a09fa6',3);oval(q,14,8.6,1.9,2.8,'#0b0b0e')}},{pad:16,tex:'stone',amt:.5});c.save();c.globalAlpha=.6;const p=(time*.4+o.x*.01)%1;circ(c,o.x+12.6,o.y+4+p*28,.8,'rgba(170,205,240,'+(1-p)+')');circ(c,o.x+15.6,o.y+2+((p+.5)%1)*28,.8,'rgba(170,205,240,'+(1-(p+.5)%1)+')');c.restore()});
dress('m8','Pick the vault lock',(c,o)=>{stamp(c,'vault'+!!T.p8,o.x,o.y,100,60,(d,w,h)=>{block(d,0,-4,w,h+4,'#6d6552','metal',1);circ(d,50,29,30,'#1d1a15');circ(d,50,28,28,'#8b826a');grain(d,'metal',20,-2,60,60,1);ring(d,50,28,24,24,'rgba(0,0,0,.5)',1.4);for(let i=0;i<12;i++)screw(d,50+Math.cos(i*TAU/12)*26,28+Math.sin(i*TAU/12)*26,1.5);if(T.p8){d.fillStyle='#040303';d.beginPath();d.arc(50,28,20,0,TAU);d.fill();}for(const x of[4,w-12])rect(d,x,16,8,26,'#4c4637')},{pad:8,tex:'metal',amt:.4});
  if(!T.p8){c.save();c.translate(o.x+50,o.y+28);c.rotate(Math.sin(time*.3)*.1);ring(c,0,0,12,12,'#4d3714',4);ring(c,0,0,12,12,'#cfa856',2.4);for(let i=0;i<5;i++)line(c,[[0,0],[Math.cos(i*TAU/5)*16,Math.sin(i*TAU/5)*16]],'#b98f42',2.4);brass(c,0,0,4.4);c.restore()}else lampDot(c,o.x+50,o.y+52,true,2)});
dress('m8','Open the lockbox',(c,o,k)=>stamp(c,'lockbox'+k,o.x,o.y,44,30,(d,w,h)=>{oval(d,22,30,23,4,'rgba(0,0,0,.5)');carcass(d,w,h,17,['#77694a','#5f6668','#7a5a3a'][k],{k:'metal',over:1});rr(d,16,h-16,12,11,2,'#a98440');circ(d,22,h-11.6,1.5,'#0d0905');rect(d,21.4,h-11.6,1.2,4,'#0d0905');for(const x of[4,w-4])screw(d,x,h-8,1.2);rect(d,14,4,16,2.4,'#2a2620')},{pad:6,tex:'metal'}));
dress('m9','Run the lift',(c,o)=>{const on=!!T.p9;stamp(c,'lift'+on+!!T.fuse+!!T.cw,o.x,o.y,100,56,(d,w,h)=>{block(d,0,-4,w,h+4,'#5b6260','metal',1);rect(d,8,4,84,h-6,'#050707');if(!on){for(let i=0;i<8;i++){line(d,[[10+i*11,4],[21+i*11,h-2]],'#8a928c',1.1);line(d,[[21+i*11,4],[10+i*11,h-2]],'#8a928c',1.1)}rect(d,48,4,4,h-6,'#6d756f')}else{for(const x of[40,60])rect(d,x,4,1.6,h-6,'#6d756f');vgrad(d,8,30,84,h-32,[[0,'rgba(0,0,0,0)'],[1,'rgba(60,110,100,.3)']])}rr(d,w-2,14,14,26,2,'#3b4240');rect(d,w+1,18,8,7,T.fuse?'#ddd5c2':'#0a0b0b');rect(d,w+1,28,8,8,T.cw?'#8b9092':'#0a0b0b')},{pad:18,tex:'metal'});lampDot(c,o.x+50,o.y-1,on,2.6)});
dress('base','Use the Unwinder',(c,o)=>{stamp(c,'unwind'+!!T.asm,o.x,o.y,100,50,(d,w,h)=>{carcass(d,w,h,18,OAK,{lift:2});panel(d,5,h-15,42,11);panel(d,53,h-15,42,11);rr(d,12,-12,76,14,2,'#6a4427');rect(d,15,-10,70,9,'#23394a');rr(d,12,1,76,27,2,T.asm?'#a5792f':'#5a4128');grain(d,'wood',12,1,76,27,.8);rr(d,16,4,68,20,1,'#160d07');if(T.asm){hgrad(d,22,8,46,11,[[0,'#6d4f1c'],[.3,'#f0d592'],[1,'#6d4f1c']]);const r=rng(5);for(let i=0;i<50;i++)circ(d,23+r()*44,9+r()*9,.6,'#4c3512');for(let i=0;i<16;i++)rect(d,23+i*2.8,19,1.9,4,'#c9ced0');line(d,[[88,14],[96,14],[96,6]],'#a98440',2.4);circ(d,96,5,2.6,'#6a4427')}},{pad:20});
  if(!T.asm)for(let i=0;i<10;i++){const got=(T.parts||[])[i],x=o.x+22+(i%5)*14,y=o.y+9+(i/5|0)*10;circ(c,x,y,3.4,'#0a0604');if(got){circ(c,x,y,2.6,i<4?'#e5c279':'#86d2d8');circ(c,x-.8,y-.8,.8,'#fff')}}});

/* ================= ART: THE MANOR FROM OUTSIDE =================
   One exterior, painted in layers, serves the title, the voicemail cards and both kinds of ending.
   Night keeps one window lit. Dawn puts the light out. */
function bareTree(c,x,y,l,a,w,n,r){
  const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.2)*l*.5,y+Math.sin(a+.2)*l*.5,x2,y2);c.stroke();
  if(n>0){const k=n>4?2:2+(r()>.6?1:0);for(let i=0;i<k;i++)bareTree(c,x2,y2,l*(.62+r()*.2),a+(i-(k-1)/2)*(.62+r()*.35)+(r()-.5)*.3,w*.64,n-1,r)}
}
/* the house itself: local box 300x220, ground at y=212 */
function manorFace(c,dawn){
  const st=dawn?'#4d4246':'#1c2129',rf=dawn?'#2f282f':'#0f1218',hi=dawn?'#d99a6c':'#7c8ca6',wn=dawn?'#8a6a5c':'#2b3645',r=rng(31);
  const wall=(x,y,w,h,k=0)=>{rect(c,x,y,w,h,shade(st,k));c.fillStyle='rgba(0,0,0,.22)';for(let j=0;j<h/5;j++)for(let i=0;i<w/9;i++)if(r()>.45)c.fillRect(x+i*9+(j%2)*4,y+j*5,8,.6);hgrad(c,x,y,w,h,[[0,rgba(hi,dawn?.28:.2)],[.3,rgba(hi,0)],[1,'rgba(0,0,0,.5)']]);vgrad(c,x,y,w,h,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.35)']])};
  const roof=p=>{poly(c,p,rf);c.save();poly(c,p);c.clip();let y0=1e9,y1=-1e9;p.forEach(q=>{y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});for(let y=y0;y<y1;y+=3.4)line(c,[[0,y],[300,y]],'rgba(255,255,255,.045)',.6);hgrad(c,p[0][0],y0,p[p.length-1][0]-p[0][0],y1-y0,[[0,rgba(hi,.22)],[.5,rgba(hi,0)]]);c.restore();line(c,p.slice(0,2),rgba(hi,.7),.9)};
  const win=(x,y,w,h,arch)=>{c.save();c.beginPath();if(arch){c.moveTo(x,y+h);c.lineTo(x,y+w*.6);c.quadraticCurveTo(x,y,x+w/2,y-w*.35);c.quadraticCurveTo(x+w,y,x+w,y+w*.6);c.lineTo(x+w,y+h);c.closePath()}else c.rect(x,y,w,h);c.fillStyle='#05070a';c.fill();c.clip();const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,rgba(wn,.95));g.addColorStop(.55,rgba(wn,.25));g.addColorStop(1,rgba(wn,0));c.fillStyle=g;c.fillRect(x,y-w,w,h+w);c.restore();rect(c,x+w/2-.4,y-w*.2,.8,h+w*.2,shade(st,-.3));rect(c,x,y+h*.45,w,.8,shade(st,-.3));rect(c,x-1.4,y+h,w+2.8,1.6,shade(st,.16))};
  const chim=(x,y,w,h)=>{wall(x,y,w,h,-.15);rect(c,x-1.5,y-2,w+3,3,shade(st,.1));for(let i=0;i<w/4;i++)rect(c,x+1+i*4,y-7,2.6,5,rf)};
  chim(92,34,9,40);chim(196,30,12,44);chim(262,74,8,34);
  /* wings behind, then the body, then the tower */
  wall(206,112,86,100,-.12);roof([[200,112],[222,78],[280,78],[298,112]]);
  wall(78,84,132,128);roof([[70,86],[98,44],[190,44],[218,86]]);
  wall(118,62,50,40,.05);roof([[112,66],[143,22],[174,66]]);win(137,48,12,22,1);
  for(const x of[84,188])roof([[x-3,70],[x+7,50],[x+17,70]]),wall(x,68,14,16,.06),win(x+4,71,6,10);
  for(const x of[86,104,170,188])win(x,104,10,24);for(const x of[86,104,170,188])win(x,146,10,30);
  for(const x of[216,238,260,278])win(x,122,9,22),win(x,162,9,26);
  win(137,96,12,24,1);
  /* porch */
  wall(124,148,40,64,.08);poly(c,[[118,150],[144,132],[170,150]],rf);line(c,[[118,150],[144,132]],rgba(hi,.7),.9);for(const x of[126,158])rect(c,x,152,4,60,shade(st,.14));
  rr(c,135,164,18,44,[9,9,0,0],'#050405');rect(c,136.4,170,7.2,38,dawn?'#3a2216':'#1a100c');for(let i=0;i<4;i++)rect(c,122-i*3,206+i*2,44+i*6,2.2,shade(st,.2-i*.05));
  /* tower */
  wall(24,66,46,146,.04);wall(20,60,54,9,.12);for(let i=0;i<7;i++)rect(c,21+i*7.7,55,4.6,6,shade(st,.1));roof([[18,58],[47,-8],[76,58]]);line(c,[[47,-8],[47,-24]],rf,1.2);poly(c,[[47,-22],[57,-19],[47,-16]],rf);
  win(40,124,13,28,1);win(40,170,13,26,1);
  /* ivy and one missing patch of roof */
  for(let i=0;i<120;i++){const x=196+r()*22-(i%3)*3,y=212-r()*r()*120;oval(c,x,y,2+r()*1.6,1.4,dawn?'#2c3524':'#0f1613',r()*3)}poly(c,[[240,86],[250,84],[254,96],[243,99]],'#050506');
}
const EXT={};
function exterior(dawn){
  const k=dawn?1:0;if(EXT[k])return EXT[k];const L=n=>{const cv=mkCv(n*2,H*2),c=cv.getContext('2d');c.setTransform(2,0,0,2,0,0);return[cv,c]};
  const[far,f]=L(W),[near2,n]=L(W),r=rng(77);
  /* hills */
  const hill=(c,y,a,s,top,bot)=>{const g=c.createLinearGradient(0,y-30,0,H);g.addColorStop(0,top);g.addColorStop(1,bot);c.fillStyle=g;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=6)c.lineTo(x,y+Math.sin(x*.009+s)*a+Math.sin(x*.027+s*2)*a*.25);c.lineTo(W,H);c.closePath();c.fill()};
  hill(f,228,16,2.2,dawn?'#5f4c56':'#17202b',dawn?'#33282f':'#0c1117');
  f.strokeStyle=f.fillStyle=dawn?'#43353f':'#121a23';f.lineCap='round';for(let i=0;i<26;i++){const x=r()*W,y=222+Math.sin(x*.009+2.2)*16,h=10+r()*18;poly(f,[[x-3-h*.1,y+6],[x,y-h],[x+3+h*.1,y+6]],dawn?'#43353f':'#121a23')}
  f.save();f.translate(318,64);manorFace(f,dawn);f.restore();
  hill(f,286,12,.4,dawn?'#3c3230':'#11161a',dawn?'#1c1615':'#06080a');
  /* drive from the gate to the door */
  const g=f.createLinearGradient(0,272,0,H);g.addColorStop(0,dawn?'#7d604e':'#29323a');g.addColorStop(1,dawn?'#4d3a30':'#151a1f');f.fillStyle=g;f.beginPath();f.moveTo(455,273);f.bezierCurveTo(468,292,372,304,392,326);f.bezierCurveTo(406,344,360,362,330,H);f.lineTo(520,H);f.bezierCurveTo(500,356,452,344,444,326);f.bezierCurveTo(436,306,492,296,469,273);f.closePath();f.fill();grain(f,'stone',300,272,230,112,.7);
  f.strokeStyle=dawn?'#1d1715':'#080b0e';f.lineCap='round';for(const[x,y,l,a,q]of[[292,276,26,-1.6,6],[632,288,34,-1.75,7],[262,284,16,-1.5,5]])bareTree(f,x,y,l,a,q*.8,6,rng(x));
  for(let i=0;i<15;i++){const x=250+r()*56,y=292+r()*26;f.save();f.translate(x,y);f.rotate((r()-.5)*.3);rr(f,-4,-9,8,11,[4,4,0,0],dawn?'#3d3532':'#141a1f');f.restore()}
  /* foreground: pillars, the open gate, grass */
  const dk1=dawn?'#120d0d':'#030405',e=dawn?'rgba(255,190,140,.3)':'rgba(140,165,200,.22)';
  for(const[x,s]of[[286,1],[556,-1]]){block(n,x-15,236,30,148,dawn?'#2a2120':'#10151a','stone',.9,1);block(n,x-19,228,38,10,dawn?'#332827':'#151b21','stone',.9);n.fillStyle=dk1;circ(n,x,216,11,dawn?'#2a2120':'#10151a');n.strokeStyle=e;n.lineWidth=1.2;n.beginPath();n.arc(x,216,11,3.4,5.2);n.stroke();
    n.save();n.translate(x+s*15,0);n.transform(s*.62,s*s*.1,0,1,0,0);const gw=104;n.strokeStyle=dk1;for(let i=0;i<=8;i++){const u=i/8,h=196+Math.sin(u*Math.PI*.5)*-22+20;line(n,[[u*gw,h],[u*gw,H]],dk1,i%8?2.2:4);poly(n,[[u*gw-2.6,h],[u*gw,h-9],[u*gw+2.6,h]],dk1)}for(const y of[234,300,352])line(n,[[0,y],[gw,y-4]],dk1,3);for(let i=0;i<4;i++){n.lineWidth=1.8;n.strokeStyle=dk1;n.beginPath();n.arc(13+i*26,266,9,0,5);n.stroke();n.beginPath();n.arc(13+i*26,284,6,3,8.6);n.stroke()}n.restore()}
  rr(n,268,268,36,15,1,dawn?'#6b4f2c':'#2c2a22');n.font='9px '+F_OLD;n.textAlign='center';n.fillStyle=dawn?'#1c1208':'#8f8b78';n.fillText('VANE',286,279);
  n.strokeStyle=dk1;n.lineCap='round';for(let i=0;i<420;i++){const x=r()*W,h=6+r()*20*(x>320&&x<530?.3:1);n.lineWidth=.8+r();n.beginPath();n.moveTo(x,H+2);n.quadraticCurveTo(x+(r()-.5)*6,H-h*.6,x+(r()-.5)*14,H-h);n.stroke()}
  bareTree(n,34,H+14,82,-1.36,15,7,rng(12));
  return EXT[k]={far,near:near2};
}
function skyFog(y,h,a,sp,sc,col){ /* one band of drifting mist */
  const p=ctx.createPattern(tile('mist'+col,()=>cloudTile(256,3,5,90,.42,.85,col)),'repeat');p.setTransform(new DOMMatrix().translate(time*sp,y).scale(sc,sc*.42));ctx.save();ctx.globalAlpha=a;ctx.fillStyle=p;ctx.fillRect(0,y,W,h);ctx.restore();
}
function drawTitle(){
  const c=ctx,E2=exterior(0),calm=OPT.calm,px=calm?0:Math.sin(time*.13)*3;
  vgrad(c,0,0,W,H,[[0,'#0a0f17'],[.45,'#1b2736'],[.7,'#39434b'],[1,'#12161a']]);
  for(let i=0;i<46;i++){const x=i*137.5%W,y=i*61.7%150;c.globalAlpha=.25+.25*Math.sin(time*.9+i*2);rect(c,x,y,.8,.8,'#dfe6ef')}c.globalAlpha=1;
  /* moon */
  rglow(c,560,62,150,'150,178,220',.34);circ(c,560,62,21,'#d9dcd6');c.save();c.beginPath();c.arc(560,62,21,0,TAU);c.clip();stain(c,536,38,48,48,'#6e7a88',.8,17,.5);c.restore();
  skyFog(0,200,.5,-5,2.6,'#2a3644');skyFog(20,160,.34,-9,1.6,'#0c1119');
  c.drawImage(E2.far,px*.4,0,W,H);
  /* the one lit window, and whoever is standing in it */
  const wx=318+47+px*.4,wy=64+96,on=time%23<21.4||Math.sin(time*40)>.2;
  if(on){c.save();c.beginPath();c.roundRect(wx-5.5,wy-13,11,24,[5.5,5.5,0,0]);c.clip();vgrad(c,wx-6,wy-14,12,26,[[0,'#f2b862'],[1,'#a9612a']]);const q=(time+6)%17;if(q>5){const s=clamp((q-5)/2,0,1)*clamp((17-q)/.2,0,1);c.globalAlpha=s*.95;c.fillStyle='#120a08';c.beginPath();c.ellipse(wx+.4,wy-3,2.3,3,0,0,TAU);c.fill();c.beginPath();c.moveTo(wx-4,wy+12);c.quadraticCurveTo(wx-3.6,wy,wx+.4,wy);c.quadraticCurveTo(wx+4.4,wy,wx+4.6,wy+12);c.fill();c.globalAlpha=1}rect(c,wx-.4,wy-13,.8,24,'#1a100a');rect(c,wx-6,wy-2,12,.8,'#1a100a');c.restore();c.save();c.globalCompositeOperation='lighter';rglow(c,wx,wy,46,'255,170,80',.4);c.restore()}
  skyFog(230,90,.5,6,2.2,'#93a3b4');
  c.save();c.globalCompositeOperation='source-over';c.drawImage(E2.near,-px,0,W,H);c.restore();
  skyFog(318,66,.34,11,2.8,'#93a3b4');
  /* the left side stays quiet for the menu */
  hgrad(c,0,0,360,H,[[0,'rgba(4,6,9,.9)'],[.55,'rgba(4,6,9,.62)'],[1,'rgba(4,6,9,0)']]);
  if(!calm)for(const q of DOTS){const x=(q.x-time*9*q.s%W+W)%W,y=(q.y+time*7*q.s)%H;c.globalAlpha=.16*q.z;circ(c,x,y,q.z*.9,'#c9d3de')}c.globalAlpha=1;
  c.drawImage(vig,0,0,W,H);finish();
}
/* a small walking figure, black against the sky */
function shade1(x,y,s,who,dir,al=1){ctx.save();ctx.globalAlpha=al;ctx.translate(x,y);ctx.scale(s,s);drawWalker(ctx,0,0,dir,time*9,true,who,false);ctx.restore()}
/* ================= ART: SURFACES FOR THE INTERFACE =================
   Puzzles and papers are made of the same wood, brass, stone and paper as the rooms.
   Each swatch is painted once and handed to style.css as a custom property. */
const SWATCH={
  walnut:['#3b2416','wood',.95],paper:['#d6c69c','paper',.6],brass:['#b8924c','metal',.45],iron:['#34373a','metal',.95],
  stone:['#57524a','stone',.95],leather:['#341a17','grit',.9],card:['#b9a778','paper',.8],linen:['#8f8468','cloth',.8]
};
function swatch(k){const[col,tx,a]=SWATCH[k],n=256,cv=mkCv(n,n),c=cv.getContext('2d');
  rect(c,0,0,n,n,col);grain(c,tx,0,0,n,n,a,0,0,0,1);const pale=k==='paper'||k==='card'||k==='brass';stain(c,0,0,n,n,pale?'#7a5426':'#1a0f08',pale?.16:.34,k.length*7+3,1);return cv}
for(const k in SWATCH)try{const cv=swatch(k);TILE['sw-'+k]=cv;document.documentElement.style.setProperty('--tx-'+k,'url('+cv.toDataURL('image/jpeg',.86)+')')}catch(e){}

/* ---------- pieces shared by the puzzle canvases ---------- */
/* lay a swatch over a rect on any canvas */
function cover(c,k,x,y,w,h,sc=.5){const p=c.createPattern(TILE['sw-'+k]||(TILE['sw-'+k]=swatch(k)),'repeat');p.setTransform(new DOMMatrix().scale(sc));c.fillStyle=p;c.fillRect(x,y,w,h)}
/* darken towards the edges, as if one lantern lit the table */
function pool1(c,w,h,x,y,r){const g=c.createRadialGradient(x,y,r*.2,x,y,r);g.addColorStop(0,'rgba(255,206,140,.16)');g.addColorStop(.5,'rgba(0,0,0,.1)');g.addColorStop(1,'rgba(0,0,0,.72)');c.fillStyle=g;c.fillRect(0,0,w,h)}
const ROMAN=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
/* an enamel clock face in a worn brass ring, 300 x 300, baked once */
const faceArt=()=>tile('clockface',()=>{
  const cv=mkCv(600,600),c=cv.getContext('2d');c.scale(2,2);c.translate(150,150);
  const ringG=(r0,r1,a,b)=>{const g=c.createLinearGradient(-r1,-r1,r1,r1);g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,a);c.fillStyle=g;c.beginPath();c.arc(0,0,r1,0,TAU);c.arc(0,0,r0,0,TAU,true);c.fill()};
  circ(c,0,0,147,'#1b1209');ringG(128,146,'#d9b467','#5d431b');ringG(124,130,'#3d2a10','#e6c681');
  circ(c,0,0,125,'#d8ccab');
  c.save();c.beginPath();c.arc(0,0,125,0,TAU);c.clip();grain(c,'paper',-130,-130,260,260,.8);stain(c,-130,-130,260,260,'#6b4a24',.55,17,.9);
  const g=c.createRadialGradient(-26,-34,20,0,0,128);g.addColorStop(0,'rgba(255,250,232,.4)');g.addColorStop(.7,'rgba(120,84,40,.06)');g.addColorStop(1,'rgba(50,30,12,.62)');c.fillStyle=g;c.fillRect(-130,-130,260,260);
  c.strokeStyle='rgba(60,42,26,.5)';c.lineWidth=.8;c.beginPath();c.moveTo(44,-112);c.lineTo(30,-70);c.lineTo(39,-44);c.lineTo(22,-12);c.moveTo(30,-70);c.lineTo(12,-58);c.moveTo(39,-44);c.lineTo(60,-36);c.stroke();c.restore();
  for(let i=0;i<60;i++){c.save();c.rotate(i*TAU/60);rect(c,i%5?-.5:-1.3,-120,i%5?1:2.6,i%5?5:9,'#2b1e12');c.restore()}
  c.strokeStyle='rgba(43,30,18,.6)';c.lineWidth=.7;for(const r of[121,113,74]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
  c.fillStyle='#22170d';c.font='26px '+F_OLD;c.textAlign='center';c.textBaseline='middle';
  for(let h=0;h<12;h++){c.save();c.rotate(h*TAU/12);c.translate(0,-93);if(h>3&&h<9)c.rotate(Math.PI);c.fillText(ROMAN[h],0,1);c.restore()}
  c.font='italic 11px '+F_OLD;c.fillText('Vane',0,-44);return cv;
});
/* blued-steel clock hands */
function clockHand(c,deg,len,w,held){
  c.save();c.translate(150,150);c.save();c.translate(2.5,3.5);c.rotate(deg*Math.PI/180);c.globalAlpha=.35;handPath(c,len,w);c.fillStyle='#000';c.fill();c.restore();
  c.rotate(deg*Math.PI/180);const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,held?'#8a5a24':'#2e2c33');g.addColorStop(.5,held?'#5c3812':'#111015');g.addColorStop(1,'#08070a');handPath(c,len,w);c.fillStyle=g;c.fill();
  if(held){c.strokeStyle='rgba(242,206,132,.9)';c.lineWidth=1.4;c.stroke()}c.restore();
}
function handPath(c,l,w){c.beginPath();c.moveTo(-w*.5,16);c.lineTo(-w*.34,-l*.5);c.arc(0,-l*.62,w*1.15,2.2,TAU+.95);c.lineTo(w*.34,-l*.5);c.lineTo(w*.5,16);c.closePath();c.moveTo(-w*.5,-l*.72);c.lineTo(0,-l);c.lineTo(w*.5,-l*.72);c.closePath()}
/* Generated by art-source/pack_rooms.py. See 11-painted-rooms.js for what the lists mean. */
const PAINTED={
archive:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["open",600,154,40,90,0,0,0],["you",532,0,64,68,0,80,0],["f1",96,2,64,62,2,208,0],["f3",96,2,64,62,2,336,0],["f2",96,2,64,62,2,464,0],["f0",96,2,64,62,2,592,0],["f4",96,2,64,62,2,720,0]],"m":[[244,94,198,104,48,0,0]],"l":[[112.0,201.9]]},
attic:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["crayon",196,294,42,26,0,652,0],["t00",260,188,24,34,2,448,0],["t01",264,190,30,36,2,252,0],["t02",260,194,24,40,2,136,0],["t03",248,190,32,36,2,312,0],["t10",324,184,18,42,2,68,0],["t11",320,188,36,36,2,376,0],["t12",322,186,18,48,2,0,0],["t13",310,186,34,38,2,184,0],["t20",384,186,16,42,2,104,0],["t21",376,194,38,28,2,496,0],["t22",384,186,16,48,2,36,0],["t23",368,194,40,28,2,572,0]],"m":[[144,398,96,64,50,0,0],[240,248,200,48,38,128,0],[240,308,200,48,38,224,0],[240,368,200,48,38,320,0]],"l":[]},
base:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["asm",100,194,60,26,0,0,0]],"m":[[132,146,0,348,228,0,0],[250,78,190,104,62,696,0]],"l":[]},
cellar:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["safe",44,32,104,132,0,720,324],["altar",204,20,234,162,0,0,0],["c0",134,90,180,160,1,468,0],["c1",198,90,180,160,1,828,0],["c2",262,90,180,160,1,0,324],["c3",326,90,180,160,1,360,324]],"m":[[112,54,60,60,54,164,0],[124,234,74,172,54,284,0],[210,216,172,18,42,700,0],[210,280,172,18,42,736,0],[210,344,172,18,42,772,0],[210,408,172,18,42,808,0],[152,498,84,82,70,0,0],[310,520,260,36,52,628,0]],"l":[]},
cells:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["c0",94,4,76,106,0,0,0],["c1",204,4,74,106,0,152,0],["c2",314,4,74,106,0,300,0],["c3",424,4,76,106,0,448,0]],"m":[[326,44,254,38,74,0,0],[312,518,270,40,36,76,0]],"l":[]},
contain:{"f":["night","lit","mask"],"s":[],"m":[[140,78,88,94,54,0,0],[234,248,188,104,48,188,0]],"l":[]},
core:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["seals",90,0,432,98,0,0,0]],"m":[[110,88,62,40,50,152,0],[110,188,62,40,50,232,0],[110,388,62,40,50,312,0],[110,488,62,40,50,392,0],[166,58,94,38,74,0,0],[326,544,254,38,74,76,0],[142,470,94,36,50,472,0]],"l":[]},
corr:{"f":["night","lit","bits-night","bits-lit"],"s":[["cand",0,110,250,260,1,0,0],["n1",22,170,28,28,0,880,520],["n3",22,170,28,28,0,936,520],["sib",100,324,440,60,0,0,520],["scr",310,314,40,28,0,992,520],["door",120,2,80,68,2,500,0]],"m":[],"l":[]},
ctrl2:{"f":["night","lit"],"s":[],"m":[],"l":[]},
dining:{"f":["night","lit","mask"],"s":[],"m":[[172,232,116,24,54,800,0],[172,308,116,24,54,848,0],[172,384,116,24,52,896,0],[240,194,172,252,68,296,0],[276,232,234,24,40,992,0],[276,308,234,24,42,944,0],[276,384,234,24,40,1040,0],[108,536,4,48,78,200,0],[104,54,0,100,84,0,0]],"l":[[226.4,190.3],[257.6,190.3],[288.8,191.5],[320.0,189.5],[351.2,190.9],[382.4,190.9],[413.6,191.2]]},
dining2:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["hand",122,290,36,20,0,68,0],["key",500,300,28,18,0,140,0],["plate",330,316,34,28,0,0,0]],"m":[[172,232,116,24,54,876,0],[172,308,116,24,54,924,0],[172,384,116,24,52,972,0],[240,194,172,252,68,372,0],[276,232,234,24,40,1068,0],[276,308,234,24,42,1020,0],[276,384,234,24,40,1116,0],[108,536,4,48,78,200,0],[104,54,0,100,84,0,0],[296,44,224,38,74,296,0],[292,520,254,36,40,1164,0]],"l":[]},
e1:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["copen",50,258,66,124,0,0,0],["cempty",50,258,66,124,0,132,0]],"m":[[196,30,102,580,100,0,228],[282,30,188,580,100,0,428],[342,54,262,58,114,0,0],[342,54,262,58,114,116,0]],"l":[]},
e2:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["hopen",294,296,56,82,0,0,0],["hempty",294,296,56,82,0,112,0]],"m":[[350,298,300,46,72,0,0],[350,298,300,46,72,92,0]],"l":[]},
e3:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["copen",66,312,118,44,0,0,0],["cempty",66,312,118,44,0,236,0]],"m":[[184,198,138,64,46,248,0],[280,422,208,70,68,108,0],[258,30,142,54,118,0,0]],"l":[]},
e4:{"f":["night","lit","bits-night","bits-lit"],"s":[["hopen",154,20,52,60,0,0,0],["hempty",154,20,52,60,0,104,0],["rub0",130,186,22,16,2,312,0],["rub1",128,184,24,20,2,264,0],["rub2",126,180,28,28,2,208,0]],"m":[],"l":[]},
foyer:{"f":["night","lit","eyes-night","eyes-lit","props-night","props-lit"],"s":[],"m":[],"l":[[271.5,32]]},
foyer2:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["hall",470,0,86,88,0,0,0],["b1",172,282,48,30,0,412,0],["b2",392,312,48,30,0,508,0],["rock0",80,280,24,52,2,172,0],["rock1",80,280,24,52,2,220,0],["rock2",80,280,24,52,2,268,0],["rock3",80,282,24,50,2,364,0],["rock4",80,282,24,52,2,316,0]],"m":[[330,512,280,48,58,0,0]],"l":[]},
hallM:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["statue",34,134,62,108,0,512,0],["key",420,198,28,18,0,792,0],["pl0",116,210,128,146,0,0,0],["pl1",396,210,128,146,0,256,0],["p0",242,326,26,24,0,636,0],["p1",562,286,26,24,0,688,0],["p2",62,316,26,24,0,740,0]],"m":[[235,38,138,54,100,0,0,"statue"],[240,398,184,74,58,108,0]],"l":[]},
hallR:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["aside",144,116,56,98,0,0,0],["p0",242,326,26,24,0,112,0],["p1",562,286,26,24,0,164,0],["p2",62,316,26,24,0,216,0]],"m":[[206,148,122,48,86,0,0]],"l":[]},
heart2:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["t0",282,232,18,12,0,264,0],["t1",300,232,18,12,0,300,0],["t2",320,232,16,12,0,336,0],["t3",338,232,18,12,0,368,0],["placed",278,226,82,24,0,100,0],["mara",90,78,50,80,2,0,0]],"m":[[132,146,0,348,226,0,0],[180,76,32,68,152,696,0],[270,278,228,84,44,832,0]],"l":[]},
lab:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["k0",232,18,28,36,0,120,0],["k1",276,18,28,36,0,176,0],["k2",320,18,28,36,0,232,0],["k3",364,18,28,36,0,288,0],["bA",68,24,20,38,2,0,0],["bB",498,296,20,38,2,40,0],["bC",198,24,20,38,2,80,0]],"m":[[220,288,156,114,66,0,0],[216,408,164,40,52,228,0],[244,94,194,104,52,308,0]],"l":[]},
library:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["b0",66,16,34,40,0,0,0],["b1",108,16,34,40,0,68,0],["b2",150,16,34,40,0,136,0],["b3",192,16,34,40,0,204,0],["out",492,16,28,40,0,272,0],["gap",492,16,28,36,0,328,0]],"m":[[224,94,168,124,58,136,0],[252,434,174,68,76,0,0]],"l":[[198.0,176.4]]},
library2:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["hand",184,288,28,20,0,76,0],["card",402,310,38,32,0,0,0]],"m":[[224,94,168,124,58,212,0],[252,434,174,68,76,0,0],[306,44,234,38,74,136,0],[142,500,106,36,38,460,0],[252,228,220,44,34,532,0]],"l":[]},
m0:{"f":["night","lit"],"s":[],"m":[],"l":[]},
m1:{"f":["night","lit","bits-night","bits-lit"],"s":[["lit0",280,20,14,16,0,200,0],["lit1",302,20,14,16,0,228,0],["lit2",324,20,14,16,0,256,0],["lit3",346,20,14,16,0,284,0],["mopen",300,40,50,46,0,0,0],["mempty",300,40,50,46,0,100,0]],"m":[],"l":[]},
m10:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["music",556,296,36,26,0,0,0]],"m":[[306,44,234,38,74,0,0],[166,558,94,38,74,76,0],[132,184,102,28,30,152,0]],"l":[]},
m2:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["fire0",230,6,180,150,1,0,0],["fire1",230,6,180,150,1,360,0],["fire2",230,6,180,150,1,720,0],["fire3",230,6,180,150,1,0,300]],"m":[[320,56,266,82,60,0,0]],"l":[]},
m3:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["lamp",308,0,24,24,2,0,0]],"m":[[166,546,94,38,74,0,0]],"l":[]},
m4:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["aH",46,32,128,136,0,356,320],["a1",46,32,128,136,0,612,320],["a2",46,32,128,136,0,868,320],["tl",362,0,178,160,0,0,0],["tr",362,0,178,160,0,356,0],["dA",362,0,178,160,0,712,0],["dB",362,0,178,160,0,0,320],["w0",154,192,28,26,0,1180,320],["w1",236,194,24,24,0,48,640],["w2",414,190,28,30,0,1124,320],["w3",496,192,24,26,0,0,640]],"m":[[160,78,66,64,96,0,0],[160,78,66,64,96,128,0,"aH"],[160,78,66,64,96,256,0,"a1"],[160,78,66,64,96,384,0,"a2"],[146,406,76,88,72,856,0],[146,408,72,86,76,512,0,"tl"],[146,408,72,86,76,684,0,"tr"],[146,402,76,96,72,1032,0,"dA"],[146,402,76,96,72,0,192,"dB"],[230,148,198,40,34,192,192],[230,160,196,16,18,552,192,"w0"],[230,228,198,40,34,272,192],[230,242,198,12,14,616,192,"w1"],[230,408,198,40,34,352,192],[230,418,194,20,20,512,192,"w2"],[230,488,198,40,34,432,192],[230,500,198,16,16,584,192,"w3"]],"l":[[178.0,49.6],[218.0,47.7],[258.0,46.1],[378.0,48.6]]},
m5:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["print",130,170,30,18,2,0,0],["blank",130,170,30,18,2,60,0]],"m":[[210,108,168,74,44,0,0],[210,298,168,74,44,148,0],[210,488,168,74,44,296,0]],"l":[]},
m6:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["purple1",76,84,58,56,0,732,484],["purple2",76,64,58,76,0,944,324],["purple3",76,44,58,96,0,900,0],["purple4",56,98,88,80,0,0,324],["white1",136,90,70,50,0,848,484],["white2",136,72,70,68,0,180,484],["white3",136,62,70,78,0,664,324],["white4",126,98,90,80,0,176,324],["blue1",380,98,66,48,0,1128,484],["blue2",380,78,66,68,0,320,484],["blue3",380,66,66,80,0,356,324],["blue4",366,104,90,72,0,0,484],["red1",454,84,70,48,0,0,628],["red2",454,64,70,68,0,452,484],["red3",454,56,70,76,0,1060,324],["red4",440,92,92,88,0,1016,0],["yellow1",530,90,70,50,0,988,484],["yellow2",530,72,70,68,0,592,484],["yellow3",530,62,70,78,0,804,324],["yellow4",520,98,88,80,0,488,324],["cmp1",166,0,150,162,0,0,0],["cmp2",166,0,150,162,0,300,0],["cmp3",166,0,150,162,0,600,0],["can",86,320,30,24,2,140,628]],"m":[[334,58,262,54,76,244,0],[150,78,104,44,72,436,0],[150,82,102,48,32,552,288],[150,88,90,34,42,148,288,"purple1"],[150,88,68,32,62,176,156,"purple2"],[150,82,50,40,78,0,0,"purple3"],[150,60,102,80,72,524,0,"purple4"],[150,150,108,42,68,1004,0],[150,142,104,60,32,648,288],[150,150,96,44,38,216,288,"white1"],[150,152,78,40,54,804,156,"white2"],[150,154,66,44,66,1168,0,"white3"],[150,132,104,80,70,684,0,"white4"],[150,388,110,48,66,0,156],[150,384,110,58,32,768,288],[150,392,102,42,36,468,288,"blue1"],[150,394,84,38,54,884,156,"blue2"],[150,396,72,40,64,96,156,"blue3"],[150,372,110,80,62,240,156,"blue4"],[150,466,102,42,74,352,0],[150,460,96,58,32,884,288],[150,472,88,38,38,304,288,"red1"],[150,474,70,34,54,960,156,"red2"],[150,468,62,42,62,400,156,"red3"],[150,446,98,82,78,80,0,"red4"],[150,544,108,40,68,1088,0],[150,534,104,60,32,1000,288],[150,542,94,44,38,380,288,"yellow1"],[150,544,76,40,54,1028,156,"yellow2"],[150,546,68,44,62,484,156,"yellow3"],[150,524,104,80,70,844,0,"yellow4"],[100,204,64,74,52,1108,156],[100,204,64,74,50,0,288,"cmp1"],[100,212,46,58,62,572,156,"cmp2"],[100,212,46,58,62,688,156,"cmp3"]],"l":[]},
m7:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["crank",554,294,40,26,0,456,0],["box0",542,272,56,48,0,344,0],["box1",542,258,56,68,0,64,0],["box2",542,258,56,68,0,176,0],["st0",130,128,28,68,2,288,0],["st1",128,128,32,78,2,0,0]],"m":[[318,546,278,48,38,192,0,"box0"],[318,546,262,48,58,0,0,"box1"],[318,546,262,48,58,96,0,"box2"]],"l":[]},
m8:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["open",336,0,130,116,0,0,0],["axle",336,0,130,116,0,260,0],["c0",82,66,60,32,0,1064,0],["o0",82,52,60,44,0,520,0],["e0",82,52,60,30,0,240,232],["c1",142,66,60,32,0,0,232],["o1",142,52,60,44,0,640,0],["e1",142,52,60,30,0,360,232],["c2",202,66,60,32,0,120,232],["o2",202,52,60,44,0,760,0],["e2",202,52,60,30,0,480,232],["down",274,340,92,44,0,880,0]],"m":[[100,88,72,48,30,288,0],[100,88,70,48,22,576,0,"c0"],[100,88,56,48,36,0,0,"o0"],[100,88,56,48,22,672,0,"e0"],[100,148,72,48,30,384,0],[100,148,70,48,22,768,0,"c1"],[100,148,56,48,36,96,0,"o1"],[100,148,56,48,22,864,0,"e1"],[100,208,72,48,30,480,0],[100,208,70,48,22,960,0,"c2"],[100,208,56,48,36,192,0,"o2"],[100,208,56,48,22,1056,0,"e2"]],"l":[]},
m9:{"f":["night","lit","bits-night","bits-lit"],"s":[["gone",318,0,162,126,0,0,0],["gate",318,0,162,126,0,324,0],["fuse1",446,28,16,10,0,1088,0],["cw1",446,38,14,12,0,1060,0],["kopen",436,42,34,40,0,648,0],["kempty",436,42,34,40,0,716,0],["cw",78,292,32,30,0,784,0],["fuse",518,108,32,22,0,904,0],["rub0",130,186,22,16,2,1016,0],["rub1",128,184,24,20,2,968,0],["rub2",126,180,28,28,2,848,0]],"m":[],"l":[]},
machine:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["crystal",134,186,22,26,2,0,0]],"m":[[132,146,0,348,226,0,0],[200,278,152,84,50,772,0],[220,130,196,30,28,1004,0],[280,200,256,30,28,1064,0],[280,450,256,30,28,1124,0],[220,510,196,30,28,1184,0],[336,58,264,38,74,696,0],[142,522,88,32,46,940,0]],"l":[]},
mstairs:{"f":["night","lit"],"s":[],"m":[],"l":[]},
nursery:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["west",0,154,40,90,0,0,0],["east",596,152,28,84,0,80,0],["six",122,232,38,24,0,436,0],["teddy",428,248,30,38,2,376,0],["rock0",80,278,24,52,2,136,0],["rock1",80,280,24,52,2,184,0],["rock2",80,280,24,52,2,232,0],["rock3",80,282,24,52,2,280,0],["rock4",80,284,24,50,2,328,0]],"m":[[110,78,54,74,58,168,0],[330,478,286,74,46,612,0],[134,298,86,60,50,316,0],[220,466,156,84,66,0,0],[274,94,228,88,48,436,0]],"l":[]},
observe:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["empty",206,8,228,50,0,0,0]],"m":[[206,68,148,64,60,0,0]],"l":[]},
playroom:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["d0",348,18,24,32,0,188,0],["d1",360,18,24,34,0,0,0],["d2",374,18,24,34,0,48,0],["d3",386,18,22,34,0,96,0],["d4",398,18,24,34,0,140,0]],"m":[[120,78,58,104,64,260,0],[114,226,50,78,66,0,0],[330,478,286,74,46,468,0],[290,98,248,84,42,616,0],[176,538,120,52,66,156,0]],"l":[]},
radio:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["tuned",262,150,116,76,0,0,0]],"m":[[220,282,144,76,70,76,0],[166,558,94,38,74,0,0],[312,70,254,34,58,228,0]],"l":[]},
records:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["tape",496,298,38,22,0,0,0]],"m":[[244,94,198,104,48,0,0]],"l":[]},
seance:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["sixth",288,278,34,44,0,320,340],["f0",240,90,160,170,1,0,0],["f1",302,120,160,170,1,320,0],["f2",282,176,160,170,1,640,0],["f3",198,176,160,170,1,960,0],["f4",178,120,160,170,1,0,340],["c1",316,160,10,16,2,388,340],["c2",316,160,10,16,2,408,340],["c3",316,160,10,16,2,428,340],["c4",316,160,10,16,2,448,340],["c5",316,160,10,16,2,468,340]],"m":[[148,308,110,24,44,328,0],[190,378,150,28,48,216,0],[272,352,242,28,40,376,0],[272,260,242,28,40,432,0],[190,234,150,28,48,272,0],[316,292,282,26,36,488,0,"sixth"],[238,266,164,108,62,0,0],[186,312,166,16,24,540,0],[216,374,196,16,24,572,0],[272,354,252,16,24,604,0],[272,270,252,16,24,636,0],[216,250,196,16,24,668,0]],"l":[]},
study:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["p3",422,286,26,24,0,0,0],["shard",400,298,30,22,0,52,0]],"m":[[240,148,184,114,58,0,0]],"l":[]},
tanks:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["vent",260,180,106,140,0,0,0]],"m":[[184,126,150,32,38,0,0],[184,226,150,32,38,64,0],[184,326,150,32,38,128,0],[184,426,150,32,38,192,0],[280,298,238,44,38,256,0]],"l":[]},
thresh:{"f":["night","lit","bits-night","bits-lit","mask"],"s":[["seals",272,0,96,88,0,0,0],["s0",146,114,30,30,0,224,0],["u0",306,64,4,46,0,192,0],["v0",156,160,154,18,0,408,0],["s1",304,114,32,30,0,284,0],["u1",316,64,8,46,0,200,0],["s2",464,114,30,30,0,348,0],["u2",330,64,4,46,0,216,0],["v2",330,160,154,18,0,716,0]],"m":[[160,128,116,64,46,0,0],[160,288,116,64,46,128,0],[160,448,116,64,46,256,0]],"l":[]},
whisper:{"f":["night","lit","mask"],"s":[],"m":[[214,300,160,24,48,188,0],[140,78,78,94,64,0,0]],"l":[]},
};
/* ================= ART: PAINTED ROOMS =================
   Every room is a pair of pre-rendered paintings (made by art-source/, see docs/VISUAL-STYLE-GUIDE.md): the room by
   night, and the same room as her lantern would show it. Each frame the second is cut to the lantern's reach and
   added to the first. PAINTED (10-painted-data.js, generated) lists, for each room:
     f  its picture files            s  pieces that change: [name,x,y,w,h,glow,sheetX,sheetY]
     m  outlines of furniture she can walk behind: [baseY,x,y,w,h,sheetX,sheetY,onlyWithState]
     l  flames: [x,y]
   PSTATE says when a piece shows. LIVE lists the objects that are still drawn in code, because they move or carry a
   clue that changes. If a picture cannot be loaded, the room falls back to the drawn version. */
const PSTATE={},PVAR={},LIVE={},PMORE={};
const PIMG={},ART={};let artLeft=0,artBad=false;
for(const n of['heroine-amb','heroine-lamp']){const i=new Image();artLeft++;i.onload=()=>{artLeft--};i.onerror=()=>{artBad=true};i.src='assets/'+n+'.webp';ART[n]=i}
function paintLoad(id){
  if(PIMG[id]||!PAINTED[id])return PIMG[id];
  const r=PIMG[id]={left:0,bad:false,t:0};
  for(const n of PAINTED[id].f){const i=new Image();r.left++;i.onload=()=>{r.left--};i.onerror=()=>{r.bad=true};i.src='assets/'+id+'-'+n+'.webp';r[n]=i}
  return r;
}
/* keep this room and the ones behind its doors; let the rest go */
let paintAt='';
function paintNear(){
  if(paintAt===roomId)return;paintAt=roomId;
  const near=new Set([roomId,...((ROOMS[roomId]||{objs:[]}).objs.map(o=>o.to).filter(Boolean))]);
  if(chapter===3&&T.held!=null)near.add('lab'); /* carried glass uses the lab sheets */
  for(const id in PIMG)if(!near.has(id)){for(const n of PAINTED[id].f)PIMG[id][n].removeAttribute('src');delete PIMG[id]} /* phones are short of memory */
  paintLoad(roomId);const go=()=>{if(paintAt===roomId)near.forEach(paintLoad)};if(PIMG[roomId]&&PIMG[roomId].left)setTimeout(go,400);else go();
}
/* 1 ready, 0 still loading, -1 not painted */
function paintState(){
  if(!PAINTED[roomId]||artBad)return -1;paintNear();const r=paintLoad(roomId);
  if(r.bad)return -1;if(!r.left&&!artLeft)return 1;
  r.t=r.t||performance.now();return performance.now()-r.t>4000?-1:0;
}
/* where her flame is, from her feet, for each direction */
const HLAMP={down:[-12,-20],right:[8.5,-18],up:[12,-32],left:[-8.5,-35]};
const HDIR={down:0,right:1,up:2,left:3};
const LITC=mkCv(W*2,H*2),ltx=LITC.getContext('2d'),LIVEC=mkCv(W*2,H*2),lvx=LIVEC.getContext('2d'),FIG=mkCv(400,440),fgx=FIG.getContext('2d');
const DUSK='rgba(5,6,9,.8)',WARM='rgba(26,13,4,.3)';
/* your copy: the same girl, drained and cold */
function coldHer(){const a=ART['heroine-lamp'],v=mkCv(a.width,a.height),c=v.getContext('2d');c.drawImage(a,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(40,74,84,.62)';c.fillRect(0,0,v.width,v.height);return ART['heroine-cold']=v}
function heroine(c,img,x,y,dir,step,moving){
  const f=moving?Math.floor((step%TAU)/TAU*12+12)%12:12+Math.floor(time*1.5%6);
  c.drawImage(ART[img]||coldHer(),f*96,HDIR[dir]*152,96,152,x-24,y-64,48,76);
}
function herShade(c,x,y){const g=c.createRadialGradient(0,0,1,0,0,15);g.addColorStop(0,'rgba(4,3,3,.62)');g.addColorStop(.5,'rgba(4,3,3,.34)');g.addColorStop(1,'rgba(4,3,3,0)');c.save();c.translate(x,y-3);c.scale(1,.55);c.fillStyle=g;c.fillRect(-15,-15,30,30);c.restore()}
/* someone standing in the room, cut by the furniture that is nearer to us */
function standing(c,y,x,fn,tint){
  const X=Math.round(x)-100,Y=Math.round(y)-160,g=fgx;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,400,440);g.setTransform(2,0,0,2,-2*X,-2*Y);
  g.save();fn(g);g.restore();
  if(tint){g.globalCompositeOperation='source-atop';g.fillStyle=tint;g.fillRect(X,Y,200,220)}
  g.globalCompositeOperation='destination-out';
  for(const m of PAINTED[roomId].m)if(m[0]>y&&m[1]<X+200&&m[1]+m[3]>X&&m[2]<Y+220&&m[2]+m[4]>Y&&(!m[7]||pieceOn(m[7],true)))g.drawImage(PIMG[roomId].mask,m[5],m[6],m[3]*2,m[4]*2,m[1],m[2],m[3],m[4]);
  c.drawImage(FIG,X,Y,200,220);
}
const pieceOn=(n,mask=false)=>{const f=(PSTATE[roomId]||{})[n];return !!(f&&f(mask))};
/* k: 0 the night painting, 1 the lantern painting */
function paintBack(c,k){
  const r=PIMG[roomId],t=k?'lit':'night',v=!k&&PVAR[roomId]&&PVAR[roomId]();
  c.drawImage(r[v||t],0,0,W,H);
  for(const s of PAINTED[roomId].s)if(s[5]!==2&&pieceOn(s[0])){
    if(s[5]){c.globalCompositeOperation='lighten';if(!OPT.calm)c.globalAlpha=.9+.06*Math.sin(time*8.3+s[1])+.04*Math.sin(time*13.7+s[2])}
    c.drawImage(r['bits-'+t],s[6],s[7],s[3]*2,s[4]*2,s[1],s[2],s[3],s[4]);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  if(PMORE[roomId]&&PMORE[roomId].back)PMORE[roomId].back(c,k);
  chalkMarks(c,k);
}
/* draw a cut-out piece; x,y move it from where it was painted */
function piece(c,k,n,x=0,y=0,id=roomId){const s=PAINTED[id].s.find(q=>q[0]===n);if(s)c.drawImage(PIMG[id]['bits-'+(k?'lit':'night')],s[6],s[7],s[3]*2,s[4]*2,s[1]+x,s[2]+y,s[3],s[4])}
/* engraved or chalked lettering, dim by night */
function letters(c,k,t,x,y,size,col,font,night=.3){c.save();c.globalAlpha=k?1:night;txt(c,t,x,y,size,col,font);c.restore()}
const liveObj=o=>{const L=LIVE[roomId];if(!L||!o.draw||!visO(o))return false;const t=typeof o.label==='function'?o.label():o.label||'';return L.test?L.test(t):L(o,t)};
function drawPaintedRoom(){
  const R=room(),c=ltx,out=lightsOut>0,cand=roomId==='corr',fs=cand?flameState().s:1,has=carriesLight(),lamp=!out&&!T.hide;
  flick=lanternNow();GLOW.length=0;
  /* things still drawn in code: flat ones on one sheet, standing ones as figures */
  const live=R.objs.filter(liveObj),flat=live.filter(o=>!o.solid),figs=[];
  if(flat.length){lvx.setTransform(1,0,0,1,0,0);lvx.globalCompositeOperation='source-over';lvx.clearRect(0,0,W*2,H*2);lvx.setTransform(2,0,0,2,0,0);flat.forEach(o=>o.draw(lvx,o))}
  for(const o of live)if(o.solid)figs.push([o.y+o.h,o.x+o.w/2,g=>o.draw(g,o),DUSK,WARM]);
  if(PMORE[roomId]&&PMORE[roomId].figs)figs.push(...PMORE[roomId].figs());
  if(!T.hide){
    const p=player,x=Math.round(p.x*2)/2,y=Math.round(p.y*2)/2,hurt=invuln>0&&!OPT.calm&&Math.sin(time*26)>.55?.6:1;
    figs.push([p.y,x,(g,k)=>{g.globalAlpha=hurt;if(!k)herShade(g,x,y);heroine(g,k?'heroine-lamp':'heroine-amb',x,y,p.dir,p.step,p.moving);if(chapter===3&&T.held!=null)drawHeld(g,k)}]);
  }
  if(T.dop&&(roomId==='hallR'||roomId==='hallM')&&T.h[0]){const d=T.h[0];figs.push([d[2],640-d[1],g=>drawDouble(640-d[1],d[2],g),'rgba(6,16,20,.45)'])}
  if(ghost.on&&ghostRoom())figs.push([ghost.y+26,ghost.x,g=>drawGhost(g),'rgba(5,6,9,.5)']);
  figs.sort((a,b)=>a[0]-b[0]);
  /* the lantern painting, cut to the light that reaches it */
  const h=HLAMP[player.dir],lx=player.x+h[0]*.7,ly=player.y-10,r=playerLightR()*1.12*flick;
  c.setTransform(2,0,0,2,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
  if(!out){
    paintBack(c,1);if(flat.length){c.drawImage(LIVEC,0,0,W,H)}
    for(const f of figs)standing(c,f[0],f[1],g=>f[2](g,1),f[4]);
    if(redMode||roomId==='m5'){c.globalCompositeOperation='multiply';rect(c,0,0,W,H,'#ff6a4e');c.globalCompositeOperation='source-over'}
    else if(!has){c.globalCompositeOperation='multiply';rect(c,0,0,W,H,'#8d9cc4');c.globalCompositeOperation='source-over'}
    lnx.setTransform(1,0,0,1,0,0);lnx.globalCompositeOperation='source-over';lnx.clearRect(0,0,W/2,H/2);lnx.setTransform(.5,0,0,.5,0,0);
    if(lamp){
      pool(lnx,lx,ly,r,'255,255,255',has?.92:.4);
      shadows(lx,ly,r);lnx.globalCompositeOperation='destination-out';lnx.imageSmoothingQuality='high';lnx.globalAlpha=.8;lnx.drawImage(SHAD,0,0,W,H);lnx.globalAlpha=1;
    }else if(T.hide)pool(lnx,player.x,player.y-10,90,'255,255,255',.16);
    /* eyes grown used to the dark: a trace of the second painting everywhere */
    lnx.globalCompositeOperation='destination-over';rect(lnx,0,0,W,H,'rgba(255,255,255,'+(OPT.bright*(cand?.3:.34))+')');lnx.globalCompositeOperation='source-over';
    c.globalCompositeOperation='destination-in';c.imageSmoothingQuality='high';c.drawImage(LANT,0,0,W,H);
  }
  paintBack(ctx,0);
  if(flat.length){lvx.globalCompositeOperation='source-atop';rect(lvx,0,0,W,H,DUSK);ctx.drawImage(LIVEC,0,0,W,H)}
  for(const f of figs)standing(ctx,f[0],f[1],g=>f[2](g,0),f[3]);
  if(out){rect(ctx,0,0,W,H,'rgba(2,2,4,.55)');return}
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(LITC,0,0,W,H);
  if(lamp&&has){ /* and once more, close to the flame */
    lnx.clearRect(0,0,W,H);pool(lnx,lx,ly,r*.62,'255,255,255',fs);c.drawImage(LANT,0,0,W,H);ctx.drawImage(LITC,0,0,W,H);
  }
  /* flames are never quite still */
  if(!OPT.calm)PAINTED[roomId].l.forEach((q,i)=>rglow(ctx,q[0],q[1],26,'255,176,96',.05+.03*Math.sin(time*8.3+i*2)+.02*Math.sin(time*13.7+i*5)));
  if(lamp&&has&&fs>.03)rglow(ctx,player.x+h[0],player.y+h[1],13,redMode?'255,110,80':'255,184,104',.16*flick*fs);
  for(const q of GLOW)rglow(ctx,q[0],q[1],10,q[3],.16+.07*Math.sin(time*2+q[2]));
  ctx.restore();
  if(cand&&has&&lamp)drawFlame(player.x+h[0],player.y+h[1]);
  if(PMORE[roomId]&&PMORE[roomId].over)PMORE[roomId].over(ctx);
  paintedExtras(ctx);drawMotes();if(ghost.on&&ghostRoom()&&ghost.a>.25)drawGhostEyes();if(T.fig>0)drawWatcher();
}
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
/* ===== Make It Harder: the maze rooms, reworked. Loaded after the painted-room tables, so it can replace their entries ===== */

/* ---------- The Weeping Statues (m7): lure each statue into an empty niche ---------- */
/* four empty niches along the back wall; the two outer ones are already taken */
const NICHE=[134,214,426,506],NICHE_Y=44,NICHE_MOUTH=104;
/* statue k: T.sn[k] is the niche it stands in (-1 while it hunts); T.sc[k] is the niche it is lunging for */
const stSn=()=>T.sn=Array.isArray(T.sn)&&T.sn.length===4?T.sn:[-1,-1,-1,-1];
const stAt=k=>{const n=stSn()[k];return n>=0?[NICHE[n],NICHE_Y]:(T.st||STI)[k]};
const stFree=n=>!stSn().includes(n)&&!(T.sc||[]).some(c=>c&&c.n===n);
const STDUST=[];let STHOLD=0;
function stCapture(k,n){
  stSn()[k]=n;T.sc[k]=null;(T.st=T.st||STI.map(a=>a.slice()))[k]=[NICHE[n],NICHE_Y];
  noise(.6,.28,240);tone(52,.8,'sine',.3,-14);setTimeout(()=>{noise(.18,.3,500);tone(80,.25,'square',.06,-30)},420);shake=OPT.calm?0:.25;
  if(!OPT.calm)for(let i=0;i<24;i++)STDUST.push({x:NICHE[n]+(Math.random()-.5)*40,y:NICHE_Y+20+Math.random()*10,vx:(Math.random()-.5)*30,vy:-Math.random()*16,l:.8+Math.random()*.7});
  STHOLD=1.2;const left=stSn().filter(v=>v<0).length;
  if(!left){T.stbox=1;afterPlay(()=>{if(roomId!=='m7'||T.cranked)return;noise(.35,.3,1800);tone(140,.4,'square',.06,-80);setTimeout(()=>{sfx.door()},300);say('The last statue settles into stone. Behind you, something cracks: the iron box by the far wall springs open.',7)},900)}
  else say('The statue slides past where you stood and grinds into the empty niche. It does not move again. '+left+' still walk'+(left>1?'':'s')+'.',6);
}
function statueUpdate(dt){
  for(const d of STDUST){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=40*dt;d.l-=dt}for(let i=STDUST.length-1;i>=0;i--)if(STDUST[i].l<=0)STDUST.splice(i,1);
  if(T.cranked||T.stbox)return;STHOLD=Math.max(0,STHOLD-dt);
  const st=T.st=T.st||STI.map(a=>a.slice()),sn=stSn(),sc=T.sc=Array.isArray(T.sc)&&T.sc.length===4?T.sc:[null,null,null,null];
  const fv={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.dir]||[0,1];
  /* the niche whose mouth you are standing in, if it is still empty */
  const mouth=NICHE.findIndex((x,n)=>Math.abs(player.x-x)<20&&player.y<NICHE_MOUTH&&stFree(n));
  for(let k=0;k<4;k++){
    if(sn[k]>=0)continue;const q=st[k];
    if(sc[k]){
      /* committed: it lunges for the spot you were in, and does not stop for your gaze */
      const c=sc[k],tx=NICHE[c.n],ty=NICHE_Y,dx=tx-q[0],dy=ty-q[1],d=Math.hypot(dx,dy);c.t+=dt;
      const v=Math.min(d,(30+c.t*70)*dt);if(d>0){q[0]+=dx/d*v;q[1]+=dy/d*v}
      if(c.t>.65&&Math.hypot(player.x-q[0],player.y-14-q[1])<22&&invuln<=0){hurt();return}
      if(d<2)stCapture(k,c.n);
      continue;
    }
    const dx=player.x-q[0],dy=player.y-14-q[1],d=Math.hypot(dx,dy)||1,looked=d<320&&-(fv[0]*dx+fv[1]*dy)/d>.55;/* dx,dy point from the statue to you: you face it when your gaze points the other way (the old check had this backwards) */
    /* while one of them lunges, the others stop, as if to watch */
    if(!looked&&STHOLD<=0){q[0]+=dx/d*42*dt;q[1]+=dy/d*42*dt}
    /* close, coming up from below, lined up with the niche you are guarding: it commits */
    if(mouth>=0&&d<58&&q[1]>player.y-14+8&&Math.abs(q[0]-NICHE[mouth])<34&&stFree(mouth)){
      sc[k]={n:mouth,t:0};STHOLD=1.6;noise(.5,.22,300);tone(66,.6,'sawtooth',.08,40);
      if(!(T.stl>1)){T.stl=(T.stl||0)+1;say('Its stone feet scrape. It has stopped stalking you: it is coming straight on. Get out of its way.',4)}
      continue;
    }
    if(d<24&&invuln<=0&&STHOLD<=0){hurt();return}
  }
}
{const R=ROOMS.m7;
 /* the old statue blockers follow the hunters and the ones you have set back */
 R.objs.filter(o=>o.w===28&&o.h===44).forEach((o,k)=>{Object.defineProperty(o,'x',{get:()=>stAt(k)[0]-14});Object.defineProperty(o,'y',{get:()=>stAt(k)[1]-22})});
 const ck=R.objs.find(o=>o.label==='Take the crank');
 ck.when=()=>!!T.stbox&&!T.cranked;ck.x=548;ck.y=286;ck.w=44;ck.h=34;
 ck.act=()=>{T.cranked=1;T.st=null;T.sc=null;sfx.pick();givePart(6);say('You lift the crank out of the box. The four statues stay where you put them.',5)};
 R.objs.push({x:548,y:286,w:44,h:34,label:'Open the iron box',when:()=>!T.stbox&&!T.cranked,
   act:()=>say((stSn().filter(v=>v<0).length===4?'An iron box, locked, its lid pinned shut by a stone catch. Through a crack you can see a wooden crank.':'The stone catch has loosened a little. It is still locked.')+' Four empty niches stand along the north wall.',6)});
}
/* a glint on the opened box until the crank is taken */
{const L=ROOMS.m7.lights;ROOMS.m7.lights=()=>[...L(),...(T.stbox&&!T.cranked?[{x:570,y:300,r:70,a:.5+Math.sin(time*3)*.12,col:'220,190,140'}]:[])]}
PSTATE.m7={crank:()=>false,box0:()=>!T.stbox&&!T.cranked,box1:()=>!!T.stbox&&!T.cranked,box2:()=>!!T.cranked};
PMORE.m7={figs:()=>{
  const out=[];
  for(let k=0;k<4;k++){const n=stSn()[k];
    if(n>=0){const x=NICHE[n];out.push([NICHE_Y+22,x,(c,k2)=>{c.save();c.translate(x,NICHE_Y+22);c.scale(.82,.82);piece(c,k2,'st0',-144,-8-183);c.restore()}]);continue}
    if(T.cranked)continue;
    const q=(T.st||STI)[k],lunge=!!(T.sc||[])[k];
    out.push([q[1]+22,q[0],(c,k2)=>{const near=lunge||Math.hypot(player.x-q[0],player.y-14-q[1])<74;if(!k2)herShade(c,q[0],q[1]+20);piece(c,k2,near?'st1':'st0',q[0]-144,q[1]+14-183)}])}
  if(STDUST.length)out.push([90,320,c=>{for(const d of STDUST){c.fillStyle='rgba(170,160,150,'+Math.min(.55,d.l*.6).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}}]);
  return out}};

/* ---------- The Hall of Footsteps (m10): five of them, each with a mind of its own ---------- */
/* spawn points: none beside the two lockers (44,250 and 560,110) or in a doorway */
const G5PTS=[[600,330],[460,340],[320,340],[180,340],[460,84],[200,84],[300,210],[460,220],[150,200]];
const G5WANDER=[[120,120],[500,300],[320,320],[480,150],[200,250],[400,100],[100,330],[560,220]];
let G5last=0,G5=[],G5at='',G5grace=0,G5hid=0,G5lured=null,G5beat=0;
function g5Spawn(){
  /* never on her, never inside a locker: the five points farthest from her, spread apart */
  const pts=G5PTS.filter(p=>Math.hypot(p[0]-player.x,p[1]-player.y)>170),pick=[];
  while(pick.length<5&&pts.length){let bi=0,bd=-1;pts.forEach((p,i)=>{const d=Math.min(Math.hypot(p[0]-player.x,p[1]-player.y)*.6,...pick.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));if(d>bd){bd=d;bi=i}});pick.push(pts.splice(bi,1)[0])}
  while(pick.length<5)pick.push(G5PTS[pick.length]);
  G5=pick.map((p,i)=>({x:p[0],y:p[1],a:0,ph:i*1.37,spd:[58,52,63,55,49][i],on:true,tr:[],delay:i*.3,w:i}));
  G5grace=1.2;G5lured=null;
}
function g5Update(dt){
  if(G5at!=='m10'){G5at='m10';g5Spawn()}
  const now=performance.now();if(now-G5last>250)G5grace=Math.max(G5grace,1);G5last=now; /* back from a note, the journal or the menu: a moment to get your bearings */
  G5grace=Math.max(0,G5grace-dt);
  if(G5hid&&!T.hide)G5grace=Math.max(G5grace,1.1); /* stepping out of a locker is never an instant hit */
  G5hid=T.hide?1:0;
  if(T.lure>0&&!G5lured){const lx=T.lx,ly=T.ly;G5lured=G5.map((g,i)=>[Math.hypot(g.x-lx,g.y-ly),i]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(q=>q[1])}
  if(!(T.lure>0))G5lured=null;
  let nearest=1e9;
  G5.forEach((g,i)=>{
    if(g.delay>0){g.delay-=dt;return}
    g.a=Math.min(1,g.a+dt*.9);
    let tx,ty,sp=g.spd;
    if(G5lured&&G5lured.includes(i)){tx=T.lx;ty=T.ly}
    else if(T.hide){ /* they lose her, and drift apart to search */
      if(!g.wt||Math.hypot(g.x-g.wt[0],g.y-g.wt[1])<16||Math.random()<dt*.15){const c=G5WANDER.filter(p=>Math.hypot(p[0]-player.x,p[1]-player.y)>110);g.wt=c[(i*3+Math.floor(time/3))%c.length]}
      tx=g.wt[0];ty=g.wt[1];sp*=.6;
    }else{
      g.wt=null;const d0=Math.hypot(player.x-g.x,player.y-14-g.y),fl=d0>110?44:0,an=i*1.2566+Math.sin(time*.3)*.4;
      tx=player.x+Math.cos(an)*fl;ty=player.y-14+Math.sin(an)*fl; /* from different sides, not in a single file */
    }
    const gx=tx-g.x,gy=ty-g.y,d=Math.hypot(gx,gy)||1,wob=Math.sin(time*2.3+g.ph)*.55,ux=gx/d,uy=gy/d,step=Math.min(d,sp*dt);
    g.x+=(ux-uy*wob)*step;g.y+=(uy+ux*wob)*step;
    for(const h of G5)if(h!==g){const ex=g.x-h.x,ey=g.y-h.y,e=Math.hypot(ex,ey)||1;if(e<36){g.x+=ex/e*(36-e)*.5;g.y+=ey/e*(36-e)*.5}}
    g.x=clamp(g.x,40,600);g.y=clamp(g.y,70,336);
    const dp=Math.hypot(player.x-g.x,player.y-14-g.y);nearest=Math.min(nearest,dp);
  });
  if(nearest<240){G5beat-=dt;if(G5beat<=0){sfx.beat();G5beat=.35+(nearest/240)*.8}}
  if(nearest<130&&Math.random()<dt*3)lightsOut=Math.max(lightsOut,.06);
  /* one touch costs one heart, and only one: caught() takes her out of the room */
  if(!T.hide&&G5grace<=0&&invuln<=0)for(const g of G5)if(g.a>.7&&Math.hypot(player.x-g.x,player.y-14-g.y)<20){G5at='';G5=[];caught();return}
}
const g5As=(g,fn)=>{const g0=ghost,tr=GTR.slice();ghost=g;GTR.length=0;GTR.push(...g.tr);fn();g.tr=GTR.slice();GTR.length=0;GTR.push(...tr);ghost=g0};
PMORE.m10={figs:()=>G5.filter(g=>g.a>0).map(g=>[g.y+26,g.x,c=>g5As(g,()=>drawGhost(c)),'rgba(5,6,9,.5)']),
  over:()=>G5.forEach(g=>{if(g.a>.25)g5As(g,drawGhostEyes)})};
/* the old drawings, if the painting fails to load */
ROOMS.m10.objs.unshift({x:0,y:0,w:0,h:0,draw:c=>{G5.forEach(g=>{if(g.a>0)g5As(g,()=>drawGhost(c))})}});
MZP[9][2]='A hall where five of them walk. The sheet is at its far end. Hide in a locker and they lose you; the bucket draws some of them away.';

/* ---------- The Wilted Garden (m6): five flowers, a gardener's riddle, a can that holds three ---------- */
/* name, x, the measures it needs (never shown to the player), soil height in px, soil half-width */
const GDN=[['purple',100,3,18],['white',172,1,17],['blue',412,5,12],['red',488,2,25],['yellow',564,4,18]];
const GNOTE='Notes kept by the gardener, in a careful slanting hand.\n\n'+
  'The white one is the easiest: exactly one measure of water, never more.\n\n'+
  'The red one drinks twice what the white one does.\n\n'+
  'Give the yellow one a measure less than the blue.\n\n'+
  'The blue one takes two measures more than the purple.\n\n'+
  'No two of them take the same, and all five together drink exactly fifteen measures. Whole measures only. Drown one and it must start again from dry soil.';
const GDROWN=[0,0,0,0,0],GBLOOM=[0,0,0,0,0];let GPOUR=null,GPUMP=0,GOPEN=0,GCAN=0;
const gw=()=>T.gw=Array.isArray(T.gw)&&T.gw.length===5?T.gw:[0,0,0,0,0];
const gDone=()=>!!(T.gdone||T.p6);
/* what each pot looks like: 0 wilted (the painting), 1 and 2 recovering, 3 in flower, 4 drowned */
function gStage(k){
  if(gDone())return 3;if(GDROWN[k]&&time-GDROWN[k]<1.6)return 4;
  const w=gw()[k];return w===GDN[k][2]?3:w>=2?2:w;
}
function gPour(k){
  const [name,,need]=GDN[k];
  if(gDone()){say('The garden is in flower. Leave it be.',3);return}
  if(GPOUR&&time-GPOUR.t<.6)return; /* one measure per pour, however fast the key repeats */
  if(GDROWN[k]&&time-GDROWN[k]<1.6)return;
  if(!(T.can>0)){say('The can is empty. Fill it at the pump.',3);return}
  T.can--;GCAN=time;const w=gw();w[k]++;GPOUR={k,t:time,from:gStage(k)};
  player.dir=player.y>160?'up':player.x<GDN[k][1]?'right':'left';
  noise(.35,.06,1900);setTimeout(()=>noise(.14,.08,700),260);
  if(w[k]>need){
    w[k]=0;GDROWN[k]=time;setTimeout(()=>{noise(.5,.12,300);tone(90,.4,'sawtooth',.05,-30)},300);
    say('Too much. Water stands at the rim, the soil goes black and the '+name+' flower drowns. It will have to start again from dry soil.',6);
  }else if(w[k]===need){
    GBLOOM[k]=time;setTimeout(()=>{noise(.3,.05,3200);tone(784,.9,'sine',.05);setTimeout(()=>tone(1175,.8,'sine',.035),180)},350);
    if(w.every((v,i)=>v===GDN[i][2])){T.gdone=1;GOPEN=time;gReveal()}
    else say('The '+name+' flower lifts its head and opens. '+w[k]+' measure'+(w[k]>1?'s':'')+' so far.',4);
  }else say('You water the '+name+' flower. It stirs, a little. '+w[k]+' measure'+(w[k]>1?'s':'')+' so far. The can has '+T.can+' left.',4);
}
function gReveal(){
  say('All five are in flower. Under your feet something shifts: the roots around the stone chest begin to draw back into the floor.',7);
  setTimeout(()=>{noise(1.2,.18,120);if(!OPT.calm)shake=.35},700);
  setTimeout(()=>{noise(.6,.12,500);tone(140,.6,'sawtooth',.04,-60)},1500);
  setTimeout(()=>{noise(.3,.25,1500);sfx.door()},2300);
}
{const R=ROOMS.m6;
 R.objs.find(o=>o.label==='Read the chart').act=()=>showNote('The gardener’s notes',GNOTE);
 const pump=R.objs.find(o=>o.label==='Fill the watering can');
 pump.act=()=>{if(T.can>=3){say('The can is already full. Three measures.',2);return}
   T.can=3;GPUMP=time;GCAN=time;tone(1300,.12,'triangle',.035,400);setTimeout(()=>tone(1100,.1,'triangle',.03,-300),160);noise(.55,.07,2300);say('The handle squeals. Water drums into the can: three measures.',3)};
 R.objs=R.objs.filter(o=>o.label!=='Water the plant');
 GDN.forEach(([name,x],k)=>R.objs.push({x:x-22,y:122,w:44,h:30,solid:true,
   label:()=>gDone()?'Look at the '+name+' flower':'Water the '+name+' flower'+(gw()[k]?' ('+gw()[k]+' poured)':''),
   act:()=>gDone()?say('The '+name+' flower is in full bloom.',2):gPour(k),
   draw:(c,o)=>{const s=gStage(k),cx=x,col={purple:'#5d4677',white:'#c9c4b4',blue:'#4b6488',red:'#7a2a2a',yellow:'#b89a3a'}[name];
     rect(c,cx-12,128,24,20,'#5a3020');rect(c,cx-13,126,26,4,'#6b3d28');
     for(let i=-2;i<=2;i++)line(c,[[cx+i*2,126],[cx+i*5,s>=2?104:s===1?112:120]],s>=1&&s<4?'#3d4a26':'#3b3020',1.2);
     if(s===3)for(let i=-1;i<=1;i++)circ(c,cx+i*8,102,4,col)}}));
 R.objs.push({x:214,y:70,w:54,h:36,solid:true,
   label:()=>T.p6?'Look in the stone chest':gDone()?'Take what lies in the chest':'Examine the root-bound chest',
   act:()=>{
     if(T.p6){say('The chest is empty now.',2);return}
     if(gDone()){if(GOPEN&&time-GOPEN<2.4)return;T.p6=1;sfx.pick();givePart(5);return}
     say('An old stone potting chest. Its lid is held shut by roots as thick as wrists, and the roots run under the floor toward the five pots.',6)}});
 /* old three-plant saves: drop the three counts; a finished garden stays finished */
}
function gardenUpdate(){
  if(T.pw){delete T.pw}
  if(T.can>3)T.can=3;
}
/* a soft light over each pot and the notes, so the flowers can be told apart in the dark */
{const L=ROOMS.m6.lights;ROOMS.m6.lights=()=>[...L(),...GDN.map(([,x])=>({x,y:118,r:52,a:.32})),{x:240,y:40,r:46,a:.3}]}
PSTATE.m6={cmp1:()=>!T.p6&&!!T.gdone&&GOPEN>0&&time-GOPEN>.8&&time-GOPEN<1.9,cmp2:()=>!T.p6&&!!T.gdone&&!(GOPEN>0&&time-GOPEN<1.9),cmp3:()=>!!T.p6};
/* Growth frames include the floor. Paint them behind her, then let only the
   plant silhouettes hide her when she walks behind a pot. */
GDN.forEach(([name],k)=>{
  for(let stage=1;stage<=4;stage++)PSTATE.m6[name+stage]=mask=>mask&&gStage(k)===stage;
});
PMORE.m6={
  back(c,K){
    GDN.forEach(([name,x,need,sy,sw],k)=>{
      const s=gStage(k),wet=gw()[k],elapsed=time-GDROWN[k];
      c.save();
      if(!s&&GDROWN[k]&&elapsed<2.1){
        c.globalAlpha=clamp(1-(elapsed-1.6)/.5,0,1);piece(c,K,name+'4');
      }else if(s){
        if(s===3&&GBLOOM[k]&&time-GBLOOM[k]<.9){
          const from=GPOUR&&GPOUR.k===k?GPOUR.from:2;
          if(from>0)piece(c,K,name+from);
          c.globalAlpha=(time-GBLOOM[k])/.9;
        }
        piece(c,K,name+s);
        if(wet&&s<3){c.globalAlpha=Math.min(.35,.12+wet*.06);oval(c,x,140-sy,sw,sw*.45,'#050302')}
      }
      c.restore();
      letters(c,K,name.toUpperCase(),x,168.4,7,'#1c1206',F_OLD,.7);
    });
    c.save();c.globalAlpha=K?.55:.25;for(let i=0;i<7;i++){const y=17+i*5.5,w=i===0?40:56-(i*7)%17;line(c,[[214,y],[214+w,y+.4]],'#3a2a18',.6)}c.restore()},
  figs:()=>T.can>0?[[337,96,(c,k)=>piece(c,k,'can')]]:[],
  over(c){
    /* water from the can into the pot */
    if(GPOUR&&time-GPOUR.t<.6){const t=(time-GPOUR.t)/.6,[,x,,sy]=GDN[GPOUR.k],hx=player.x+(player.x<x?8:-8),hy=player.y-30,tx=x,ty=140-sy-4,a=Math.sin(Math.min(1,t*1.4)*Math.PI);
      c.save();c.strokeStyle='rgba(170,190,200,'+(.55*a)+')';c.lineWidth=1.6;c.beginPath();c.moveTo(hx,hy);c.quadraticCurveTo((hx+tx)/2,Math.min(hy,ty)-14,tx,ty);c.stroke();
      if(!OPT.calm)for(let i=0;i<6;i++){const q=(t*3+i/6)%1,px=hx+(tx-hx)*q,py=hy+(ty-hy)*q-Math.sin(q*Math.PI)*14;circ(c,px,py,.8,'rgba(200,215,225,'+(.7*a)+')')}
      if(t>.35){const r=(t-.35)*20;c.strokeStyle='rgba(180,200,210,'+(.5*(1-t))+')';c.beginPath();c.ellipse(tx,ty+2,r,r*.4,0,0,TAU);c.stroke()}c.restore()}
    /* the pump pouring into the can */
    if(GPUMP&&time-GPUMP<.7){const t=(time-GPUMP)/.7;c.save();c.strokeStyle='rgba(170,190,200,'+(.6*(1-t))+')';c.lineWidth=2;c.beginPath();c.moveTo(105,296);c.lineTo(105,318);c.stroke();
      if(!OPT.calm)for(let i=0;i<4;i++)circ(c,105+(Math.random()-.5)*8,318-Math.random()*4,.8,'rgba(200,215,225,.6)');c.restore()}
    /* three etched marks on the can, near her while it matters */
    const nearG=near&&(/flower|watering can/.test(typeof near.label==='function'?near.label():near.label||''));
    if(!gDone()&&(nearG||time-GCAN<2.5)){const x0=player.x-9,y0=player.y+9;c.save();for(let i=0;i<3;i++){const x=x0+i*9,full=i<(T.can||0);
      c.beginPath();c.moveTo(x,y0-4);c.bezierCurveTo(x+3,y0,x+2.5,y0+2.5,x,y0+2.5);c.bezierCurveTo(x-2.5,y0+2.5,x-3,y0,x,y0-4);
      c.fillStyle=full?'rgba(150,180,200,.85)':'rgba(20,24,28,.5)';c.fill();c.strokeStyle='rgba(210,220,230,.6)';c.lineWidth=.6;c.stroke()}c.restore()}
  }};
MZP[5][2]='A greenhouse of five dying flowers. The gardener’s notes on the wall say how much each one drinks, if you can work it out. The can holds three measures.';
/* ===== Make It Harder: The Weight of Sin (the chapel, m4). Four weights, four hooks, one level beam ===== */
const BW=[2,3,5,7];                       /* the weights, by index */
const BPED=[[150,2],[230,0],[410,3],[490,1]]; /* pedestal x and the weight it holds */
const BHD=[-2,-1,1,2];                    /* hook distances: left outer, left inner, right inner, right outer */
const bHooks=()=>T.hk=Array.isArray(T.hk)&&T.hk.length===4?T.hk:[-1,-1,-1,-1];
const bGot=()=>T.cw4=Array.isArray(T.cw4)&&T.cw4.length===4?T.cw4:[0,0,0,0];
/* left and right moments: what hangs times how far it hangs */
function bMoments(h){h=h||bHooks();const v=i=>h[i]>=0?BW[h[i]]:0;return[v(0)*2+v(1),v(2)+v(3)*2]}
function bSolved(h){h=h||bHooks();if(h.some(x=>x<0)||new Set(h).size!==4)return false;const[m,n]=bMoments(h);return m===n}
const bLocked=()=>!!(T.bal||T.p4);
let ALTT=0;const ADUST=[];

/* ---------- the room ---------- */
{const R=ROOMS.m4;
 R.objs=R.objs.filter(o=>o.label!=='Take the stone weight'&&o.label!=='Place or remove a stone weight');
 BPED.forEach(([x,w],k)=>R.objs.push({x,y:200,w:36,h:30,solid:true,
   label:()=>bGot()[w]||T.p4?'An empty pedestal':'Take the stone weight',
   act:()=>{if(bGot()[w]||T.p4){say('Only a ring of dust where the weight stood.',2);return}
     bGot()[w]=1;sfx.pick();noise(.18,.12,400);tone(70,.25,'sine',.12,-10);
     say('You lift the stone marked '+BW[w]+'. It drags at your arms. '+bGot().filter(Boolean).length+' of 4.',4)},
   draw:(c,o)=>{rect(c,o.x,o.y+8,36,22,'#6d6a72');rect(c,o.x-1,o.y+5,38,5,'#85828a');if(!bGot()[w]&&!T.p4){rect(c,o.x+10,o.y-6,16,12,'#57534f');txt(c,String(BW[w]),o.x+18,o.y+2,8,'#d8d0c0',F_OLD)}}}));
 const pl=R.objs.find(o=>o.label==='Read the plinth');
 pl.label=()=>bLocked()&&!T.p4&&!(time-ALTT<1.7)?'Take the spring':'Read the altar';
 pl.act=()=>{
   if(bLocked()&&!T.p4){if(time-ALTT<1.7)return;T.p4=1;sfx.pick();givePart(3);return}
   showNote('Engraved on the altar','IT IS NOT THE WEIGHT OF YOUR SINS, BUT HOW FAR YOU CARRY THEM.\n\nBeneath it, smaller: the four stones of the offering must all be hung, and the beam must rest.')};
 const sc=R.objs.find(o=>o.label==='Study the scales');
 sc.act=()=>{if(bLocked()){say('The beam is locked level, its four stones hanging still.',3);return}openBalance()};
 sc.draw=(c,o)=>{const[m,n]=bMoments(),a=bLocked()?0:clamp((n-m)*.025,-.2,.2);c.save();c.translate(o.x+50,o.y-4);c.rotate(a);line(c,[[-44,0],[44,0]],'#cfa856',2.6);c.restore();rect(c,o.x+48,o.y-4,4,50,'#8a6a35')};
 R.objs.push({x:482,y:8,w:36,h:52,label:'Study the engraving',act:openDiagram});
 const L=R.lights;R.lights=()=>[...L(),{x:450,y:96,r:56,a:.28,col:'255,200,140'},{x:500,y:34,r:40,a:.3}];
}
function chapelUpdate(dt){
  if(T.wt||T.pan){delete T.wt;delete T.pan} /* old three-weight saves: the new stones are all still on their pedestals */
  for(const d of ADUST){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=30*dt;d.l-=dt}for(let i=ADUST.length-1;i>=0;i--)if(ADUST[i].l<=0)ADUST.splice(i,1);
}
function altarReveal(){
  ALTT=time;say('Across the chapel the stone woman on the altar lowers her hands and looks at you.',5);
  setTimeout(()=>{noise(1.1,.18,150);tone(48,1.2,'sine',.25,-8)},500);
  setTimeout(()=>{noise(.5,.28,700);sfx.door();if(!OPT.calm){shake=.25;for(let i=0;i<26;i++)ADUST.push({x:110+(Math.random()-.5)*34,y:150+Math.random()*8,vx:(Math.random()-.5)*20,vy:-Math.random()*8,l:.7+Math.random()*.8})}
    say('The panels of the altar grind apart. Something brass glints in the hollow beneath her.',5)},1700);
}
PSTATE.m4={};
BPED.forEach(([,w],k)=>PSTATE.m4['w'+k]=()=>!bGot()[w]&&!T.p4);
PSTATE.m4.tl=()=>{if(bLocked())return false;const[m,n]=bMoments();return n>m};
PSTATE.m4.tr=()=>{if(bLocked())return false;const[m,n]=bMoments();return m>n};
PSTATE.m4.dA=()=>bLocked()&&T.bal!=='B';
PSTATE.m4.dB=()=>bLocked()&&T.bal==='B';
PSTATE.m4.aH=()=>!!T.bal&&!T.p4&&time-ALTT<1.7&&ALTT>0;
PSTATE.m4.a1=()=>bLocked()&&!T.p4&&!(ALTT>0&&time-ALTT<1.7);
PSTATE.m4.a2=()=>!!T.p4;
PMORE.m4={
  back(c,k){
    BPED.forEach(([x,w])=>letters(c,k,String(BW[w]),x+18,222.4,7.5,'#1d150b',F_OLD,.8));
    /* the teaching drawing, scratched into the slate */
    c.save();c.globalAlpha=k?.75:.35;const x=500,y=34;
    line(c,[[x-15,y],[x+15,y]],'#b8b0a0',.7);poly(c,[[x-2,y+1],[x+2,y+1],[x,y-1.5]],'#b8b0a0');
    for(const d of[-14,-7,7,14])line(c,[[x+d,y],[x+d,y+4]],'#b8b0a0',.4);
    rect(c,x-15.5,y+4,3,3,'#b8b0a0');rect(c,x+5,y+4,5,4.5,'#b8b0a0');c.restore()},
  over(c){if(ADUST.length)for(const d of ADUST){c.fillStyle='rgba(180,170,160,'+Math.min(.6,d.l*.7).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}}
};
MZP[3][2]='A chapel with a four-hook balance. Find the four stone weights and hang every one of them so the beam rests level, then pull the lever.';

/* ---------- the engraving, up close ---------- */
function openDiagram(){
  let el=$('blDiag');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='blDiag';
    el.innerHTML='<div class="card" style="max-width:760px"><h2>A drawing scratched into slate</h2><canvas id="bdCv" class="bench" role="img" aria-label="A balance beam on a central pivot. Each side has an inner hook one mark from the pivot and an outer hook two marks away. A stone marked 2 hangs from the left outer hook, a stone marked 4 from the right inner hook, and the beam is level." style="aspect-ratio:520/280;--ar:1.857"></canvas><p class="sub" style="margin-top:8px">Two, carried twice as far, weighs as four.</p><div class="row"><button class="btn" id="bdX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);el.querySelector('#bdX').onclick=closeModal;
    const cv=el.querySelector('#bdCv'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=520*dpr;cv.height=280*dpr;
    const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
    const g=c.createRadialGradient(260,130,40,260,140,320);g.addColorStop(0,'#33343a');g.addColorStop(1,'#141518');c.fillStyle=g;c.fillRect(0,0,520,280);
    for(let i=0;i<900;i++){c.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'200,200,210')+','+(Math.random()*.06).toFixed(3)+')';c.fillRect(Math.random()*520,Math.random()*280,1+Math.random()*2,1)}
    const ink='rgba(214,206,190,.85)',sc=(pts,w)=>{c.strokeStyle=ink;c.lineWidth=w;c.lineCap='round';c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0]+Math.random()*.6,p[1]+Math.random()*.6):c.moveTo(p[0],p[1]));c.stroke()};
    sc([[60,110],[460,110]],3);sc([[245,250],[260,112],[275,250]],2.2);sc([[230,250],[290,250]],2.2);
    c.font='15px '+F_OLD;c.fillStyle=ink;c.textAlign='center';
    [[100,'II'],[180,'I'],[340,'I'],[420,'II']].forEach(([x,t])=>{sc([[x,104],[x,118]],2);c.fillText(t,x,96)});
    sc([[260,84],[260,74]],1.2);c.fillText('the pivot',260,66);
    sc([[100,118],[100,160]],1.2);sc([[340,118],[340,150]],1.2);
    const stone=(x,y,w,h,n)=>{c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(x-w/2,y,w,h);c.font='20px '+F_OLD;c.fillText(n,x,y+h/2+7)};
    stone(100,160,34,30,'2');stone(340,150,48,40,'4');
    c.font='13px '+F_OLD;c.fillText('one mark',220,140);c.fillText('two marks',140,140);sc([[182,130],[258,130]],.8);sc([[102,148],[178,148]],.8);
  }
  openModal('blDiag',code=>{if(code==='Escape'||code==='Enter'||code==='KeyE')closeModal()});
}

/* ---------- the balance, up close ---------- */
const BL={held:null,from:null,px:0,py:0,th:0,thv:0,sw:[0,0,0,0],swv:[0,0,0,0],lev:0,anim:null,last:0,raf:0,drag:false},BLW=600,BLH=380,BLP=[300,112],BLTRAY=[150,250,350,450],BLTY=330;
const blSize=w=>[30+w*7,24+w*7];
function blHook(i){const d=BHD[i]*110,a=BL.th;return[BLP[0]+d*Math.cos(a),BLP[1]+d*Math.sin(a)]}
function blStoneAt(i){const[x,y]=blHook(i),s=BL.sw[i],L=46;return[x+Math.sin(s)*L,y+Math.cos(s)*L]}
function blMsg(t){const o=$('blOut');if(o)o.textContent=t;blAria()}
function blAria(){if(!BL.cv)return;const h=bHooks(),n=['left outer','left inner','right inner','right outer'];
  BL.cv.setAttribute('aria-label','Balance beam with four hooks. '+n.map((s,i)=>s+' hook: '+(h[i]>=0?'stone '+BW[h[i]]:'empty')).join(', ')+'. In the tray: '+(BW.filter((v,i)=>bGot()[i]&&!h.includes(i)).join(', ')||'nothing')+'.'+(BL.th>.01?' The right side hangs low.':BL.th<-.01?' The left side hangs low.':' The beam is level.'))}
function blPick(w){
  if(!bGot()[w]){blMsg('You have not found the stone marked '+BW[w]+' yet.');return}
  const h=bHooks(),i=h.indexOf(w);BL.held=w;BL.from=i;if(i>=0){h[i]=-1;tone(900,.08,'triangle',.04,-200);noise(.08,.05,3000)}
  noise(.1,.06,500);
}
function blPlace(i){
  if(BL.held===null)return;const h=bHooks(),w=BL.held,o=h[i];
  if(o>=0&&BL.from>=0)h[BL.from]=o; /* a swap: the stone that was there goes where yours came from */
  h[i]=w;BL.held=null;BL.sw[i]+=(Math.random()-.5)*.3;BL.thv+=(i<2?-1:1)*.6;
  noise(.12,.16,350);tone(110,.18,'sine',.12,-30);setTimeout(()=>noise(.15,.04,4200),60);
  blMsg('The stone marked '+BW[w]+' hangs from the '+['left outer','left inner','right inner','right outer'][i]+' hook.'+(o>=0?' The stone marked '+BW[o]+' comes off '+(BL.from>=0?'and takes its place.':'into the tray.'):''));
}
function blToTray(){if(BL.held===null)return;const w=BL.held;BL.held=null;noise(.1,.05,900);blMsg('The stone marked '+BW[w]+' goes back into the tray.')}
function blDropHeld(){if(BL.held!==null){if(BL.from>=0&&bHooks()[BL.from]<0)bHooks()[BL.from]=BL.held;BL.held=null}}
function blPull(){
  if(BL.anim)return;blDropHeld();
  const ok=bSolved();BL.anim={k:ok?'lock':'no',t0:performance.now()/1000,d:ok?1.6:.8};
  tone(160,.15,'square',.05,-60);noise(.12,.12,1200);
  if(!ok){setTimeout(()=>{noise(.1,.2,2600);tone(220,.12,'square',.05,-120)},280);blMsg('The lever catches halfway with a dry clack. The offering is not balanced.')}
  else{setTimeout(()=>{noise(.4,.2,180);tone(55,.8,'sine',.25,-6)},300);setTimeout(()=>{noise(.12,.3,1600);tone(90,.2,'square',.08,-20)},1000);blMsg('Bolts slide through the pivot. The beam locks level with a heavy click.')}
}
let BLART=null;
/* blArt, blStone and blDraw, the painted balance: src/maze/11-closeups.js */
function blLoop(){
  if(!modal||modal.id!=='balance'){BL.raf=0;blDropHeld();return}
  const now=performance.now()/1000,dt=Math.min(.05,now-(BL.last||now));BL.last=now;
  const[m,n]=bMoments(),target=bLocked()?0:clamp((n-m)*.025,-.2,.2),acc=(target-BL.th)*28-BL.thv*6.5;
  BL.thv+=acc*dt;BL.th+=BL.thv*dt;
  for(let i=0;i<4;i++){const a=-BL.sw[i]*20-BL.swv[i]*(OPT.calm?5:2.2)-acc*.05*BHD[i];BL.swv[i]+=a*dt;BL.sw[i]=clamp(BL.sw[i]+BL.swv[i]*dt,-.35,.35)}
  if(Math.abs(acc)>2&&Math.random()<dt*3)noise(.1,.025,2400);
  const a=BL.anim;
  if(a){const p=(now-a.t0)/a.d;
    if(a.k==='no'){BL.lev=p<.3?p/.3*.5:.5*(1-(p-.3)/.7);if(p>=1){BL.anim=null;BL.lev=0}}
    else{BL.lev=Math.min(1,p*2.5);if(p>=1){BL.anim=null;const h=bHooks();T.bal=BW[h[0]]===2?'A':'B';const f=BL.ok;closeModal();afterPlay(f,250)}}}
  blDraw();BL.raf=requestAnimationFrame(blLoop);
}
function openBalance(){
  let el=$('balance');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='balance';
    el.innerHTML='<div class="card" style="max-width:900px"><h2>The Weight of Sin</h2><canvas id="blCv" class="bench" role="img" style="aspect-ratio:600/380;--ar:1.579"></canvas><div id="blOut" class="out" role="status" aria-live="polite"></div><p class="small">Drag a stone onto a hook, or tap a stone and then a hook. Drag it back to the tray to take it off. Pull the lever when you are ready. Keys: 1–4 picks up the stone marked 2, 3, 5 or 7, then 1–4 hangs it on a hook from left to right; 0 returns it; L pulls the lever.</p><div class="row"><button class="btn" id="blX" type="button">Step back</button></div></div>';
    $('view').appendChild(el);
    const cv=BL.cv=el.querySelector('#blCv'),dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=BLW*dpr;cv.height=BLH*dpr;BL.cx=cv.getContext('2d');BL.cx.setTransform(dpr,0,0,dpr,0,0);
    el.querySelector('#blX').onclick=closeModal;
    const pos=e=>{const r=cv.getBoundingClientRect();BL.px=(e.clientX-r.left)*BLW/r.width;BL.py=(e.clientY-r.top)*BLH/r.height};
    const hookAt=()=>{for(let i=0;i<4;i++){const[x,y]=blHook(i);if(Math.hypot(BL.px-x,BL.py-(y+46))<44)return i}return -1};
    const stoneAt=()=>{const h=bHooks();for(let i=0;i<4;i++)if(h[i]>=0){const[x,y]=blStoneAt(i);if(Math.abs(BL.px-x)<34&&BL.py>y-14&&BL.py<y+64)return h[i]}
      for(let w=0;w<4;w++)if(bGot()[w]&&!h.includes(w)&&Math.abs(BL.px-BLTRAY[w])<36&&Math.abs(BL.py-(BLTY+14))<36)return w;return -1};
    const drop=()=>{const i=hookAt();if(i>=0)blPlace(i);else if(BL.py>BLTY-30)blToTray();else{blDropHeld();blMsg('The stone swings back to where it was.')}};
    cv.addEventListener('pointerdown',e=>{
      if(e.button!==0||BL.anim||bLocked())return;pos(e);
      if(BL.px>540&&BL.py>200&&BL.py<340&&!(BL.held!==null&&BL.py<250)){blPull();return}
      if(BL.held!==null){drop();return}
      const w=stoneAt();if(w<0)return;blPick(w);BL.drag=true;BL.moved=false;BL.sx=BL.px;BL.sy=BL.py;cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove',e=>{pos(e);if(BL.drag&&Math.hypot(BL.px-BL.sx,BL.py-BL.sy)>8)BL.moved=true});
    cv.addEventListener('pointerup',e=>{if(!BL.drag)return;BL.drag=false;pos(e);if(BL.moved)drop()});
    cv.addEventListener('pointercancel',()=>{BL.drag=false;blDropHeld()});
  }
  BL.ok=()=>{heal();altarReveal()};BL.held=null;BL.anim=null;BL.drag=false;BL.lev=0;BL.last=0;
  const[m,n]=bMoments();BL.th=clamp((n-m)*.025,-.2,.2);BL.thv=0;
  const got=bGot().filter(Boolean).length;
  blMsg(got?got+' of 4 stones are in your tray or on the hooks.':'Four empty hooks. You have no stones to hang yet: the pedestals in the chapel hold them.');
  openModal('balance',code=>{
    if(BL.anim)return;
    if(code==='Escape'){closeModal();return}
    if(code==='KeyL'||code==='Enter'){blPull();return}
    if(code==='Digit0'||code==='Numpad0'||code==='Backspace'){blToTray();return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m)return;const i=+m[1]-1;
    if(BL.held===null){blPick(i);const h=bHooks();BL.px=BL.from>=0?blHook(BL.from)[0]:BLTRAY[i];BL.py=BL.from>=0?blHook(BL.from)[1]+40:BLTY}
    else blPlace(i);
  });
  if(!BL.raf)BL.raf=requestAnimationFrame(blLoop);
}
/* ===== Make It Harder: the three seals of the Vault (m8) =====
   Three lockboxes, three skills: a brass dial of three rings (alignment), an iron box of three tumblers (timing)
   and a banded box of eight sliding plates (order). Each gives one seal. The seals open the vault door. */
const VSEAL=['crescent','star','eye'],VBOX=['brass','iron','banded'];
const VREC=[1,0,2];                     /* the door's hollows, left to right: star, crescent, eye */
const VR0=[5,2,7];                      /* the brass dial's scrambled rings, inner to outer (eighths of a turn) */
const VPS=[0,1,2,5,4,3,6,7];            /* the cell each sliding plate belongs in, along the groove */
const VPMOV='ULULDRDLUR';               /* the moves of the gap that scramble the plates */
function vpScramble(){const d={U:-3,D:3,L:-1,R:1},c=Array(9).fill(-1);let e=8;VPS.forEach((cell,p)=>c[cell]=p);VPMOV.split('').forEach(m=>{const n=e+d[m];c[e]=c[n];c[n]=-1;e=n});return c}
/* the bolt follows whatever groove the plates make: in from the housing on the left of the first cell, out into the
   catch in the last cell, which must stand empty. Plates that look alike are alike; only the groove is checked. */
function vpTrace(c){
  if(c[8]!==-1)return null;const step={L:-1,R:1,T:-3,B:3},opp={L:'R',R:'L',T:'B',B:'T'},out=[];let cell=0,inn='L';
  for(let n=0;n<8;n++){const p=c[cell];if(p==null||p<0)return null;const sd=vpPath(p);if(!sd.includes(inn))return null;const ex=sd[0]===inn?sd[1]:sd[0];out.push(cell);
    const q=cell%3,nx=cell+step[ex];if((ex==='L'&&q===0)||(ex==='R'&&q===2)||nx<0||nx>8)return null;if(nx===8)return out;if(out.includes(nx))return null;cell=nx;inn=opp[ex]}
  return null}
const vpSolved=c=>!!vpTrace(c);
const vState=()=>{if(!Array.isArray(T.vb)||T.vb.length!==3)T.vb=[0,0,0];if(!Array.isArray(T.vr)||T.vr.length!==3)T.vr=VR0.slice();
  if(!Array.isArray(T.vp)||T.vp.length!==9)T.vp=vpScramble();if(!Array.isArray(T.vs)||T.vs.length!==3)T.vs=[-1,-1,-1];return T};
const vHave=k=>vState().vb[k]===2&&!T.vs.includes(k);
const el$=id=>$(id);
let VOPENT=0;const VDUST=[];

/* ---------- shared close-up frame ---------- */
function vxPanel(id,title,help,W,H,btns){
  let el=$(id);if(el)return el;
  el=document.createElement('div');el.className='screen';el.id=id;
  el.innerHTML='<div class="card" style="max-width:860px"><h2>'+title+'</h2><canvas class="bench" role="img" style="aspect-ratio:'+W+'/'+H+';--ar:'+(W/H).toFixed(3)+'"></canvas><div class="out" role="status" aria-live="polite"></div><p class="small">'+help+'</p><div class="row">'+(btns||'')+'<button class="btn" data-x type="button">Step back</button></div></div>';
  $('view').appendChild(el);
  const cv=el.querySelector('canvas'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;
  el.cv=cv;el.cx=cv.getContext('2d');el.cx.setTransform(dpr,0,0,dpr,0,0);el.W=W;el.H=H;el.out=el.querySelector('.out');
  el.querySelector('[data-x]').onclick=closeModal;
  el.pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
  return el;
}
function vxLoop(id,st,step){
  const f=()=>{if(!modal||modal.id!==id){st.raf=0;st.stop&&st.stop();return}
    const now=performance.now()/1000,dt=Math.min(.05,now-(st.last||now));st.last=now;step(dt,now);st.raf=requestAnimationFrame(f)};
  st.last=0;if(!st.raf)st.raf=requestAnimationFrame(f);
}
function vxGrain(c,W,H,n,a){const r=rng(n);for(let i=0;i<n;i++){c.fillStyle='rgba('+(r()<.5?'0,0,0':'220,210,190')+','+(r()*a).toFixed(3)+')';c.fillRect(r()*W,r()*H,1+r()*3,1)}}
function vxBack(c,W,H,col,seed){const g=c.createRadialGradient(W/2,H/2,40,W/2,H/2,W*.7);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.fillRect(0,0,W,H);vxGrain(c,W,H,seed,.05)}

/* the three seal shapes, drawn as reliefs */
function sealShape(c,k,x,y,r,col,hi){
  c.save();c.translate(x,y);c.beginPath();
  if(k===0){c.arc(0,0,r,-Math.PI*.5,Math.PI*1.5);c.arc(r*.42,-r*.18,r*.8,Math.PI*1.5,-Math.PI*.5,true)}
  else if(k===1){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;i?c.lineTo(Math.cos(a)*q,Math.sin(a)*q):c.moveTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath()}
  else{c.moveTo(-r,0);c.quadraticCurveTo(0,-r*1.05,r,0);c.quadraticCurveTo(0,r*1.05,-r,0)}
  c.fillStyle=col;c.fill();if(hi){c.strokeStyle=hi;c.lineWidth=1.4;c.stroke()}
  if(k===2){circ(c,0,0,r*.32,'rgba(0,0,0,.55)');circ(c,-r*.1,-r*.1,r*.1,'rgba(255,240,210,.35)')}
  c.restore();
}
function sealDisc(c,k,x,y,r,a){
  c.save();c.translate(x,y);c.rotate(a||0);
  oval(c,3,r*.9,r*1.02,r*.28,'rgba(0,0,0,.35)');
  const m=[['#c9a45a','#6a4d1e'],['#7d8288','#2c3034'],['#a86b3c','#4a2a14']][k],g=c.createRadialGradient(-r*.35,-r*.35,2,0,0,r);g.addColorStop(0,m[0]);g.addColorStop(1,m[1]);
  circ(c,0,0,r,g);ring(c,0,0,r-2,r-2,'rgba(0,0,0,.4)',1.5);ring(c,0,0,r-4,r-4,'rgba(255,240,200,.15)',1);
  sealShape(c,k,0,0,r*.6,'rgba(0,0,0,.45)');sealShape(c,k,-.8,-.8,r*.6,m[0],'rgba(255,240,210,.35)');
  c.restore();
}

/* ---------- Box I: the brass dial ---------- */
const VRR=[[34,64],[64,96],[96,128]],VRC=[300,186];
const VD={sel:0,ang:[0,0,0],drag:-1,da:0,a0:0,anim:null};
function vrDesign(c,s){ /* one engraved design; asymmetric so it has a single alignment */
  c.save();c.scale(s,s);c.lineCap='round';c.lineJoin='round';
  const P=(r,d)=>[Math.cos(d*Math.PI/180)*r,Math.sin(d*Math.PI/180)*r];
  const path=pts=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()};
  path([[0,-6],[0,-116]]);path([P(116,-90),P(124,-84),P(116,-78)]);
  c.beginPath();c.arc(0,0,50,150*Math.PI/180,250*Math.PI/180);c.stroke();path([P(50,250),P(118,250)]);
  c.beginPath();c.arc(...P(92,-28),18,Math.PI*.15,Math.PI*1.65);c.stroke();c.beginPath();c.arc(...P(98,-22),14,Math.PI*.35,Math.PI*1.45);c.stroke();
  c.beginPath();for(let i=0;i<=24;i++){const t=i/24,r=14+t*62,d=t*70;i?c.lineTo(...P(r,d)):c.moveTo(...P(r,d))}c.stroke();
  [[106,108],[112,118],[100,122]].forEach(([r,d])=>{c.beginPath();c.arc(...P(r,d),3.2,0,TAU);c.stroke()});
  path([P(30,200),P(78,186),P(108,200)]);
  c.restore();
}
function vrGroove(c,s){c.strokeStyle='rgba(30,18,6,.85)';c.lineWidth=4.2;vrDesign(c,s);c.save();c.translate(-.8,-.8);c.strokeStyle='rgba(255,230,170,.35)';c.lineWidth=1.2;vrDesign(c,s);c.restore()}
let VRART=null;
function vrArt(){
  if(VRART)return VRART;const W=520,H=360,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#3a2c1a','#120c07'],1200);
  /* the lid, tarnished brass with a hammered border */
  let g=c.createLinearGradient(0,20,0,H-20);g.addColorStop(0,'#6b5328');g.addColorStop(1,'#3a2a12');c.fillStyle=g;rr(c,20,16,W-40,H-32,14);c.fill();
  vxGrain(c,W,H,900,.08);c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=2;rr(c,30,26,W-60,H-52,10);c.stroke();
  for(let i=0;i<40;i++){const a=i/40*TAU;circ(c,W/2+Math.cos(a)*(W/2-34),H/2+Math.sin(a)*(H/2-34),1.6,'rgba(20,12,4,.5)')}
  /* the small intact engraving that shows how the dial should read */
  c.save();c.translate(100,112);circ(c,0,0,60,'rgba(0,0,0,.22)');ring(c,0,0,58,58,'rgba(255,220,150,.25)',1);vrGroove(c,.44);c.restore();
  txt(c,'as it was made',100,196,11,'rgba(255,220,150,.45)',F_OLD);
  /* the bezel and its single reference notch */
  g=c.createRadialGradient(VRC[0]-40,VRC[1]-40,20,VRC[0],VRC[1],150);g.addColorStop(0,'#a9884a');g.addColorStop(1,'#4d3814');circ(c,VRC[0],VRC[1],148,g);
  ring(c,VRC[0],VRC[1],147,147,'rgba(0,0,0,.5)',2);ring(c,VRC[0],VRC[1],130,130,'rgba(0,0,0,.6)',3);
  poly(c,[[VRC[0]-7,VRC[1]-146],[VRC[0]+7,VRC[1]-146],[VRC[0],VRC[1]-132]],'#2a1a08');poly(c,[[VRC[0]-5,VRC[1]-145],[VRC[0]+5,VRC[1]-145],[VRC[0],VRC[1]-135]],'#e8cf86');
  /* the latch on the right */
  rr(c,456,170,40,30,4,'#2a1d0c');rr(c,460,176,30,18,3,'#6b5328');
  return VRART=v;
}
function vrDraw(el,now){
  const c=el.cx,[X,Y]=VRC;c.drawImage(vrArt(),0,0,el.W,el.H);
  const fill=(r0,r1,a,k)=>{c.save();c.beginPath();c.arc(X,Y,r1,0,TAU);c.arc(X,Y,r0,0,TAU,true);c.clip();c.translate(X,Y);c.rotate(a);
    const g=c.createRadialGradient(-40,-50,10,0,0,r1);g.addColorStop(0,['#d6b56c','#c7a35c','#b8964e','#caa862'][k]);g.addColorStop(1,'#5d4419');c.fillStyle=g;c.fillRect(-r1,-r1,r1*2,r1*2);
    if(k<3)for(let i=0;i<48;i++){const q=i/48*TAU;line(c,[[Math.cos(q)*(r1-3),Math.sin(q)*(r1-3)],[Math.cos(q)*r1,Math.sin(q)*r1]],'rgba(40,24,6,.5)',1)}
    vrGroove(c,1);c.restore();ring(c,X,Y,r1,r1,'rgba(20,10,2,.85)',2.2);ring(c,X,Y,r1-1.5,r1-1.5,'rgba(255,230,170,.18)',1)};
  fill(0,34,0,3);
  for(let i=0;i<3;i++)fill(VRR[i][0],VRR[i][1],VD.ang[i],i);
  circ(c,X,Y,7,'#3a2a12');circ(c,X-1.5,Y-1.5,3,'#e8cf86');
  /* a soft shadow on the selected ring's rim, and the glint of the lamp sliding round */
  const r=VRR[VD.sel];c.save();c.strokeStyle='rgba(255,226,160,'+(.35+.15*Math.sin(now*3)).toFixed(2)+')';c.lineWidth=2;c.setLineDash([6,6]);c.beginPath();c.arc(X,Y,r[1]+.5,0,TAU);c.stroke();c.restore();
  const a=VD.anim;
  if(a&&a.k==='open'){const p=Math.min(1,(now-a.t0)/1.4);rr(c,460+p*26,176,30,18,3,'#8b6b30');c.fillStyle='rgba(0,0,0,'+Math.max(0,p-.5)*1.6+')';c.fillRect(0,0,el.W,el.H)}
}
function vrStep(i,d){
  if(VD.anim)return;T.vr[i]=((T.vr[i]+d)%8+8)%8;tone(1500+i*200,.05,'triangle',.05,-400);noise(.07,.06,3600);
  el$('vrBox').out.textContent=['The inner ring','The middle ring','The outer ring'][i]+' turns with a small click.';vrCheck();
}
function vrCheck(){
  if(T.vr.some(v=>v))return;VD.anim={k:'open',t0:performance.now()/1000};
  setTimeout(()=>{noise(.25,.14,900);tone(240,.2,'square',.04,-80)},250);setTimeout(()=>{tone(180,.9,'sawtooth',.015,-60);noise(.6,.06,500)},700);
  el$('vrBox').out.textContent='The engraving runs unbroken from rim to centre. A small latch slides free.';
  finishModal(()=>{T.vb[0]=1;VD.anim=null;say('The brass lid lifts with a creak. A crescent-marked seal lies inside.',5)},1500);
}
function openRings(){
  vState();
  const el=vxPanel('vrBox','The brass lockbox','Drag a ring to turn it, or choose a ring and use the turn buttons. Keys: Up and Down choose a ring, Left and Right turn it.',520,360,
    '<button class="btn" data-l type="button" aria-label="Turn the chosen ring left">Turn left</button><button class="btn" data-n type="button">Next ring</button><button class="btn" data-r type="button" aria-label="Turn the chosen ring right">Turn right</button>');
  if(!el.wired){el.wired=1;
    el.querySelector('[data-l]').onclick=()=>vrStep(VD.sel,-1);el.querySelector('[data-r]').onclick=()=>vrStep(VD.sel,1);el.querySelector('[data-n]').onclick=()=>{VD.sel=(VD.sel+1)%3};
    const ringAt=([x,y])=>{const d=Math.hypot(x-VRC[0],y-VRC[1]);return VRR.findIndex(r=>d>=r[0]&&d<r[1])};
    el.cv.addEventListener('pointerdown',e=>{if(VD.anim)return;const p=el.pos(e),i=ringAt(p);if(i<0)return;VD.sel=i;VD.drag=i;VD.a0=Math.atan2(p[1]-VRC[1],p[0]-VRC[0]);VD.da=0;el.cv.setPointerCapture(e.pointerId)});
    el.cv.addEventListener('pointermove',e=>{if(VD.drag<0)return;const p=el.pos(e),a=Math.atan2(p[1]-VRC[1],p[0]-VRC[0]);let d=a-VD.a0;d=Math.atan2(Math.sin(d),Math.cos(d));VD.a0=a;VD.da+=d;
      while(VD.da>Math.PI/8){VD.da-=Math.PI/4;vrStep(VD.drag,1)}while(VD.da<-Math.PI/8){VD.da+=Math.PI/4;vrStep(VD.drag,-1)}});
    const up=()=>{VD.drag=-1;VD.da=0};el.cv.addEventListener('pointerup',up);el.cv.addEventListener('pointercancel',up);
  }
  for(let i=0;i<3;i++)VD.ang[i]=T.vr[i]*Math.PI/4;VD.anim=null;VD.drag=-1;
  el.out.textContent='Three brass rings, each engraved with a broken piece of one design.';
  el.cv.setAttribute('aria-label','A brass dial of three rings with a notch at the top of the bezel. A small engraving on the lid shows the design whole.');
  openModal('vrBox',code=>{if(code==='Escape'){closeModal();return}
    if(code==='ArrowUp'||code==='KeyW')VD.sel=Math.min(2,VD.sel+1);else if(code==='ArrowDown'||code==='KeyS')VD.sel=Math.max(0,VD.sel-1);
    else if(code==='ArrowLeft'||code==='KeyA')vrStep(VD.sel,-1);else if(code==='ArrowRight'||code==='KeyD')vrStep(VD.sel,1);
    else{const m=/^(?:Digit|Numpad)([1-3])$/.exec(code);if(m)VD.sel=+m[1]-1}});
  vxLoop('vrBox',VD,(dt,now)=>{for(let i=0;i<3;i++){const t=T.vr[i]*Math.PI/4+(VD.drag===i?VD.da:0);let d=t-VD.ang[i];d=Math.atan2(Math.sin(d),Math.cos(d));VD.ang[i]+=d*Math.min(1,dt*14)}vrDraw(el,now)});
}

/* ---------- Box II: the iron tumblers ---------- */
const VLX=[124,280,436],VLY=176,VLWIN=[.36,.3,.26],VL={st:0,a:[0,0,0],lock:0,anim:null,tick:[0,0,0],jam:0,raf:0};
let VLART=null;
function vlArt(){
  if(VLART)return VLART;const W=560,H=320,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#25272a','#0c0d0e'],1300);
  let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#33363a');g.addColorStop(1,'#16181a');c.fillStyle=g;rr(c,24,30,W-48,H-60,8);c.fill();vxGrain(c,W,H,1100,.1);
  for(const x of[40,W-40])for(const y of[46,H-46]){circ(c,x,y,5,'#0d0e0f');circ(c,x-1,y-1,3,'#5a5e62')}
  VLX.forEach((x,i)=>{circ(c,x,VLY,72,'#08090a');ring(c,x,VLY,72,72,'#4a4e52',2);
    /* the alignment jaws above each wheel */
    const w=VLWIN[i];c.save();c.translate(x,VLY);for(const s of[-1,1]){c.save();c.rotate(-Math.PI/2+s*w);rect(c,60,-2,22,4,'#8a6a35');c.restore()}
    c.strokeStyle='rgba(201,162,74,.35)';c.lineWidth=10;c.beginPath();c.arc(0,0,76,-Math.PI/2-w,-Math.PI/2+w);c.stroke();c.restore();
    rr(c,x-12,VLY-118,24,16,3,'#111');ring(c,x,VLY-110,7,7,'#3a3d40',2);
    txt(c,['I','II','III'][i],x,VLY+100,14,'rgba(201,162,74,.6)',F_OLD)});
  return VLART=v;
}
function vlDraw(el,now){
  const c=el.cx;c.drawImage(vlArt(),0,0,el.W,el.H);
  VLX.forEach((x,i)=>{const a=VL.a[i],done=i<VL.st,act=i===VL.st&&!VL.anim;
    c.save();c.translate(x,VLY);c.rotate(a);
    const g=c.createRadialGradient(-18,-18,4,0,0,64);g.addColorStop(0,'#6b7076');g.addColorStop(1,'#202326');
    c.beginPath();for(let t=0;t<28;t++){const q=t/28*TAU,r=t%2?60:64;c.lineTo(Math.cos(q)*r,Math.sin(q)*r)}c.closePath();c.fillStyle=g;c.fill();
    ring(c,0,0,44,44,'rgba(0,0,0,.5)',2);for(let s=0;s<5;s++){c.save();c.rotate(s*TAU/5+.3);rr(c,10,-5,26,10,4,'rgba(0,0,0,.45)');c.restore()}
    /* the pointer: a bright engraved notch with a white pin, readable without colour */
    poly(c,[[-6,-62],[6,-62],[0,-46]],'#0a0b0c');rect(c,-1.6,-60,3.2,16,'#ece4d0');circ(c,0,-40,4,'#ece4d0');
    circ(c,0,0,10,'#2a2d30');circ(c,-2,-2,4,'#8a8e92');c.restore();
    if(done){rect(c,x-4,VLY-96,8,26,'#c9a24a');rect(c,x-6,VLY-100,12,6,'#e8cf86')}
    /* the lamp above: glows as the pointer nears the jaws */
    let d=a+Math.PI/2;d=Math.atan2(Math.sin(d),Math.cos(d));const near=done?1:act?Math.max(0,1-Math.abs(d)/(VLWIN[i]*3)):0,inw=act&&Math.abs(d)<=VLWIN[i];
    circ(c,x,VLY-110,5,inw?'#f2d89a':'rgba(242,216,154,'+(.08+near*.5).toFixed(2)+')');if(inw||done)rglow(c,x,VLY-110,26,'255,210,140',done?.25:.5);
    if(act){c.strokeStyle='rgba(232,207,134,.5)';c.setLineDash([4,5]);ring(c,x,VLY,80,80,'rgba(232,207,134,.4)',1.2);c.setLineDash([])}
  });
  if(VL.jam>0){c.fillStyle='rgba(120,20,10,'+(VL.jam*.25).toFixed(2)+')';c.fillRect(0,0,el.W,el.H)}
  if(VL.anim){const p=Math.min(1,(performance.now()/1000-VL.anim)/1.5);c.fillStyle='rgba(0,0,0,'+Math.max(0,p-.45)*1.8+')';c.fillRect(0,0,el.W,el.H)}
}
function vlPress(){
  if(VL.anim||VL.jam>0)return;const i=VL.st;let d=VL.a[i]+Math.PI/2;d=Math.atan2(Math.sin(d),Math.cos(d));
  if(Math.abs(d)<=VLWIN[i]){VL.st++;VL.a[i]=-Math.PI/2;noise(.08,.25,2200);tone(320,.12,'square',.06,-120);setTimeout(()=>tone(90,.2,'sine',.18,-20),50);
    if(VL.st===3){VL.anim=performance.now()/1000;el$('vlBox').out.textContent='The third pin drops. A spring lets go somewhere inside the iron.';
      setTimeout(()=>{tone(600,.5,'sawtooth',.02,-500);noise(.3,.12,1400)},300);setTimeout(()=>{noise(.5,.18,400);tone(70,.4,'sine',.2,-10)},800);
      finishModal(()=>{T.vb[1]=1;VL.anim=null;say('Bolts slide back and the iron lid opens slowly. A star-marked seal lies inside.',5)},1600)}
    else el$('vlBox').out.textContent=['The first pin drops into its notch.','The second pin drops. The third wheel starts with a ratchet.'][i]}
  else{VL.jam=.7;VL.a[i]+=.7;noise(.25,.2,700);tone(120,.25,'sawtooth',.05,-40);
    if(VL.st>0){VL.st--;el$('vlBox').out.textContent='The wheel slips, and the pin of the last tumbler jumps free.'}
    else el$('vlBox').out.textContent='The wheel slips and spins on.'}
}
function openTumblers(){
  vState();
  const el=vxPanel('vlBox','The iron lockbox','Three wheels turn one after another. Press Engage while the white pointer sits between the brass jaws at the top. The lamp above each wheel brightens as the pointer comes near, and the clicks quicken. A miss drops the last pin you set. Keys: Space, Enter or E.',560,320,'<button class="btn" data-g type="button">Engage</button>');
  if(!el.wired){el.wired=1;el.querySelector('[data-g]').onclick=vlPress;el.cv.addEventListener('pointerdown',e=>{if(e.button===0)vlPress()})}
  VL.st=0;VL.a=[Math.PI*.6,Math.PI*.2,Math.PI*.9];VL.anim=null;VL.jam=0;VL.tick=[0,0,0];
  el.out.textContent='Three iron wheels behind inspection windows. A pin waits above each one.';
  el.cv.setAttribute('aria-label','Three iron tumbler wheels. Each has a white pointer that must stop between brass jaws at the top. A lamp above each wheel brightens as its pointer nears.');
  openModal('vlBox',code=>{if(code==='Escape'){closeModal();return}if(code==='Space'||code==='Enter'||code==='KeyE')vlPress()});
  vxLoop('vlBox',VL,(dt,now)=>{
    VL.jam=Math.max(0,VL.jam-dt);
    if(!VL.anim&&VL.st<3){const i=VL.st;let s;
      if(i===2){const ph=(now*4.2)%1;s=ph<.28?(TAU/14)/(.28/4.2):0}else s=i?-2.4:1.9;
      const a0=VL.a[i];VL.a[i]+=s*dt;
      const tooth=TAU/12,k0=Math.floor(a0/tooth),k1=Math.floor(VL.a[i]/tooth);
      if(k0!==k1){let d=VL.a[i]+Math.PI/2;d=Math.atan2(Math.sin(d),Math.cos(d));const n=Math.abs(d)<VLWIN[i]*3;tone(n?1900:1200,.03,'square',n?.04:.012,-300)}}
    vlDraw(el,now)});
}

/* ---------- Box III: the sliding plates ---------- */
const VPX=200,VPY=56,VPC=88,VP={anim:null,slide:null,raf:0};
const vpSide=(a,b)=>b===a-3?'T':b===a+3?'B':b===a-1?'L':'R';
function vpPath(p){const cell=VPS[p],from=p?VPS[p-1]:-1,to=p<7?VPS[p+1]:8;return[from<0?'L':vpSide(cell,from),vpSide(cell,to)]}
const VPPT={L:[0,44],R:[88,44],T:[44,0],B:[44,88]},vpW=p=>10;
function vpPlate(c,p,x,y,small){
  const s=small?small/VPC:1;c.save();c.translate(x,y);c.scale(s,s);
  const g=c.createLinearGradient(0,0,VPC,VPC);g.addColorStop(0,'#a97a45');g.addColorStop(1,'#5a3a1c');rr(c,2,2,VPC-4,VPC-4,6,g);
  if(!small){c.strokeStyle='rgba(255,220,170,.25)';c.lineWidth=1;rr(c,3,3,VPC-6,VPC-6,5);c.stroke();rr(c,2,2,VPC-4,VPC-4,6);c.strokeStyle='rgba(0,0,0,.6)';c.stroke()}
  const[a,b]=vpPath(p),A=VPPT[a],B=VPPT[b],w0=vpW(p),w1=vpW(p+1),M=[(A[0]+44)/2,(A[1]+44)/2],N=[(B[0]+44)/2,(B[1]+44)/2];
  c.lineCap='round';
  const seg=(P0,P1,w,col,dx)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(P0[0]+dx,P0[1]+dx);c.quadraticCurveTo(44+dx,44+dx,P1[0]+dx,P1[1]+dx);c.stroke()};
  c.lineCap='butt';seg(A,B,(w0+w1)/2+3,'rgba(40,22,8,.9)',0);
  c.strokeStyle='#1c0f05';c.lineWidth=w0;c.beginPath();c.moveTo(...A);c.lineTo(...M);c.stroke();c.lineWidth=w1;c.beginPath();c.moveTo(...N);c.lineTo(...B);c.stroke();
  c.lineWidth=(w0+w1)/2;c.beginPath();c.moveTo(...M);c.quadraticCurveTo(44,44,...N);c.stroke();
  c.lineCap='round';c.lineWidth=(w0+w1)/2;c.beginPath();c.moveTo(...M);c.quadraticCurveTo(44,44,...N);c.stroke();
  for(const[q,r]of[[10,10],[78,10],[10,78],[78,78]])circ(c,q,r,2.4,'rgba(30,16,6,.7)');
  c.restore();
}
let VPART=null;
function vpArt(){
  if(VPART)return VPART;const W=520,H=380,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#2e2116','#0e0905'],1400);
  /* oak lid with iron bands */
  let g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#4a2f1a');g.addColorStop(.5,'#5a3a20');g.addColorStop(1,'#3a2414');c.fillStyle=g;rr(c,16,20,W-32,H-40,10);c.fill();
  for(let i=0;i<34;i++){c.strokeStyle='rgba(20,10,4,'+(.1+Math.random()*.15).toFixed(2)+')';c.lineWidth=1;c.beginPath();const y=24+i*10;c.moveTo(18,y);c.bezierCurveTo(160,y+4,320,y-4,W-18,y+2);c.stroke()}
  for(const y of[40,H-40]){rect(c,16,y-8,W-32,16,'#2b2a28');for(let x=30;x<W-20;x+=36){circ(c,x,y,3,'#111');circ(c,x-.8,y-.8,1.4,'#6b6660')}}
  /* the recessed frame and its track */
  rr(c,VPX-12,VPY-12,VPC*3+24,VPC*3+24,8,'#1b1612');rr(c,VPX-4,VPY-4,VPC*3+8,VPC*3+8,4,'#0a0705');
  /* the bolt housing on the left, the catch beneath the last cell */
  rr(c,VPX-40,VPY+28,30,32,4,'#2b2a28');rect(c,VPX-14,VPY+38,14,12,'#0a0705');
  /* the schematic: the groove as it should run */
  rr(c,34,96,128,150,6,'rgba(0,0,0,.35)');c.save();c.translate(42,112);
  for(let p=0;p<8;p++){const cell=VPS[p];c.strokeStyle='rgba(255,220,160,.18)';c.strokeRect((cell%3)*36,(cell/3|0)*36,36,36)}
  c.strokeStyle='rgba(255,225,180,.55)';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(-8,18);VPS.forEach(cell=>c.lineTo((cell%3)*36+18,(cell/3|0)*36+18));c.lineTo(2*36+18,2*36+18);c.stroke();
  circ(c,2*36+18,2*36+18,5,'rgba(255,225,180,.55)');c.restore();
  txt(c,'the bolt’s road',98,272,11,'rgba(255,220,150,.5)',F_OLD);
  return VPART=v;
}
function vpDraw(el,now){
  const c=el.cx;c.drawImage(vpArt(),0,0,el.W,el.H);
  const e=T.vp.indexOf(-1),cx=i=>VPX+(i%3)*VPC,cy=i=>VPY+(i/3|0)*VPC;
  rr(c,cx(e)+4,cy(e)+4,VPC-8,VPC-8,4,'#050302');
  if(e===8){circ(c,cx(8)+44,cy(8)+44,10,'#2b2a28');circ(c,cx(8)+44,cy(8)+44,6,'#0a0705')}
  const sl=VP.slide,ps=sl?Math.min(1,(now-sl.t0)/.2):1;
  T.vp.forEach((p,i)=>{if(p<0)return;let x=cx(i),y=cy(i);if(sl&&sl.to===i){const e2=1-Math.pow(1-ps,3);x=cx(sl.from)+(x-cx(sl.from))*e2;y=cy(sl.from)+(y-cy(sl.from))*e2}
    c.fillStyle='rgba(0,0,0,.5)';c.fillRect(x+5,y+7,VPC-6,VPC-6);vpPlate(c,p,x,y)});
  if(sl&&ps>=1)VP.slide=null;
  const a=VP.anim;
  if(a){const p=clamp((now-a)/2.2,0,1),pts=[[VPX-26,VPY+44],...(vpTrace(T.vp)||VPS).map(cell=>[cx(cell)+44,cy(cell)+44]),[cx(8)+44,cy(8)+44]],L=pts.length-1,f=Math.min(1,p/.8)*L,k=Math.min(L-1,Math.floor(f)),t=f-k;
    const bx=pts[k][0]+(pts[k+1][0]-pts[k][0])*t,by=pts[k][1]+(pts[k+1][1]-pts[k][1])*t;
    c.strokeStyle='rgba(232,207,134,.35)';c.lineWidth=4;c.lineCap='round';c.beginPath();pts.slice(0,k+1).forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.lineTo(bx,by);c.stroke();
    circ(c,bx,by,8,'#8a6a35');circ(c,bx-2,by-2,4,'#e8cf86');
    if(p>.85){c.fillStyle='rgba(0,0,0,'+((p-.85)/.15).toFixed(2)+')';c.fillRect(0,0,el.W,el.H)}}
}
function vpMove(i){
  if(VP.anim||VP.slide)return;const e=T.vp.indexOf(-1),r=i/3|0,q=i%3,er=e/3|0,eq=e%3;
  if(Math.abs(r-er)+Math.abs(q-eq)!==1){noise(.05,.05,900);return}
  T.vp[e]=T.vp[i];T.vp[i]=-1;VP.slide={from:i,to:e,t0:performance.now()/1000};
  noise(.18,.1,260);tone(70,.15,'sawtooth',.03,-10);setTimeout(()=>{noise(.05,.16,1500);tone(140,.08,'square',.04,-40)},190);
  if(vpSolved(T.vp)){VP.anim=performance.now()/1000+.25;el$('vpBox').out.textContent='The groove runs unbroken. A brass bolt starts to travel along it.';
    for(let k=0;k<6;k++)setTimeout(()=>noise(.1,.06,700+k*90),400+k*250);setTimeout(()=>{noise(.12,.25,2400);tone(110,.3,'sine',.18,-20)},2100);
    finishModal(()=>{T.vb[2]=1;VP.anim=null;say('A catch releases and the banded lid swings up. An eye-marked seal lies inside.',5)},2550)}
}
function openPlates(){
  vState();
  const el=vxPanel('vpBox','The banded lockbox','Slide a plate into the gap beside it by tapping or clicking it. Keys: the arrow keys slide the plate next to the gap in that direction. The schematic on the left shows the road the bolt must travel.',520,380,'<button class="btn" data-z type="button">Reset the plates</button>');
  if(!el.wired){el.wired=1;
    el.querySelector('[data-z]').onclick=()=>{if(VP.anim)return;T.vp=vpScramble();noise(.4,.1,300);el.out.textContent='You drag every plate back to where you found them.'};
    el.cv.addEventListener('pointerdown',e=>{const[x,y]=el.pos(e),q=Math.floor((x-VPX)/VPC),r=Math.floor((y-VPY)/VPC);if(q<0||q>2||r<0||r>2)return;vpMove(r*3+q)});}
  VP.anim=null;VP.slide=null;
  el.out.textContent='Eight bronze plates in an iron frame, each etched with a piece of a groove. One square is empty.';
  el.cv.setAttribute('aria-label','A three by three frame holding eight bronze plates, each etched with a straight or a bent piece of groove, with one gap. The schematic shows the groove running in from the bolt housing on the left, along the top row left to right, back along the middle row, then along the bottom row to the catch in the bottom right corner, which must stand empty.');
  openModal('vpBox',code=>{if(code==='Escape'){closeModal();return}const e=T.vp.indexOf(-1),r=e/3|0,q=e%3;
    if(code==='ArrowUp'&&r<2)vpMove(e+3);else if(code==='ArrowDown'&&r>0)vpMove(e-3);else if(code==='ArrowLeft'&&q<2)vpMove(e+1);else if(code==='ArrowRight'&&q>0)vpMove(e-1)});
  vxLoop('vpBox',VP,(dt,now)=>vpDraw(el,now));
}

/* ---------- the vault door ---------- */
const VMC=[250,190],VMR=150,VMH=[[175,250],[250,100],[325,250]],VMT=[[480,100],[480,190],[480,280]];
const VM={held:-1,px:0,py:0,turn:0,wv:0,drag:false,a0:0,anim:null,jamT:0,hold:0,said:0,raf:0};
const vmOk=i=>T.vs[i]===VREC[i];
let VMART=null;
function vmArt(){
  if(VMART)return VMART;const W=560,H=380,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,W,H,['#2a2620','#0b0a08'],1500);
  /* the frame the door sits in */
  rect(c,40,20,420,340,'#1b1915');vxGrain(c,W,H,600,.06);
  /* the tray */
  rr(c,446,56,68,268,8,'#1d150e');c.strokeStyle='rgba(201,162,74,.3)';rr(c,446,56,68,268,8);c.stroke();
  VMT.forEach(([x,y])=>{circ(c,x,y,28,'#0d0906');ring(c,x,y,28,28,'rgba(0,0,0,.6)',2)});
  return VMART=v;
}
function vmDraw(el,now){
  const c=el.cx,[X,Y]=VMC,a=VM.anim,op=a&&a.k==='open'?Math.min(1,(now-a.t0)/2.4):T.vopen?1:0;
  c.drawImage(vmArt(),0,0,el.W,el.H);
  /* the deadbolts: thrown into the frame, primed by a seated seal, drawn back by the wheel */
  const wb=Math.min(1,VM.turn/(3*Math.PI));
  [[-1,0],[0,-1],[1,0]].forEach(([dx,dy],i)=>{const pr=vmOk(i)?.35:0,bo=Math.max(pr,wb>.15*(i+1)?Math.min(1,(wb-.15*(i+1))/.3):0),out=VMR+26-bo*34;
    c.save();c.translate(X,Y);c.rotate(Math.atan2(dy,dx));rect(c,VMR-22,-11,out-VMR+22,22,'#55524a');rect(c,VMR-22,-11,out-VMR+22,4,'#7b776c');rect(c,out-4,-11,4,22,'#2a2824');c.restore()});
  if(op<1){
    c.save();if(op>0){c.translate(X+VMR,Y);c.scale(1-op*.82,1);c.translate(-(X+VMR),-Y)}
    const g=c.createRadialGradient(X-50,Y-60,30,X,Y,VMR);g.addColorStop(0,'#86827a');g.addColorStop(1,'#34322d');circ(c,X,Y,VMR,g);
    ring(c,X,Y,VMR-2,VMR-2,'rgba(0,0,0,.6)',3);ring(c,X,Y,VMR-16,VMR-16,'rgba(0,0,0,.35)',2);
    for(let i=0;i<24;i++){const q=i/24*TAU;circ(c,X+Math.cos(q)*(VMR-9),Y+Math.sin(q)*(VMR-9),3,'#24221e');circ(c,X+Math.cos(q)*(VMR-9)-1,Y+Math.sin(q)*(VMR-9)-1,1.4,'#9a958a')}
    line(c,[[X,Y-VMR+18],[X,Y+VMR-18]],'rgba(0,0,0,.45)',2);
    txt(c,'Nº 7',X,Y+VMR-34,12,'rgba(230,220,200,.35)',F_OLD);
    /* the three hollows */
    VMH.forEach(([x,y],i)=>{circ(c,x,y,30,'#1a1916');ring(c,x,y,30,30,'#8a6a35',2.5);sealShape(c,VREC[i],x,y,18,'#0b0a09','rgba(201,162,74,.45)');
      const s=T.vs[i];if(s>=0)sealDisc(c,s,x,y,25,vmOk(i)?0:.35);});
    /* the wheel */
    c.save();c.translate(X,Y);c.rotate(VM.turn+(VM.jamT>0?Math.sin(VM.jamT*40)*.05*VM.jamT:0));
    for(let s=0;s<6;s++){c.save();c.rotate(s*TAU/6);rect(c,-4,-50,8,46,'#5d4a2c');rect(c,-2.5,-50,3,46,'#c9a24a');circ(c,0,-52,7,'#3a2a12');circ(c,-1,-53,3,'#e8cf86');c.restore()}
    ring(c,0,0,46,46,'#3a2a12',8);ring(c,0,0,46,46,'#b8964e',4);circ(c,0,0,14,'#3a2a12');circ(c,-3,-3,6,'#d8b86c');c.restore();
    c.restore();
  }
  if(op>0){c.save();c.beginPath();c.arc(X,Y,VMR-4,0,TAU);c.clip();c.fillStyle='rgba(0,0,0,'+(op*.92).toFixed(2)+')';c.fillRect(X-VMR,Y-VMR,VMR*2*(1-op*.82),VMR*2);c.restore()}
  /* the tray of seals you carry */
  for(let k=0;k<3;k++)if(vHave(k)&&VM.held!==k)sealDisc(c,k,VMT[k][0],VMT[k][1],24,0);
  if(VM.held>=0)sealDisc(c,VM.held,VM.px,VM.py-10,26,Math.sin(now*3)*.05);
  if(VM.held>=0)VMH.forEach(([x,y])=>{if(Math.hypot(VM.px-x,VM.py-y)<40)ring(c,x,y,33,33,'rgba(232,207,134,.8)',2)});
}
function vmMsg(t){el$('vmBox').out.textContent=t}
function vmPick(k){
  if(VM.anim||T.vopen)return;if(T.vb[k]!==2){vmMsg('You have not found the '+VSEAL[k]+' seal.');return}
  const i=T.vs.indexOf(k);if(i>=0){T.vs[i]=-1;noise(.1,.1,1800);tone(300,.1,'triangle',.05,-100)}VM.held=k;
}
function vmPlace(i){
  if(VM.held<0)return;const k=VM.held,o=T.vs[i];T.vs[i]=k;VM.held=-1;
  if(vmOk(i)){noise(.15,.25,300);tone(80,.3,'sine',.25,-20);setTimeout(()=>{noise(.1,.2,1600);tone(200,.1,'square',.05,-80)},140);vmMsg('The '+VSEAL[k]+' seal seats with a deep clunk. One deadbolt lifts in its channel.')}
  else{noise(.08,.12,1100);tone(260,.12,'triangle',.05,-60);vmMsg('The '+VSEAL[k]+' seal sits crooked in a hollow that is not its shape.')}
  if(o>=0&&o!==k)vmMsg(el$('vmBox').out.textContent+' The '+VSEAL[o]+' seal goes back into the tray.');
}
function vmTurn(d){
  if(VM.anim||T.vopen)return;
  if(!T.vs.every((s,i)=>vmOk(i))){VM.turn=clamp(VM.turn+d,-.25,.25);if(Math.abs(VM.turn)>=.24&&VM.jamT<=0){VM.jamT=.5;noise(.2,.2,500);tone(60,.25,'sine',.2,-10);
      const n=[0,1,2].filter(i=>!vmOk(i)).length;vmMsg('The wheel moves a finger’s width and jams. '+(n===1?'One deadbolt still holds.':n+' deadbolts still hold.'))}return}
  const before=VM.turn;VM.turn=Math.max(0,VM.turn+Math.max(0,d));
  if(Math.floor(before/(Math.PI/3))!==Math.floor(VM.turn/(Math.PI/3))){noise(.08,.1,900);tone(110,.08,'square',.03,-20)}
  if(VM.turn>=3*Math.PI){VM.turn=3*Math.PI;VM.anim={k:'open',t0:performance.now()/1000+.3};vmMsg('The last bolt draws back. The door begins to swing.');
    noise(1.4,.2,140);tone(45,1.8,'sine',.3,-6);setTimeout(()=>{tone(220,1.4,'sawtooth',.02,-120);noise(.6,.08,2200)},600);
    finishModal(()=>{T.vopen=1;VM.anim=null;vaultOpened()},2900)}
}
function vaultOpened(){
  VOPENT=time;sfx.door();if(!OPT.calm){shake=.2;for(let i=0;i<30;i++)VDUST.push({x:350+Math.random()*100,y:30+Math.random()*30,vx:(Math.random()-.5)*16,vy:Math.random()*10,l:.8+Math.random()*.9})}
  say('The vault door swings wide. On a worn cloth inside lies a steel axle.',5);
}
function openVaultDoor(){
  vState();
  const el=vxPanel('vmBox','The vault door','Drag a seal from the tray into a hollow; tap a seated seal to lift it out again. Then turn the wheel: drag it round, or hold Turn the wheel. Keys: 1, 2 or 3 picks the crescent, star or eye seal, then 1, 2 or 3 picks a hollow from left to right; 0 returns it; hold Right to turn.',560,380,'<button class="btn" data-t type="button">Turn the wheel</button>');
  if(!el.wired){el.wired=1;
    const tb=el.querySelector('[data-t]');let iv=0;const stop=()=>{clearInterval(iv);iv=0};
    tb.addEventListener('pointerdown',e=>{e.preventDefault();stop();vmTurn(.12);iv=setInterval(()=>{if(!modal||modal.id!=='vmBox'){stop();return}vmTurn(.12)},50)});
    ['pointerup','pointerleave','pointercancel'].forEach(t=>tb.addEventListener(t,stop));tb.onclick=()=>{if(!iv)vmTurn(.12)};
    const holeAt=(x,y)=>VMH.findIndex(([a,b])=>Math.hypot(x-a,y-b)<40),trayAt=(x,y)=>VMT.findIndex(([a,b])=>Math.hypot(x-a,y-b)<34);
    el.cv.addEventListener('pointerdown',e=>{if(VM.anim||T.vopen)return;const[x,y]=el.pos(e);VM.px=x;VM.py=y;
      if(VM.held>=0){const i=holeAt(x,y);if(i>=0)vmPlace(i);else{VM.held=-1;vmMsg('You put the seal back in the tray.')}return}
      const h=holeAt(x,y);if(h>=0&&T.vs[h]>=0){vmPick(T.vs[h]);VM.drag=true;el.cv.setPointerCapture(e.pointerId);return}
      const t=trayAt(x,y);if(t>=0&&vHave(t)){vmPick(t);VM.drag=true;VM.sx=x;VM.sy=y;el.cv.setPointerCapture(e.pointerId);return}
      if(Math.hypot(x-VMC[0],y-VMC[1])<60){VM.wdrag=true;VM.a0=Math.atan2(y-VMC[1],x-VMC[0]);el.cv.setPointerCapture(e.pointerId)}});
    el.cv.addEventListener('pointermove',e=>{const[x,y]=el.pos(e);VM.px=x;VM.py=y;
      if(VM.wdrag){const a=Math.atan2(y-VMC[1],x-VMC[0]);let d=a-VM.a0;d=Math.atan2(Math.sin(d),Math.cos(d));VM.a0=a;vmTurn(d)}});
    const up=e=>{if(VM.wdrag){VM.wdrag=false;return}if(!VM.drag)return;VM.drag=false;const[x,y]=el.pos(e);if(Math.hypot(x-(VM.sx||-99),y-(VM.sy||-99))<8)return;const i=holeAt(x,y);if(i>=0)vmPlace(i)};
    el.cv.addEventListener('pointerup',up);el.cv.addEventListener('pointercancel',()=>{VM.drag=false;VM.wdrag=false});
  }
  VM.held=-1;VM.anim=null;VM.turn=0;VM.jamT=0;VM.drag=false;VM.wdrag=false;
  const n=[0,1,2].filter(k=>T.vb[k]===2).length;
  vmMsg(n===3?'Three hollows in the steel, and three seals in your hands.':n?'Three seals hold the vault closed. You carry '+n+' of them.':'Three seals hold the vault closed. Three shaped hollows in its face are empty.');
  el.cv.setAttribute('aria-label','A round steel vault door with a six-spoked wheel and three shaped hollows: a star on the left, a crescent at the top, an eye on the right. '+(T.vs.some(s=>s>=0)?'Seated: '+T.vs.map((s,i)=>s>=0?VSEAL[s]+' seal in the '+['left','top','right'][i]+' hollow':'').filter(Boolean).join(', ')+'.':''));
  openModal('vmBox',code=>{if(code==='Escape'){closeModal();return}
    if(code==='ArrowRight'||code==='KeyD'||code==='KeyL'){vmTurn(.18);return}
    if(code==='Digit0'||code==='Numpad0'){VM.held=-1;return}
    const m=/^(?:Digit|Numpad)([1-3])$/.exec(code);if(!m)return;const i=+m[1]-1;
    if(VM.held<0){vmPick(i);if(VM.held>=0){VM.px=VMT[i][0];VM.py=VMT[i][1]-30}}else vmPlace(i)});
  vxLoop('vmBox',VM,(dt,now)=>{VM.jamT=Math.max(0,VM.jamT-dt);if(!T.vs.every((s,i)=>vmOk(i))&&VM.jamT<=0&&!VM.wdrag)VM.turn*=Math.max(0,1-dt*8);vmDraw(el,now)});
}

/* ---------- the room ---------- */
{const R=ROOMS.m8;
 const v=R.objs.find(o=>o.label==='Pick the vault lock');
 Object.assign(v,{x:344,y:8,w:100,h:62,
   label:()=>T.p8?'The empty vault':T.vopen?(time-VOPENT<1.2?'The vault door swings open':'Take the steel axle'):'Study the vault door',
   act:()=>{vState();if(T.p8){say('The vault stands open and empty.',3);return}
     if(T.vopen){if(time-VOPENT<1.2)return;T.p8=1;sfx.pick();givePart(7);return}
     openVaultDoor()}});
 R.objs.filter(o=>o.label==='Open the lockbox').forEach((o,k)=>Object.assign(o,{
   label:()=>{const s=vState().vb[k];return s===0?'Study the '+VBOX[k]+' lockbox':s===1?'Take the '+VSEAL[k]+' seal':'An empty '+VBOX[k]+' lockbox'},
   act:()=>{const s=vState().vb[k];
     if(s===0){[openRings,openTumblers,openPlates][k]();return}
     if(s===1){T.vb[k]=2;sfx.pick();tone(200,.2,'sine',.1,-20);const n=T.vb.filter(v=>v===2).length;say('You take the '+VSEAL[k]+' seal. It is heavier than it looks. '+(n<3?n+' of 3.':'All three seals.'),4);return}
     say(['Only the brass dial and an empty velvet bed.','Only the iron wheels, still now.','Only the plates and the bolt that ran through them.'][k],3)},
   draw:(c,o)=>{const s=vState().vb[k];rect(c,o.x,o.y+8,44,22,['#7a6233','#3d4144','#5a3a20'][k]);
     if(s===0)rect(c,o.x-1,o.y+4,46,8,['#9a7c42','#55595c','#6b4a2c'][k]);else{rect(c,o.x,o.y-6,44,10,['#9a7c42','#55595c','#6b4a2c'][k]);rect(c,o.x+4,o.y+10,36,14,'#120c08');if(s===1)sealShape(c,k,o.x+22,o.y+17,6,'#d8b86c')}}}));
 const L=R.lights;R.lights=()=>{const s=vState().vb,a=[...L()];s.forEach((v,k)=>{if(v===1)a.push({x:112+k*60,y:84,r:34,a:.35,col:'255,210,140'})});
   if(T.vopen&&!T.p8)a.push({x:394,y:40,r:50,a:.4,col:'230,220,200'});a.push({x:394,y:44,r:46,a:.18});return a};
}
function vaultUpdate(dt){
  vState();
  if(T.p8&&!T.vopen){T.vopen=1;T.vb=[2,2,2];T.vs=VREC.slice()} /* finished before the seals existed */
  for(const d of VDUST){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=28*dt;d.l-=dt}for(let i=VDUST.length-1;i>=0;i--)if(VDUST[i].l<=0)VDUST.splice(i,1);
}
PSTATE.m8={open:()=>!!(T.vopen||T.p8),axle:()=>!!T.vopen&&!T.p8,down:()=>(T.parts||[]).filter(Boolean).length>=10};
[0,1,2].forEach(k=>{PSTATE.m8['c'+k]=()=>!(T.vb&&T.vb[k]);PSTATE.m8['o'+k]=()=>!!T.vb&&T.vb[k]===1;PSTATE.m8['e'+k]=()=>!!T.vb&&T.vb[k]===2});
PMORE.m8={over(c){if(VDUST.length)for(const d of VDUST){c.fillStyle='rgba(150,110,80,'+Math.min(.6,d.l*.7).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}}};
MZP[7][2]='A vault with three locked boxes along the wall: a brass dial, three iron tumblers, eight sliding plates. Each gives one seal; the three seals open the vault door.';
/* ===== Make It Harder: the Dead Switchboard (m1). Four substations, sixteen wires, one master circuit =====
   Each exchange board on the north wall is a substation that needs its own four conductors. You can carry
   four ordinary wires at a time. A repair is all or nothing: a wrong batch, a wrong socket or walking away
   sends every wire of the attempt back to where it lay. Each repaired substation gives one heavy master
   cable; the four master cables, set on the right bus terminals, wake the master cabinet. */
const SWW=[
  ['B2','blue','#41679c'],['N5','navy','#1e2a4c'],['Y8','pale yellow','#cfc48c'],['V3','violet','#61427c'],
  ['W7','white','#d9d3c4'],['R1','rust red','#91442b'],['U4','burgundy','#5a1d2a'],['G6','dark green','#24442e'],
  ['S9','sage','#7e9170'],['T3','teal','#2c6b68'],['O2','ochre','#a77c2d'],['C8','charcoal','#353537'],
  ['L5','lavender','#9585aa'],['K7','copper brown','#7b4b2c'],['A4','amber','#b5781e'],['E1','slate grey','#57616b']];
const SWSPOT=[[196,100],[456,108],[126,200],[316,196],[516,206],[226,306],[446,316],[90,143],[560,143],[250,243],[390,243],[70,100],[570,104],[210,200],[90,300],[560,300]];
const SWAT=[0,10,14,6,12,2,9,15,1,11,5,13,7,4,8,3];        /* where each wire lies */
const SWPATCH=[[176,84,4.2,1.4,0],[436,92,3.6,1.2,1.1],[106,184,4.8,1.6,2.3],[296,180,3.9,1.3,.6],[496,190,4.4,1.5,1.9],[206,290,3.4,1.1,2.8],[426,300,5,1.7,.3]];
const SBX=[44,140,388,486],SBN=['I','II','III','IV'];
/* the four sockets of each substation, left to right and top to bottom: which of its four wires each one is tagged for */
const SBSOCK=[[2,0,3,1],[1,3,0,2],[3,1,2,0],[0,2,1,3]];
const MBUS=[2,0,3,1];                                       /* the master bus terminals, left to right: III, I, IV, II */
/* the plates are fed by the dead circuits: once the master breaker is home they are dead for good, drawn or not */
const swHaz=()=>T.mopen||T.p1?[]:[{x:34,y:128,w:572,h:30,a:pulse(2.6,1.0,0)},{x:34,y:228,w:572,h:30,a:pulse(2.6,1.0,1.3)},...SWPATCH.map(([x,y,p,o,f])=>({x,y,w:40,h:32,a:pulse(p,o,f),patch:1}))];
const swS=()=>{if(!Array.isArray(T.wf)||T.wf.length!==16)T.wf=Array(16).fill(0);if(!Array.isArray(T.ss)||T.ss.length!==4)T.ss=[0,0,0,0];
  if(!Array.isArray(T.mc)||T.mc.length!==4)T.mc=[0,0,0,0];if(!Array.isArray(T.mb)||T.mb.length!==4)T.mb=[-1,-1,-1,-1];return T};
const swCarry=()=>swS().wf.map((v,i)=>v===1?i:-1).filter(i=>i>=0);
const swHazAt=i=>{const[x,y]=SWSPOT[SWAT[i]];return swHaz().find(h=>x>h.x&&x<h.x+h.w&&y>h.y&&y<h.y+h.h)};
const swOnHaz=h=>player.x+9>h.x&&player.x-9<h.x+h.w&&player.y>h.y&&player.y-12<h.y+h.h;
const swNeed=k=>[0,1,2,3].map(j=>k*4+j);
let SWMOPEN=0,SWHUD='',SWBZ=0;const SWSPK=[],SWLAST=[];
/* every live plate in three states the eye can tell apart in the dark: dead (no arcs, dark lamps), warning
   (amber pulses and small sparks for the last 0.7 s) and live (blue-white arcs that light the floor round it).
   It reads the same swHaz() as the damage and the wire pickup, so what you see is what bites. */
function swHazDraw(c){
  const calm=OPT.calm,rnd=calm?rng(Math.floor(time*3)+7):Math.random;
  swHaz().forEach((h,n)=>{const on=h.a===2,warn=h.a===1,cy=h.y+h.h/2,ends=h.patch?[[h.x+4,h.y+4],[h.x+h.w-4,h.y+4],[h.x+4,h.y+h.h-4],[h.x+h.w-4,h.y+h.h-4]]:[[h.x+6,h.y+6],[h.x+6,h.y+h.h-6],[h.x+h.w-6,h.y+6],[h.x+h.w-6,h.y+h.h-6]];
    c.save();
    /* the indicator lamps at the plate's corners: always there, so a dead plate still shows where it is */
    const blink=calm?1:.6+.4*Math.sin(time*TAU*4);
    for(const[x,y]of ends){circ(c,x,y,2.2,'#0b0a09');circ(c,x,y,1.5,on?'#e6eeff':warn?'rgba(255,184,80,'+blink.toFixed(2)+')':'#3a2a1e')}
    c.globalCompositeOperation='lighter';
    if(warn){const a=(calm?.7:.45+.55*Math.abs(Math.sin(time*TAU*3)));
      c.strokeStyle='rgba(255,170,70,'+(a*.7).toFixed(2)+')';c.lineWidth=1.4;c.strokeRect(h.x+1,h.y+1,h.w-2,h.h-2);
      rect(c,h.x,h.y,h.w,h.h,'rgba(255,150,50,'+(a*.12).toFixed(3)+')');
      for(const[x,y]of ends)rglow(c,x,y,h.patch?14:22,'255,170,70',.45*a);
      const sp=h.patch?2:6;for(let i=0;i<sp;i++){const x=h.x+6+rnd()*(h.w-12),y=h.y+4+rnd()*(h.h-8);line(c,[[x,y],[x+rnd()*6-3,y-2-rnd()*4]],'rgba(255,214,150,.9)',.8);rglow(c,x,y,6,'255,190,110',.35)}}
    if(on){vgrad(c,h.x,h.y-14,h.w,h.h+28,[[0,'rgba(110,150,230,0)'],[.5,'rgba(140,175,240,.32)'],[1,'rgba(110,150,230,0)']]);
      c.strokeStyle='rgba(190,215,255,.75)';c.lineWidth=1.2;c.strokeRect(h.x+1,h.y+1,h.w-2,h.h-2);
      const arcs=h.patch?2:3,step=h.patch?7:11;
      for(let q=0;q<arcs;q++){const p=[];for(let x=h.x+4;x<=h.x+h.w-4;x+=step)p.push([x,cy+(rnd()-.5)*h.h*.85]);p.push([h.x+h.w-4,cy+(rnd()-.5)*h.h*.6]);
        line(c,p,'rgba(120,160,240,.45)',4.5);line(c,p,'rgba(236,244,255,.95)',1.1)}
      for(const[x,y]of ends)rglow(c,x,y,h.patch?18:26,'190,215,255',.55)}
    c.restore();SWLAST[n]=h.a});
}

/* ---------- drawing helpers shared by the room and the close-ups ---------- */
function swCoil(c,i,x,y,s){
  const col=SWW[i][2];c.save();c.translate(x,y);c.scale(s,s);
  oval(c,1,3,11,6,'rgba(0,0,0,.45)');
  for(let r=0;r<3;r++){c.strokeStyle=wgShade(col,-.45);c.lineWidth=3.6;c.beginPath();c.ellipse(0,-r*.8,9-r*1.6,5-r*.9,0,0,TAU);c.stroke();
    c.strokeStyle=col;c.lineWidth=2.2;c.beginPath();c.ellipse(0,-r*.8-.3,9-r*1.6,5-r*.9,0,0,TAU);c.stroke()}
  c.strokeStyle=col;c.lineWidth=2.2;c.beginPath();c.moveTo(8,0);c.quadraticCurveTo(13,2,15,-2);c.stroke();rect(c,14,-4,4,4,'#b48a3e');
  /* the paper tag with its code */
  rect(c,-16,-10,13,8,'#d8ccaa');txt(c,SWW[i][0],-9.5,-3.6,6.2,'#2a1c10',F_TYPE);
  c.restore();
}
function wgShade(hex,f){const n=parseInt(hex.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,m=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return 'rgb('+m(r)+','+m(g)+','+m(b)+')'}
function swCable(c,col,x0,y0,x1,y1,w,sag){
  const p=()=>{c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0,y0+sag,x1,y1+sag,x1,y1)};c.lineCap='round';
  p();c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=w+4;c.stroke();p();c.strokeStyle=wgShade(col,-.45);c.lineWidth=w+1.5;c.stroke();
  p();c.strokeStyle=col;c.lineWidth=w;c.stroke();c.save();c.setLineDash([2,3]);p();c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=w*.6;c.stroke();c.restore();
}

/* ---------- the substation close-up ---------- */
const SB={k:0,mode:'look',held:-1,end:-1,conn:{},anim:null,px:0,py:0,raf:0,spk:[],batch:[]},SBW=600,SBH=400,SBJ=[290,182];
const sbT=t=>[[170,116],[410,116],[170,248],[410,248]][t];
const sbCode=(k,t)=>SBSOCK[k][t],sbSock=(k,j)=>SBSOCK[k].indexOf(j);
const SBTRAY=[150,250,350,450],SBTY=350;
let SBART=[];
function sbArt(k){
  if(SBART[k])return SBART[k];const v=mkCv(SBW*2,SBH*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,SBW,SBH,['#22201c','#090807'],1600+k);
  /* walnut door frame, Bakelite face */
  kShadow(c,16,12,SBW-32,300,14,.9);kSlab(c,16,12,SBW-32,300,10,'#3a2416','wood',1);kSlab(c,28,22,SBW-56,280,6,'#171312','metal',.35);kRust(c,28,22,SBW-56,280,1611+k,.25);
  for(const[x,y]of[[40,34],[SBW-40,34],[40,290],[SBW-40,290]])kScrew(c,x,y,4,x*.05+k);
  /* the enamel plaque: which conductors this substation wants */
  kShadow(c,110,28,360,34,5,.7);c.save();rr(c,110,28,360,34,3);c.clip();c.fillStyle='#d4cab0';c.fillRect(110,28,360,34);grain(c,'paper',110,28,360,34,.6);vgrad(c,110,28,360,34,[[0,'rgba(255,255,255,.18)'],[1,'rgba(80,60,30,.25)']]);c.restore();
  c.strokeStyle='#6a5a3a';c.lineWidth=1;rr(c,113,31,354,28,2);c.stroke();kScrew(c,118,45,2.4,.3);kScrew(c,462,45,2.4,1.2);
  txt(c,'SUBSTATION '+SBN[k],290,44,12,'#2a1c10',F_OLD);txt(c,swNeed(k).map(i=>SWW[i][0]+' '+SWW[i][1]).join(',  '),290,56,8.5,'#3a2a18',F_OLD);
  /* the engraved circuit: every socket to the porcelain junction */
  for(let t=0;t<4;t++){const[x,y]=sbT(t);c.strokeStyle='rgba(200,170,110,.22)';c.lineWidth=1.4;c.setLineDash([5,4]);c.beginPath();c.moveTo(x,y);c.lineTo(...SBJ);c.stroke();c.setLineDash([])}
  let g=c.createRadialGradient(SBJ[0]-8,SBJ[1]-8,2,...SBJ,30);g.addColorStop(0,'#efe8d8');g.addColorStop(1,'#8f8676');circ(c,SBJ[0]+2,SBJ[1]+4,29,'rgba(0,0,0,.5)');circ(c,...SBJ,28,g);
  c.save();c.beginPath();c.arc(...SBJ,28,0,TAU);c.clip();const q=rng(91+k);c.strokeStyle='rgba(90,80,60,.22)';c.lineWidth=.5;for(let i=0;i<8;i++){c.beginPath();let px=SBJ[0]+(q()-.5)*50,py=SBJ[1]+(q()-.5)*50;c.moveTo(px,py);for(let n=0;n<3;n++){px+=(q()-.5)*14;py+=(q()-.5)*14;c.lineTo(px,py)}c.stroke()}c.restore();
  ring(c,...SBJ,28,28,'rgba(0,0,0,.4)',1.5);ring(c,...SBJ,18,18,'rgba(0,0,0,.25)',1);for(let i=0;i<4;i++){const a=i*TAU/4+.78;kScrew(c,SBJ[0]+Math.cos(a)*22,SBJ[1]+Math.sin(a)*22,2.2,a)}kGlass(c,...SBJ,28);
  for(let t=0;t<4;t++){const[x,y]=sbT(t),j=sbCode(k,t),w=swNeed(k)[j];
    circ(c,x+1,y+2,17,'rgba(0,0,0,.5)');circ(c,x,y,15,'#0b0a09');g=c.createRadialGradient(x-4,y-4,1,x,y,13);g.addColorStop(0,'#e6c47e');g.addColorStop(1,'#4a3412');circ(c,x,y,12,g);kBezel(c,x,y,14,3);circ(c,x,y,4.5,'#120c05');ring(c,x,y,4.5,4.5,'rgba(255,230,180,.2)',.8);
    /* the tag: a band of the conductor's colour and its code, readable without the colour */
    const ty=y<SBJ[1]?y-30:y+20;kShadow(c,x-20,ty,40,14,3,.6);rr(c,x-20,ty,40,14,2,'#d4cab0');rect(c,x-20,ty,7,14,SWW[w][2]);txt(c,SWW[w][0],x+4,ty+10.5,9,'#2a1c10',F_TYPE);
    txt(c,String(t+1),x+(x<SBJ[0]?-24:24),y+4,9,'rgba(200,170,110,.5)',F_OLD)}
  /* the pilot lamp and the master-cable compartment */
  circ(c,534,58,11,'#0b0a09');kBezel(c,534,58,11,3);txt(c,'PILOT',534,80,7,'rgba(220,190,130,.6)',F_OLD);
  kShadow(c,502,120,60,140,8,.8);kSlab(c,502,120,60,140,4,'#211f1c');kBolt(c,508,126,2.2);kBolt(c,556,254,2.2);
  /* the tray beneath */
  kShadow(c,90,318,420,72,10,.9);kSlab(c,90,318,420,72,6,'#3a2616','wood',1);c.save();rr(c,100,326,400,56,4);c.clip();c.fillStyle='#20150e';c.fillRect(100,326,400,56);grain(c,'cloth',100,326,400,56,.8);vgrad(c,100,326,400,56,[[0,'rgba(0,0,0,.5)'],[.3,'rgba(0,0,0,0)']]);c.restore();
  kLantern(c,SBW,SBH,300,460,440,.1);
  SBTRAY.forEach((x,i)=>{oval(c,x,SBTY+10,32,8,'rgba(0,0,0,.4)');txt(c,String(i+1),x-40,SBTY+14,9,'rgba(201,162,74,.5)',F_OLD)});
  return SBART[k]=v;
}
function sbDraw(el,now){
  const c=el.cx,k=SB.k,done=swS().ss[k];c.drawImage(sbArt(k),0,0,SBW,SBH);
  const fix=SB.mode==='fix',tray=fix?SB.batch.filter(i=>SB.conn[i]==null&&i!==SB.held):swCarry();
  /* wires already plugged in (or the finished repair): each runs from its socket into the junction */
  const conn=done?Object.fromEntries(swNeed(k).map((w,j)=>[w,sbSock(k,j)])):SB.conn;
  for(const w in conn){const A=sbT(conn[w]);swCable(c,SWW[w][2],A[0],A[1],SBJ[0]+(A[0]<SBJ[0]?-20:20),SBJ[1]+(A[1]<SBJ[1]?-10:10),4,26);circ(c,A[0],A[1],7.5,'#120c06');c.fillStyle=kBrass(c,A[0]-6,A[1]-6,A[0]+6,A[1]+6);c.beginPath();c.arc(A[0],A[1],6,0,TAU);c.fill();circ(c,A[0]-1.5,A[1]-1.5,1.6,'rgba(255,240,200,.5)')}
  /* the wire in hand, and the socket it would go into */
  if(SB.held>=0){swCoil(c,SB.held,SB.px,SB.py,2.2);
    for(let t=0;t<4;t++){const[x,y]=sbT(t);if(Math.hypot(SB.px-x,SB.py-y)<30)ring(c,x,y,18,18,'rgba(232,207,134,.8)',2)}}
  tray.forEach(i=>{const s=fix?SB.batch.indexOf(i):swCarry().indexOf(i);swCoil(c,i,SBTRAY[s],SBTY,2.2)});
  if(!tray.length&&!fix&&!done)txt(c,'You carry no wires.',300,SBTY+6,11,'rgba(200,180,150,.5)',F_OLD);
  /* pilot: dim green when the substation lives */
  const lit=done||(SB.anim&&now-SB.anim.t0>.9);if(lit){circ(c,534,58,8,'#5f8f5a');rglow(c,534,58,30,'120,200,120',.22)}else circ(c,534,58,8,'#1c241b');kGlass(c,534,58,8);
  /* the compartment: clicks open on success and shows the heavy cable */
  const op=done&&!SB.anim?1:SB.anim?clamp((now-SB.anim.t0-1.1)/.5,0,1):0;
  if(op>0){rr(c,506,124,52,132,3,'#050505');if(!(done&&swS().mc[k]&&!SB.anim)||SB.anim){for(let r=0;r<3;r++)ring(c,532,200,20-r*5,11-r*3,'#4a3a2a',5);rect(c,525,160,16,11,'#b48a3e');txt(c,SBN[k],533,168.5,7.5,'#2a1c10',F_OLD)}
    c.save();c.translate(502,120);c.scale(1-op*.85,1);kSlab(c,0,0,60,140,4,'#3a3630');c.restore()}
  else{kSlab(c,506,124,52,132,3,'#3a3630');circ(c,548,190,4.5,'#141210');circ(c,547,189,1.6,'#8a867b');kRivet(c,512,130,1.6);kRivet(c,552,250,1.6)}
  for(const s of SB.spk){c.strokeStyle='rgba(255,'+(170+Math.random()*80|0)+',90,'+Math.min(1,s.l*2).toFixed(2)+')';c.lineWidth=1.4;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*.03,s.y-s.vy*.03);c.stroke()}
  if(SB.anim){const p=now-SB.anim.t0;if(p<.4){c.fillStyle='rgba(255,240,200,'+((.4-p)*.3).toFixed(2)+')';c.fillRect(0,0,SBW,SBH)}}
}
function sbMsg(t){el$('sbBox').out.textContent=t}
function sbSparks(x,y,n){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=100+Math.random()*240;SB.spk.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-100,l:.3+Math.random()*.4})}}
function sbReturn(msg){ /* the whole batch goes back where it lay, and the panel forgets the attempt */
  const ws=SB.mode==='fix'?SB.batch:swCarry();ws.forEach(i=>T.wf[i]=0);SB.mode='look';SB.batch=[];SB.conn={};SB.held=-1;if(msg)sbMsg(msg);sbButtons()}
function sbBegin(){
  if(SB.anim)return;const k=SB.k,s=swS();if(s.ss[k]){sbMsg('Substation '+SBN[k]+' already lives.');return}if(SB.mode==='fix')return;
  const c=swCarry();if(c.length!==4){sbMsg('A repair needs four conductors in hand. You carry '+c.length+'.');sfx.bad();return}
  const need=swNeed(k);if(!need.every(i=>c.includes(i))){sbSparks(...SBJ,26);noise(.25,.22,2600);tone(90,.25,'sawtooth',.06,-30);sbReturn('The circuit rejects the mismatched conductors. They spring away, back to where they lay.');return}
  SB.mode='fix';SB.batch=c.slice();SB.batch.forEach(i=>T.wf[i]=3);SB.conn={};noise(.1,.08,1200);
  sbMsg('The four conductors are right. Plug each one into the socket tagged with its code, then energize.');sbButtons();
}
function sbTerm(t){
  if(SB.mode!=='fix'||SB.anim)return;
  const occ=Object.keys(SB.conn).find(w=>SB.conn[w]===t);
  if(SB.held<0){if(occ!=null){delete SB.conn[occ];noise(.06,.08,2000);sbMsg('You pull the '+SWW[occ][1]+' wire out of socket '+(t+1)+'.')}return}
  let o='';if(occ!=null){delete SB.conn[occ];o=' The '+SWW[occ][1]+' wire comes out to make room.'}
  SB.conn[SB.held]=t;noise(.08,.16,1800);tone(180,.1,'square',.05,-60);sbMsg('The '+SWW[SB.held][1]+' wire plugs into socket '+(t+1)+'.'+o);SB.held=-1;
}
function sbPick(i){if(SB.mode!=='fix'||SB.anim||SB.conn[i]!=null||!SB.batch.includes(i))return;SB.held=i;noise(.08,.05,600)}
function sbEnergize(){
  if(SB.mode!=='fix'||SB.anim)return;const k=SB.k;SB.held=-1;
  const ok=[0,1,2,3].every(j=>SB.conn[k*4+j]===sbSock(k,j));
  tone(140,.12,'square',.05,-40);noise(.1,.1,900);
  if(!ok){const n=Object.keys(SB.conn).length;sbSparks(...SBJ,34);setTimeout(()=>{noise(.3,.25,3000);tone(70,.3,'sawtooth',.07,-20)},120);
    sbReturn((n<4?(n?['','Only one of the four is plugged in. ','Only two of the four are plugged in. ','Only three of the four are plugged in. '][n]:'Nothing is plugged in. '):'')+'Sparks leap the junction and every conductor springs loose, back to where it lay.');return}
  SB.anim={t0:performance.now()/1000};swNeed(k).forEach(i=>T.wf[i]=2);T.ss[k]=1;T.mc[k]=1;saveGame();SB.mode='look';
  setTimeout(()=>{noise(.08,.3,2200);tone(260,.08,'square',.06,-90)},350);setTimeout(()=>{tone(60,1.2,'sine',.1,0);tone(120,1.2,'sine',.03,0)},900);
  setTimeout(()=>{noise(.15,.22,1400);tone(330,.1,'square',.05,-60)},1200);
  sbMsg('The relay snaps over. The pilot glows a dim green, and a small door in the cabinet clicks open.');
  modalDelay(()=>{SB.anim=null;sbMsg('A heavy cloth-bound cable, tagged '+SBN[k]+', lies coiled in the compartment. You take it. '+T.mc.filter(Boolean).length+' of 4 master cables.');sfx.pick();sbButtons()},2300);
  sbButtons();
}
function sbButtons(){const el=$('sbBox');if(!el)return;const fix=SB.mode==='fix',done=swS().ss[SB.k];
  el.querySelector('[data-b]').hidden=fix||!!done;el.querySelector('[data-e]').hidden=!fix;}
function openSubstation(k){
  swS();
  const el=vxPanel('sbBox','Substation','Look as long as you like: looking moves nothing. Begin the repair with exactly four wires in hand. Then pick each wire and plug it into the socket tagged with its code, and energize. A wrong or unfinished repair, or stepping back, sends all four wires back where they lay. Keys: B begins; 1–4 picks a wire, then 1–4 a socket; 0 lets go; Enter energizes.',SBW,SBH,
    '<button class="btn" data-b type="button">Begin repair</button><button class="btn" data-e type="button">Energize</button>');
  if(!el.wired){el.wired=1;
    el.querySelector('[data-b]').onclick=sbBegin;el.querySelector('[data-e]').onclick=sbEnergize;
    el.querySelector('[data-x]').onclick=()=>closeModal();
    el.cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;const[x,y]=el.pos(e);SB.px=x;SB.py=y;if(SB.mode!=='fix'||SB.anim)return;
      for(let t=0;t<4;t++){const[a,b]=sbT(t);if(Math.hypot(x-a,y-b)<26){sbTerm(t);return}}
      if(y>SBTY-30){const s=SBTRAY.findIndex(q=>Math.abs(x-q)<40),i=SB.batch[s];if(s>=0&&i!=null&&SB.conn[i]==null){sbPick(i);return}}
      if(SB.held>=0)SB.held=-1});
    el.cv.addEventListener('pointermove',e=>{const[x,y]=el.pos(e);SB.px=x;SB.py=y});
  }
  SB.k=k;SB.mode='look';SB.batch=[];SB.conn={};SB.held=-1;SB.anim=null;SB.spk=[];
  el.querySelector('h2').textContent='Substation '+SBN[k];
  const s=swS();sbMsg(s.ss[k]?'Substation '+SBN[k]+' hums. Its pilot glows a dim green.':'Dead. Four brass sockets around a porcelain junction, each one tagged.');sbButtons();
  el.cv.setAttribute('aria-label','Substation '+SBN[k]+'. Its plaque asks for '+swNeed(k).map(i=>SWW[i][1]+' '+SWW[i][0]).join(', ')+'. Sockets: '+[0,1,2,3].map(t=>(t+1)+' '+SWW[k*4+sbCode(k,t)][0]).join(', ')+'.');
  openModal('sbBox',code=>{if(SB.anim)return;
    if(code==='Escape'){closeModal();return}if(code==='KeyB'){sbBegin();return}if(code==='Enter'||code==='KeyL'){sbEnergize();return}
    if(code==='Digit0'||code==='Numpad0'){SB.held=-1;return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m||SB.mode!=='fix')return;const n=+m[1]-1;
    if(SB.held<0){if(SB.batch[n]!=null){sbPick(SB.batch[n]);SB.px=SBTRAY[n];SB.py=SBTY-30}}else{sbTerm(n);const P=sbT(n);SB.px=P[0];SB.py=P[1]+30}});
  SB.sig='';vxLoop('sbBox',SB,(dt,now)=>{for(const s of SB.spk){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=500*dt;s.l-=dt}SB.spk=SB.spk.filter(s=>s.l>0);
    /* draw only when something on the panel has changed */
    const g=SB.anim||SB.spk.length?'':[SB.k,SB.mode,SB.held,JSON.stringify(SB.conn),SB.batch.join(),T.wf.join(),T.ss.join(),T.mc.join(),SB.held>=0?Math.round(SB.px)+','+Math.round(SB.py):''].join('|');
    if(g&&g===SB.sig)return;SB.sig=g;sbDraw(el,now)});
  SB.stop=()=>{if(SB.mode==='fix'){sbReturn();say('Left unfinished, the circuit throws off its conductors. They lie back where you found them.',5);noise(.2,.1,2000)}};
}

/* ---------- the master cabinet ---------- */
const MB={held:-1,px:0,py:0,anim:null,raf:0,lev:0},MBW=640,MBH=400,MBX=[150,260,380,490],MBY=170,MBTRAY=[170,270,370,470],MBTY=346;
let MBART=null;
function mbArt(){
  if(MBART)return MBART;const v=mkCv(MBW*2,MBH*2),c=v.getContext('2d');c.scale(2,2);
  vxBack(c,MBW,MBH,['#24211c','#080706'],1700);
  kShadow(c,14,10,MBW-28,304,14,.9);kSlab(c,14,10,MBW-28,304,10,'#2e2b27','metal',1);kRust(c,14,10,MBW-28,304,1717,.45);kSlab(c,26,20,MBW-52,284,6,'#151413','stone',.6);
  for(let x=40;x<MBW-30;x+=40)for(const y of[30,294])kRivet(c,x,y,2.6);
  kShadow(c,230,28,180,22,4,.6);rr(c,230,28,180,22,3,'#d4cab0');grain(c,'paper',230,28,180,22,.5);txt(c,'MASTER CIRCUIT',320,43,12,'#2a1c10',F_OLD);
  /* two gauges, and four bus bars running to the breaker */
  for(const[x,lab]of[[110,'VOLTS'],[530,'LOAD']]){circ(c,x+1,87,36,'rgba(0,0,0,.5)');circ(c,x,84,34,'#0b0a09');kEnamel(c,x,84,30,x);kBezel(c,x,84,32,4);for(let i=0;i<=10;i++){const a=Math.PI*.8+i/10*Math.PI*1.4;line(c,[[x+Math.cos(a)*24,84+Math.sin(a)*24],[x+Math.cos(a)*29,84+Math.sin(a)*29]],'#3a2a18',i%5?1:2)}
    c.strokeStyle='#8a2a20';c.lineWidth=3;c.beginPath();c.arc(x,84,26,Math.PI*1.95,Math.PI*2.2);c.stroke();txt(c,lab,x,108,7,'#3a2a18',F_OLD)}
  MBX.forEach((x,t)=>{kShadow(c,x-5,MBY+30,10,94,4,.6);c.fillStyle=kBrass(c,x-5,0,x+5,0,.1);c.fillRect(x-5,MBY+30,10,94);
    circ(c,x+1,MBY+3,31,'rgba(0,0,0,.5)');circ(c,x,MBY,30,'#0b0a09');kPorcelainRing(c,x,MBY,30);
    kShadow(c,x-18,MBY-58,36,20,3,.6);rr(c,x-18,MBY-58,36,20,3,'#d4cab0');txt(c,SBN[MBUS[t]],x,MBY-43,14,'#2a1c10',F_OLD)});
  kShadow(c,120,MBY+120,400,10,4,.6);c.fillStyle=kBrass(c,0,MBY+120,0,MBY+130,.1);c.fillRect(120,MBY+120,400,10);for(const x of MBX)kBolt(c,x,MBY+125,3);
  /* the breaker housing */
  kShadow(c,556,150,52,150,8,.8);kSlab(c,556,150,52,150,4,'#2c2f31','stone',1);for(const y of[170,280]){c.fillStyle=kBrass(c,566,y,598,y+6);c.fillRect(566,y,32,6)}kBolt(c,562,156,2.2);kBolt(c,602,294,2.2);
  /* the tray */
  kShadow(c,110,318,420,72,10,.9);kSlab(c,110,318,420,72,6,'#3a2616','wood',1);c.save();rr(c,120,326,400,56,4);c.clip();c.fillStyle='#20150e';c.fillRect(120,326,400,56);grain(c,'cloth',120,326,400,56,.8);c.restore();
  kLantern(c,MBW,MBH,320,460,460,.1);
  return MBART=v;
}
function mbCable(c,i,x,y,coil){
  if(coil){for(let r=0;r<4;r++){ring(c,x,y-r*1.6,26-r*4,10-r*1.4,'#2a2018',7);ring(c,x,y-r*1.6-.6,26-r*4,10-r*1.4,'#5a4a36',4.5)}}
  rr(c,x+(coil?20:-12),y-(coil?20:0)-10,24,20,3,'#b48a3e');rr(c,x+(coil?22:-10),y-(coil?20:0)-8,20,16,2,'#6a4d1e');txt(c,SBN[i],x+(coil?32:0),y-(coil?20:0)+4,10,'#f0d79a',F_OLD);
}
function mbDraw(el,now){
  const c=el.cx,ok=T.mb.every((v,t)=>v===MBUS[t]),a=MB.anim,p=a?clamp((now-a.t0)/2.4,0,1):T.mopen?1:0;c.drawImage(mbArt(),0,0,MBW,MBH);
  /* gauge needles: asleep, then rising with the breaker */
  for(const[x,f]of[[110,.62],[530,.48]]){const n=Math.PI*.8+(.03+p*f+(p>0?Math.sin(now*9)*.01:0))*Math.PI*1.4;line(c,[[x,84],[x+Math.cos(n)*25,84+Math.sin(n)*25]],'#2a120a',1.8);circ(c,x,84,3,'#9a7a46');kGlass(c,x,84,30)}
  /* the four auxiliary lamps: one for each substation that lives */
  for(let k=0;k<4;k++){const x=250+k*46;circ(c,x,70,7,'#0b0a09');if(T.ss[k]){circ(c,x,70,5,'#5f8f5a');rglow(c,x,70,16,'120,200,120',.18)}txt(c,SBN[k],x,90,8,'rgba(200,170,110,.6)',F_OLD)}
  /* the bus terminals and whatever is seated on them */
  MBX.forEach((x,t)=>{const g=c.createRadialGradient(x-6,MBY-6,2,x,MBY,26);g.addColorStop(0,'#f0d08a');g.addColorStop(1,'#5a4016');circ(c,x,MBY,24,g);circ(c,x,MBY,9,'#1a1208');
    const i=T.mb[t];if(i>=0){swCable(c,'#4a3a2a',x,MBY+14,x+(i-1.5)*10,MBY+120,9,20);mbCable(c,i,x,MBY+6,0)}
    if(MB.held>=0&&Math.hypot(MB.px-x,MB.py-MBY)<40)ring(c,x,MBY,32,32,'rgba(232,207,134,.8)',2);
    if(p>0){const q=clamp(p*1.6-t*.15,0,1);c.fillStyle='rgba(255,220,150,'+(q*.35).toFixed(2)+')';c.fillRect(x-2,MBY+30,4,94*q)}});
  if(p>.4){c.fillStyle='rgba(255,220,150,'+((p-.4)*.4).toFixed(2)+')';c.fillRect(120,MBY+121,400*(p-.4)/.6,3)}
  for(let i=0;i<4;i++)if(T.mc[i]&&!T.mb.includes(i)&&MB.held!==i)mbCable(c,i,MBTRAY[i],MBTY,1);
  if(MB.held>=0)mbCable(c,MB.held,MB.px,MB.py+10,1);
  /* the breaker: a knife switch on a long handle */
  const L=a?Math.min(1,(now-a.t0)/.5):T.mopen?1:MB.lev;c.save();c.translate(582,280);c.rotate(-.9+L*1.2);rect(c,-4,-110,8,110,'#3a2a12');rect(c,-2,-110,3,110,'#c9a24a');rr(c,-12,-130,24,24,4,'#2a1612');c.restore();
  txt(c,'BREAKER',582,316,8,'rgba(201,162,74,.6)',F_OLD);
  if(p>=1&&!a&&ok)rglow(c,320,180,240,'255,210,140',.05);
}
function mbPick(i){if(MB.anim||T.mopen)return;if(!T.mc[i])return;const t=T.mb.indexOf(i);if(t>=0){T.mb[t]=-1;noise(.1,.08,1400)}MB.held=i}
function mbPlace(t){
  if(MB.held<0)return;const i=MB.held,o=T.mb[t];T.mb[t]=i;MB.held=-1;noise(.15,.2,500);tone(90,.2,'sine',.16,-20);
  el$('mbBox').out.textContent='Cable '+SBN[i]+' is bolted onto the '+['first','second','third','fourth'][t]+' bus terminal.'+(o>=0&&o!==i?' Cable '+SBN[o]+' comes off into the tray.':'');
}
function mbThrow(){
  if(MB.anim||T.mopen)return;MB.held=-1;const ok=T.mb.every((v,t)=>v===MBUS[t]);
  if(!ok){MB.lev=.35;setTimeout(()=>MB.lev=0,260);noise(.2,.25,800);tone(70,.25,'square',.06,-30);
    el$('mbBox').out.textContent=T.mb.includes(-1)?'The breaker kicks back. A bus terminal stands empty.':'The breaker kicks back with a bang. A bus terminal is carrying the wrong circuit.';return}
  MB.anim={t0:performance.now()/1000};noise(.2,.3,1200);tone(110,.3,'square',.08,-40);
  setTimeout(()=>{tone(55,2.2,'sine',.16,0);tone(110,2.2,'sine',.05,0)},400);for(let r=0;r<4;r++)setTimeout(()=>{noise(.07,.22,2600);tone(300+r*40,.08,'square',.04,-80)},700+r*260);
  el$('mbBox').out.textContent='The breaker drives home. Needles climb, relays lock one after another, and the old hum comes back into the walls.';
  finishModal(()=>{T.mopen=1;MB.anim=null;masterOpened()},2700);
}
function masterOpened(){
  SWMOPEN=time;sfx.light();noise(.3,.3,2400);setTimeout(()=>{noise(.2,.22,700);tone(150,.2,'square',.05,-50)},300);
  if(!OPT.calm){shake=.15;for(let i=0;i<24;i++)SWSPK.push({x:320+(Math.random()-.5)*40,y:66,vx:(Math.random()-.5)*90,vy:-Math.random()*60,l:.4+Math.random()*.4})}
  say('Below the master cabinet a steel compartment cracks open. Inside lies a brass casing.',5);
}
function openMaster(){
  swS();
  const el=vxPanel('mbBox','The master cabinet','Set each heavy cable on the bus terminal marked with its numeral: drag it, or tap the cable and then the terminal. Tap a seated cable to lift it off. Then throw the breaker. Keys: 1–4 picks cable I–IV, then 1–4 a terminal from left to right; 0 lets go; L or Enter throws the breaker.',MBW,MBH,'<button class="btn" data-k type="button">Throw the breaker</button>');
  if(!el.wired){el.wired=1;el.querySelector('[data-k]').onclick=mbThrow;
    const termAt=(x,y)=>MBX.findIndex(a=>Math.hypot(x-a,y-MBY)<40),trayAt=(x,y)=>MBTRAY.findIndex(a=>Math.abs(x-a)<44&&Math.abs(y-MBTY)<34);
    el.cv.addEventListener('pointerdown',e=>{if(e.button!==0||MB.anim||T.mopen)return;const[x,y]=el.pos(e);MB.px=x;MB.py=y;
      if(x>550&&y>140&&y<310){mbThrow();return}
      if(MB.held>=0){const t=termAt(x,y);if(t>=0)mbPlace(t);else MB.held=-1;return}
      const t=termAt(x,y);if(t>=0&&T.mb[t]>=0){mbPick(T.mb[t]);MB.drag=1;el.cv.setPointerCapture(e.pointerId);return}
      const i=trayAt(x,y);if(i>=0&&T.mc[i]&&!T.mb.includes(i)){mbPick(i);MB.drag=1;MB.sx=x;MB.sy=y;el.cv.setPointerCapture(e.pointerId)}});
    el.cv.addEventListener('pointermove',e=>{const[x,y]=el.pos(e);MB.px=x;MB.py=y});
    el.cv.addEventListener('pointerup',e=>{if(!MB.drag)return;MB.drag=0;const[x,y]=el.pos(e);if(Math.hypot(x-(MB.sx||-99),y-(MB.sy||-99))<8)return;const t=termAt(x,y);if(t>=0)mbPlace(t)});
  }
  MB.held=-1;MB.anim=null;MB.lev=0;MB.drag=0;
  el.out.textContent='Four bus terminals, each engraved with a numeral. Four heavy cables in the tray.';
  el.cv.setAttribute('aria-label','The master cabinet. Bus terminals from left to right are marked '+MBUS.map(i=>SBN[i]).join(', ')+'. A breaker handle on the right.');
  openModal('mbBox',code=>{if(MB.anim)return;if(code==='Escape'){closeModal();return}if(code==='KeyL'||code==='Enter'){mbThrow();return}
    if(code==='Digit0'||code==='Numpad0'){MB.held=-1;return}
    const m=/^(?:Digit|Numpad)([1-4])$/.exec(code);if(!m)return;const n=+m[1]-1;
    if(MB.held<0){mbPick(n);MB.px=MBTRAY[n];MB.py=MBTY-40}else mbPlace(n)});
  MB.sig='';vxLoop('mbBox',MB,(dt,now)=>{const g=MB.anim||T.mopen?'':[MB.held,MB.lev,T.mb.join(),T.mc.join(),T.ss.join(),MB.held>=0?Math.round(MB.px)+','+Math.round(MB.py):''].join('|');if(g&&g===MB.sig)return;MB.sig=g;mbDraw(el,now)});
}

/* ---------- the room ---------- */
{const R=ROOMS.m1;HAZ.m1=swHaz;
 const m=R.objs.find(o=>o.label==='Fix the panel');
 Object.assign(m,{y:8,h:60,
   label:()=>{const s=swS();return T.p1?'The master cabinet hums':T.mopen?(time-SWMOPEN<1.2?'The compartment opens':'Take the brass casing'):s.ss.every(Boolean)?'Open the master cabinet':'Study the master cabinet'},
   act:()=>{const s=swS();
     if(T.p1){say('The master cabinet hums, whole again.',3);return}
     if(T.mopen){if(time-SWMOPEN<1.2)return;T.p1=1;sfx.pick();givePart(0);return}
     const n=s.ss.filter(Boolean).length;
     if(n<4){noise(.12,.1,500);say('The master cabinet is latched shut. Four lamps on its face, one for each auxiliary circuit: '+(n?n+' of them glow.':'all dark.'),5);return}
     if(!T.mlatch){T.mlatch=1;noise(.2,.3,600);tone(80,.3,'square',.08,-20);say('With all four circuits alive, the cover’s latch lets go with a heavy relay click.',4);setTimeout(()=>{if(mode==='play'&&roomId==='m1')openMaster()},900);return}
     openMaster()}});
 SBX.forEach((x,k)=>R.objs.push({x,y:8,w:84,h:58,label:()=>'Open substation '+SBN[k],act:()=>openSubstation(k),
   draw:(c,o)=>{const on=swS().ss[k];circ(c,o.x+42,o.y+50,3,on?'#5f8f5a':'#1c241b');if(on)rglow(c,o.x+42,o.y+50,12,'120,200,120',.25)}}));
 SWW.forEach((w,i)=>{const[x,y]=SWSPOT[SWAT[i]];R.objs.push({x:x-13,y:y-9,w:26,h:18,when:()=>swS().wf[i]===0&&!T.mopen,
   label:()=>'Take the '+w[1]+' wire, '+w[0],
   act:()=>{const s=swS(),h=swHazAt(i);
     if(swCarry().length>=4){sfx.bad();say('Your hands are full. Four wires is all you can carry.',3);return}
     if(h){if(!swOnHaz(h)){say('The '+w[1]+' wire lies out on the live plate. You will have to step onto it while it is dead.',4);return}
       if(h.a!==0){sfx.bad();say('Sparks crawl over the wire. Not now.',2);return}}
     s.wf[i]=1;sfx.pick();say('You take the '+w[1]+' wire, '+w[0]+'. '+swCarry().length+' of 4 in hand.',3)},
   draw:(c,o)=>swCoil(c,i,o.x+13,o.y+10,1)})});
 R.objs.push({x:40,y:178,w:34,h:30,solid:true,label:()=>swCarry().length?'Lay the wires back where they lay':'A cable drum',
   act:()=>{const c=swCarry();if(!c.length){say('An empty cable drum, wound with nothing.',2);return}c.forEach(i=>T.wf[i]=0);noise(.2,.08,500);say('You lay '+(c.length===1?'the wire':'all '+c.length+' wires')+' back where you found '+(c.length===1?'it':'them')+'.',4)},
   draw:(c,o)=>{oval(c,o.x+17,o.y+28,17,5,'rgba(0,0,0,.5)');circ(c,o.x+17,o.y+14,15,'#4a3422');circ(c,o.x+17,o.y+14,6,'#1a120c')}});
 const L=R.lights;R.lights=()=>{const a=[...L()],s=swS();s.ss.forEach((v,k)=>{if(v)a.push({x:SBX[k]+42,y:56,r:30,a:.22,col:'140,210,140'})});
   if(T.mopen&&!T.p1)a.push({x:320,y:70,r:44,a:.4,col:'255,210,140'});
   if(!T.mopen)for(const h of swHaz()){if(h.a===2){if(h.patch)a.push({x:h.x+h.w/2,y:h.y+h.h/2,r:46,a:.32,col:'150,185,255'});else for(let x=h.x+50;x<h.x+h.w;x+=110)a.push({x,y:h.y+h.h/2,r:64,a:.3,col:'150,185,255'})}
     else if(h.a===1){if(h.patch)a.push({x:h.x+h.w/2,y:h.y+h.h/2,r:26,a:.16,col:'255,170,80'});else for(const x of[h.x+10,h.x+h.w-10])a.push({x,y:h.y+h.h/2,r:34,a:.18,col:'255,170,80'})}}
   return a};
 /* without the paintings, the same three states */
 const ph=R.objs[0];if(ph&&ph.w===0)ph.draw=c=>{if(T.mopen)return;for(const h of swHaz()){rect(c,h.x,h.y,h.w,h.h,'#23272a');c.strokeStyle='#3c4246';c.lineWidth=1;c.strokeRect(h.x+.5,h.y+.5,h.w-1,h.h-1)}swHazDraw(c)};
}
function swUpdate(dt){
  const s=swS();
  if(T.p1&&!T.mopen){T.mopen=1;T.mlatch=1;T.ss=[1,1,1,1];T.mc=[1,1,1,1];T.mb=MBUS.slice();T.wf=Array(16).fill(2)} /* finished before the substations */
  if(T.cab||T.wire||T.wireOrd){delete T.cab;delete T.wire;delete T.wireOrd}
  if(!(modal&&modal.id==='sbBox'))s.wf.forEach((v,i)=>{if(v===3)s.wf[i]=0}); /* an attempt cut short by a reload */
  for(const p of SWSPK){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.l-=dt}for(let i=SWSPK.length-1;i>=0;i--)if(SWSPK[i].l<=0)SWSPK.splice(i,1);
  /* the buzz of a live plate, louder the nearer you stand; a crack as each one wakes */
  SWBZ-=dt;let d=1e9,wake=0;swHaz().forEach((h,n)=>{if(h.a!==2)return;const dx=Math.max(h.x-player.x,0,player.x-h.x-h.w),dy=Math.max(h.y-player.y,0,player.y-h.y-h.h);d=Math.min(d,Math.hypot(dx,dy));if(SWLAST[n]!==2&&SWLAST[n]!=null)wake=1});
  if(d<220){const v=1-d/220;if(wake)noise(.12,.12*v+.02,4200);if(SWBZ<=0){SWBZ=.12;tone(100,.14,'sawtooth',.035*v,0);noise(.1,.05*v,3000)}}
}
PSTATE.m1={mopen:()=>!!T.mopen&&!T.p1,mempty:()=>!!T.p1};
for(let i=0;i<4;i++){PSTATE.m1['cab'+i]=()=>false;PSTATE.m1['lit'+i]=()=>!!(T.ss&&T.ss[i])}
PMORE.m1={
  back(c,k){SBX.forEach((x,i)=>letters(c,k,SBN[i],x+42,62,7,'#c9a24a',F_OLD,.6));
    for(const[x,y]of SWPATCH)for(const yy of[y+10,y+22])line(c,[[x+5,yy],[x+35,yy]],k?'rgba(214,150,80,.55)':'rgba(176,120,60,.35)',1.2)},
  figs(){if(T.mopen)return[];const s=swS(),f=[];
    SWW.forEach((w,i)=>{if(s.wf[i]!==0)return;const[x,y]=SWSPOT[SWAT[i]];f.push([y+9,x,c=>swCoil(c,i,x,y+1,1)])});
    s.ss.forEach((v,k)=>{if(v)f.push([66,SBX[k]+42,c=>{circ(c,SBX[k]+42,58,2.6,'#6f9f68');rglow(c,SBX[k]+42,58,12,'120,200,120',.3)}])});return f},
  over(c){if(!T.mopen&&!T.p1)swHazDraw(c);
    for(const p of SWSPK){c.fillStyle='rgba(255,'+(190+Math.random()*60|0)+',120,'+Math.min(1,p.l*2).toFixed(2)+')';c.fillRect(p.x,p.y,1.6,1.6)}}
};
MZP[0][2]='The switchboard: four dead substations on the wall, sixteen wires across a live floor. Read a substation, carry its four wires to it, wire it, then wake the master cabinet with the four heavy cables.';
HUDX.push(()=>{if(!(chapter===8&&roomId==='m1'&&!T.p1&&Array.isArray(T.wf)))return '';const c=swCarry();
  return '<span class="chip key" title="Ordinary wires in hand, and master cables found">Wires '+(c.length?c.map(i=>SWW[i][0]).join(' '):'none')+' ('+c.length+'/4) \u00b7 Master cables '+T.mc.filter(Boolean).length+'/4</span>'});
function swHud(){const k=chapter===8&&roomId==='m1'&&!T.p1&&Array.isArray(T.wf)?T.wf.join()+T.mc.join():'';if(k!==SWHUD){SWHUD=k;updateHUD()}}
/* ===== Make It Harder: the last staircase, a crumbling descent (mstairs to base) =====
   She walks down on her own; you steer her between three lines of tread. Holes are fixed, cracked treads
   give way with a warning, and stones fall where a shadow first grows. Two landings are checkpoints. */
const DSL=[200,280,360],DSW=80,DSLAT=250,DSHOLE=[6,34];  /* lanes, lane width, steering speed, the part of a hole that catches you */
const DSROWS=[
  {y:330,h:'0'},{y:470,h:'2'},{y:600,h:'0'},{y:730,h:'2'},{y:860,h:'0'},
  {y:1040,h:'01'},{y:1190,h:'12'},{y:1300,c:'0'},{y:1400,s:'1'},{y:1510,h:'01'},{y:1630,h:'0',c:'2'},{y:1740,h:'12'},{y:1850,s:'0'},
  {y:2000,h:'02'},{y:2110,h:'12'},{y:2220,h:'2',c:'0'},{y:2330,h:'01'},{y:2440,h:'0',s:'2'},{y:2550,h:'12'}];
const DSCP=[0,900,1880],DSEND=2760,DSHY=110;
const dsSpeed=d=>d<900?80:d<1900?92:d<2620?100:Math.max(42,100-(d-2620)*.42);
const dsBad=r=>(r.h||'')+(r.c||'')+(r.s||'');           /* the lanes a row takes away, once it has fallen */
/* can a player who reacts in time always find a way? (checked by tools/puzzles.test.mjs) */
function dsReach(rows,lat,margin,cp){
  let R=new Set([1]),prevEnd=DSCP[cp|0]+12;
  for(const r of rows){if(r.y+DSHOLE[0]<=prevEnd)continue;const gap=(r.y+DSHOLE[0]-prevEnd)/dsSpeed(r.y),bad=dsBad(r),N=new Set();
    for(const l of[0,1,2])if(!bad.includes(l))for(const p of R)if(Math.abs(l-p)*DSW/lat<=gap-margin)N.add(l);
    if(!N.size)return false;R=N;prevEnd=r.y+DSHOLE[1]}
  return true;
}
const DS={d:0,x:320,vx:0,keys:{l:0,r:0},rows:[],fall:0,fade:0,end:0,raf:0,last:0,step:0,frag:[],dust:[],next:0,murm:4,behind:0,cp:0};
const dsLane=x=>Math.max(0,Math.min(2,Math.floor((x-200)/DSW)));
function dsReset(cp){
  DS.cp=cp;DS.d=DSCP[cp];DS.x=320;DS.vx=0;DS.fall=0;DS.fade=1;DS.end=0;DS.frag=[];DS.dust=[];DS.next=0;
  DS.rows=DSROWS.map(r=>({...r,cr:r.y<DS.d+12&&r.c?1:0,st:r.y<DS.d+12&&r.s?1:-1}));
}
function dsHoleAt(r,l){return (r.h||'').includes(l)||r.cr>=1&&(r.c||'').includes(l)||r.st>=1&&(r.s||'').includes(l)}
let DSART=null;
function dsTread(c,y0,y1,dy){ /* a run of worn stone treads, drawn between screen y0 and y1 */
  const t0=Math.floor((y0+DS.d-DSHY)/26)-1,t1=Math.ceil((y1+DS.d-DSHY)/26)+1;
  for(let t=t0;t<=t1;t++){const y=t*26-DS.d+DSHY,r=rng(t*7919+13),sh=44+r()*12|0;
    c.fillStyle='rgb('+sh+','+(sh-3)+','+(sh-8)+')';c.fillRect(200,y,240,26);grain(c,'stone',200,y,240,26,1,t*53,y+t*37);
    /* the nosing, rounded and polished by feet in the middle, chipped at the ends */
    c.fillStyle='rgba(225,210,190,.09)';c.fillRect(230,y+22,180,3);c.fillStyle='rgba(225,210,190,.05)';c.fillRect(205,y+22,230,3);
    if(r()<.5){c.fillStyle='rgba(0,0,0,.6)';const cx=r()<.5?200:428;c.beginPath();c.moveTo(cx,y+26);c.lineTo(cx+12,y+26);c.lineTo(cx+(cx<300?0:12),y+17);c.fill()}
    const g=c.createLinearGradient(0,y,0,y+26);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.18,'rgba(0,0,0,.12)');g.addColorStop(.9,'rgba(255,240,220,.04)');g.addColorStop(1,'rgba(255,240,220,.1)');c.fillStyle=g;c.fillRect(200,y,240,26);
    c.fillStyle='rgba(0,0,0,.55)';c.fillRect(200,y,240,2);
    for(let k=0;k<3;k++){const x=200+r()*240;c.strokeStyle='rgba(20,16,12,'+(.25+r()*.3).toFixed(2)+')';c.lineWidth=.8;c.beginPath();c.moveTo(x,y+4+r()*18);c.lineTo(x+(r()-.5)*30,y+4+r()*18);c.stroke()}
    if(r()<.3){c.fillStyle='rgba(40,50,30,.25)';c.beginPath();c.ellipse(200+r()*240,y+r()*26,6+r()*10,3,0,0,TAU);c.fill()}}
}
function dsWalls(c){
  const pinch=clamp((DS.d-1900)/700,0,1)*8;
  for(const s of[-1,1]){const x0=s<0?140:440+0,w=60;
    c.fillStyle='#1a1816';c.fillRect(s<0?0:440-pinch*0,0,s<0?200:200,384);grain(c,'stone',s<0?140:440,0,60,384,1,s*90,-DS.d);
    const t0=Math.floor((DS.d-DSHY)/40)-1;for(let t=t0;t<t0+12;t++){const y=t*40-DS.d+DSHY,r=rng(t*31+(s<0?1:2));
      for(let k=0;k<2;k++){const bx=(s<0?200-w:440)+k*30+(t%2)*8-4;c.fillStyle='rgb('+(30+r()*14|0)+','+(28+r()*12|0)+','+(26+r()*10|0)+')';c.fillRect(bx,y+1,29,38)}}
    const g=c.createLinearGradient(s<0?140:500,0,s<0?200:440,0);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,.15)');c.fillStyle=g;c.fillRect(s<0?140:440,0,60,384);
    if(pinch>0){c.fillStyle='rgba(10,9,8,.9)';c.fillRect(s<0?200:440-pinch,0,pinch,384)}
    c.fillStyle='rgba(0,0,0,.6)';c.fillRect(s<0?196:440,0,4,384);
    /* an iron handrail on squat posts, rusted, running down beside the treads */
    const hx=s<0?192:448,p0=Math.floor((DS.d-DSHY)/52)-1;for(let t=p0;t<p0+10;t++){const y=t*52-DS.d+DSHY;c.fillStyle='rgba(0,0,0,.5)';c.fillRect(hx-2,y+3,7,7);c.fillStyle='#2e2b27';c.fillRect(hx-3,y,6,6);c.fillStyle='rgba(200,185,160,.15)';c.fillRect(hx-3,y,6,1.4)}
    c.fillStyle='#24211e';c.fillRect(hx-1.5,0,3,384);c.fillStyle='rgba(190,170,140,.12)';c.fillRect(hx-1.5,0,1,384);kRust(c,hx-3,0,6,384,2201+s,.6)}
  c.fillStyle='#000';c.fillRect(0,0,140,384);c.fillRect(500,0,140,384);
}
function dsHole(c,r,l,y,k){ /* a missing piece of tread: black depth, broken lip, a little light on the far edge */
  const x=DSL[l],rr0=rng(r.y*13+l*7),w=DSW;c.save();
  c.beginPath();c.moveTo(x+2,y+2);for(let i=1;i<=8;i++)c.lineTo(x+i*w/8,y+2+rr0()*7);for(let i=1;i<=6;i++)c.lineTo(x+w-rr0()*7,y+i*7);
  for(let i=7;i>=0;i--)c.lineTo(x+i*w/8,y+40-rr0()*6);for(let i=5;i>=1;i--)c.lineTo(x+rr0()*7,y+i*7);c.closePath();
  const g=c.createLinearGradient(0,y,0,y+42);g.addColorStop(0,'#000');g.addColorStop(1,'#0b0907');c.fillStyle=g;c.fill();
  c.strokeStyle='rgba(150,130,110,'+(.25*k+.25).toFixed(2)+')';c.lineWidth=1.2;c.stroke();
  c.fillStyle='rgba(0,0,0,.4)';c.fillRect(x+4,y+38,w-8,4);c.restore();
}
function dsDraw(el,now){
  const c=el.cx;c.fillStyle='#000';c.fillRect(0,0,640,384);
  const sk=DS.fall>0&&!OPT.calm?(Math.random()-.5)*4:0;c.save();c.translate(sk,0);
  dsTread(c,0,384);
  /* the landings: a wide flat slab every checkpoint, and the last one */
  for(const y of[...DSCP.slice(1),DSEND+20]){const sy=y-DS.d+DSHY;if(sy>-80&&sy<440){c.fillStyle='#4a4744';c.fillRect(200,sy-18,240,52);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(200,sy-18,240,3)}}
  for(const r of DS.rows){const y=r.y-DS.d+DSHY;if(y<-60||y>420)continue;
    for(const l of[0,1,2]){
      if(dsHoleAt(r,l))dsHole(c,r,l,y,1);
      else if((r.c||'').includes(l)){ /* a cracked tread, seen from far: fractures spread as she nears */
        const p=clamp(1-(r.y-DS.d-12)/260,0,1),q=rng(r.y+l);c.strokeStyle='rgba(15,12,10,.85)';c.lineWidth=1.1;
        for(let i=0;i<4+p*8;i++){const x=DSL[l]+10+q()*60,yy=y+4+q()*34;c.beginPath();c.moveTo(x,yy);c.lineTo(x+(q()-.5)*26,yy+(q()-.5)*14);c.stroke()}
        if(p>.5&&!OPT.calm){c.save();c.translate((Math.random()-.5)*p*2,0);c.strokeStyle='rgba(200,190,170,.2)';c.strokeRect(DSL[l]+3,y+2,74,38);c.restore()}}
      else if((r.s||'').includes(l)&&r.st<1){ /* a shadow growing where a stone will land */
        const p=clamp(1-(r.y-DS.d-12)/300,0,1);if(p>0){c.fillStyle='rgba(0,0,0,'+(.2+p*.5).toFixed(2)+')';c.beginPath();c.ellipse(DSL[l]+40,y+20,10+p*26,4+p*10,0,0,TAU);c.fill()}
        if(r.st>=0){const f=r.st;const sy=y+20-(1-f)*260;c.fillStyle='#3d3a36';c.beginPath();c.ellipse(DSL[l]+40,sy,18,14,f*3,0,TAU);c.fill()}}
      if((r.s||'').includes(l)&&r.st>=1){const q=rng(r.y*3+l);for(let i=0;i<7;i++){c.fillStyle=['#3d3a36','#4a4642','#2e2b28'][i%3];c.beginPath();c.ellipse(DSL[l]+14+q()*52,y+6+q()*30,6+q()*8,4+q()*6,q()*3,0,TAU);c.fill()}}
    }}
  dsWalls(c);
  for(const d of DS.dust){c.fillStyle='rgba(170,160,145,'+(Math.min(.5,d.l*.5)).toFixed(2)+')';c.fillRect(d.x,d.y,1.5,1.5)}
  for(const f of DS.frag){c.fillStyle='#4a4642';c.fillRect(f.x,f.y,f.s,f.s)}
  /* the heroine: stepping down, lantern swinging; a stumble drops her and dims her */
  const fy=DS.fall>0?Math.min(1,(.9-DS.fall)/.5)*10:0;
  c.save();c.globalAlpha=DS.fall>0?Math.max(.3,DS.fall):1;herShade(c,DS.x,DSHY+12+fy);heroine(c,'heroine-lamp',DS.x,DSHY+12+fy,'down',DS.step,DS.fall<=0&&!DS.end);c.restore();
  c.restore();
  /* the dark: a lantern pool that tightens as she goes down, and the cold light of the basement rising at the end */
  const L=el.lc;L.globalCompositeOperation='source-over';L.fillStyle='rgba(0,0,0,'+(.5+clamp(DS.d/DSEND,0,1)*.18).toFixed(2)+')';L.fillRect(0,0,640,384);
  L.globalCompositeOperation='destination-out';const lr=1-clamp(DS.d/DSEND,0,1)*.15+(OPT.calm?0:Math.sin(now*7)*.012),lx=DS.x+(DS.vx>0?4:DS.vx<0?-4:0);
  /* the lantern throws its light down the stairs ahead of her, a long pool rather than a ring */
  L.save();L.translate((lx+320)/2,DSHY+96);L.scale(1.25*lr,1.9*lr);const g=L.createRadialGradient((lx-320)/2/(1.25*lr),-40,4,0,0,130);
  g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.85)');g.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=g;L.fillRect(-300,-200,600,400);L.restore();
  const near=clamp((DS.d-(DSEND-420))/420,0,1);if(near>0){const b=L.createLinearGradient(0,DSEND+40-DS.d+DSHY,0,DSEND-260-DS.d+DSHY);b.addColorStop(0,'rgba(0,0,0,'+near+')');b.addColorStop(1,'rgba(0,0,0,0)');L.fillStyle=b;L.fillRect(0,0,640,384)}
  c.drawImage(el.lv,0,0,640,384);
  c.save();c.globalCompositeOperation='lighter';rglow(c,lx,DSHY,60,'255,180,100',.1);if(near>0)rglow(c,320,DSEND+60-DS.d+DSHY,260,'60,190,180',.18*near);c.restore();
  if(DS.fade>0){c.fillStyle='rgba(0,0,0,'+DS.fade.toFixed(2)+')';c.fillRect(0,0,640,384)}
}
function dsFall(){
  DS.fall=.9;noise(.35,.3,300);tone(70,.4,'sine',.22,-25);sfx.scare();
  for(let i=0;i<16;i++)DS.frag.push({x:DS.x+(Math.random()-.5)*30,y:DSHY+10,vx:(Math.random()-.5)*40,vy:20+Math.random()*40,s:1.5+Math.random()*2.5,l:1});
  const last=hearts<=1;if(!last){hearts--;updateHUD()}
  DS.back=last?0:DS.cp;
  $('dsOut').textContent=last?'She slips, and catches herself on the edge. She climbs back to the top of the stairs to try again.':'Stone gives under her foot. She falls hard, and climbs back to the last landing.';
}
function dsStep(dt,now){
  if(DS.fade>0&&!DS.end&&DS.fall<=0)DS.fade=Math.max(0,DS.fade-dt*2);
  if(DS.fall>0){DS.fall-=dt;for(const f of DS.frag){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=200*dt}
    if(DS.fall<=0){dsReset(DS.back);T.dcp=DS.back;$('dsOut').textContent+=' ';}return}
  if(DS.end){DS.fade=Math.min(1,DS.fade+dt*.8);if(DS.fade>=1&&!DS.done){DS.done=1;T.dsc=2;delete T.dcp;closeModal();changeRoom('base',320,310);say('The stairs go down, and down, and down. At the bottom, the air hums.',6)}return}
  if(DS.fade>.2)return;
  const v=dsSpeed(DS.d),dir=(DS.keys.r?1:0)-(DS.keys.l?1:0);
  DS.vx+=(dir*DSLAT-DS.vx)*Math.min(1,dt*14);DS.x=clamp(DS.x+DS.vx*dt,214,426);
  const d0=DS.d;DS.d+=v*dt;DS.step+=v*dt/14;
  if(Math.floor(d0/26)!==Math.floor(DS.d/26))noise(.05,.035+Math.random()*.02,500+Math.random()*200);
  /* checkpoints */
  for(let i=DSCP.length-1;i>0;i--)if(DS.d>=DSCP[i]&&DS.cp<i){DS.cp=i;T.dcp=i;saveGame();$('dsOut').textContent='A landing. She pauses for breath before the next flight.';break}
  /* cracks give way, stones fall */
  for(const r of DS.rows){const ahead=r.y-DS.d-12;
    if(r.c&&!r.cr&&ahead<120){r.cr=1;noise(.25,.25,260);tone(60,.3,'sine',.18,-20);for(const l of r.c)for(let i=0;i<10;i++)DS.dust.push({x:DSL[+l]+10+Math.random()*60,y:r.y-DS.d+DSHY+10+Math.random()*20,vx:(Math.random()-.5)*10,vy:-Math.random()*8,l:1})}
    if(r.c&&!r.cr&&ahead<260&&Math.random()<dt*3)noise(.04,.05,1800);
    if(r.s&&r.st<0&&ahead<300){r.st=0;noise(.4,.05,1200)}
    if(r.s&&r.st>=0&&r.st<1){if(ahead<200)r.st=Math.min(1,r.st+dt*2.4);if(r.st>=1){noise(.3,.3,200);tone(55,.3,'sine',.2,-15);if(!OPT.calm)for(let i=0;i<12;i++)DS.dust.push({x:DSL[+r.s]+40+(Math.random()-.5)*40,y:r.y-DS.d+DSHY+20,vx:(Math.random()-.5)*30,vy:-Math.random()*20,l:1})}}
    /* does the tread beneath her hold? */
    const fy=DS.d+12;if(fy>r.y+DSHOLE[0]&&fy<r.y+DSHOLE[1]){const l=dsLane(DS.x),off=DS.x-(DSL[l]+40),nb=l+(off<0?-1:1);if(dsHoleAt(r,l)&&(Math.abs(off)<30||nb>=0&&nb<3&&dsHoleAt(r,nb))){dsFall();return}}}
  for(const d of DS.dust){d.x+=d.vx*dt;d.y+=d.vy*dt-v*dt;d.l-=dt*.6}DS.dust=DS.dust.filter(d=>d.l>0);
  /* the house around her: drips, wind, and something on the stairs behind, falling away at the end */
  DS.next-=dt;if(DS.next<=0){DS.next=1.2+Math.random()*2.4;const k=Math.random();
    if(k<.4)tone(1400+Math.random()*600,.08,'sine',.03,-500);else if(k<.7)noise(1.2,.04,180);else if(DS.d<DSEND-500){for(let i=0;i<3;i++)setTimeout(()=>noise(.06,.03*(1-DS.d/DSEND),400),i*380)}else tone(110,1.5,'sine',.02,-10)}
  if(DS.d>=DSEND){DS.end=1;$('dsOut').textContent='The last step. The basement’s cold light opens below her.'}
}
function openDescent(){
  let el=$('descent');
  if(!el){
    el=document.createElement('div');el.className='screen';el.id='descent';
    el.innerHTML='<div class="desc"><canvas role="img" aria-label="A long, broken stone staircase seen from above. The heroine walks down it with her lantern."></canvas><div id="dsOut" class="out" role="status" aria-live="polite"></div><div class="row"><button class="btn dsb" data-l type="button" aria-label="Steer left">Left</button><p class="small">She walks down on her own. Steer her around the missing steps: A and D, or the arrow keys. Esc steps away.</p><button class="btn dsb" data-r type="button" aria-label="Steer right">Right</button></div></div>';
    $('view').appendChild(el);
    const cv=el.querySelector('canvas'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=640*dpr;cv.height=384*dpr;el.cx=cv.getContext('2d');el.cx.setTransform(dpr,0,0,dpr,0,0);
    el.lv=mkCv(640,384);el.lc=el.lv.getContext('2d');
    for(const[k,s]of[['l','[data-l]'],['r','[data-r]']]){const b=el.querySelector(s),on=e=>{e.preventDefault();DS.keys[k]=1},off=()=>DS.keys[k]=0;
      b.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,off))}
    const kd=e=>{if(!modal||modal.id!=='descent')return;const k=e.code;if(k==='ArrowLeft'||k==='KeyA')DS.keys.l=1;if(k==='ArrowRight'||k==='KeyD')DS.keys.r=1},
      ku=e=>{const k=e.code;if(k==='ArrowLeft'||k==='KeyA')DS.keys.l=0;if(k==='ArrowRight'||k==='KeyD')DS.keys.r=0};
    window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',()=>{DS.keys.l=DS.keys.r=0});
  }
  T.dsc=1;const cp=Math.max(0,Math.min(DSCP.length-1,T.dcp|0));dsReset(cp);DS.done=0;DS.keys={l:0,r:0};DS.step=0;
  $('dsOut').textContent=cp?'Back on the landing where she last caught her breath.':'The steps go down into the dark. Some of them are missing.';
  openModal('descent',code=>{if(code==='Escape'){closeModal();say('She climbs back up to catch her breath. The descent will start again from the last landing.',5)}});
  vxLoop('descent',DS,(dt,now)=>{dsStep(dt,now);dsDraw(el,now)});
  saveGame();
}
{const s=ROOMS.mstairs.objs.find(o=>o.label==='Go down the staircase');
 s.act=()=>{if(T.dsc===2||T.asm){changeRoom('base',320,310);say('The stairs go down, and down, and down. At the bottom, the air hums.',6);return}
   say(T.dsc===1?'You start down again.':'You set your foot on the first step. The stone shifts under it.',3);setTimeout(()=>{if(mode==='play'&&roomId==='mstairs')openDescent()},700)};}
/* ===== Make It Harder: the elevator shaft (m9) =====
   Repair the lift, ride it blind to four floors (B1 to B4, each with one inspection seal), steer every ride
   with the brake, then bring it home on the failing ascent. Only then does the cabinet give up the winding key. */
const EZ=[0,900,1420,1940,2460],ERM=['m9','e1','e2','e3','e4'],EFN=['the upper landing','B1','B2','B3','B4'];
const ESP={m9:[399,96],e1:[320,104],e2:[320,104],e3:[320,104],e4:[399,96]};
const EBR=[300,640,1160,1690,2200];            /* breaches in the shaft wall, where stone comes through */
const EVM=150,EACC=220,EDEC=320,ECAGE=62,EBZ=30;   /* top speed, pull, brake, half the cage, half a breach (shaft units) */
function e9S(){
  const e=T.e9&&typeof T.e9==='object'?T.e9:(T.e9={rep:0,tok:[0,0,0,0],at:0,seen:[0,0,0,0,0],asc:0,aseg:0,trips:0});
  if(!Array.isArray(e.tok)||e.tok.length!==4)e.tok=[0,0,0,0];if(!Array.isArray(e.seen)||e.seen.length!==5)e.seen=[0,0,0,0,0];
  e.at=e.at>=0&&e.at<=4?e.at|0:0;e.aseg=Math.max(0,Math.min(2,e.aseg|0));e.trips=e.trips|0;
  if(T.p9&&!e.asc){e.rep=1;e.tok=[1,1,1,1];e.asc=1;e.at=0}   /* a save that finished the old lift */
  return e;
}
const eTok=()=>e9S().tok.filter(Boolean).length;
/* a breach's rhythm: it gets quicker and longer as you collect seals, but there is always time to cross */
function eBreach(i,n,trip){return{z:EBR[i],per:4.2-.2*n,live:1.2+.1*n,warn:.9,ph:((i*1.37+trip*.61)%1+1)%1}}
function eBState(b,t){const x=((t/b.per+b.ph)%1+1)%1*b.per;return x<b.live?2:x>b.per-b.warn?1:0}
/* from rest, just short of a breach, how long to get the whole cage through it (checked by tools/puzzles.test.mjs) */
function eCross(){const d=2*(ECAGE+EBZ)+20,ta=EVM/EACC,da=EVM*ta/2;return d<=da?Math.sqrt(2*d/EACC):ta+(d-da)/EVM}

/* ---------- the top landing ---------- */
{const R=ROOMS.m9,lift=R.objs.find(o=>o.label==='Run the lift');
 lift.x=356;lift.w=68;lift.h=58;
 lift.label=()=>{const e=e9S();return !e.rep?'Repair the lift':e.at!==0?'Call the lift':e.asc?'Look into the cage':'Step into the cage'};
 lift.act=()=>{const e=e9S();
   if(!e.rep){if(!T.cw||!T.fuse){say('The lift is dead. It needs '+(!T.cw&&!T.fuse?'a counterweight and a fuse':!T.cw?'a counterweight':'a fuse')+'.',4);return}openRepair();return}
   if(e.at!==0){e.at=0;sfx.door();noise(1.4,.12,160);say('You haul on the call chain. Far below, the cage starts up, and arrives with a long iron sigh.',5);saveGame();return}
   if(e.asc){say('The cage hangs still. It has done enough. So have you.',4);return}
   boardCage()};
 R.objs.push({x:426,y:40,w:36,h:26,label:()=>T.p9?'The compartment is empty':'Take the winding key',when:()=>e9S().asc&&!T.p9,
   act:()=>{if(T.p9)return;T.p9=1;updateHUD();sfx.pick();say('Behind the little iron door, on a bed of grease-black felt: the winding key.',4);afterPlay(()=>givePart(8),900)},
   draw:(c,o)=>{rect(c,o.x+2,o.y+2,32,22,'#26282a');rect(c,o.x+6,o.y+6,24,14,'#050505');if(!T.p9)rect(c,o.x+10,o.y+11,16,4,'#c9a24a')}});
 MZP[8][2]='An elevator shaft. Repair the lift, then ride it down blind to four floors, steering every trip. Each floor hides one inspection seal. With all four, the lift will try to bring you home.';
}

/* ---------- the repair: counterweight, fuse, relay, gate ---------- */
const ER={step:0,anim:0,raf:0,last:0};
function openRepair(){
  const el=vxPanel('erBox','The Lift Machinery','The machinery behind the gate, laid open. Do each job in turn: the button or Enter.',560,340,'<button class="btn" data-n type="button">Seat the counterweight</button>');
  if(!el.wired){el.wired=1;el.querySelector('[data-n]').onclick=()=>erNext()}
  ER.step=0;ER.anim=0;el.out.textContent='The counterweight cradle is empty, the fuse holder bare, the relay open.';erBtn();
  openModal('erBox',code=>{if(code==='Escape')closeModal();else if(code==='Enter'||code==='Space')erNext()});
  vxLoop('erBox',ER,(dt,now)=>{ER.anim=Math.min(1,ER.anim+dt*[1.4,.9,.8,.42][ER.step]);erDraw(el,now)});  /* the relay and the gate take their time */
}
const ERB=['Seat the counterweight','Close the fuse cover','Throw the relay'];
function erBtn(){const b=$('erBox').querySelector('[data-n]');b.textContent=ERB[ER.step]||'';b.style.display=ER.step<3?'':'none'}
function erNext(){if(ER.step>=3||ER.anim<1)return;const el=$('erBox');ER.step++;ER.anim=0;erBtn();
  if(ER.step===1){tone(60,.3,'sine',.25,-10);noise(.2,.2,300);el.out.textContent='The counterweight drops into its cradle with a sound you feel in your teeth.'}
  if(ER.step===2){tone(900,.05,'square',.06);noise(.1,.15,1200);el.out.textContent='The fuse seats. The cover swings shut and latches.'}
  if(ER.step===3){noise(.3,.3,2400);tone(120,.6,'sawtooth',.06,40);setTimeout(()=>{sfx.door();noise(1,.12,200)},500);
    const e=e9S();e.rep=1;e.at=0;updateHUD();saveGame();el.out.textContent='The relay snaps in. Somewhere above, a motor coughs and runs. The battered gate folds open.'}}
/* erDraw, the painted machine: src/maze/11-closeups.js */

/* ---------- boarding and the cage panel ---------- */
function boardCage(){
  const e=e9S(),sp=ESP[roomId];player.x=sp[0];player.y=Math.max(76,sp[1]-26);player.dir='up';sfx.door();  /* 76: the gate's sill, not inside the wall, or you could not walk out again */
  const landing=roomId;afterPlay(()=>{if(roomId===landing)openPanel()},380);
}
const EP={raf:0,last:0};
function openPanel(){
  const el=vxPanel('esBox','The Cage','Five brass buttons, worn smooth. Nothing says what is on each floor. Keys: 1 to 4 for B1 to B4, U for the upper landing.',520,380,
    '<button class="btn" data-f="1" type="button">B1</button><button class="btn" data-f="2" type="button">B2</button><button class="btn" data-f="3" type="button">B3</button><button class="btn" data-f="4" type="button">B4</button><button class="btn" data-f="0" type="button">Upper landing</button>');
  if(!el.wired){el.wired=1;el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>ePick(+b.dataset.f))}
  const e=e9S();el.querySelectorAll('[data-f]').forEach(b=>{const f=+b.dataset.f,dis=f===e.at||(f===0&&eTok()<4);b.disabled=dis;
    b.setAttribute('aria-label',(f?'B'+f:'Upper landing')+(f===e.at?', you are here':f===0&&eTok()<4?', locked':'')+(f&&e.tok[f-1]?', seal taken':''))});
  el.out.textContent=eTok()>=4?'All four seals sit in their recesses. The upper landing button has come unlocked.':e.at?'The cage waits at '+EFN[e.at]+'.':'The cage waits at the upper landing. Below it, four floors, none of them marked.';
  openModal('esBox',code=>{if(code==='Escape')closeModal();else if(/^Digit[0-4]$/.test(code))ePick(+code[5]);else if(code==='KeyU')ePick(0)});
  vxLoop('esBox',EP,(dt,now)=>esDraw(el,now));
}
function ePick(f){const e=e9S(),el=$('esBox');
  if(f===e.at){el.out.textContent='You are already at '+EFN[f]+'.';return}
  if(f===0&&eTok()<4){el.out.textContent='The upper landing button is held down by a small iron plate with four empty recesses.';tone(150,.15,'square',.05);return}
  closeModal();sfx.door();afterPlay(()=>{if(ERM[e.at]===roomId)openTrip(e.at,f,f===0)},250)}
/* esDraw, the painted cage panel: src/maze/11-closeups.js */

/* ---------- the shaft: every trip, and the climb home ---------- */
const ET={};
function openTrip(from,to,asc){
  const el=vxPanel('etBox',asc?'The Failing Ascent':'The Shaft',asc?'Keep the cage climbing. W or Up raises the drive lever, S or Down lowers it; hold Space to brake. Keep all three needles out of the hatched zones.':'Hold Space, S or Down, or the Brake button, to brake. Let go to travel. Watch the breaches in the shaft wall.',640,400,
    '<button class="btn" data-u type="button" aria-label="Raise the drive lever">Lever up</button><button class="btn" data-k type="button">Brake</button><button class="btn" data-d type="button" aria-label="Lower the drive lever">Lever down</button>');
  if(!el.wired){el.wired=1;
    const hold=(s,on)=>{const b=el.querySelector(s);b.addEventListener('pointerdown',e=>{e.preventDefault();on(1)});['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>on(0)))};
    hold('[data-k]',v=>ET.brk=v);el.querySelector('[data-u]').onclick=()=>eLever(1);el.querySelector('[data-d]').onclick=()=>eLever(-1);
    const xb=el.querySelector('[data-x]');xb.textContent='Stop';xb.onclick=()=>{if(!ET.dock)closeModal()};  /* once the bolts slide home, the trip is over */
    window.addEventListener('keydown',ev=>{if(!modal||modal.id!=='etBox')return;if(ev.code==='Space'||(!ET.asc&&(ev.code==='ArrowDown'||ev.code==='KeyS'))){ET.brk=1;ev.preventDefault()}});
    window.addEventListener('keyup',ev=>{if(ev.code==='Space'||ev.code==='ArrowDown'||ev.code==='KeyS')ET.brk=0});
    window.addEventListener('blur',()=>ET.brk=0)}
  el.querySelector('h2').textContent=asc?'The Failing Ascent':'The Shaft';el.querySelector('.small').textContent=asc?'Keep the cage climbing. W or Up raises the drive lever, S or Down lowers it; hold Space to brake. Keep all three needles out of the hatched zones.':'Hold Space, S or Down, or the Brake button, to brake. Let go to travel. Watch the breaches in the shaft wall.';
  el.querySelector('[data-u]').style.display=el.querySelector('[data-d]').style.display=asc?'':'none';
  const e=e9S();e.trips++;
  Object.assign(ET,{from,to,asc,z:EZ[from],v:0,brk:0,t:0,hit:0,dock:0,done:0,dark:0,heat:0,stop:null,frag:[],dust:[],msg:'',
    br:EBR.map((z,i)=>eBreach(i,eTok(),e.trips)).filter(b=>b.z>Math.min(EZ[from],EZ[to])&&b.z<Math.max(EZ[from],EZ[to])),shape:4+Math.random()*4});
  if(asc)eAscReset(e.aseg);
  ET.stop=()=>{if(!ET.done){if(ET.asc)say('You let the cage down to '+EFN[ET.from]+' again. The climb will start from the last stretch you made.',5);else say('The cage crawls back to '+EFN[ET.from]+'.',3)}};
  el.out.textContent=asc?'The doors slam and lock. The cage starts up.':'The gate rattles shut. The cage drops into the dark toward '+EFN[to]+'.';
  openModal('etBox',code=>{if(code==='Escape'&&!ET.dock)closeModal();else if(ET.asc&&(code==='ArrowUp'||code==='KeyW'))eLever(1);else if(ET.asc&&(code==='ArrowDown'||code==='KeyS'))eLever(-1)});
  const xb=el.querySelector('[data-x]');xb.disabled=false;
  vxLoop('etBox',ET,(dt,now)=>{ET.asc?eAscStep(dt,now):eTripStep(dt,now);xb.disabled=!!ET.dock;eTripDraw(el,now)});
  noise(.6,.12,140);
}
function eHit(soft){
  for(let i=0;i<18;i++)ET.frag.push({x:200+Math.random()*80-40,y:200-Math.random()*40,vx:(Math.random()-.5)*120,vy:-Math.random()*60,l:1});
  noise(.35,.35,240);tone(70,.3,'sine',.25,-20);if(!OPT.calm)shake=.4;
  if(soft)return;
  if(hearts>1){hearts--;updateHUD();sfx.scare();ET.hit=2;ET.v=0;$('etBox').out.textContent='Stone hammers the roof of the cage. It lurches and stops.'}
  else{ET.done=1;closeModal();say('Stone hammers the roof of the cage. It shudders to a stop, then crawls back to '+EFN[ET.from]+'. You hold on, shaking.',6)}
}
function eTripStep(dt,now){
  if(ET.done)return;ET.t+=dt;if(ET.hit>0)ET.hit-=dt;
  const dir=Math.sign(EZ[ET.to]-EZ[ET.from])||1,left=(EZ[ET.to]-ET.z)*dir;
  if(ET.dock){ET.dock+=dt;if(ET.dock>1.6){ET.done=1;eArrive(ET.to)}return}
  /* the lift lines itself up with the landing once it is close */
  const auto=left<ET.v*ET.v/(2*200)+6;
  if(auto)ET.v=Math.max(Math.min(ET.v,Math.sqrt(Math.max(0,2*200*left))),left>2?18:0);
  else if(ET.brk)ET.v=Math.max(0,ET.v-EDEC*dt);else ET.v=Math.min(EVM,ET.v+EACC*dt);
  ET.z+=dir*ET.v*dt;
  if(left<=2){ET.z=EZ[ET.to];ET.v=0;ET.dock=.01;tone(90,.2,'sine',.2,-10);setTimeout(()=>noise(.15,.25,700),300);setTimeout(()=>sfx.door(),700);$('etBox').out.textContent='The cage settles against '+EFN[ET.to]+'. Bolts slide home. The gate opens.';return}
  if(Math.floor(ET.t*6)!==Math.floor((ET.t-dt)*6)&&ET.v>20)noise(.05,.015+ET.v/EVM*.02,90);
  for(const b of ET.br){const st=eBState(b,ET.t),near=Math.abs(b.z-ET.z);
    if(st===1&&near<420&&Math.random()<dt*6)noise(.08,.04,1600);
    if(st===2&&ET.hit<=0&&near<ECAGE+EBZ){eHit(false);if(ET.done)return}}
}
function eArrive(f){const e=e9S(),first=!e.seen[f];e.at=f;e.seen[f]=1;closeModal();const sp=ESP[ERM[f]];changeRoom(ERM[f],sp[0],sp[1]);player.dir='down';T.sp=[sp[0],sp[1]];
  if(f===4&&!e.tok[3])say('The doors open on the upper landing. Except that the cage went down.',6);
  else if(!e.tok[f-1]&&f&&first)say(['','A cramped service landing. Somewhere ahead, a shutter rattles.','Water, ankle deep. Pipes drip, and something hisses.','A dark landing. The air feels used, as if something has been breathing it.',''][f],5);
  else say(EFN[f]+'. You have been here before.',3);
  saveGame()}

/* the climb home: speed, brake heat and cable strain */
const ESEG=[0,.3,.65,1];
function eAscReset(seg){Object.assign(ET,{p:ESEG[seg],seg,s:0,lev:2,heat:12,strain:14,red:0,ev:0,kind:-1,surT:3,stall:0,dark:0,fail:0,dock:0});ET.br=[.18,.42,.55,.76,.87].map((p,i)=>({p,per:4.1,live:1.3,warn:.9,ph:i*.37}))}
function eLever(d){if(!ET.asc||ET.dock)return;const n=Math.max(0,Math.min(4,ET.lev+d));if(n!==ET.lev){ET.lev=n;tone(300+n*60,.05,'square',.05);noise(.05,.08,900)}}
function eAscStep(dt,now){
  if(ET.done||dt<=0)return; // vxLoop starts with a zero-length frame
  ET.t+=dt;
  if(ET.fail>0){ET.fail-=dt;if(ET.fail<=0){eAscReset(ET.seg);$('etBox').out.textContent='The brakes catch. The cage hangs, swaying, at the start of the stretch. Try it again.'}return}
  if(ET.dock){ET.dock+=dt;ET.s=Math.max(0,ET.s-80*dt);if(ET.dock>2.2){ET.done=1;eHome()}return}
  /* the drive: the lever sets what it tries for; surges push it past that */
  const seg=ET.p<ESEG[1]?0:ET.p<ESEG[2]?1:2;if(seg!==ET.seg){ET.seg=seg;const e=e9S();e.aseg=seg;saveGame();$('etBox').out.textContent=seg===1?'Past the first stretch. The drive is failing: when it races, ease the lever down; when it fades, give it more.':'The lights inside the cage brown out. Keep climbing.'}
  if(seg>0){ET.surT-=dt;if(ET.surT<=0&&ET.ev<=0){ET.kind=-ET.kind;ET.ev=4.4;ET.surT=seg===1?6.6:5.4;
    if(ET.kind>0){tone(50,1.2,'sawtooth',.06,30);$('etBox').out.textContent='The drive groans and races. The speed needle shivers.'}else{tone(240,1.3,'sine',.05,-150);$('etBox').out.textContent='The drive whines and fades. The cage lamp dims.'}}}
  if(ET.ev>0)ET.ev-=dt;const push=ET.ev>0&&ET.ev<3.2?(ET.kind>0?(seg===1?62:74):(seg===1?-42:-52)):0;
  const want=ET.lev*30+push,s0=ET.s;ET.s+=Math.max(-55*dt,Math.min(55*dt,want-ET.s));
  if(ET.brk&&ET.s>0){ET.s=Math.max(0,ET.s-90*dt);ET.heat+=34*dt}else ET.heat-=15*dt;
  const acc=Math.abs(ET.s-s0)/dt;ET.strain+=(Math.max(0,acc-40)*.25+Math.max(0,ET.s-118)*.7)*dt;
  if(ET.s>=35&&ET.s<=110&&!ET.brk)ET.strain-=9*dt;
  ET.heat=clamp(ET.heat,0,100);ET.strain=clamp(ET.strain,0,100);
  ET.p+=ET.s/2400*dt;
  /* too slow and the drive cannot hold her: the cage slips back down the cable */
  if(ET.s<22&&!ET.brk){ET.stall+=dt;if(ET.stall>1.6){ET.stall=0;ET.p=Math.max(ESEG[ET.seg],ET.p-.025);ET.strain=Math.min(100,ET.strain+28);noise(.8,.3,150);if(!OPT.calm)shake=.4;$('etBox').out.textContent='The cage stalls, then slips back down the cable until it snaps taut.'}}else ET.stall=0;ET.dark=seg===2?Math.min(1,ET.dark+dt*.4):Math.max(0,ET.dark-dt);
  /* debris: it bruises the cable, not you */
  for(const b of ET.br){const st=eBState(b,ET.t),near=Math.abs(b.p-ET.p)*2400;if(st===2&&near<(ECAGE+EBZ)*.9&&(ET.hitT||0)<ET.t){ET.hitT=ET.t+1.6;ET.strain=Math.min(100,ET.strain+26);eHit(true);$('etBox').out.textContent='Stone glances off the roof. The cable sings.'}
    if(st===1&&near<400&&Math.random()<dt*6)noise(.08,.04,1600)}
  /* a needle in its hatched zone for too long, and the lift gives */
  const red=ET.s>132||ET.heat>84||ET.strain>84;ET.red=red?ET.red+dt:Math.max(0,ET.red-dt*2);
  if(red&&Math.floor(ET.t*4)!==Math.floor((ET.t-dt)*4))tone(880,.08,'square',.05);
  if(ET.red>1.5){const why=ET.s>132?'The cage overruns, the safety dogs bite, and it drops':ET.heat>84?'The brake shoes glaze and smoke, and the cage slides':'A strand of the cable parts with a crack, and the cage drops';
    ET.fail=2.4;ET.s=0;if(hearts>1){hearts--;updateHUD();sfx.scare()}if(!OPT.calm)shake=.6;noise(1.2,.35,180);
    $('etBox').out.textContent=why+' a long way before the brakes catch it.';return}
  if(Math.floor(ET.t*(2+ET.s/30))!==Math.floor((ET.t-dt)*(2+ET.s/30))&&ET.s>10)noise(.05,.02,90);
  if(ET.p>=1){ET.p=1;ET.dock=.01;noise(.5,.4,120);tone(55,.5,'sine',.3,-10);if(!OPT.calm)shake=.5;setTimeout(()=>{noise(.3,.2,900);sfx.door()},1200);$('etBox').out.textContent='The cage slams into the upper landing. The doors jam, then give. Silence.'}
}
function eHome(){const e=e9S();e.asc=1;e.at=0;e.aseg=0;closeModal();changeRoom('m9',399,96);player.dir='down';T.sp=[399,96];sfx.solve();
  say('The upper landing. Beside the lift, the cabinet’s lowest door has sprung open.',6);saveGame()}

/* the side view of the shaft, with the console beside it */
function eTripDraw(el,now){
  const c=el.cx,W=640,H=400,S=.8,cy=200,asc=ET.asc;
  const z=asc?EZ[ET.from]*(1-ET.p):ET.z,sk=(ET.hit>1.5||ET.fail>2||ET.dock&&ET.dock<.4)&&!OPT.calm?(Math.random()-.5)*5:0;
  c.fillStyle='#060505';c.fillRect(0,0,W,H);c.save();c.beginPath();c.rect(0,0,400,H);c.clip();c.translate(sk,0);
  const Y=wz=>cy+(wz-z)*S*(asc?2400/EZ[ET.from]/3:1);
  /* the shaft walls: courses of brick, guide rails, the odd pipe */
  const k=asc?2400/EZ[ET.from]/3:1,top=z-cy/(S*k),bot=z+(H-cy)/(S*k);
  for(const sx of[0,1]){const x0=sx?330:20,w=50;c.fillStyle='#1c1a17';c.fillRect(x0,0,w,H);
    for(let i=Math.floor(top/30)-1;i<bot/30+1;i++){const y=Y(i*30),v=rng(i*17+sx*3)();c.fillStyle='rgb('+(30+v*18|0)+','+(28+v*16|0)+','+(25+v*13|0)+')';c.fillRect(x0+(i%2)*10,y+1,w-10,28*S*k-2)}}
  for(const x0 of[20,330]){grain(c,'stone',x0,0,50,H,1,0,-top*S*k);kRust(c,x0,0,50,H,1801+x0,.35)}
  c.fillStyle='rgba(0,0,0,.55)';c.fillRect(70,0,260,H);
  /* depth: the shaft falls away into haze above and below the lamp */
  vgrad(c,0,0,400,H,[[0,'rgba(0,0,0,.7)'],[.3,'rgba(0,0,0,0)'],[.7,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.75)']]);
  for(const x of[96,304]){rect(c,x,0,6,H,'#2e2c28');rect(c,x+1,0,2,H,'#4a4640')}
  /* landings as they pass */
  for(let f=0;f<5;f++){const y=Y(EZ[f]);if(y<-60||y>H+60)continue;rect(c,20,y+52,360,10,'#2a2620');rect(c,330,y-40,50,92,'#0b0a09');rect(c,336,y-34,38,80,'#18140f');letters(c,1,f?'B'+f:'L',356,y-46,9,'#b8a070',F_OLD,1)}
  /* breaches: a hole in the wall, dust first, then stone */
  for(const b of ET.br){const bz=asc?EZ[ET.from]*(1-b.p):b.z,y=Y(bz),st=eBState(b,ET.t);if(y<-80||y>H+80)continue;
    c.fillStyle='#000';c.beginPath();c.moveTo(20,y-28);c.lineTo(62,y-22);c.lineTo(70,y+4);c.lineTo(58,y+26);c.lineTo(20,y+30);c.fill();
    c.strokeStyle='rgba(200,190,170,.25)';c.stroke();
    /* the band the stone falls through: hatched, so it reads without colour */
    c.save();c.globalAlpha=st===2?.55:st===1?.3:.12;c.strokeStyle='#c8b890';c.lineWidth=1;for(let x=72;x<330;x+=14){c.beginPath();c.moveTo(x,y-EBZ*S*k);c.lineTo(x+12,y+EBZ*S*k);c.stroke()}c.restore();
    if(st>=1){const r=rng(Math.floor(ET.t*12)+b.z);for(let i=0;i<(st===2?14:6);i++){const x=72+r()*250,yy=y+(r()-.5)*EBZ*2*S*k;
      if(st===2){c.fillStyle='#4a4540';c.beginPath();c.ellipse(x,yy,4+r()*6,3+r()*5,r()*3,0,TAU);c.fill()}else{c.fillStyle='rgba(180,170,150,.5)';c.fillRect(x,yy,1.5,1.5)}}}}
  /* something stands on a landing, now and then, and is gone */
  if(!asc&&Math.sin(ET.t*.7+ET.shape)>.985){c.fillStyle='rgba(0,0,0,.8)';const y=Y(EZ[(ET.to+1)%5]);c.fillRect(348,y-26,10,40)}
  /* the cable and the cage */
  line(c,[[196,0],[196,cy-58]],'#5a5650',2);line(c,[[204,0],[204,cy-58]],'#5a5650',2);
  const sway=OPT.calm?0:Math.sin(now*1.7)*(1+ET.v/80||1)*.8;c.save();c.translate(200+sway,cy);
  rect(c,-62,-58,124,116,'#0e0d0c');c.strokeStyle='#4a4842';c.lineWidth=3;c.strokeRect(-62,-58,124,116);
  for(let x=-56;x<60;x+=8)line(c,[[x,-52],[x,52]],'rgba(90,86,78,.45)',1);for(let y=-52;y<56;y+=8)line(c,[[-58,y],[58,y]],'rgba(90,86,78,.3)',1);
  rect(c,-62,-62,124,8,'#3a3834');rect(c,-62,54,124,8,'#3a3834');for(const x of[-54,-18,18,54]){circ(c,x,-58,2,'#7a7468');circ(c,x,58,2,'#7a7468')}
  heroine(c,'heroine-lamp',0,40,'down',0,false);c.restore();
  if(!asc||ET.dark<1)rglow(c,200+sway,cy,90,'255,180,100',.12*(1-ET.dark*.6)*(asc&&ET.ev>0&&ET.kind<0?.5:1));
  if(asc&&ET.heat>60){const a=(ET.heat-60)/40;rglow(c,200,cy+64,40,'255,90,30',.25*a);if(!OPT.calm)for(let i=0;i<3;i++){c.fillStyle='rgba(120,110,100,'+(.2*a).toFixed(2)+')';c.beginPath();c.arc(170+Math.random()*60,cy+70+Math.random()*20,4+Math.random()*6,0,TAU);c.fill()}}
  for(const f of ET.frag){f.x+=f.vx/60;f.y+=f.vy/60;f.vy+=6;f.l-=.02;if(f.l>0){c.fillStyle='rgba(255,200,120,'+f.l.toFixed(2)+')';c.fillRect(f.x,f.y,2,2)}}ET.frag=ET.frag.filter(f=>f.l>0);
  if(asc&&ET.dark>0){c.fillStyle='rgba(0,0,0,'+(.45*ET.dark).toFixed(2)+')';c.fillRect(0,0,400,H)}
  c.restore();
  /* the console */
  c.drawImage(etConsole(),400,0,240,H);
  if(!asc){
    txt(c,'GOING TO',520,40,9,'#a89a7a',F_TYPE);txt(c,EFN[ET.to]==='the upper landing'?'L':EFN[ET.to],520,74,26,'#d8c8a0',F_OLD);
    eDial(c,520,170,58,clamp(ET.v/EVM,0,1),[[.8,1]],'SPEED',ET.hit>0);
    const k2=ET.brk?1:0;rr(c,470,270,100,40,5,k2?'#6a3a2a':'#2a2420');txt(c,ET.brk?'BRAKE ON':'BRAKE OFF',520,295,10,k2?'#f0d8c0':'#a89a7a',F_TYPE);
    const pr=clamp(Math.abs(ET.z-EZ[ET.from])/Math.max(1,Math.abs(EZ[ET.to]-EZ[ET.from])),0,1);rect(c,440,340,160,6,'#0a0908');rect(c,440,340,160*pr,6,'#b48a3e');txt(c,EFN[ET.from]==='the upper landing'?'L':EFN[ET.from],436,362,8,'#a89a7a',F_TYPE);txt(c,EFN[ET.to]==='the upper landing'?'L':EFN[ET.to],604,362,8,'#a89a7a',F_TYPE);
  }else{
    const tr=OPT.calm?0:(ET.ev>3.2&&ET.kind>0?Math.sin(now*40)*.02:0);
    eDial(c,470,80,44,clamp(ET.s/160+tr,0,1),[[132/160,1]],'SPEED',ET.s>132,[[35/160,110/160]]);
    eDial(c,580,80,44,ET.heat/100,[[.84,1]],'BRAKE HEAT',ET.heat>84);
    eDial(c,470,200,44,ET.strain/100,[[.84,1]],'CABLE STRAIN',ET.strain>84);
    /* the drive lever, in five notches */
    rr(c,556,150,48,120,4,'#0e0c0a');for(let n=0;n<5;n++){const y=258-n*26;line(c,[[562,y],[598,y]],'#4a4030',1);txt(c,''+n,614,y+3,8,'#a89a7a',F_TYPE)}
    const ly=258-ET.lev*26;rect(c,566,ly-6,28,12,'#b48a3e');txt(c,'DRIVE',580,288,8,'#a89a7a',F_TYPE);
    rr(c,430,262,100,30,5,ET.brk?'#6a3a2a':'#2a2420');txt(c,ET.brk?'BRAKE ON':'BRAKE OFF',480,282,9,ET.brk?'#f0d8c0':'#a89a7a',F_TYPE);
    const pr=ET.p;rect(c,430,320,180,6,'#0a0908');rect(c,430,320,180*pr,6,'#b48a3e');for(const q of ESEG.slice(1,3))rect(c,430+180*q-1,316,2,14,'#d8c8a0');txt(c,'CLIMB',520,346,8,'#a89a7a',F_TYPE);
    if(ET.red>0){txt(c,'DANGER',520,372,11,'#e8c0a0',F_TYPE)}
  }
}
/* eDial, an enamel gauge: src/maze/11-closeups.js */

/* ---------- the four floors ---------- */
const EFW={wall:{k:'brick',col:'#46483f',seed:131},floor:{k:'plate',col:'#4a4f4a',seed:133}};
PAINT.e1=c=>{shell(c,EFW)};PAINT.e2=c=>{shell(c,{wall:{k:'brick',col:'#3c4644',seed:141},floor:{k:'plate',col:'#33403f',seed:143}})};
PAINT.e3=c=>{shell(c,{wall:{k:'brick',col:'#393633',seed:151},floor:{k:'plate',col:'#3a3835',seed:153}})};PAINT.e4=PAINT.m9;
setTimeout(()=>{for(const id of['e1','e2','e3','e4']){MOOD[id]=MOOD.m9;BED[id]=BED.m9}BED.e2={...BED.m9,d:1}},0);  /* both tables are made later in the bundle */
const eBoard=(x,w)=>({x,y:8,w,h:58,label:'Board the lift',act:()=>boardCage()});
const eSeal=(f,x,y,open,lab)=>({x,y,w:40,h:26,label:()=>e9S().tok[f-1]?'':lab,when:()=>!e9S().tok[f-1]&&open(),
  act:()=>{const e=e9S();if(e.tok[f-1])return;e.tok[f-1]=1;sfx.pick();updateHUD();const n=eTok();
    say('A brass inspection seal, stamped B'+f+'. '+(n<4?n+' of 4. The cage panel has a recess for it.':'That is all four. The upper landing button will answer now.'),5);saveGame()}});
/* B1: the maintenance landing. Two shutters guard the cabinet; each drops on its own beat */
const E1SH=[{x:418,y:168,w:52,h:34,per:3.4,on:1.5,ph:0},{x:148,y:254,w:52,h:34,per:3,on:1.3,ph:1.1}];
mz('e1','B1: The Maintenance Landing',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(280,80),
  {x:32,y:176,w:386,h:20,solid:true},{x:470,y:176,w:138,h:20,solid:true},
  {x:32,y:262,w:116,h:20,solid:true},{x:200,y:262,w:408,h:20,solid:true},
  {x:56,y:298,w:52,h:44,solid:true,label:()=>e9S().e1?'':'Open the inspection cabinet',when:()=>!e9S().tok[0],act:()=>{const e=e9S();if(e.e1)return;e.e1=1;noise(.4,.15,500);tone(200,.2,'square',.04);say('The cabinet door scrapes open on rusted hinges.',3)}},
  eSeal(1,112,312,()=>!!e9S().e1,'Take the B1 inspection seal')
],{haz:()=>E1SH.map(s=>({x:s.x,y:s.y,w:s.w,h:s.h,a:pulse(s.per,s.on,s.ph)})),lights:()=>[{x:320,y:60,r:120,a:.5}]});
/* B2: the flooded corridor. Four rows of steam vents; one dry stone in each */
const E2ROW=[148,192,236,280],E2STONE=[1,3,1,0],E2X=[200,260,320,380];
const e2Live=r=>pulse(5,2.2,r%2?2.5:0);
mz('e2','B2: The Flooded Service Corridor',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(280,80),
  {x:32,y:140,w:168,h:180,solid:true},{x:440,y:140,w:168,h:180,solid:true},
  {x:300,y:330,w:40,h:18,label:()=>e9S().e2?'':'Open the wall compartment',when:()=>!e9S().tok[1],act:()=>{const e=e9S();if(e.e2)return;e.e2=1;noise(.3,.12,700);say('Behind the dripping plate, a dry compartment.',3)}},
  eSeal(2,340,326,()=>!!e9S().e2,'Take the B2 inspection seal')
],{haz:()=>{const o=[];E2ROW.forEach((y,r)=>{const a=e2Live(r);E2X.forEach((x,cI)=>{if(cI!==E2STONE[r])o.push({x,y,w:60,h:44,a})})});return o},lights:()=>[{x:320,y:60,r:120,a:.45,col:'150,190,200'}]});
/* B3: the abandoned landing. Something walks here; an alcove hides you, a loose pipe draws it off */
const E3={x:300,y:270,st:'walk',wp:0,t:0,lure:0,seen:0,a:0};
const E3WP=[[150,300],[300,300],[300,210],[150,220]],E3ALC={x:34,y:196,w:44,h:58};
mz('e3','B3: The Abandoned Landing',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(280,80),
  {x:200,y:150,w:60,h:34,solid:true},{x:420,y:240,w:70,h:40,solid:true},
  {x:36,y:200,w:40,h:50,label:'Stand in the alcove',act:()=>say('You press yourself into the alcove. Out here in the open, it would see you. In here, it cannot.',4)},
  {x:520,y:66,w:50,h:24,label:'Rattle the loose pipe',act:()=>{E3.lure=14;E3.st='lure';noise(1,.2,600);for(let i=0;i<5;i++)setTimeout(()=>tone(180+i*20,.12,'square',.05),i*150);say('The pipe clangs and clangs. Something turns toward the sound.',4)}},
  {x:76,y:322,w:48,h:24,label:()=>{const n=e9S().e3|0;return n<4?'Unscrew the inspection cover ('+n+' of 4)':''},when:()=>!e9S().tok[2]&&(e9S().e3|0)<4,
    act:()=>{const e=e9S();e.e3=(e.e3|0)+1;noise(.25,.1,1400);tone(600+e.e3*80,.06,'square',.04);say(e.e3<4?'A screw squeals loose. '+e.e3+' of 4.':'The last screw drops. The cover swings aside.',3);saveGame()}},
  eSeal(3,76,318,()=>(e9S().e3|0)>=4,'Take the B3 inspection seal')
],{lights:()=>[{x:320,y:60,r:100,a:.35}]});
function e3Hidden(){return player.x>E3ALC.x&&player.x<E3ALC.x+E3ALC.w&&player.y>E3ALC.y&&player.y<E3ALC.y+E3ALC.h+10||player.y<112&&Math.abs(player.x-320)<44}
function e3Update(dt){
  if(e9S().tok[2]&&E3.st!=='lure'){E3.a=Math.max(0,E3.a-dt);return}
  const dx=player.x-E3.x,dy=player.y-6-E3.y,d=Math.hypot(dx,dy),hid=e3Hidden();
  if(E3.lure>0){E3.lure-=dt;const g=[545,100];const gx=g[0]-E3.x,gy=g[1]-E3.y,gd=Math.hypot(gx,gy);if(gd>4){E3.x+=gx/gd*48*dt;E3.y+=gy/gd*48*dt}if(E3.lure<=0)E3.st='walk'}
  else if(E3.st==='chase'){if(hid||d>190){E3.st='walk';E3.t=0}else{E3.x+=dx/d*84*dt;E3.y+=dy/d*84*dt}}
  else{const w=E3WP[E3.wp],wx=w[0]-E3.x,wy=w[1]-E3.y,wd=Math.hypot(wx,wy);if(wd<4)E3.wp=(E3.wp+1)%E3WP.length;else{E3.x+=wx/wd*40*dt;E3.y+=wy/wd*40*dt}
    if(!hid&&d<120){E3.st='chase';noise(.6,.1,260);tone(70,.8,'sine',.08,-10)}}
  E3.a=E3.st==='chase'?Math.min(1,E3.a+dt*2):.35+.3*Math.sin(time*1.3);
  if(!hid&&d<16&&invuln<=0){E3.x=300;E3.y=270;E3.st='walk';E3.lure=0;hurt();say('Cold hands, and then the lift is in front of you again.',4)}
}
/* B4: the false landing. Everything is as it was upstairs, except one thing */
mz('e4','B4: The Upper Landing?',['#2a2d2a','#242724','#1c1f1c','#151815','#0d0f0d'],[
  eBoard(356,88),
  {x:292,y:64,w:56,h:20,label:'Open the door',act:()=>say('It opens onto brick. Someone has walled it up from the other side.',4)},
  {x:586,y:170,w:22,h:60,label:'Open the door',act:()=>say('The handle turns all the way round, and nothing happens. It is not a door. It is a picture of one.',5)},
  {x:446,y:20,w:30,h:44,label:'Look at the cabinet',act:()=>say('The fuse cabinet. Exactly as it was upstairs.',3)},
  {x:120,y:150,w:60,h:60,label:'Look at the fallen stone',act:()=>say('Rubble from the roof, in a line. Exactly as it was upstairs.',3)},
  {x:160,y:20,w:40,h:40,label:()=>e9S().e4?'':'Look at the service hatch',when:()=>!e9S().tok[3],act:()=>{const e=e9S();if(e.e4)return;
    e.e4=1;noise(.4,.12,900);say('There was no hatch here upstairs, only brick. Its screws are bright and new. It lifts away in your hands.',6);saveGame()}},
  eSeal(4,160,40,()=>!!e9S().e4,'Take the B4 inspection seal')
],{lights:()=>[{x:320,y:190,r:150,a:.4}]});
function eUpdate(dt){if(roomId==='e3')e3Update(dt)}
HUDX.push(()=>{if(chapter!==8||T.p9||!(/^e[1-4]$/.test(roomId)||roomId==='m9'&&e9S().rep))return '';const e=e9S();
  return '<span class="chip key" title="Inspection seals for the lift">Seals '+e.tok.map((t,i)=>t?'B'+(i+1):'·').join(' ')+' ('+eTok()+'/4)</span>'});
/* what moves on the floors: shutters, steam, the thing on B3. Drawn over the room, in both renderers */
const EFX={s1:[0,0],s2:[0,0,0,0]};
function eFx(c,fb){
  if(roomId==='e1')E1SH.forEach((s,i)=>{const a=pulse(s.per,s.on,s.ph);
    if(a===2&&EFX.s1[i]!==2){noise(.25,.3,200);tone(60,.25,'sine',.2,-15)}else if(a===1&&EFX.s1[i]===0)noise(.6,.06,1800);EFX.s1[i]=a;
    const sh=OPT.calm?0:a===1?Math.sin(time*50)*1.2:0;rect(c,s.x-4,s.y,4,s.h,'#2a2a28');rect(c,s.x+s.w,s.y,4,s.h,'#2a2a28');
    if(a===2){rect(c,s.x,s.y,s.w,s.h,'#2c2e2e');rect(c,s.x,s.y+s.h-5,s.w,5,'#151616');for(let k=0;k<4;k++)circ(c,s.x+7+k*13,s.y+6,1.6,'#6a6a64');rect(c,s.x,s.y+s.h,s.w,6,'rgba(0,0,0,.5)')}
    else{const d=a===1?.45:.12;rect(c,s.x+sh,s.y,s.w,s.h*d,'#2c2e2e');rect(c,s.x+sh,s.y+s.h*d-3,s.w,3,'#151616');c.fillStyle='rgba(0,0,0,'+(a===1?.45:.2)+')';c.fillRect(s.x,s.y+s.h*d,s.w,s.h*(1-d));
      if(a===1)for(let k=0;k<12;k++){const p=(time*1.4+k*.13)%1;circ(c,s.x+4+(k*11%(s.w-8)),s.y+s.h*d+p*s.h*(1-d),.8,'rgba(190,180,160,'+(1-p).toFixed(2)+')')}}});
  if(roomId==='e2'){E2ROW.forEach((y,r)=>{const a=e2Live(r);if(a===2&&EFX.s2[r]!==2)noise(1.6,.08,2600);EFX.s2[r]=a;
    E2X.forEach((x,ci)=>{if(ci===E2STONE[r]){if(!fb)return;rr(c,x+6,y+5,48,34,6,'rgba(120,116,104,.55)');line(c,[[x+10,y+9],[x+50,y+9]],'rgba(200,190,170,.25)',1);return}
      if(fb)for(let k=0;k<4;k++)rect(c,x+10,y+9+k*8,40,3,'rgba(8,10,10,.8)');
      hzSteam(c,{x:x+4,y:y+4,w:52,h:36},a,false);})})}
  if(roomId==='e3'&&E3.a>0){c.save();c.globalAlpha=E3.a*.9;const x=E3.x,y=E3.y;
    const g=c.createRadialGradient(x,y,2,x,y,24);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-26,y-40,52,60);
    poly(c,[[x-7,y+12],[x-9,y-14],[x-4,y-26],[x+4,y-26],[x+9,y-14],[x+7,y+12]],'rgba(2,2,3,.92)');circ(c,x,y-30,6,'rgba(2,2,3,.92)');
    if(E3.st==='chase'||Math.sin(time*2.3)>.6){circ(c,x-2.2,y-31,1,'rgba(220,226,230,.8)');circ(c,x+2.2,y-31,1,'rgba(220,226,230,.8)')}c.restore()}
}
for(const id of['e1','e2','e3']){const o=ROOMS[id].objs.find(q=>q.w===0&&q.h===0&&!q.label);if(o)o.draw=c=>eFx(c,1);else ROOMS[id].objs.unshift({x:0,y:0,w:0,h:0,draw:c=>eFx(c,1)});
  const m=PMORE[id]=PMORE[id]||{},f=m.over;m.over=c=>{if(f)f(c);eFx(c)}}
{const p=PSTATE.m9||{};PSTATE.m9={...p,gone:()=>e9S().at!==0,cw1:()=>!!T.cw||e9S().rep,fuse1:()=>!!T.fuse||e9S().rep}}
function hint9(){const e=e9S(),n=eTok();T.h9=(T.h9|0)+1;
  if(roomId==='m9'){if(!e.rep)return !T.cw||!T.fuse?'The lift needs a counterweight and a fuse. Both lie on this landing; time your steps between the falling stone.':'You have both. Repair the lift.';
    if(e.at!==0)return 'The cage is still down the shaft. Pull the call chain at the lift.';
    if(e.asc)return T.p9?'The lift is finished. The key is yours.':'The cabinet beside the lift has opened. Take the winding key.';
    return n?'Step into the cage and choose a floor you have not finished. '+n+' of 4 seals.':'Step into the cage and choose a floor. Nothing says what waits on each. In the shaft, hold the brake to wait out the falling stone.'}
  if(roomId==='e1')return e.tok[0]?'B1 is done. Back to the cage.':T.h9<2?'The cabinet is past two shutters. Watch each one: dust, a rattle, then it drops.':'Wait by each shutter until it has just lifted, then go through. They keep different beats.';
  if(roomId==='e2')return e.tok[1]?'B2 is done. Back to the cage.':T.h9<2?'Each row of grates breathes steam in turn. One plate in each row stays dry.':'Stand on the dry plate in each row and step on as the next row goes quiet. The compartment is beyond the last row.';
  if(roomId==='e3')return e.tok[2]?'B3 is done. Back to the cage.':T.h9<2?'Something walks near the inspection cover. It cannot see you in the alcove, or by the lift.':'Rattle the loose pipe to draw it away, then unscrew the cover while it is busy.';
  if(roomId==='e4')return e.tok[3]?'B4 is done. Back to the cage.':T.h9<2?'Compare this landing with the real one upstairs.':'Something on the back wall was never there upstairs.';
  return null}
/* the paintings: what is open, what is taken */
PSTATE.m9={...PSTATE.m9,gate:()=>{const e=e9S();return e.rep&&e.at===0},kopen:()=>e9S().asc&&!T.p9,kempty:()=>!!T.p9};
PSTATE.e1={copen:()=>!!e9S().e1&&!e9S().tok[0],cempty:()=>!!e9S().tok[0]};
PSTATE.e2={hopen:()=>!!e9S().e2&&!e9S().tok[1],hempty:()=>!!e9S().tok[1]};
PSTATE.e3={copen:()=>(e9S().e3|0)>=4&&!e9S().tok[2],cempty:()=>!!e9S().tok[2]};
PSTATE.e4={hopen:()=>!!e9S().e4&&!e9S().tok[3],hempty:()=>!!e9S().tok[3]};
['e1','e2','e3'].forEach((id,i)=>{const m=PMORE[id]=PMORE[id]||{},b=m.back;m.back=(c,k)=>{if(b)b(c,k);letters(c,k,'B'+(i+1),320,10,7,'#2a1c10',F_OLD,.5)}});
{const m=PMORE.e3,o=m.over;m.over=c=>{o(c);const n=e9S().e3|0;if(n<4)[[81,327],[119,327],[81,341],[119,341]].slice(n).forEach(([x,y])=>{circ(c,x,y,2.2,'#8a8478');circ(c,x-.5,y-.5,.9,'#d8d0c0')})}}
/* without the paintings, the bulkheads and crates still need to be seen */
for(const id of['e1','e2','e3'])for(const o of ROOMS[id].objs)if(o.solid&&!o.draw)o.draw=(c,q)=>{if(id==='e2'){rect(c,q.x,q.y,q.w,q.h,'#0a1212');rect(c,q.x,q.y,q.w,3,'#1e2a2a');return}kShadow(c,q.x,q.y+2,q.w,q.h,6,.7);kSlab(c,q.x,q.y,q.w,q.h,2,'#2e2c28','metal',1);kRust(c,q.x,q.y,q.w,q.h,q.x+q.y,.5);for(let x=q.x+6;x<q.x+q.w-3;x+=16){kRivet(c,x,q.y+4,1.4);if(q.h>24)kRivet(c,x,q.y+q.h-4,1.4)}};
/* a room's overlay may be replaced by a later puzzle; its floor hazards must still be drawn, every frame they can hurt */
for(const id in HAZ)if(id!=='m1'&&!/^e[1-4]$/.test(id))hzWrap(id);
/* the sound of a timed hazard, so it can be heard as well as seen (never instead of seen): steam hisses in the
   boiler room and the greenhouse, stone rumbles in the shaft. Louder the nearer you stand; a burst as each one wakes. */
const HZS={t:0,last:{}};
function hzSound(dt){
  const kind={m2:'steam',m6:'steam',m9:'stone'}[roomId],hz=HAZ[roomId];if(!kind||!hz||mode!=='play')return;
  HZS.t-=dt;let d=1e9,wake=0;const last=HZS.last[roomId]||(HZS.last[roomId]=[]);
  hz().forEach((h,n)=>{if(h.a===2){const dx=Math.max(h.x-player.x,0,player.x-h.x-h.w),dy=Math.max(h.y-player.y,0,player.y-h.y-h.h);d=Math.min(d,Math.hypot(dx,dy));if(last[n]!=null&&last[n]!==2)wake=Math.max(wake,1-Math.min(1,Math.hypot(dx,dy)/260))}last[n]=h.a});
  if(wake>0)kind==='steam'?noise(.35,.16*wake+.02,2400):noise(.5,.14*wake+.02,420);
  if(d<200&&HZS.t<=0){const v=1-d/200;HZS.t=.16;kind==='steam'?noise(.2,.05*v,1500):noise(.18,.03*v,300)}
}
/* ===== Close-up materials: the same aged brass, cast iron, enamel, porcelain, slate and oak in every new mini-game =====
   Static work is painted once into a cached canvas (like the vault's lockboxes); only what moves is drawn each frame. */
function kBrass(c,x0,y0,x1,y1,d){const g=c.createLinearGradient(x0,y0,x1,y1),k=d||0;
  g.addColorStop(0,shade('#8d6c33',-k));g.addColorStop(.32,shade('#d9b872',-k));g.addColorStop(.5,shade('#a98340',-k));g.addColorStop(1,shade('#43301a',-k));return g}
function kIron(c,x0,y0,x1,y1,d){const g=c.createLinearGradient(x0,y0,x1,y1),k=d||0;
  g.addColorStop(0,shade('#5a5a56',-k));g.addColorStop(.4,shade('#3a3a37',-k));g.addColorStop(1,shade('#161615',-k));return g}
/* a slab of material: textured, lit from above, with a bevelled edge and a dark foot */
function kSlab(c,x,y,w,h,r,col,k,amt){
  c.save();rr(c,x,y,w,h,r);c.clip();c.fillStyle=col;c.fillRect(x,y,w,h);grain(c,k||'metal',x,y,w,h,amt==null?.9:amt,x*3.7,y*2.9);
  vgrad(c,x,y,w,h,[[0,'rgba(255,236,200,.13)'],[.2,'rgba(255,236,200,.02)'],[1,'rgba(0,0,0,.4)']]);c.restore();
  c.save();rr(c,x+.5,y+.5,w-1,h-1,r);c.strokeStyle='rgba(255,232,190,.14)';c.lineWidth=1;c.stroke();c.restore();
  line(c,[[x+r,y+h-.5],[x+w-r,y+h-.5]],'rgba(0,0,0,.6)',1)}
/* a soft contact shadow under a part */
function kShadow(c,x,y,w,h,blur,a){c.save();c.shadowColor='rgba(0,0,0,'+(a==null?.7:a)+')';c.shadowBlur=blur;c.shadowOffsetY=blur*.4;c.fillStyle='#000';c.fillRect(x,y,w,h);c.restore()}
function kRust(c,x,y,w,h,seed,a){stain(c,x,y,w,h,'#5b3216',a==null?.5:a,seed)}
function kBolt(c,x,y,r){c.save();c.translate(x,y);circ(c,.8,1.2,r*1.08,'rgba(0,0,0,.55)');c.fillStyle=kIron(c,-r,-r,r,r);c.beginPath();
  for(let i=0;i<6;i++){const a=i/6*TAU+.4;c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill();circ(c,-r*.28,-r*.3,r*.3,'rgba(255,240,215,.2)');c.restore()}
function kScrew(c,x,y,r,rot){c.save();c.translate(x,y);circ(c,.7,1,r,'rgba(0,0,0,.5)');c.fillStyle=kBrass(c,-r,-r,r,r);c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.rotate(rot==null?.6:rot);c.fillStyle='rgba(28,18,6,.85)';c.fillRect(-r*.8,-r*.14,r*1.6,r*.28);c.restore()}
function kRivet(c,x,y,r){circ(c,x+.5,y+.7,r,'rgba(0,0,0,.5)');circ(c,x,y,r,'#3e3d39');circ(c,x-r*.3,y-r*.3,r*.45,'rgba(230,220,200,.3)')}
/* wire rope: dark core, a lit edge and the lay of its strands; ph slides the lay as the rope runs */
function kRope(c,x0,y0,x1,y1,w,ph){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
  line(c,[[x0,y0],[x1,y1]],'#0e0d0c',w+1.6);line(c,[[x0,y0],[x1,y1]],'#55524b',w);
  line(c,[[x0-nx*w*.22,y0-ny*w*.22],[x1-nx*w*.22,y1-ny*w*.22]],'rgba(215,205,185,.28)',Math.max(.6,w*.25));
  c.strokeStyle='rgba(8,8,7,.6)';c.lineWidth=.7;c.beginPath();const st=w*1.3;
  for(let s=(((ph||0)%st)+st)%st;s<L;s+=st){const x=x0+ux*s,y=y0+uy*s;c.moveTo(x-nx*w/2,y-ny*w/2);c.lineTo(x+nx*w/2+ux*w*.8,y+ny*w/2+uy*w*.8)}c.stroke()}
/* cloth-covered flex, for the switchboard: braided cotton over rubber */
function kFlex(c,pts,w,col){c.save();c.lineCap='round';c.lineJoin='round';line(c,pts,'rgba(0,0,0,.6)',w+2);line(c,pts,shade(col,-.35),w);line(c,pts,col,w*.62);
  c.setLineDash([1.4,1.8]);line(c,pts,'rgba(0,0,0,.3)',w*.9);c.setLineDash([]);c.restore()}
/* glass over a dial or lamp: a soft diagonal bloom and one curved highlight, never a white blob */
function kGlass(c,x,y,r){c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  const g=c.createLinearGradient(x-r,y-r,x+r*.5,y+r*.5);g.addColorStop(0,'rgba(255,250,235,.2)');g.addColorStop(.4,'rgba(255,250,235,.03)');g.addColorStop(1,'rgba(255,250,235,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.strokeStyle='rgba(255,250,235,.2)';c.lineWidth=Math.max(1,r*.06);c.beginPath();c.arc(x,y,r*.8,Math.PI*1.08,Math.PI*1.42);c.stroke();c.restore()}
function kBezel(c,x,y,r,w){c.save();c.lineWidth=w;c.strokeStyle=kBrass(c,x-r,y-r,x+r,y+r);c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  c.lineWidth=1;c.strokeStyle='rgba(0,0,0,.65)';c.beginPath();c.arc(x,y,r-w/2,0,TAU);c.stroke();c.strokeStyle='rgba(255,236,190,.25)';c.beginPath();c.arc(x,y,r+w/2-.5,Math.PI,Math.PI*1.5);c.stroke();c.restore()}
/* aged enamel: warm ivory, browned at the rim, a hairline crack and a few chips */
function kEnamel(c,x,y,r,seed){const g=c.createRadialGradient(x-r*.25,y-r*.3,r*.1,x,y,r);g.addColorStop(0,'#e9e0c8');g.addColorStop(.75,'#cdbf9b');g.addColorStop(1,'#8c7b56');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();const q=rng(seed||7);
  for(let i=0;i<5;i++){const a=q()*TAU,d=r*(.55+q()*.4);circ(c,x+Math.cos(a)*d,y+Math.sin(a)*d,.6+q()*1.3,'rgba(70,52,30,.35)')}
  const a=q()*TAU;line(c,[[x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95],[x+Math.cos(a+.2)*r*.6,y+Math.sin(a+.2)*r*.6],[x+Math.cos(a+.1)*r*.35,y+Math.sin(a+.1)*r*.35]],'rgba(60,45,25,.35)',.6)}
/* glazed porcelain: off-white, a cool reflection, crazing in the glaze */
function kPorcelain(c,x,y,w,h,r,seed){kShadow(c,x+2,y+3,w-4,h-3,6,.6);c.save();rr(c,x,y,w,h,r);c.clip();
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#efe9dc');g.addColorStop(.6,'#cfc7b5');g.addColorStop(1,'#8f8878');c.fillStyle=g;c.fillRect(x,y,w,h);
  const q=rng(seed||3);c.strokeStyle='rgba(90,80,60,.18)';c.lineWidth=.5;for(let i=0;i<9;i++){c.beginPath();let px=x+q()*w,py=y+q()*h;c.moveTo(px,py);for(let k=0;k<3;k++){px+=(q()-.5)*14;py+=(q()-.5)*14;c.lineTo(px,py)}c.stroke()}
  hgrad(c,x,y,w,h,[[0,'rgba(255,255,255,0)'],[.18,'rgba(255,255,255,.35)'],[.26,'rgba(255,255,255,0)']]);c.restore();
  c.save();rr(c,x+.5,y+.5,w-1,h-1,r);c.strokeStyle='rgba(60,55,45,.6)';c.lineWidth=1;c.stroke();c.restore()}
/* an engraved brass tag, screwed on */
function kTag(c,cx,y,text,size){const s=size||8;c.font=s+'px '+F_TYPE;const w=Math.round(c.measureText(text).width)+20,h=s+9,x=cx-w/2;
  kShadow(c,x+1,y+1,w-2,h-1,3,.6);rr(c,x,y,w,h,1.5);c.fillStyle=kBrass(c,x,y,x+w*.3,y+h*1.6,-.12);c.fill();
  c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=1;c.stroke();line(c,[[x+2,y+1],[x+w-2,y+1]],'rgba(255,238,195,.4)',.8);
  txt(c,text,cx,y+h/2+s*.36+.6,s,'rgba(255,240,200,.35)',F_TYPE);txt(c,text,cx,y+h/2+s*.36,s,'#1e1306',F_TYPE);kScrew(c,x+5,y+h/2,1.7,.2);kScrew(c,x+w-5,y+h/2,1.7,1.1)}
/* the warm lantern you hold, falling on the thing you are looking at, and the dark closing in at the edges */
function kLantern(c,W,H,x,y,r,a){c.save();c.globalCompositeOperation='lighter';rglow(c,x,y,r,'255,176,96',a);c.restore();
  const g=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.62)');c.fillStyle=g;c.fillRect(0,0,W,H)}
/* a coil spring, side on */
function kSpring(c,x,y0,y1,w,turns,col){const h=y1-y0;c.save();c.lineCap='round';for(let i=0;i<turns;i++){const a=y0+h*i/turns,b=y0+h*(i+.5)/turns,d=y0+h*(i+1)/turns;
  line(c,[[x-w/2,a],[x+w/2,b]],'rgba(0,0,0,.6)',3.2);line(c,[[x+w/2,b],[x-w/2,d]],'rgba(0,0,0,.5)',3);line(c,[[x-w/2,a],[x+w/2,b]],col,2.2);line(c,[[x+w/2,b],[x-w/2,d]],shade(col,-.35),2)}c.restore()}
const kEase=x=>1-(1-x)*(1-x),kEaseIO=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,kSeg=(a,s,e)=>clamp((a-s)/(e-s),0,1);

/* ---------- the lift machinery ---------- */
/* left: the counterweight between its guide rails, over a sprung cradle; centre: the scissor gate onto the shaft;
   right: a slate board with the porcelain main fuse and the brass relay with its throw lever. */
const ERX={cw:85,cwHang:96,cwSeat:214,sh:[300,40],gate:[172,382],slate:[408,50,128,262],fuse:[472,74,122],coil:[456,212,262],hinge:[498,198],lev:[524,284]};
let ERART=null;
function erArt(){
  if(ERART)return ERART;const W=560,H=340,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  /* the back wall: soot-dark oak boarding on an iron frame */
  block(c,0,0,W,H,'#2b2319','wood',.85,1);for(let x=0;x<W;x+=30){line(c,[[x,0],[x,H]],'rgba(0,0,0,.55)',1.4);line(c,[[x+1.4,0],[x+1.4,H]],'rgba(255,225,180,.05)',1)}
  kRust(c,0,0,W,H,1702,.35);
  /* behind the gate: the open shaft, cold and deep */
  const[g0,g1]=ERX.gate;c.save();c.beginPath();c.rect(g0-8,52,g1-g0+16,258);c.clip();
  vgrad(c,g0-8,52,g1-g0+16,258,[[0,'#07090a'],[.7,'#0c0f10'],[1,'#141617']]);
  for(let y=56;y<310;y+=12)for(let x=g0-8+(y/12%2)*10;x<g1+8;x+=20){c.fillStyle='rgba(120,125,120,'+(.03+rng(x*7+y)()*.04).toFixed(3)+')';c.fillRect(x,y,18,10)}
  c.restore();
  /* the overhead beam: a riveted iron girder */
  kShadow(c,0,12,W,26,10,.8);kSlab(c,0,12,W,26,1,'#34322e','metal',1);line(c,[[0,20],[W,20]],'rgba(0,0,0,.5)',1);line(c,[[0,30],[W,30]],'rgba(0,0,0,.5)',1);
  for(let x=10;x<W;x+=22){kRivet(c,x,16,1.6);kRivet(c,x,34,1.6)}kRust(c,0,12,W,26,1707,.6);
  /* counterweight guide rails, bolted to the wall */
  for(const x of[ERX.cw-40,ERX.cw+38]){kShadow(c,x,38,6,282,5,.7);kSlab(c,x,38,6,282,1,'#3c3b37');for(let y=70;y<300;y+=70){kSlab(c,x-6,y,18,10,1,'#2c2b28');kBolt(c,x-2,y+5,2.4);kBolt(c,x+10,y+5,2.4)}}
  /* the cradle: a cast-iron foot with two buffer springs */
  const cx=ERX.cw;kShadow(c,cx-50,290,100,24,8,.8);kSlab(c,cx-50,288,100,24,3,'#302f2c','metal',1);kRust(c,cx-50,288,100,24,1711,.7);
  for(const x of[cx-22,cx+22]){kSlab(c,x-9,280,18,9,2,'#3b3a36');}
  kSlab(c,cx-46,308,92,4,1,'#1c1b19');kBolt(c,cx-40,300,3);kBolt(c,cx+40,300,3);
  kTag(c,cx,318,'COUNTERWEIGHT',8);
  /* the gate's frame and tracks */
  kShadow(c,g0-14,44,12,272,6,.7);kShadow(c,g1+2,44,12,272,6,.7);
  kSlab(c,g0-14,44,12,272,1,'#363431');kSlab(c,g1+2,44,12,272,1,'#363431');
  kSlab(c,g0-14,44,g1-g0+28,10,1,'#2e2c29');kSlab(c,g0-14,308,g1-g0+28,8,1,'#2a2826');
  for(let y=60;y<304;y+=40){kRivet(c,g0-8,y,1.7);kRivet(c,g1+8,y,1.7)}
  kRust(c,g0-14,44,g1-g0+28,272,1713,.25);
  /* the slate board, its bolts, and the porcelain base the fuse clips are mounted on */
  const[sx,sy,sw,sh]=ERX.slate;kShadow(c,sx,sy,sw,sh,10,.85);kSlab(c,sx,sy,sw,sh,4,'#2c2f31','stone',1);
  c.save();rr(c,sx+5,sy+5,sw-10,sh-10,3);c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=1.4;c.stroke();c.restore();
  for(const[x,y]of[[sx+10,sy+10],[sx+sw-10,sy+10],[sx+10,sy+sh-10],[sx+sw-10,sy+sh-10]])kBolt(c,x,y,3.2);
  const fx=ERX.fuse[0];kPorcelain(c,fx-26,ERX.fuse[1]-12,52,ERX.fuse[2]-ERX.fuse[1]+24,4,31);
  kTag(c,fx,ERX.fuse[2]+22,'MAIN FUSE',8);
  /* the relay's iron yoke and coil */
  const[kx,k0,k1]=ERX.coil;kShadow(c,kx-24,k1,70,12,6,.7);kSlab(c,kx-26,k1,72,11,1,'#3a3936');kSlab(c,ERX.hinge[0]-6,ERX.hinge[1]-2,9,k1-ERX.hinge[1]+4,1,'#3a3936');
  kBolt(c,kx-18,k1+6,2.6);kBolt(c,kx+36,k1+6,2.6);
  c.save();rr(c,kx-17,k0,34,k1-k0,3);c.clip();hgrad(c,kx-17,k0,34,k1-k0,[[0,'#4a2410'],[.35,'#c9773e'],[.55,'#8d4a22'],[1,'#2e1608']]);
  for(let y=k0+1;y<k1;y+=2.2)line(c,[[kx-17,y],[kx+17,y+.6]],'rgba(30,12,4,.45)',.6);c.restore();
  kSlab(c,kx-20,k0-5,40,6,1,'#2a2a28');kSlab(c,kx-20,k1-3,40,5,1,'#2a2a28');
  /* the fixed contact the armature closes on */
  kSlab(c,kx-34,k0-8,10,22,1,'#1d1d1c');circ(c,kx-29,k0-8,3.2,'#c8c4b8');circ(c,kx-30,k0-9,1.2,'#fff');
  /* the lamp housing and the lever's quadrant */
  kSlab(c,ERX.lev[0]-14,ERX.lev[1]-6,26,16,2,'#2c2b29');kBolt(c,ERX.lev[0]-8,ERX.lev[1]+4,2);
  kTag(c,kx+10,k1+24,'RELAY',8);
  ring(c,sx+sw-22,sy+92,9,9,'rgba(0,0,0,.6)',3);
  kLantern(c,W,H,170,400,430,.16);
  return ERART=v;
}
function erDraw(el,now){
  const c=el.cx,W=560,H=340,s=ER.step,a=ER.anim,calm=OPT.calm;c.drawImage(erArt(),0,0,W,H);
  const p1=s>1?1:s===1?a:0,p2=s>2?1:s===2?a:0,p3=s===3?a:0;
  /* the counterweight: hangs swaying, drops, lands on its springs and settles */
  const fall=kSeg(p1,0,.62),bounce=p1>.62&&!calm?Math.sin(kSeg(p1,.62,1)*Math.PI*2.2)*(1-kSeg(p1,.62,1))*7:0;
  const cwY=ERX.cwHang+(ERX.cwSeat-ERX.cwHang)*fall*fall+bounce*(p1>.62?-1:0),sway=s===0&&!calm?Math.sin(now*1.3)*2.2:0,cx=ERX.cw+sway;
  const squash=p1>.62?Math.max(0,bounce)*.6:0;
  for(const x of[ERX.cw-22,ERX.cw+22])kSpring(c,x,Math.max(250,Math.min(262,cwY+48))+squash,280,16,4,'#77736a');  /* buffer springs: they only take the weight when it lands */
  kRope(c,ERX.cw,22,cx,cwY-10,3,-cwY*.8);
  circ(c,ERX.cw,22,9,'#22211f');ring(c,ERX.cw,22,9,9,'#55524b',2);
  kShadow(c,cx-32,cwY+2,64,48,8,.75);
  for(let i=0;i<4;i++){const y=cwY+i*12;kSlab(c,cx-33,y,66,11,2,i%2?'#33322f':'#3a3935','metal',1)}
  kSlab(c,cx-4,cwY-14,8,62,1,'#4a4842');kRivet(c,cx,cwY-10,3);ring(c,cx,cwY-14,6,5,'#5a5750',2.4);
  kRust(c,cx-33,cwY,66,48,1719,.55);
  if(p1>.62&&p1<1&&!calm){const t=kSeg(p1,.62,1);for(let i=0;i<9;i++){const d=(i%2?1:-1)*(10+i*5)*t;circ(c,ERX.cw+d,cwY+50-t*10-(i%3)*3,2+t*4,'rgba(170,160,140,'+(.22*(1-t)).toFixed(3)+')')}}
  /* the sheave over the shaft: turns when the counterweight lowers and when the motor starts */
  const rot=fall*2.6+(s===3?kEase(kSeg(p3,.35,1))*5:s>3?5:0);
  const[hx,hy]=ERX.sh;kRope(c,hx-22,hy,hx-22,310,3,rot*20);kRope(c,hx+22,hy,hx+22,310,3,-rot*20);
  c.save();c.translate(hx,hy);circ(c,0,0,27,'#141312');ring(c,0,0,24,24,'#4b4943',4);ring(c,0,0,20,20,'#1b1a18',2);c.rotate(rot);
  for(let i=0;i<6;i++){c.save();c.rotate(i*TAU/6);rect(c,-1.6,4,3.2,17,'#3e3c37');c.restore()}circ(c,0,0,6,'#55524b');circ(c,-1.5,-1.5,2,'#8a867b');c.restore();
  /* the scissor gate: flat iron bars, riveted where they cross; it folds to the left with weight */
  const go=s>=3?kEaseIO(kSeg(p3,.38,1))*(calm?1:1)+(p3>.92&&!calm?Math.sin(kSeg(p3,.92,1)*Math.PI)*.02:0):0;
  const[g0,g1]=ERX.gate,n=11,span=(g1-g0)*(1-go*.86),q=span/(n-1);
  if(go>0){c.save();c.globalCompositeOperation='lighter';rglow(c,g0+span+(g1-g0-span)/2,300,90*go,'255,190,120',.12*go);c.restore()}
  const tiers=[[56,128],[128,206],[206,306]];
  for(let i=0;i<n-1;i++){const xa=g0+i*q,xb=xa+q;for(const[t0,t1]of tiers){line(c,[[xa,t0],[xb,t1]],'#0d0d0c',3.6);line(c,[[xa,t1],[xb,t0]],'#0d0d0c',3.6);
      line(c,[[xa,t0],[xb,t1]],'#45433e',2.2);line(c,[[xa,t1],[xb,t0]],'#3a3834',2.2);kRivet(c,(xa+xb)/2,(t0+t1)/2,1.5)}}
  for(let i=0;i<n;i++){const x=g0+i*q;kShadow(c,x-2,56,4,252,3,.7);c.fillStyle=kIron(c,x-2.5,0,x+2.5,0);c.fillRect(x-2.5,54,5,256);
    for(const y of[56,128,206,306])kRivet(c,x,y,1.8);circ(c,x,50,3,'#2a2926');circ(c,x-.8,49,1,'#77736a')}
  /* the fuse: a fibre cartridge with brass ferrules; it rides into the clips, which spring shut on it */
  const[fx,f0,f1]=ERX.fuse,seat=kEaseIO(kSeg(p2,0,.55));
  for(const y of[f0,f1]){const open=s===2&&p2<.5?2.5:0;kSlab(c,fx-11,y-4,22,8,1.5,'#8a6a34','metal',.6);
    for(const d of[-1,1]){c.fillStyle=kBrass(c,fx+d*(7+open),y-9,fx+d*(9+open),y+9,.05);c.fillRect(fx+d*(7+open)-(d<0?2.4:0),y-9,2.4,9)}kScrew(c,fx,y+1,2,.9)}
  if(s>=2){const fxp=fx+(1-seat)*48,fyp=(f0+f1)/2+(1-seat)*92,ang=(1-seat)*.7;c.save();c.translate(fxp,fyp);c.rotate(ang);
    kShadow(c,-6,-25,12,50,5,.6);c.fillStyle=kIron(c,-6,0,6,0);
    const g=c.createLinearGradient(-6,0,6,0);g.addColorStop(0,'#3a1c12');g.addColorStop(.4,'#8a4a32');g.addColorStop(1,'#2a120a');c.fillStyle=g;c.fillRect(-6,-20,12,40);
    txt(c,'30A',0,3,5,'rgba(230,210,170,.5)',F_TYPE);for(const y of[-24,16]){c.fillStyle=kBrass(c,-7,0,7,0);c.fillRect(-7,y,14,8);line(c,[[-7,y+4],[7,y+4]],'rgba(0,0,0,.35)',.6)}c.restore()}
  else{c.save();c.globalAlpha=.5;line(c,[[fx,f0+6],[fx,f1-6]],'rgba(0,0,0,.4)',1);c.restore()}
  /* the hinged cover swings shut over the fuse once it is seated */
  const cov=s>2?1:s===2?kEaseIO(kSeg(p2,.55,1)):0;
  if(cov>0){const w=56*Math.max(.04,Math.cos((1-cov)*Math.PI*.48)),x=fx-28;kShadow(c,x,f0-16,w,f1-f0+32,6,.6*cov);
    kSlab(c,x,f0-16,w,f1-f0+32,3,shade('#383632',-(1-cov)*.4),'metal',1);if(w>30){rr(c,x+w/2-8,(f0+f1)/2-12,16,24,2,'#0a0b0b');kGlass(c,x+w/2,(f0+f1)/2,11);kBolt(c,x+w-6,(f0+f1)/2,2.2)}
    line(c,[[x+1,f0-14],[x+1,f1+14]],'rgba(255,230,190,.12)',1)}
  /* the relay: the lever pulls the linkage, the armature snaps onto the coil, the contacts spark, the lamp warms */
  const[kx,k0]=ERX.coil,[hx2,hy2]=ERX.hinge,[lx,ly]=ERX.lev,pull=s>=3?kEaseIO(kSeg(p3,0,.3)):0,snap=s>=3?kSeg(p3,.26,.32):0;
  const la=-1.55-pull*.8,lex=lx+Math.cos(la)*58,ley=ly+Math.sin(la)*58,rx=lx+Math.cos(la)*22,ry=ly+Math.sin(la)*22;
  const arm=-.2*(1-snap)+(snap>=1&&p3<.4&&!calm?Math.sin(kSeg(p3,.32,.4)*Math.PI*3)*.025:0);
  /* linkage rod, armature crank to lever */
  kRope(c,hx2+3,hy2+8,rx,ry,2,0);line(c,[[hx2+3,hy2+8],[rx,ry]],'#8a6a34',1.6);circ(c,rx,ry,2.4,'#b89048');circ(c,hx2+3,hy2+8,2.4,'#b89048');
  /* the armature, hinged on the yoke */
  c.save();c.translate(hx2,hy2);c.rotate(-arm);kShadow(c,-68,-3,70,8,4,.6);kSlab(c,-68,-4,70,8,1.5,'#4a4843');rect(c,-70,-1,6,6,'#c8c4b8');c.restore();circ(c,hx2,hy2,3.6,'#25241f');circ(c,hx2-1,hy2-1,1.4,'#8a867b');
  if(snap>=1&&p3<.42&&!calm){const t=kSeg(p3,.32,.42);c.save();c.globalCompositeOperation='lighter';rglow(c,kx-30,k0-10,22*(1-t)+6,'190,215,255',.7*(1-t));
    for(let i=0;i<5;i++){const a=i*1.3+p3*40;line(c,[[kx-30,k0-10],[kx-30+Math.cos(a)*(8+i*2)*(1-t),k0-10+Math.sin(a)*(6+i)*(1-t)]],'rgba(220,235,255,'+(.8*(1-t)).toFixed(2)+')',.8)}c.restore()}
  /* the throw lever: blackened steel with an ebonite grip */
  c.save();c.lineCap='round';line(c,[[lx,ly],[lex,ley]],'#0b0b0a',6);line(c,[[lx,ly],[lex,ley]],'#5a5852',3.6);c.restore();
  const gx=lx+Math.cos(la)*64,gy=ly+Math.sin(la)*64;c.save();c.translate(gx,gy);c.rotate(la);kShadow(c,-8,-5,18,10,4,.6);rr(c,-8,-5,18,10,4,'#141210');rect(c,-5,-4,12,1.4,'rgba(255,240,220,.18)');c.restore();
  circ(c,lx,ly,6,'#1c1b19');circ(c,lx,ly,4,'#77736a');circ(c,lx-1,ly-1,1.5,'#c9c3b3');
  /* the pilot lamp */
  const lamp=s>=3?kSeg(p3,.3,.62)*(p3<.62&&!calm?.75+.25*Math.sin(now*40):1):0,[sx,sy,sw]=ERX.slate,px=sx+sw-22,py=sy+92;
  circ(c,px,py,7,lamp>0?'rgb('+(110+140*lamp|0)+','+(70+120*lamp|0)+','+(30+50*lamp|0)+')':'#1d1712');if(lamp>0){c.save();c.globalCompositeOperation='lighter';rglow(c,px,py,40,'255,190,110',.4*lamp);c.restore()}
  kGlass(c,px,py,7);for(let i=-1;i<=1;i++)line(c,[[px+i*4,py-8],[px+i*4,py+8]],'rgba(20,18,14,.8)',1);
  /* which job is next: a faint warm edge on the part you will work, never a floating frame */
  if(s<3){const R=[[ERX.cw-52,ERX.cwHang-24,104,ERX.cwSeat+62-ERX.cwHang],[ERX.fuse[0]-32,ERX.fuse[1]-20,64,ERX.fuse[2]-ERX.fuse[1]+40],[sx+6,ERX.coil[1]-30,sw-12,108]][s],k=calm?.3:.22+.12*Math.sin(now*3);
    if(ER.anim>=1||s===0){c.save();c.strokeStyle='rgba(232,207,150,'+k.toFixed(3)+')';c.lineWidth=1.5;c.setLineDash([2,4]);rr(c,R[0],R[1],R[2],R[3],6);c.stroke();c.restore()}}
}

/* ---------- the cage panel: a patinated brass plate in the cage's iron lattice ---------- */
let ESART=null;
function esArt(){
  if(ESART)return ESART;const W=520,H=380,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  /* the cage wall: iron lattice over the dark of the shaft */
  vxBack(c,W,H,['#1c1a17','#070606'],33);
  for(let x=-10;x<W;x+=26)for(const s of[-1,1]){line(c,[[x,0],[x+s*H*.6,H]],'#0b0b0a',4);line(c,[[x,0],[x+s*H*.6,H]],'#34322d',2)}
  for(let y=6;y<H;y+=58){kSlab(c,0,y,W,7,1,'#2e2c28');for(let x=13;x<W;x+=26)kRivet(c,x,y+3.5,1.6)}
  /* the plate */
  kShadow(c,70,14,380,352,14,.9);kSlab(c,70,14,380,352,8,'#6b5532','metal',.55);kRust(c,70,14,380,352,3301,.35);stain(c,70,14,380,352,'#2f4a3c',.35,3307);
  c.save();rr(c,82,26,356,328,5);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=1.5;c.stroke();rr(c,84,28,352,324,5);c.strokeStyle='rgba(255,230,170,.12)';c.lineWidth=1;c.stroke();c.restore();
  for(const[x,y]of[[90,34],[430,34],[90,346],[430,346]])kScrew(c,x,y,4.2,x*.03);
  /* the floor dial: enamel under glass in a brass bezel */
  c.save();c.translate(260,118);c.beginPath();c.arc(0,0,84,Math.PI,0);c.closePath();c.fillStyle='#1b1610';c.fill();
  c.beginPath();c.arc(0,0,78,Math.PI,0);c.closePath();c.clip();kEnamel(c,0,0,78,3311);c.restore();
  c.save();c.lineWidth=7;c.strokeStyle=kBrass(c,176,34,344,118);c.beginPath();c.arc(260,118,81,Math.PI,0);c.stroke();c.restore();kSlab(c,174,116,172,8,2,'#5e4a2a');
  for(let f=0;f<5;f++){const a=Math.PI+(f+.5)/5*Math.PI;txt(c,f?'B'+f:'L',260+Math.cos(a)*58,118+Math.sin(a)*58+4,11,'#2a1c10',F_OLD);
    for(let k=-2;k<=2;k++){const b=a+k*.06;line(c,[[260+Math.cos(b)*70,118+Math.sin(b)*70],[260+Math.cos(b)*(k?74:77),118+Math.sin(b)*(k?74:77)]],'#3a2a18',k?.6:1.2)}}
  txt(c,'CAGE',260,100,7,'rgba(42,28,16,.7)',F_TYPE);
  /* collars for the four floor buttons and the landing button, and the seal recesses */
  [[160,190],[230,190],[290,190],[360,190],[260,262]].forEach(([x,y],i)=>{circ(c,x+1,y+2,25,'rgba(0,0,0,.5)');circ(c,x,y,24,'#1a140c');kBezel(c,x,y,22,4);if(i<4){circ(c,x,y+34,6,'#120d08');kBezel(c,x,y+34,6,2)}});
  kShadow(c,150,296,220,46,6,.7);kSlab(c,150,296,220,46,5,'#26221d','metal',1);
  for(let i=0;i<4;i++){const x=180+i*53;circ(c,x,319,15,'#0b0907');ring(c,x,319,15,15,'rgba(255,230,180,.12)',1);ring(c,x,320,13,13,'rgba(0,0,0,.6)',2)}
  txt(c,'INSPECTION SEALS',260,356,7,'rgba(40,26,12,.75)',F_TYPE);
  kLantern(c,W,H,260,420,420,.12);
  return ESART=v;
}
function esDraw(el,now){
  const c=el.cx,W=520,H=380,e=e9S();c.drawImage(esArt(),0,0,W,H);
  const na=Math.PI+(e.at+.5)/5*Math.PI+(OPT.calm?0:Math.sin(now*9)*.008);
  c.save();c.translate(260,118);c.lineCap='round';line(c,[[1,2],[Math.cos(na)*68+1,Math.sin(na)*68+2]],'rgba(0,0,0,.35)',3);line(c,[[-Math.cos(na)*10,-Math.sin(na)*10],[Math.cos(na)*68,Math.sin(na)*68]],'#2a120a',2.4);
  circ(c,0,0,6,'#2a2016');circ(c,0,0,4,'#9a7a46');c.restore();
  c.save();c.beginPath();c.arc(260,118,78,Math.PI,0);c.closePath();c.clip();kGlass(c,260,118,78);c.restore();
  const btn=(x,y,lab,down,dim)=>{const r=17,dy=down?1.5:0;circ(c,x,y+dy,r,dim?'#3a2e1e':'#2a2014');c.save();c.translate(x,y+dy);
    c.fillStyle=kBrass(c,-r,-r,r*.6,r,down?.35:dim?.5:0);c.beginPath();c.arc(0,0,r-1.5,0,TAU);c.fill();ring(c,0,0,r-5,r-5,'rgba(0,0,0,.25)',1);
    if(!down)circ(c,-r*.35,-r*.4,r*.25,'rgba(255,245,215,.22)');c.restore();txt(c,lab,x,y+dy+4,12,down?'#1a1008':'#2a1c0c',F_OLD)};
  [[160,190],[230,190],[290,190],[360,190]].forEach(([x,y],i)=>{const f=i+1,here=f===e.at;btn(x,y,'B'+f,here,0);
    /* the jewel under each button: lit once that floor's seal sits in the plate */
    const on=e.tok[i];circ(c,x,y+34,4.5,on?'#d9a050':'#2a1a10');if(on){c.save();c.globalCompositeOperation='lighter';rglow(c,x,y+34,14,'255,180,90',OPT.calm?.3:.26+.06*Math.sin(now*2+i));c.restore()}kGlass(c,x,y+34,4.5);
    if(here){kTagMini(c,x,y-32,'HERE')}});
  const lock=eTok()<4;btn(260,262,'L',e.at===0,lock);
  if(lock){c.save();c.translate(260,262);kShadow(c,-36,-11,72,22,5,.7);kSlab(c,-36,-11,72,22,3,'#3a3936');for(let i=0;i<4;i++){const x=-24+i*16;circ(c,x,0,5,e.tok[i]?'#a88a4a':'#0c0c0b');ring(c,x,0,5,5,'rgba(0,0,0,.6)',1)}kRivet(c,-31,0,1.6);kRivet(c,31,0,1.6);c.restore()}
  for(let i=0;i<4;i++){const x=180+i*53;if(!e.tok[i])continue;c.save();c.translate(x,319);kShadow(c,-12,-12,24,24,4,.6);
    c.fillStyle=kBrass(c,-13,-13,13,13);c.beginPath();c.arc(0,0,13,0,TAU);c.fill();ring(c,0,0,10,10,'rgba(60,40,15,.7)',1.2);for(let k=0;k<12;k++){const a=k/12*TAU;line(c,[[Math.cos(a)*11,Math.sin(a)*11],[Math.cos(a)*12.6,Math.sin(a)*12.6]],'rgba(60,40,15,.6)',.8)}
    txt(c,'B'+(i+1),0,3,8,'#2a1c10',F_OLD);c.restore()}
}
function kTagMini(c,x,y,t){c.save();c.font='7px '+F_TYPE;const w=c.measureText(t).width+10;rr(c,x-w/2,y-7,w,11,2,'rgba(20,14,8,.85)');txt(c,t,x,y+1.5,7,'#e8d8b0',F_TYPE);c.restore()}

/* ---------- the shaft console: an oak cabinet with brass-bezelled gauges ---------- */
let ETCON=null;
function etConsole(){
  if(ETCON)return ETCON;const W=240,H=400,v=mkCv(W*2,H*2),c=v.getContext('2d');c.scale(2,2);
  block(c,0,0,W,H,'#2a1e14','wood',.9,1);for(let x=0;x<W;x+=24)line(c,[[x,0],[x,H]],'rgba(0,0,0,.45)',1);
  kShadow(c,10,10,220,380,10,.9);kSlab(c,10,10,220,380,6,'#5d4a2e','metal',.55);kRust(c,10,10,220,380,3401,.3);stain(c,10,10,220,380,'#2f4a3c',.3,3403);
  for(const[x,y]of[[20,20],[220,20],[20,380],[220,380]])kScrew(c,x,y,3.4,x*.07);
  c.save();rr(c,16,16,208,368,4);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=1.2;c.stroke();c.restore();
  kLantern(c,W,H,40,420,300,.1);
  return ETCON=v;
}
function eDial(c,x,y,r,v,red,lab,warn,green){
  circ(c,x+1,y+3,r+6,'rgba(0,0,0,.5)');circ(c,x,y,r+3,'#120d08');
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();kEnamel(c,x,y,r,Math.round(x+y));c.restore();
  c.save();c.translate(x,y);const A=t=>Math.PI*.75+t*Math.PI*1.5;
  for(const[a,b]of red){c.save();c.beginPath();c.arc(0,0,r-3,A(a),A(b));c.arc(0,0,r-13,A(b),A(a),true);c.closePath();c.clip();c.fillStyle='rgba(140,36,24,.32)';c.fillRect(-r,-r,2*r,2*r);
    c.strokeStyle='#5a1a10';c.lineWidth=1.1;for(let i=-r;i<r;i+=5){c.beginPath();c.moveTo(i,-r);c.lineTo(i+r,r);c.stroke()}c.restore()}
  if(green)for(const[a,b]of green){c.beginPath();c.arc(0,0,r-7,A(a),A(b));c.strokeStyle='rgba(40,72,44,.65)';c.lineWidth=4;c.stroke()}
  for(let i=0;i<=20;i++){const a=A(i/20),k=i%10?i%2?4:7:11;line(c,[[Math.cos(a)*(r-2),Math.sin(a)*(r-2)],[Math.cos(a)*(r-k),Math.sin(a)*(r-k)]],'#2a1d10',i%2?.6:1.1)}
  txt(c,lab,0,r*.5,7,warn?'#7a1a0c':'#3a2a18',F_TYPE);
  const a=A(v);c.lineCap='round';line(c,[[1,2],[Math.cos(a)*(r-9)+1,Math.sin(a)*(r-9)+2]],'rgba(0,0,0,.3)',2.6);line(c,[[-Math.cos(a)*8,-Math.sin(a)*8],[Math.cos(a)*(r-9),Math.sin(a)*(r-9)]],'#2a120a',2.2);
  circ(c,0,0,4.5,'#2a2016');circ(c,0,0,2.8,'#9a7a46');c.restore();
  kBezel(c,x,y,r+1.5,4);kGlass(c,x,y,r);
}

/* ---------- the chapel balance: a brass beam on a turned pillar, carved stones on chains ---------- */
function blArt(){
  if(BLART)return BLART;const v=mkCv(BLW*2,BLH*2),c=v.getContext('2d');c.scale(2,2);
  vgrad(c,0,0,BLW,BLH,[[0,'#151318'],[1,'#09080a']]);
  /* the stone arch: dressed blocks, deep mortar, a darker recess */
  c.save();c.beginPath();c.moveTo(40,BLH);c.lineTo(40,150);c.arc(300,150,260,Math.PI,0);c.lineTo(560,BLH);c.closePath();c.clip();
  block(c,0,0,BLW,BLH,'#2a2830','stone',1);kRust(c,0,0,BLW,BLH,3501,.2);
  for(let y=150;y<BLH;y+=34){line(c,[[40,y],[560,y]],'rgba(0,0,0,.55)',2);for(let x=(y/34%2)*30+40;x<560;x+=60)line(c,[[x,y],[x,y+34]],'rgba(0,0,0,.5)',2)}
  for(let i=0;i<13;i++){const a=Math.PI+i/12*Math.PI;line(c,[[300+Math.cos(a)*200,150+Math.sin(a)*200],[300+Math.cos(a)*260,150+Math.sin(a)*260]],'rgba(0,0,0,.5)',2)}
  c.restore();c.save();c.beginPath();c.arc(300,150,200,Math.PI,0);c.lineTo(500,BLH);c.lineTo(100,BLH);c.closePath();c.clip();vgrad(c,0,0,BLW,BLH,[[0,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,.15)']]);c.restore();
  /* candles on iron sconces either side */
  for(const x of[110,490]){kSlab(c,x-14,92,28,6,1,'#2a2826');line(c,[[x,98],[x+(x<300?-10:10),118]],'#2a2826',3);candle(c,x,64,28,'#d8ccaa',4)}
  /* the pillar: turned brass on a stone plinth */
  kShadow(c,246,298,108,24,10,.9);kSlab(c,262,298,76,12,2,'#5a5650','stone',1);kSlab(c,250,308,100,14,2,'#4a4743','stone',1);
  c.save();c.beginPath();c.rect(290,118,20,182);c.clip();c.fillStyle=kBrass(c,290,0,310,0);c.fillRect(290,118,20,182);c.restore();
  for(const y of[150,210,270]){c.fillStyle=kBrass(c,286,0,314,0,.1);rr(c,286,y,28,7,3);c.fill();line(c,[[287,y+7],[313,y+7]],'rgba(0,0,0,.5)',1)}
  c.fillStyle=kBrass(c,280,0,320,0,.05);rr(c,280,290,40,10,3);c.fill();
  /* the equilibrium scale the needle swings over */
  c.save();c.translate(BLP[0],BLP[1]);c.beginPath();c.arc(0,0,74,Math.PI/2-.32,Math.PI/2+.32);c.arc(0,0,58,Math.PI/2+.32,Math.PI/2-.32,true);c.closePath();
  c.fillStyle='#d7cdb2';c.fill();c.strokeStyle='#3a2a18';c.lineWidth=1;c.stroke();
  for(let i=-6;i<=6;i++){const a=Math.PI/2+i*.05;line(c,[[Math.cos(a)*74,Math.sin(a)*74],[Math.cos(a)*(i?68:62),Math.sin(a)*(i?68:62)]],'#3a2a18',i?.7:1.6)}c.restore();
  /* the tray: oak, lined with worn red felt */
  kShadow(c,90,BLTY-14,420,56,10,.9);kSlab(c,90,BLTY-14,420,56,6,'#3a2616','wood',1);
  c.save();rr(c,100,BLTY-6,400,40,4);c.clip();c.fillStyle='#3a1414';c.fillRect(100,BLTY-6,400,40);grain(c,'cloth',100,BLTY-6,400,40,1);vgrad(c,100,BLTY-6,400,40,[[0,'rgba(0,0,0,.5)'],[.3,'rgba(0,0,0,0)']]);c.restore();
  BLTRAY.forEach((x,i)=>{oval(c,x,BLTY+30,30,6,'rgba(0,0,0,.4)');txt(c,String(i+1),x-38,BLTY+34,9,'rgba(225,190,120,.55)',F_OLD)});
  /* the lever's quadrant */
  kShadow(c,558,258,30,72,6,.8);kSlab(c,558,258,30,72,3,'#2c2a27');rect(c,569,268,8,52,'#060505');for(let y=272;y<320;y+=9)line(c,[[562,y],[567,y]],'rgba(200,170,110,.4)',1);
  kBolt(c,563,262,2.2);kBolt(c,583,326,2.2);kTag(c,573,336,'LEVER',7);
  kLantern(c,BLW,BLH,300,460,420,.1);
  return BLART=v;
}
function blStone(c,x,y,w,a,lift){
  const[W,H]=blSize(w),s=w;
  c.save();c.translate(x,y);c.rotate(a||0);
  if(lift){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(4,H+14,W*.55,5,0,0,TAU);c.fill()}
  /* the iron eye it hangs by */
  ring(c,0,-3,5,5,'#151413',3);ring(c,0,-3,5,5,'#5a5650',1.6);rect(c,-2,1,4,4,'#2a2826');
  kShadow(c,-W/2+2,5,W-4,H-2,5,.6);
  c.save();c.beginPath();const k=5+s;c.moveTo(-W/2+k,3);c.lineTo(W/2-k*.6,3);c.quadraticCurveTo(W/2,3,W/2,3+k);c.lineTo(W/2-1,3+H-k);c.quadraticCurveTo(W/2-1,3+H,W/2-k,3+H);
  c.lineTo(-W/2+k*.7,3+H);c.quadraticCurveTo(-W/2,3+H,-W/2+1,3+H-k);c.lineTo(-W/2,3+k*.8);c.quadraticCurveTo(-W/2,3,-W/2+k,3);c.closePath();c.clip();
  c.fillStyle=['#6e6a62','#646058','#5a5650','#504c47'][s];c.fillRect(-W/2,3,W,H);grain(c,'stone',-W/2,3,W,H,.55,s*40,s*20);
  vgrad(c,-W/2,3,W,H,[[0,'rgba(255,245,225,.18)'],[.25,'rgba(255,245,225,0)'],[1,'rgba(0,0,0,.45)']]);c.restore();
  /* the number, cut into the face */
  c.font=(13+s*3)+'px '+F_OLD;c.textAlign='center';c.textBaseline='middle';c.fillStyle='rgba(0,0,0,.7)';c.fillText(String(BW[w]),0,3+H/2);c.fillStyle='rgba(235,225,205,.55)';c.fillText(String(BW[w]),.7,3+H/2+1);
  c.textBaseline='alphabetic';c.restore();
}
/* a hanging chain of oval links */
function kChain(c,x0,y0,x1,y1){const L=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(L/6)),a=Math.atan2(y1-y0,x1-x0);
  for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;c.save();c.translate(x,y);c.rotate(a);if(i%2){line(c,[[-3,0],[3,0]],'#5a5650',1.6)}else{ring(c,0,0,3.8,2.2,'#141312',2.4);ring(c,0,0,3.8,2.2,'#6a665e',1.2)}c.restore()}}
function blDraw(){
  const c=BL.cx,now=performance.now()/1000;c.drawImage(blArt(),0,0,BLW,BLH);
  const h=bHooks();
  /* candle flames */
  for(const x of[110,490])flame(c,x,64,1.3);c.save();c.globalCompositeOperation='lighter';for(const x of[110,490])rglow(c,x,58,90,'255,170,90',OPT.calm?.1:.09+.02*Math.sin(now*7+x));c.restore();
  /* the equilibrium needle, hanging from the beam's boss */
  const lvl=Math.abs(BL.th)<.004&&Math.abs(BL.thv)<.01;
  c.save();c.translate(BLP[0],BLP[1]);c.rotate(BL.th);c.lineCap='round';line(c,[[1,2],[1,72]],'rgba(0,0,0,.35)',2.4);line(c,[[0,0],[0,72]],lvl?'#e8cf86':'#2a1a0c',1.8);poly(c,[[-3,64],[3,64],[0,74]],lvl?'#e8cf86':'#2a1a0c');c.restore();
  /* the beam: a tapered brass bar with an engraved boss */
  const ca=Math.cos(BL.th),sa=Math.sin(BL.th);c.save();c.translate(BLP[0],BLP[1]);c.rotate(BL.th);
  kShadow(c,-232,0,464,6,6,.6);c.fillStyle=kBrass(c,0,-7,0,7);c.beginPath();c.moveTo(-232,-3);c.lineTo(-30,-7);c.lineTo(30,-7);c.lineTo(232,-3);c.lineTo(232,3);c.lineTo(30,6);c.lineTo(-30,6);c.lineTo(-232,3);c.closePath();c.fill();
  c.strokeStyle='rgba(30,18,6,.7)';c.lineWidth=.8;c.stroke();line(c,[[-228,-2],[228,-2]],'rgba(255,240,200,.25)',.6);
  for(const x of[-232,232]){c.fillStyle=kBrass(c,x-6,-6,x+6,6,.1);c.beginPath();c.arc(x,0,5,0,TAU);c.fill()}
  c.fillStyle=kBrass(c,-14,-14,14,14);c.beginPath();c.arc(0,0,13,0,TAU);c.fill();ring(c,0,0,9,9,'rgba(40,25,8,.6)',1);circ(c,0,0,3,'#2a1a0c');
  [-2,-1,1,2].forEach(d=>{const x=d*110;line(c,[[x,-6],[x,6]],'rgba(30,18,6,.8)',1.2);txt(c,Math.abs(d)===2?'II':'I',x,-12,10,'#d8b468',F_OLD)});
  const gx=Math.sin(now*.7)*120;c.fillStyle='rgba(255,225,170,.22)';c.beginPath();c.ellipse(gx,-3,14,1.6,0,0,TAU);c.fill();c.restore();
  /* the knife edge and its catch */
  poly(c,[[BLP[0]-9,BLP[1]+9],[BLP[0]+9,BLP[1]+9],[BLP[0],BLP[1]-2]],'#1a1815');
  if(BL.anim&&BL.anim.k==='lock'){const p=Math.min(1,(now-BL.anim.t0)/.9);for(const s of[-1,1])kSlab(c,BLP[0]+s*(26-p*14)-5,BLP[1]-5,10,10,1,'#6f6a62')}
  else if(bLocked())for(const s of[-1,1])kSlab(c,BLP[0]+s*12-5,BLP[1]-5,10,10,1,'#6f6a62');
  /* hooks, chains and what hangs on them */
  for(let i=0;i<4;i++){const[x,y]=blHook(i),[sx,sy]=blStoneAt(i);
    c.save();c.lineCap='round';line(c,[[x,y+1],[x,y+5]],'#141312',3);c.strokeStyle='#141312';c.lineWidth=3;c.beginPath();c.moveTo(x,y+5);c.quadraticCurveTo(x+6,y+9,x,y+13);c.stroke();
    c.strokeStyle='#6a665e';c.lineWidth=1.4;c.beginPath();c.moveTo(x,y+5);c.quadraticCurveTo(x+6,y+9,x,y+13);c.stroke();c.restore();
    if(h[i]>=0){kChain(c,x,y+13,sx,sy-8);blStone(c,sx,sy,h[i],BL.sw[i])}
    else{c.strokeStyle='rgba(225,190,120,.22)';c.setLineDash([3,4]);c.beginPath();c.arc(x,y+46,16,0,TAU);c.stroke();c.setLineDash([]);
      if(BL.held!==null){const near=Math.hypot(BL.px-x,BL.py-(y+46))<44;c.strokeStyle=near?'rgba(232,207,134,.8)':'rgba(201,162,74,.4)';c.lineWidth=near?2:1;c.beginPath();c.arc(x,y+46,18,0,TAU);c.stroke()}}
    txt(c,String(i+1),x,y-22,9,'rgba(225,190,120,.6)',F_OLD)}
  BW.forEach((v,w)=>{if(!bGot()[w]||h.includes(w)||BL.held===w)return;blStone(c,BLTRAY[w],BLTY-8,w,0)});
  /* the lever: blackened iron, a turned grip */
  const la=.18-BL.lev*.9;c.save();c.translate(573,318);c.rotate(la);c.lineCap='round';line(c,[[0,0],[0,-78]],'#0b0b0a',7);line(c,[[0,0],[0,-78]],'#55524b',4);
  rr(c,-6,-96,12,20,5,'#2a1210');rect(c,-3,-93,2,14,'rgba(255,200,170,.2)');c.restore();circ(c,573,318,5,'#1a1917');circ(c,572,317,2,'#8a867b');
  if(BL.held!==null)blStone(c,BL.px,BL.py-18,BL.held,Math.sin(now*3)*.05,1);
}
/* a porcelain insulator ring round a terminal */
function kPorcelainRing(c,x,y,r){const g=c.createRadialGradient(x-r*.4,y-r*.4,2,x,y,r);g.addColorStop(0,'#f0eadc');g.addColorStop(.7,'#c8c0ae');g.addColorStop(1,'#7a7262');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r-2,0,TAU);c.fill();ring(c,x,y,r-2,r-2,'rgba(40,35,25,.6)',1);ring(c,x,y,r-8,r-8,'rgba(60,50,35,.3)',1)}
/* ================= GAME LOGIC ================= */
function start(skip){
  ['title','over','win'].forEach(i=>$(i).classList.remove('on'));
  if(modal){$(modal.id).classList.remove('on')}
  try{localStorage.removeItem(SAVE_KEY)}catch(e){}
  lastSaveJson='';JB=null;reset();initAudio();
  if(skip===true){beginPlay();return}
  runIntro();
}
function beginPlay(){mode='play';fade=1;chapterPlate();say('The front door slammed behind you and the bolt slid home. There must be another way out.',6);saveGame()}
function changeRoom(to,sx,sy){
  sfx.door();near=null;roomId=to;if(to==='whisper')T.heard=true;if(to==='playroom')T.playIn=true;if(to==='seance')T.seIn=true;if(to==='archive'&&T.port&&T.heard&&!T.face){T.face=true;afterPlay(()=>{if(roomId!=='archive')return;say('A sixth portrait hangs among the Vanes. The face in the frame is yours.',6);sfx.scare();lightsOut=.4},700)}player.x=sx;player.y=sy;unstick();fade=1;roomT=2.5;arrive();
  ghost.on=false;ghost.timer=GH.includes(to)?5:Infinity;doorCool=.6;updateHUD();
  if(to==='foyer')say('The hall is quiet. Nothing has ever followed you here.',3);
  saveGame();
}
const GH=['library','dining','cellar','whisper','core','machine','library2','dining2','cells','radio','m10'];
const ghostRoom=()=>GH.includes(roomId);
function stage(){return[S.clock,S.safe,S.altar].filter(Boolean).length}
function spawnGhost(nearP){
  ghost.on=true;ghost.a=0;ghost.ph=Math.random()*6;ghost.life=22;
  if(nearP){
    const a=Math.random()*6.28;ghost.x=clamp(player.x+Math.cos(a)*170,50,590);ghost.y=clamp(player.y-14+Math.sin(a)*170,80,340);ghost.a=.3;
  }else{
    const cs=[[80,100],[560,100],[80,320],[560,320]];
    let best=cs[0],bd=-1;
    for(const p of cs){const d=Math.hypot(p[0]-player.x,p[1]-player.y);if(d>bd){bd=d;best=p}}
    ghost.x=best[0];ghost.y=best[1];
  }
}
function caught(){
  near=null;hearts--;updateHUD();invuln=2.5;shake=.7;flash=1;sfx.scare();ghost.on=false;
  if(hearts<=0){mode='over';$('over').classList.add('on');return}
  roomId=chapter===1?'foyer':chapter===5?'hallR':chapter===6?'core':chapter===7?'foyer2':chapter===8?'m0':'archive';player.x=320;player.y=250;unstick();fade=1;roomT=2.5;ghost.timer=chapter===6?6:Infinity;T.hide=0;
  say('You wake on the cold floor, heart hammering. It cannot follow you here.',5);
}
function win(){if(chapter===1){beginStage(2);return}
  mode='win';sfx.solve();
  const m=Math.floor(playTime/60),s=Math.floor(playTime%60);
  $('winStats').textContent='Time in the manor: '+m+':'+String(s).padStart(2,'0')+'. Sanity left: '+hearts+' of 3.';
  $('win').classList.add('on');
}
function blocked(x,y){
  const L=x-9,R=x+9,T=y-12,B=y;
  if(L<32||R>608||T<64||B>352)return true;
  for(const o of room().objs)if(o.solid&&visO(o)&&L<o.x+o.w&&R>o.x&&T<o.y+o.h&&B>o.y)return true;
  return false;
}
function tryMove(dx,dy){
  if(!dx&&!dy)return;
  const nx=player.x+dx,ny=player.y+dy;
  if(!blocked(nx,ny)){player.x=nx;player.y=ny}
}
function unstick(){
  const ok=(x,y)=>!blocked(x,y)&&!room().objs.some(o=>o.door&&x-9<o.x+o.w&&x+9>o.x&&y-12<o.y+o.h&&y>o.y);
  if(ok(player.x,player.y))return;
  for(let r=8;r<=240;r+=8)for(let a=0;a<16;a++){
    const x=player.x+Math.cos(a*Math.PI/8)*r,y=player.y+Math.sin(a*Math.PI/8)*r;
    if(ok(x,y)){player.x=x;player.y=y;return}
  }
}
function interact(){
  if(!near){if(chapter===3&&T.held!=null){dropBottle();saveGame();return}examineCandle();return}
  if(near.door&&!near.act){useDoor(near);return}
  near.act();saveGame();
}
/* doors only take you through when you ask: walking against one shows its prompt, E goes through.
   A fresh press each time (held E never repeats), and a moment after arriving before the next door answers. */
let lastRoom='';
function useDoor(o){
  if(doorCool>0)return;
  if(o.lock&&o.lock()){doorCool=.4;sfx.bad();say(o.lockMsg,4);return}
  if(o.to==='EXIT'){win();return}
  const from=roomId;if(o.fn)o.fn();else changeRoom(o.to,o.sx,o.sy);if(roomId!==from)lastRoom=from;
}
function doorLabel(o){
  if(o.label)return typeof o.label==='function'?o.label():o.label;
  if(o.to==='EXIT')return 'Leave';
  if(o.lock&&o.lock())return 'Try the door';
  const R=o.to&&ROOMS[o.to];if(!R||!R.name)return 'Go through the door';
  return(o.to===lastRoom?'Return to ':'Enter ')+R.name;
}
function labelOf(o){if(o&&o.door&&!o.act)return doorLabel(o);return typeof o.label==='function'?o.label():(o.label||'Examine')}

function update(dt){
  if(mode==='modal'&&['menu','journal','note'].includes(modal.id))return;
  time+=dt;
  if(mode==='end'){E.t+=dt;if(E.t>E.len){clearInterval(E.mus);flashEnd(E.kind)}}
  if(mode==='reveal')revealTick(dt);
  if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').classList.remove('show')}
  if(shake>0)shake=Math.max(0,shake-dt*1.6);
  if(flash>0)flash=Math.max(0,flash-dt*1.8);
  if(fade>0)fade=Math.max(0,fade-dt*2.5);
  if(roomT>0)roomT-=dt;
  if(lightsOut>0)lightsOut-=dt;
  if(mode==='modal'||mode==='play')playTime+=dt;
  if(mode!=='play')return;
  invuln=Math.max(0,invuln-dt);
  doorCool=Math.max(0,doorCool-dt);
  if(T.fig>0)T.fig-=dt;
  if(T.refl>0)T.refl-=dt;
  if(T.lure>0)T.lure-=dt;
  if(chapter===2&&roomId==='corr')corrUpdate(dt);
  if(chapter===2&&roomId==='archive')archiveParanoia(dt);
  if(chapter===8){mazeUpdate(dt);if(mode!=='play')return}
  if(chapter===5){
    const inH=roomId==='hallR'||roomId==='hallM';
    T.h.push([time,player.x,player.y]);while(T.h.length>2&&T.h[1][0]<time-1)T.h.shift();
    if(T.dop&&inH){const d=T.h[0];if(Math.hypot(640-d[1]-player.x,d[2]-player.y)<16&&invuln<=0){caught();return}}
    if(T.dop&&roomId==='hallM'&&!T.plates){const d=T.h[0],a=Math.abs(player.x-180)<28&&Math.abs(player.y-285)<18,b=Math.abs(640-d[1]-460)<28&&Math.abs(d[2]-285)<18;T.pa=a;T.pb=b;if(a&&b){T.pc=(T.pc||0)+dt;if(T.pc>1.2){T.plates=true;heal();sfx.solve();say('Both plates sink together. Under the glass dome on the table, a latch releases.',5)}}else T.pc=0}
    if(!T.scared&&inH&&Math.abs(player.x-320)<70&&player.y<130){T.scared=1;T.refl=7;say('Your reflection has stopped moving. Slowly, it turns its head toward something behind you.',6);sfx.beat()}
  }
  if(chapter===4&&roomId==='nursery'&&T.dread<3){T.dt+=dt;if(T.dt>22){T.dt=0;T.dread++;say(['Behind you, a chair creaks.','Something is not where you left it.','The drawings on the wall look different.'][T.dread-1],3.5);sfx.step()}}

  let mx=((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0);
  let my=((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0);
  if(T.hide){mx=0;my=0}
  if(mx&&my){mx*=.7071;my*=.7071}
  player.moving=!!(mx||my);
  if(player.moving){
    player.step+=dt*10;
    if(Math.abs(mx)>Math.abs(my))player.dir=mx>0?'right':'left';else player.dir=my>0?'down':'up';
    stepT-=dt;if(stepT<=0){footstep();stepT=.34}
  }
  const sp=118;
  tryMove(mx*sp*dt,0);tryMove(0,my*sp*dt);

  /* a door that is still locked never hides something you can use beside it (Stage 6's seals sit right above the great door):
     it is the target only when nothing else is in reach */
  near=null;let bd=1e9,ld=null,lbd=1e9;
  const px=player.x,py=player.y-8;
  for(const o of room().objs){
    if(!(o.act||o.door)||!visO(o))continue;
    const d=rdist(px,py,o);if(d>=36)continue;
    if(typeof o.label==='function'&&!o.label())continue; // an opened cabinet can overlap its contents
    if(o.door&&!o.act&&o.lock&&o.lock()){if(d<lbd){ld=o;lbd=d}continue}
    if(d<bd){near=o;bd=d}
  }
  if(!near)near=ld;

  if(ghostRoom()&&roomId!=='m10'){ /* the Hall of Footsteps runs its own five: see src/maze/05-harder.js */
    if(!ghost.on){
      ghost.timer-=dt;
      if(ghost.timer<=0)spawnGhost(false);
    }else{
      ghost.a=Math.min(1,ghost.a+dt*.7);
      ghost.life-=dt;
      let tx=player.x,ty=player.y-14;
      if(chapter>=6){if(T.lure>0){tx=T.lx;ty=T.ly}else if(T.hide){tx=player.x<320?580:60;ty=330}}
      const gx=tx-ghost.x,gy=ty-ghost.y,d=Math.hypot(gx,gy)||1;
      const spd=chapter>=6?(chapter===6?72:66):54+stage()*12;
      const wob=Math.sin(time*2.3+ghost.ph)*.55,ux=gx/d,uy=gy/d;
      ghost.x+=(ux-uy*wob)*spd*dt;ghost.y+=(uy+ux*wob)*spd*dt;
      if(!T.hide&&Math.hypot(player.x-ghost.x,player.y-14-ghost.y)<20&&ghost.a>.7&&invuln<=0){caught();return}
      if(d<240){beatT-=dt;if(beatT<=0){sfx.beat();beatT=.4+(d/240)*.9}}
      if(d<130&&Math.random()<dt*3)lightsOut=Math.max(lightsOut,.08);
      if(ghost.life<=0&&chapter!==6){ghost.on=false;ghost.timer=8}
    }
    eventT-=dt;
    if(eventT<=0){
      eventT=28+Math.random()*20;lightsOut=.25;noise(.3,.1,600);
      say(WHISPERS[Math.floor(Math.random()*WHISPERS.length)],2.6);
    }
  }
}

/* ================= RENDER =================
   The room is drawn fully lit, then multiplied by a colour light map: room ambience, the lantern
   and the fixed lights. The lantern is blocked by furniture. Glow, dust and fog go on top. */
const vig=mkCv(W,H);
{const c=vig.getContext('2d'),g=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*1.02);g.addColorStop(0,'rgba(2,1,4,0)');g.addColorStop(1,'rgba(2,1,4,.58)');c.fillStyle=g;c.fillRect(0,0,W,H)}
const LMAP=mkCv(W/2,H/2),lmx=LMAP.getContext('2d'),LANT=mkCv(W/2,H/2),lnx=LANT.getContext('2d'),SHAD=mkCv(W/4,H/4),shx=SHAD.getContext('2d');
/* ambience: base colour, fog colour and amount, dust colour, glossy floor, light shafts [x,w] */
const MOOD={
  foyer:{a:[34,36,52],f:'120,140,180',n:.1,d:'255,226,180',g:.1,m:[[450,52]]},library:{a:[38,30,32],f:'160,120,90',n:.07,d:'255,214,160'},dining:{a:[38,29,26],f:'150,110,80',n:.07,d:'255,210,150',g:.1},cellar:{a:[26,31,37],f:'130,150,150',n:.2,d:'190,200,200'},
  corr:{a:[6,5,9],f:'90,80,110',n:.05,d:'220,200,170'},archive:{a:[38,28,33],f:'150,110,110',n:.06,d:'255,220,180',g:.1},whisper:{a:[31,31,44],f:'150,150,190',n:.14,d:'214,214,236'},
  lab:{a:[24,34,34],f:'130,170,160',n:.12,d:'190,220,210',g:.2},records:{a:[37,36,28],f:'160,150,110',n:.08,d:'230,220,180'},observe:{a:[25,35,42],f:'120,160,175',n:.12,d:'190,215,225',g:.12},tanks:{a:[34,33,32],f:'170,170,160',n:.24,d:'210,205,190',g:.1},contain:{a:[35,33,30],f:'150,140,120',n:.1,d:'220,210,190'},
  nursery:{a:[41,36,46],f:'170,150,180',n:.07,d:'255,232,214'},attic:{a:[34,31,36],f:'150,150,170',n:.12,d:'240,224,190',m:[[198,44]]},seance:{a:[32,22,36],f:'150,110,160',n:.16,d:'240,210,220'},playroom:{a:[36,37,48],f:'140,150,180',n:.08,d:'240,230,220',m:[[484,40]]},
  hallR:{a:[34,34,44],f:'140,140,160',n:.1,d:'235,225,210',g:.12},hallM:{a:[20,38,42],f:'110,180,180',n:.16,d:'170,225,220',g:.2},study:{a:[28,32,50],f:'120,130,180',n:.08,d:'220,220,240'},
  core:{a:[20,34,34],f:'90,170,160',n:.18,d:'150,225,210'},machine:{a:[21,36,39],f:'80,180,180',n:.16,d:'150,230,228',g:.14},
  foyer2:{a:[26,36,46],f:'90,170,180',n:.16,d:'170,220,220',g:.1,m:[[450,52]]},library2:{a:[30,30,38],f:'110,140,150',n:.12,d:'220,210,190'},dining2:{a:[31,29,34],f:'110,140,150',n:.12,d:'220,210,190'},
  ctrl2:{a:[21,35,38],f:'80,170,180',n:.12,d:'150,220,220',g:.18},cells:{a:[26,35,39],f:'130,170,180',n:.16,d:'190,215,220'},radio:{a:[30,34,31],f:'140,150,130',n:.08,d:'225,220,190'},thresh:{a:[20,36,39],f:'90,190,190',n:.2,d:'150,232,230',g:.1},heart2:{a:[22,35,42],f:'90,180,195',n:.16,d:'160,230,236',g:.14},base:{a:[25,33,37],f:'90,170,175',n:.18,d:'170,220,220'},
  m0:{a:[25,27,33],f:'130,140,150',n:.18,d:'200,200,200'},m1:{a:[25,28,32],f:'120,130,150',n:.1,d:'200,200,210'},m2:{a:[37,23,18],f:'190,110,70',n:.16,d:'255,170,110'},m3:{a:[17,21,27],f:'130,150,160',n:.14,d:'210,220,220'},m4:{a:[29,26,42],f:'140,130,180',n:.16,d:'224,214,240',g:.16,m:[[194,56,'190,120,170'],[446,56,'130,150,210']]},m5:{a:[50,13,13],f:'190,60,50',n:.1,d:'255,130,110',g:.12},m6:{a:[25,37,27],f:'150,190,150',n:.2,d:'200,230,170',m:[[98,44],[532,44]]},m7:{a:[30,32,39],f:'160,165,185',n:.22,d:'215,218,232',g:.12},m8:{a:[35,31,22],f:'170,150,100',n:.08,d:'240,214,150',g:.1},m9:{a:[26,30,28],f:'130,140,130',n:.2,d:'205,200,180'},m10:{a:[19,18,28],f:'110,110,150',n:.18,d:'190,190,220'},mstairs:{a:[24,28,34],f:'80,160,165',n:.26,d:'170,210,212'}
};
/* red safelight and the emergency lamps keep their colour when things move through them */
const ROOMTINT={m5:'255,74,56'};
const lightCol=L=>ROOMTINT[roomId]||L.col||'255,178,104';
const FOG=()=>tile('fog',()=>cloudTile(256,3,5,211,.42,.86,'#ffffff'));
const GRAINT=()=>tile('grn',()=>{const cv=mkCv(256,256),c=cv.getContext('2d'),im=c.createImageData(256,256),r=rng(5);for(let i=0;i<im.data.length;i+=4){const v=118+r()*20;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}c.putImageData(im,0,0);return cv});
const DOTS=[...Array(54)].map((_,i)=>{const r=rng(i*13+1);return{x:r()*W,y:r()*H,z:.4+r()*.9,p:r()*9,s:r()*.8+.3}});
function pool(c,x,y,r,col,a){const g=c.createRadialGradient(x,y,r*.04,x,y,r),s=v=>'rgba('+col+','+v*a+')';g.addColorStop(0,s(1));g.addColorStop(.22,s(.86));g.addColorStop(.5,s(.5));g.addColorStop(.76,s(.17));g.addColorStop(1,s(0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
/* solid furniture throws a soft shadow away from the lantern; its own faces stay lit */
function shadows(lx,ly,R){
  shx.setTransform(1,0,0,1,0,0);shx.clearRect(0,0,W/4,H/4);shx.setTransform(.25,0,0,.25,0,0);
  const os=room().objs.filter(o=>(o.solid||roomId==='m7'&&o.h===44)&&visO(o)&&Math.hypot(clamp(lx,o.x,o.x+o.w)-lx,clamp(ly,o.y,o.y+o.h)-ly)<R&&!(lx>o.x&&lx<o.x+o.w&&ly>o.y&&ly<o.y+o.h));
  for(const[jx,jy]of[[0,0],[5,2],[-5,-2],[2,-4]]){
    shx.fillStyle='rgba(0,0,0,.2)';
    for(const o of os){
      const X=lx+jx,Y=ly+jy,y0=o.y+o.h*.45,q=[[o.x+2,y0],[o.x+o.w-2,y0],[o.x+o.w-2,o.y+o.h-2],[o.x+2,o.y+o.h-2]],cx=o.x+o.w/2,cy=(y0+o.y+o.h)/2,b=Math.atan2(cy-Y,cx-X);
      let lo=9,hi=-9,A=q[0],B=q[0];for(const p of q){let d=Math.atan2(p[1]-Y,p[0]-X)-b;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;if(d<lo){lo=d;A=p}if(d>hi){hi=d;B=p}}
      const far=p=>{const d=Math.hypot(p[0]-X,p[1]-Y)||1;return[p[0]+(p[0]-X)/d*R,p[1]+(p[1]-Y)/d*R]};poly(shx,[A,far(A),far(B),B],'rgba(0,0,0,.2)');
    }
  }
  /* they fade with the lantern, and never climb the walls */
  shx.globalCompositeOperation='destination-in';const g=shx.createRadialGradient(lx,ly,12,lx,ly,R);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.6,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');shx.fillStyle=g;shx.fillRect(32,64,576,288);shx.globalCompositeOperation='source-over';
}
/* 0..1 per frame, eased so the lantern breathes instead of strobing */
let flick=1;
function lanternNow(){const t=OPT.calm?0:1;return 1+t*(Math.sin(time*9.1)*.012+Math.sin(time*5.3+1)*.022+Math.sin(time*17)*.008)}
function lightMap(R){
  const m=MOOD[roomId]||MOOD.foyer,out=lightsOut>0,br=1.5+OPT.bright*1.3;let a=m.a.map(v=>v*br);
  if(redMode)a=[74*br,12,12];if(out)a=a.map(v=>v*.3);
  lmx.setTransform(1,0,0,1,0,0);lmx.globalCompositeOperation='source-over';lmx.fillStyle='rgb('+a.map(v=>v|0).join(',')+')';lmx.fillRect(0,0,W/2,H/2);lmx.setTransform(.5,0,0,.5,0,0);
  if(out)return;
  lmx.globalCompositeOperation='lighter';
  /* walls catch a little more ambience than the floor, so the shape of the room never disappears */
  if(roomId!=='corr')vgrad(lmx,0,0,W,64,[[0,'rgba('+a.map(v=>v*.3|0).join(',')+',1)'],[1,'rgba('+a.map(v=>v*.9|0).join(',')+',1)']]);
  for(const L of R.lights())pool(lmx,L.x,L.y,L.r*1.22*(1+(OPT.calm?0:Math.sin(time*7+L.x)*.018)),redMode?'255,70,50':lightCol(L),Math.min(1,L.a*(L.col?.95:1.15)));
  if(roomId!=='corr')for(const q of GLOW)pool(lmx,q[0],q[1],34,q[3],.5);
  const p=player,d=p.dir,ly=p.y-16,r=playerLightR()*flick*(.94+OPT.bright*.12),lit=carriesLight();
  lnx.setTransform(1,0,0,1,0,0);lnx.globalCompositeOperation='source-over';lnx.clearRect(0,0,W/2,H/2);lnx.setTransform(.5,0,0,.5,0,0);
  const lx=p.x+(d==='left'?-6:d==='right'?6:3),col=redMode?'255,120,86':roomId==='m5'?'255,104,74':lit?'255,206,148':'150,160,200',q=T.hide?.35:lit?1:.5;
  pool(lnx,lx,ly,r,col,q);if(lit)pool(lnx,lx,ly,r*.42,col,q*.5);
  lmx.drawImage(LANT,0,0,W,H);
}
/* light you can see: halos, window shafts, dust, drifting fog */
function atmosphere(R){
  const c=ctx,m=MOOD[roomId]||MOOD.foyer,calm=OPT.calm;if(lightsOut>0)return;
  c.globalCompositeOperation='lighter';
  if(m.m&&!redMode)for(const[x,w,col]of m.m){const k=.8+.2*Math.sin(time*.3+x),q=col||'150,184,236';for(const[s,e]of[[0,1],[.12,.8]]){const g=c.createLinearGradient(x,50,x-70,290);g.addColorStop(0,'rgba('+q+','+.15*k+')');g.addColorStop(.6,'rgba('+q+','+.06*k+')');g.addColorStop(1,'rgba('+q+',0)');poly(c,[[x-w/2+s*w,54],[x-w/2+w*e,54],[x-w/2+w*e+6-s*20,290],[x-w/2-96+s*30,290]],g)}
    c.save();c.translate(x-62,236);c.transform(1,0,-.35,.5,0,0);for(const i of[0,1])for(const j of[0,1])rect(c,-w/2+i*(w/2+2),-34+j*36,w/2-2,32,'rgba('+q+','+.11*k+')');c.restore()}
  for(const L of R.lights()){const q=redMode?'255,60,40':lightCol(L);rglow(c,L.x,L.y,L.r*.72,q,.13*L.a+.02)}
  if(carriesLight()&&!T.hide){const p=LAMP[player.dir],s=roomId==='corr'?flameState().s:1;if(s>.03){rglow(c,player.x+p[0],player.y+p[1]-2,30,'255,186,96',.42*s);rglow(c,player.x+p[0],player.y+p[1]-2,96,'255,160,80',.1*s)}}
  const px=player.x,py=player.y-16,pr=playerLightR();
  for(const q of DOTS){if(calm&&q.z>.7)continue;const x=(q.x+Math.sin(time*.23*q.s+q.p)*26+time*3*q.s)%W,y=(q.y+Math.cos(time*.19*q.s+q.p)*20-time*2.4*q.s%H+H*2)%H,l=clamp(1-Math.hypot(x-px,y-py)/pr,0,1)*(carriesLight()?1:.2);let e=l;for(const L of R.lights())e=Math.max(e,L.a*clamp(1-Math.hypot(x-L.x,y-L.y)/L.r,0,1)*.8);if(e>.06)circ(c,x,y,q.z*.8,'rgba('+m.d+','+e*(.2+.2*Math.sin(time*1.3+q.p))+')')}
  c.globalCompositeOperation='source-over';
  if(m.n&&!calm){const f=FOG();c.save();for(const[sc,sp,k]of[[2.6,7,1],[1.7,-11,.7]]){const pt=c.createPattern(f,'repeat');pt.setTransform(new DOMMatrix().translate(time*sp,Math.sin(time*.11)*14).scale(sc,sc*.6));c.globalAlpha=m.n*k*.5;c.globalCompositeOperation='soft-light';c.fillStyle=pt;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c.globalAlpha=m.n*k*.16;c.fillRect(0,0,W,H)}c.restore()}
}
/* soft occlusion under furniture */
const PAD=()=>tile('pad',()=>{const cv=mkCv(64,64),c=cv.getContext('2d');c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=11;c.shadowOffsetX=200;c.fillStyle='#000';c.fillRect(-186,14,36,36);return cv});
function grounded(o){const p=PAD(),x=o.x-14,y=o.y+o.h*.35-12,w=o.w+28,h=o.h*.65+26;ctx.globalAlpha=.72;ctx.drawImage(p,x,y,w,h);ctx.globalAlpha=1}
const CAM={x:W/2,y:H/2,z:1,t:0};
function camera(dt){ /* a slow lean toward the player, and a settling push on arrival */
  const k=1-Math.exp(-dt*2.4),z=OPT.calm?1:1.018+(CAM.t>0?CAM.t*CAM.t*.05:0);if(CAM.t>0)CAM.t=Math.max(0,CAM.t-dt*1.3);
  CAM.z+=(z-CAM.z)*Math.min(1,dt*8);const m=W/2*(1-1/CAM.z),n=H/2*(1-1/CAM.z);CAM.x+=(W/2+clamp((player.x-W/2)/(W/2),-1,1)*m-CAM.x)*k;CAM.y+=(H/2+clamp((player.y-H/2)/(H/2),-1,1)*n-CAM.y)*k;
  CAM.x=clamp(CAM.x,W/2-m,W/2+m);CAM.y=clamp(CAM.y,H/2-n,H/2+n);
}
function drawRoom(){
  const ps=paintState();if(ps>0){drawPaintedRoom();return}if(!ps){rect(ctx,0,0,W,H,'#020203');return}
  const R=room();flick=lanternNow();GLOW.length=0;
  ctx.drawImage(roomBG(roomId),0,0,W,H);
  const gloss=(MOOD[roomId]||{}).g;
  const items=R.objs.filter(o=>o.draw&&visO(o)).map(o=>({y:o.solid?o.y+o.h:-1,o,f:()=>o.draw(ctx,o)}));
  if(roomId==='m7')items.forEach(i=>{if(i.o.w===28&&i.o.h===44)i.y=i.o.y+i.o.h});
  items.forEach(i=>{if(i.o.solid)grounded(i.o)});
  doorFx();
  if(carriesLight()&&!T.hide&&lightsOut<=0){const d=player.dir;shadows(player.x+(d==='left'?-6:d==='right'?6:3),player.y-10,playerLightR()*1.05);ctx.save();ctx.beginPath();ctx.rect(32,64,576,288);ctx.clip();ctx.imageSmoothingQuality='high';ctx.drawImage(SHAD,0,0,W,H);ctx.restore()}
  if(gloss&&!T.hide){ctx.save();ctx.globalAlpha=gloss;ctx.translate(player.x,player.y);ctx.scale(1,-.62);drawWalker(ctx,0,0,player.dir,player.step,player.moving,'you',0);ctx.restore()}
  if(!T.hide)items.push({y:player.y,f:()=>{if(invuln>0&&!OPT.calm&&Math.sin(time*26)>.55)ctx.globalAlpha=.7;drawPlayer();ctx.globalAlpha=1;if(chapter===3&&T.held!=null)drawHeld()}});
  if(T.dop&&(roomId==='hallR'||roomId==='hallM')){const d=T.h[0];if(d)items.push({y:d[2],f:()=>drawDouble(640-d[1],d[2])})}
  items.sort((a,b)=>a.y-b.y);items.forEach(i=>i.f());
  if(ghost.on&&ghostRoom())drawGhost();
  lightMap(R);ctx.save();ctx.globalCompositeOperation='multiply';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(LMAP,0,0,W,H);ctx.restore();
  for(const q of GLOW)gleamDraw(ctx,...q);
  atmosphere(R);drawMotes();
  if(ghost.on&&ghostRoom()&&ghost.a>.25)drawGhostEyes();
  if(T.fig>0)drawWatcher();
}
/* your copy repeats what you did a second ago, the other way round */
function drawDouble(x,y,c=ctx){
  const d=player.dir==='left'?'right':player.dir==='right'?'left':player.dir;
  castShadow(c,x,y);c.save();for(const k of[-1,1]){c.globalAlpha=.16;drawWalker(c,x+k*(2+Math.sin(time*5)*1.6),y,d,player.step,player.moving,'cold',false,{face:0})}
  c.globalAlpha=.88;drawWalker(c,x,y,d,player.step,player.moving,'cold',false,{face:0});c.restore();
  c.save();c.globalCompositeOperation='lighter';rglow(c,x,y-22,34,'110,220,220',.2);if(d!=='up')for(const s of[-1.7,1.7])circ(c,x+s+(d==='right'?2:d==='left'?-2:0),y-40.5,.75,'rgba(205,255,250,.95)');c.restore();
}
/* the tall figure, for the second or two that it is there */
function drawWatcher(){
  const a=Math.min(.94,T.fig*.6),x=player.x-38,y=player.y+2,c=ctx;c.save();c.globalAlpha=a;c.translate(x,y);
  oval(c,0,0,15,4,'#000');c.fillStyle='#020203';c.beginPath();c.moveTo(-9,0);c.bezierCurveTo(-11,-30,-13,-50,-8,-66);c.bezierCurveTo(-5,-70,-4,-72,-3.4,-75);c.bezierCurveTo(-7,-84,-4,-92,0,-92);c.bezierCurveTo(4,-92,7,-84,3.4,-75);c.bezierCurveTo(4,-72,5,-70,8,-66);c.bezierCurveTo(13,-50,11,-30,9,0);c.fill();
  for(const s of[-1,1]){line(c,[[s*8,-64],[s*14,-42],[s*13,-16]],'#020203',3.4);for(let f=-1;f<2;f++)line(c,[[s*13,-16],[s*13+f*2.4,-6]],'#020203',1)}
  c.globalAlpha=a*.8;for(const s of[-2,2])circ(c,s,-83,.8,'#d8d2c4');c.restore();
}
/* doors swing while you pass through them */
let dfx=null;
function doorFx(){
  if(!dfx||dfx.id!==roomId)return;const p=dfx.t;if(p<=0)return;
  for(const d of DOORS[roomId]||[])if(d.side===dfx.side){const st=Math.ceil(p*8)/8;stamp(ctx,'df'+d.st+d.side+d.pos+st,0,0,W,H,c=>onWall(c,d.side,d.pos,x=>doorElev(x,d.w,d.st,st)),{pad:0,flat:1,tex:null,lit:0})}
}
/* the door you came through closes behind you */
function arrive(){
  const d=(DOORS[roomId]||(roomDoors(roomId),DOORS[roomId])||[]).find(d=>d.o&&rdist(player.x,player.y-6,d.o)<60);
  dfx=d?{id:roomId,side:d.side,t:1}:null;CAM.t=1;CAM.x=W/2;CAM.y=H/2;
}
/* motes: sparks from a pickup, dust from a door, light from a solved lock */
const MOTES=[];
function burst(x,y,n,col,o={}){if(OPT.calm)n=n>>1;for(let i=0;i<n;i++){const a=Math.random()*TAU,v=(o.v||34)*(.3+Math.random());MOTES.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7-(o.up||12),l:1,d:.7+Math.random()*.9,r:(o.r||1.2)*(.5+Math.random()),c:col})}if(MOTES.length>240)MOTES.splice(0,MOTES.length-240)}
function drawMotes(){if(!MOTES.length)return;ctx.save();ctx.globalCompositeOperation='lighter';for(const m of MOTES){ctx.globalAlpha=Math.max(0,m.l);circ(ctx,m.x,m.y,m.r,'rgb('+m.c+')');rglow(ctx,m.x,m.y,m.r*5,m.c,.3)}ctx.restore()}
function stepFx(dt){
  if(dfx){dfx.t-=dt*1.5;if(dfx.t<=0)dfx=null}camera(dt);
  for(let i=MOTES.length-1;i>=0;i--){const m=MOTES[i];m.x+=m.vx*dt;m.y+=m.vy*dt;m.vx*=.97;m.vy=m.vy*.97-6*dt;m.l-=dt/m.d;if(m.l<=0)MOTES.splice(i,1)}
}
{const p=sfx.pick,q=sfx.solve,at=()=>near?[near.x+near.w/2,near.y+near.h/2]:[player.x,player.y-20];
 sfx.pick=()=>{p();burst(...at(),16,'255,226,160',{v:26,up:20})};sfx.solve=()=>{q();burst(...at(),34,'255,206,120',{v:52,up:26,r:1.5})}}
function drawPrompt(){
  const touch=document.body.classList.contains('touching'),t=labelOf(near),kx=16;
  ctx.font='13.5px '+F_TEXT;ctx.textAlign='left';const tw=ctx.measureText(t).width+kx+18,px=clamp(player.x,tw/2+6,W-tw/2-6),py=Math.max(30,player.y-62),L=px-tw/2;
  ctx.save();const g=ctx.createLinearGradient(L,0,L+tw,0);g.addColorStop(0,'rgba(8,5,7,.6)');g.addColorStop(.12,'rgba(8,5,7,.88)');g.addColorStop(.88,'rgba(8,5,7,.88)');g.addColorStop(1,'rgba(8,5,7,.6)');ctx.fillStyle=g;ctx.fillRect(L,py-14,tw,21);rect(ctx,L,py+7,tw,1,'rgba(201,162,74,.65)');
  rr(ctx,L+4,py-11,15,15,2.4,'#cdb98c');rr(ctx,L+5,py-10.6,13,12.4,1.8,'#e9dcb8');ctx.fillStyle='#1d130a';ctx.font='bold 11px '+F_TEXT;ctx.textAlign='center';ctx.fillText(touch?'!':'E',L+11.5,py-.4);
  ctx.font='13.5px '+F_TEXT;ctx.textAlign='left';ctx.fillStyle='#f0e6d0';ctx.fillText(t,L+kx+9,py+1);ctx.restore();
}
function draw(){
  ctx.setTransform(2,0,0,2,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(mode==='end'){drawEnding();finish();return}
  if(mode==='reveal'||modal&&modal.id==='hand'){drawReveal();finish();return}
  if(mode==='title'||mode==='intro'||mode==='fin'){drawTitle();return}
  ctx.save();rect(ctx,0,0,W,H,'#000');
  const sk=shake>0&&!OPT.calm?shake:0;ctx.translate(W/2+Math.sin(time*71)*4*sk,H/2+Math.sin(time*57+1)*4*sk);ctx.scale(CAM.z,CAM.z);ctx.rotate(Math.sin(time*43)*.004*sk);ctx.translate(-CAM.x,-CAM.y);
  drawRoom();
  if(near&&mode==='play')drawPrompt();
  ctx.restore();
  ctx.drawImage(vig,0,0,W,H);
  if(ghost.on&&ghostRoom()){ /* the edges close in before it reaches you */
    const d=Math.hypot(player.x-ghost.x,player.y-14-ghost.y);
    if(d<190){const k=1-d/190,b=OPT.calm?1:.85+.15*Math.sin(time*(5+k*6)),g=ctx.createRadialGradient(W/2,H/2,H*(.46-k*.14),W/2,H/2,H*.92);g.addColorStop(0,'rgba(30,2,4,0)');g.addColorStop(1,'rgba(54,4,8,'+k*.8*b+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  }
  if(hearts===1&&mode==='play'){const g=ctx.createRadialGradient(W/2,H/2,H*.5,W/2,H/2,H);g.addColorStop(0,'rgba(60,8,10,0)');g.addColorStop(1,'rgba(60,8,10,'+(OPT.calm?.3:.26+.1*Math.sin(time*2.6))+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  if(flash>0)rect(ctx,0,0,W,H,'rgba(110,8,10,'+flash*(OPT.calm?.3:.62)+')');
  finish();
  if(roomT>0&&mode==='play'){
    ctx.save();ctx.globalAlpha=clamp(roomT,0,1)*clamp((3-roomT)*2.4,0,1);ctx.font='23px '+F_OLD;ctx.textAlign='center';ctx.fillStyle='#efe4cc';ctx.shadowColor='rgba(0,0,0,.95)';ctx.shadowBlur=12;const ty=HAZ[roomId]?40:H-88;ctx.fillText(room().name,W/2,ty);ctx.shadowBlur=0;
    const w=ctx.measureText(room().name).width/2+10,g=ctx.createLinearGradient(W/2-w,0,W/2+w,0);g.addColorStop(0,'rgba(201,162,74,0)');g.addColorStop(.5,'rgba(201,162,74,.8)');g.addColorStop(1,'rgba(201,162,74,0)');ctx.fillStyle=g;ctx.fillRect(W/2-w,ty+10,w*2,1);ctx.restore();
  }
  if(fade>0)rect(ctx,0,0,W,H,'rgba(2,1,3,'+Math.min(1,fade)+')');
}
/* film grain, one offset tile per frame */
function finish(){if(OPT.calm)return;ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.5;const p=ctx.createPattern(GRAINT(),'repeat'),k=time*24|0;p.setTransform(new DOMMatrix().translate(k*37%128,k*71%128).scale(.5));ctx.fillStyle=p;ctx.fillRect(0,0,W,H);ctx.restore()}
/* ================= SOUNDSCAPE =================
   Every room has its own bed: wind, mains hum, drips, boards settling. All synthesised, no files. */
/* w wind, h hum, d drips, c creaks, r echo, f floor underfoot */
const BED={
  foyer:{w:.5,c:1,r:.3},library:{w:.2,c:1,r:.12,f:'carpet'},dining:{w:.25,c:.8,k:1,r:.2},cellar:{w:.15,d:1,r:.5,f:'stone'},
  corr:{w:.5,c:1.4,r:.4},archive:{w:.25,c:1,r:.25},whisper:{w:.7,c:.6,r:.4},
  lab:{h:.6,d:.25,r:.35,f:'tile'},records:{h:.5,r:.15,f:'tile'},observe:{h:.6,r:.3,f:'tile'},tanks:{h:.8,d:.6,r:.45,f:'metal'},contain:{h:.5,d:.3,r:.4,f:'tile'},
  nursery:{w:.35,c:1,r:.18},attic:{w:1,c:1.4,r:.15},seance:{w:.4,c:.6,r:.35},playroom:{w:.25,c:1,r:.15,f:'carpet'},
  hallR:{w:.3,r:.5,f:'tile'},hallM:{w:.5,r:.8,f:'tile'},study:{w:.3,c:.8,r:.25},
  core:{h:1,r:.6,f:'stone'},machine:{h:1.4,r:.6,f:'metal'},
  foyer2:{w:.4,h:.3,c:.8,r:.5},library2:{w:.3,h:.2,c:1,r:.3,f:'carpet'},dining2:{w:.3,h:.2,k:1,r:.35},ctrl2:{h:1,r:.3,f:'metal'},cells:{h:.4,d:.8,r:.6,f:'stone'},radio:{h:.5,r:.15},thresh:{w:.8,h:.4,r:.8,f:'stone'},heart2:{h:1.4,r:.6,f:'metal'},
  m0:{w:.6,d:.6,r:.6,f:'stone'},m1:{h:.7,r:.4,f:'metal'},m2:{h:.8,d:.2,r:.4,f:'metal'},m3:{w:.5,h:.4,r:.6,f:'stone'},m4:{w:.6,r:.9,f:'stone'},m5:{h:.3,d:.5,r:.2,f:'tile'},m6:{w:.5,d:1,r:.4,f:'stone'},m7:{w:.9,r:.8,f:'stone'},m8:{h:.3,r:.5,f:'metal'},m9:{w:1,r:.9,f:'metal'},m10:{w:.5,c:1.6,r:.7},mstairs:{w:.8,r:.8,f:'stone'},base:{h:1.3,r:.6,f:'metal'}
};
let SND=null,sndT=4;
function buildBeds(){
  if(SND||!AC||!bed)return;
  try{
    const n=AC.sampleRate*4,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);let q=0;
    for(let i=0;i<n;i++){q=q*.985+(Math.random()*2-1)*.1;a[i]=q}
    for(let i=0;i<4000;i++){const k=i/4000;a[i]=a[i]*k+a[n-4000+i]*(1-k)} /* hide the seam of the loop */
    const s=AC.createBufferSource(),f=AC.createBiquadFilter(),w=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();
    s.buffer=b;s.loop=true;s.loopEnd=(n-4000)/AC.sampleRate;f.type='bandpass';f.frequency.value=420;f.Q.value=1.6;l.frequency.value=.11;lg.gain.value=190;w.gain.value=0;
    l.connect(lg);lg.connect(f.frequency);s.connect(f);f.connect(w);w.connect(bed);s.start();l.start();
    const h=AC.createGain(),hf=AC.createBiquadFilter();h.gain.value=0;hf.type='lowpass';hf.frequency.value=330;hf.connect(h);h.connect(bed);
    [[50,'sine',.5],[100,'triangle',.3],[150.3,'sine',.16],[300,'sine',.05]].forEach(([fr,ty,v])=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=fr;g.gain.value=v;o.connect(g);g.connect(hf);o.start()});
    SND={w,h};
  }catch(e){SND=null}
}
function soundscape(dt){
  if(!AC||!bed)return;if(!SND)buildBeds();if(!SND)return;
  const title=mode==='title'||mode==='intro',b=title?{w:.8,r:.2}:BED[roomId]||{},t=AC.currentTime,talk=!!(VA&&!VA.paused&&!VA.ended)||'speechSynthesis' in window&&speechSynthesis.speaking;
  SND.w.gain.setTargetAtTime((b.w||0)*.85,t,1.2);SND.h.gain.setTargetAtTime((b.h||0)*.1,t,.9);
  bed.gain.setTargetAtTime(talk?.3:mode==='modal'?.65:1,t,.35); /* step back while somebody speaks */
  if(wet)wet.gain.setTargetAtTime((b.r||.2)*.5,t,.4);
  if(mode!=='play')return;
  sndT-=dt;if(sndT>0)return;
  const roll=Math.random()*((b.d||0)*2+(b.c||0)+.25);
  if(roll<(b.d||0)*2){const f=900+Math.random()*700;tone(f,.09,'sine',.05,f*.7);setTimeout(()=>tone(f*1.4,.05,'sine',.018,200),70)}
  else if(roll<(b.d||0)*2+(b.c||0)){const f=95+Math.random()*70;tone(f,.5+Math.random()*.5,'sawtooth',.014,f*.35);noise(.3,.02,500)}
  sndT=(b.d?1.4:6)+Math.random()*(b.d?3.5:11);
}
let leftFoot=0;
function footstep(){
  const f=(BED[roomId]||{}).f||'wood',v=.85+Math.random()*.3;leftFoot^=1;
  if(f==='wood'){noise(.07,.11*v,leftFoot?420:360);tone(leftFoot?92:84,.07,'sine',.07*v,-30);if(Math.random()<.06)tone(130+Math.random()*60,.28,'sawtooth',.012,50)}
  else if(f==='carpet')noise(.1,.075*v,230);
  else if(f==='stone'){noise(.05,.1*v,1500);tone(leftFoot?120:108,.05,'sine',.05*v,-40)}
  else if(f==='tile'){noise(.035,.09*v,2600);tone(leftFoot?210:190,.04,'triangle',.028*v,-60)}
  else{noise(.04,.08*v,1900);tone(leftFoot?310:286,.16,'triangle',.02*v,-20);tone(70,.08,'sine',.06*v,-20)}
}
/* ================= INPUT ================= */
function handleKey(code){
  if(code==='KeyM'){toggleMute();return}
  if(mode==='title'){if(code==='Enter'){if($('bContinue').hidden)start();else continueGame()}return}
  if(mode==='reveal'){if(code==='Escape'||code==='Enter'||code==='Space')RV.t=Math.max(RV.t,12.4);return}
  if(mode==='intro'){if(code==='Escape')endIntro();else if(code==='Enter'||code==='Space'||code==='KeyE')nextCard();return}
  if(mode==='over'){if(code==='Enter')restartStage();return}
  if(mode==='win'){if(code==='Enter')start(true);return}
  if(mode==='modal'){if(modal)modal.key(code);return}
  if(mode==='play'){
    if(code==='KeyE')interact();
    else if(code==='KeyH')hint();
    else if(code==='KeyR'&&chapter===3){redMode=!redMode;sfx.light();say(redMode?'Emergency lighting on.':'Normal lighting restored.',2)}
    else if(code==='KeyJ'||code==='Tab')openJournal();
    else if(code==='Escape'||code==='KeyP')openMenu();
  }
}
const GAMEKEYS=['KeyW','KeyA','KeyS','KeyD','KeyE','KeyH','KeyJ','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const f=document.activeElement,typing=!!f&&/^(INPUT|SELECT|SUMMARY)$/.test(f.tagName),press=!!f&&/^(BUTTON|SUMMARY)$/.test(f.tagName)&&(e.code==='Enter'||e.code==='Space');
  /* a focused button or field keeps its own keys; Tab walks through an open screen */
  if(press&&mode!=='play')return;
  if(mode==='modal'&&(typing&&/^(Arrow|Space)/.test(e.code)||e.code==='Tab'&&modal&&modal.id!=='journal')){keys[e.code]=false;return}
  if(GAMEKEYS.includes(e.code)&&mode!=='title')e.preventDefault();
  keys[e.code]=true;
  if(!e.repeat)handleKey(e.code);
});
addEventListener('keyup',e=>{keys[e.code]=false});
/* a mouse click should not leave a button holding the keyboard */
addEventListener('pointerup',e=>{const b=e.target.closest&&e.target.closest('button');if(b)setTimeout(()=>b.blur(),0)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});

$('bStart').onclick=()=>start();$('bAgain').onclick=()=>start(true);
$('bHint').onclick=e=>{e.currentTarget.blur();if(mode==='play')hint()};
$('bJournal').onclick=e=>{e.currentTarget.blur();if(mode==='play')openJournal();else if(modal&&modal.id==='journal')closeModal()};
$('bSound').onclick=e=>{e.currentTarget.blur();initAudio();toggleMute()};
$('noteX').onclick=closeModal;$('jX').onclick=closeModal;$('safeX').onclick=closeModal;
$('clkM').onclick=()=>clkTurn(-1);$('clkP').onclick=()=>clkTurn(1);$('clkSet').onclick=setClock;
$('safeTry').onclick=trySafe;
/* the pad follows the thumb: slide between arrows, or rest on a corner to walk diagonally */
{const pad=document.querySelector('.dpad'),hs=[...document.querySelectorAll('[data-hold]')];let id=null;
 const set=(x,y)=>{const m={KeyW:y<-.38,KeyS:y>.38,KeyA:x<-.38,KeyD:x>.38};hs.forEach(b=>{const k=b.dataset.hold,v=!!m[k];keys[k]=v;b.classList.toggle('down',v)})};
 const move=e=>{const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.hypot(x,y);if(d<12)set(0,0);else set(x/d,y/d)};
 pad.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{pad.setPointerCapture(id)}catch(x){}move(e)});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(v=>pad.addEventListener(v,e=>{if(e.pointerId===id){id=null;set(0,0)}}));}
document.querySelectorAll('[data-tap]').forEach(b=>{
  b.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();handleKey(b.dataset.tap)});
});

/* ================= INTRO ================= */
const V=(file,rate,pitch,shake,gap,say)=>({file,rate,pitch,shake,gap,say});
const CARDS=[
  ['VOICEMAIL // 3 DAYS AGO','"Hey, it\u2019s Mara. I\u2019m at the old Vane estate. The research I told you about... it\u2019s bigger than I thought. Come if you can. Bring a lantern, the power out here is..."\n\n[message ends]',
    V('audio/mara1.mp3',.95,1.05,0,320,[["Hey, it's Mara.",1],["I'm at the old Vane estate.",1],["The research I told you about... it's bigger than I thought.",1],["Come if you can. Bring a lantern. The power out here is...",.92]]),55],
  ['VOICEMAIL // YESTERDAY','"Don\u2019t trust the lock. Whatever you do, don\u2019t trust the lock. I keep seeing you at the gate. That can\u2019t be right. Can it?"\n\n[message ends]',
    V('audio/mara2.mp3',1.12,1.25,.03,150,[["Don't trust the lock.",1],["Whatever you do, don't trust the lock.",1.1],["I keep seeing you at the gate.",1],["That can't be right.",1.1],["Can it?",.85]]),48],
  ['VOICEMAIL // 20 MINUTES AGO','"Please don\u2019t come in. Please. I can hear you in the hall. That\u2019s not possible. You\u2019re not here yet. You\u2019re not here yet!"\n\n[message ends]',
    V('audio/mara3.mp3',1.3,1.5,.05,70,[["Please don't come in.",1.1],["Please.",.85],["I can hear you in the hall.",1.2],["That's not possible.",1.3],["You're not here yet.",1.2],["You're not here yet!",1.45]]),40],
  ['GATE CAMERA // 19:42','Dusk. The Vane estate waits at the end of a drive you feel you have walked before. The iron gate is already open.'],
  ['GATE CAMERA // 19:58 // CYCLE 04','The front door closes behind you. The bolt slides home on its own.'],
  ['RECORDING CONTINUES','\u00a0']
];
/* voice-over: recorded files if present, otherwise the browser voice, more frightened each message */
let voiceOn=OPT.voice,VA=null,vq=0;
function stopVoice(){vq++;try{speechSynthesis.cancel()}catch(e){}if(VA){VA.pause();VA=null}}
function pickVoice(){
  let v=[];try{v=speechSynthesis.getVoices()}catch(e){}
  return v.find(x=>/^en/i.test(x.lang)&&/(female|zira|samantha|susan|hazel|aria|jenny|karen|moira|victoria|google uk english female)/i.test(x.name))||v.find(x=>/^en/i.test(x.lang))||null;
}
function speak(cfg){
  stopVoice();const id=vq;
  if(muted||!voiceOn||!cfg)return;
  noise(.35,.12,2500);
  let used=false;
  const tts=()=>{
    if(id!==vq||used||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;used=true;
    let i=0;
    const next=()=>{
      if(id!==vq||i>=cfg.say.length)return;
      const u=new SpeechSynthesisUtterance(cfg.say[i][0]),vo=pickVoice();
      if(vo)u.voice=vo;u.lang='en-US';u.rate=cfg.rate*cfg.say[i][1];u.pitch=Math.min(2,cfg.pitch+i*cfg.shake);u.volume=Math.min(1,vol*1.1);
      u.onend=()=>{i++;setTimeout(next,cfg.gap)};speechSynthesis.speak(u);
    };
    next();
  };
  if(!cfg.file){tts();return}
  try{const a=new Audio(cfg.file);a.volume=vol;VA=a;a.onerror=tts;a.play().catch(tts)}catch(e){tts()}
}
let I={i:-1,t:null,full:'',pos:0};
let DECK=null,DONE=null;
function runIntro(deck,done){DECK=deck||CARDS;DONE=done||null;
  mode='intro';I={i:-1,t:null,full:'',pos:0};
  let el=$('intro');
  if(!el){
    el=document.createElement('div');el.id='intro';
    el.innerHTML='<div id="iHead"></div><canvas id="iWave" width="840" height="92" aria-hidden="true"></canvas><div id="iBody"></div><div id="iFoot">Click or press Enter to continue. Esc to skip.</div>';
    $('view').appendChild(el);el.onclick=nextCard;
  }
  el.classList.toggle('black',DECK!==CARDS);el.style.display='flex';nextCard();requestAnimationFrame(waveLoop);
}
/* the voicemail trace: swells while the message is still being spoken */
let wvA=0;
function waveLoop(t){
  const cv=$('iWave');if(mode!=='intro'||!cv)return;
  const card=DECK[I.i],on=!!(card&&card[2]),c=cv.getContext('2d'),live=on&&(I.t||VA&&!VA.paused&&!VA.ended);
  cv.style.visibility=on?'visible':'hidden';wvA+=((live?1:.04)-wvA)*.07;c.clearRect(0,0,840,92);
  if(on)for(let i=0;i<120;i++){const f=OPT.calm?i*.7:t*.004+i*.7,e=Math.sin(i/120*Math.PI),h=2+e*wvA*40*Math.abs(Math.sin(f)*Math.sin(f*.37+i)*Math.sin(t*.0021+i*.09));c.fillStyle=i%9?'rgba(216,171,98,.75)':'rgba(196,57,31,.9)';c.fillRect(i*7,46-h,3,h*2)}
  requestAnimationFrame(waveLoop);
}
function nextCard(){
  if(I.t){clearInterval(I.t);I.t=null;$('iBody').textContent=I.full;return}
  I.i++;
  if(I.i>=DECK.length){endIntro();return}
  I.full=DECK[I.i][1];I.pos=0;$('iHead').textContent=DECK[I.i][0];$('iBody').textContent='';
  I.t=setInterval(()=>{I.pos++;$('iBody').textContent=I.full.slice(0,I.pos);if(I.pos>=I.full.length){clearInterval(I.t);I.t=null}},DECK[I.i][3]||30);
  speak(DECK[I.i][2]);
}
function endIntro(){stopVoice();
  if(I.t){clearInterval(I.t);I.t=null}
  const el=$('intro');if(el)el.style.display='none';
  if(DONE){const f=DONE;DONE=null;f()}else beginPlay();
}

/* ================= MENU, SAVE, OPTIONS ================= */
function toast(t){
  let el=$('toast');
  if(!el){el=document.createElement('div');el.id='toast';$('view').appendChild(el)}
  el.textContent=t;el.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>{el.style.opacity=0},2600);
}
/* a black plate with the chapter's name while the next part of the house is found */
function chapterPlate(){
  let p=$('plate');if(!p){p=document.createElement('div');p.id='plate';p.innerHTML='<div><span></span><b></b></div>';document.body.appendChild(p)}
  p.querySelector('span').textContent=chapter<7?'Stage '+chapter+' of 6':chapter===7?'Cycle 02':'Below the house';
  p.querySelector('b').textContent=chapter<7?STN[chapter-1]:chapter===7?'The Changed Hall':'The Maze Beneath';
  p.classList.remove('on');void p.offsetWidth;p.classList.add('on');clearTimeout(chapterPlate.t);chapterPlate.t=setTimeout(()=>p.classList.remove('on'),3700);
}
/* ===== AUTOSAVE V2: persist room, items and puzzle progress ===== */
const SAVE_KEY='hm',SAVE_VERSION=2;
let lastSaveJson='',autosaveClock=0;
/* Delayed room events belong to the stage that scheduled them. A note or
   menu can pause delivery, but quitting or restarting cancels it. */
function afterPlay(fn,ms){
  const stage=T;
  function run(){
    if(T!==stage)return;
    if(mode==='play')fn();
    else if(mode==='modal')setTimeout(run,150);
  }
  setTimeout(run,ms);
}
function snapshotGame(){
  if(!ROOMS[roomId])return null;
  return {
    v:SAVE_VERSION,c:chapter,n:notes,room:roomId,
    player:{x:player.x,y:player.y,dir:player.dir},
    state:S,stage:T,hp:hearts,lit,seq,red:redMode,
    elapsed:time,played:playTime,event:eventT,beat:beatT,
    corridor:{xs:corr.xs,good:corr.good},dolls:dollSlots,
    clock:clkH,clock2:{hour:C2CK.hour,minute:C2CK.minute},
    jb:JB||[],w:!!T.wiped
  };
}
function saveGame(){
  if(mode!=='play'&&mode!=='modal')return false;
  const data=snapshotGame();if(!data)return false;
  try{
    const json=JSON.stringify(data);
    if(json!==lastSaveJson){localStorage.setItem(SAVE_KEY,json);lastSaveJson=json}
    return true;
  }catch(e){return false}
}
/* a reload can land between a solved puzzle and the timer or note that was about to pay it off: finish the job */
function repairProgress(){
  const later=afterPlay;
  if(chapter>=7)scrubC2Notes();
  if(chapter===2&&T.door||chapter===3&&T.tape||chapter===4&&T.done||chapter===5&&T.truth){later(stageEnd,2200);return}
  if(chapter===3&&T.saw&&!T.flick)T.saw=false; // interrupted observation scene can be triggered again
  if(chapter===4){
    if(T.doorShut){T.doorShut=false;addNote('Round 6',ROUND6)}
    /* the seance used to switch this on too, which closed the sixth hiding place for good */
    if(T.sixth&&!notes.some(n=>n.title==='Round 6'))T.sixth=false;
    if(T.dollsDone&&!T.thud)later(afterFifth,1200);
    if(T.sqp===1)sqStartDemo(1800);
    if(T.sqp===3&&!notes.some(n=>n.title==='Seance symbol'))addNote('Seance symbol',SQ_TEXT);
  }
  if(chapter===8){
    /* Older saves could land between the last input and its reward animation. */
    if(Array.isArray(T.ss)&&T.ss.length===4){
      if(!Array.isArray(T.mc))T.mc=[0,0,0,0];
      T.ss.forEach((on,k)=>{if(on)T.mc[k]=1});
    }
    if(!T.asm&&Array.isArray(T.asmP)&&T.asmP.length===4&&T.asmP.every(Boolean)&&
      Array.isArray(T.asmN)&&T.asmN.length===6&&T.asmN.every(Boolean)){
      T.asm=true;addNote('The Unwinder',UW2);
    }
    const won=[T.p1,T.p2,T.p3,T.p4,T.p5,T.p6,T.cranked,T.p8,T.p9,T.p10];
    const pay=()=>{const i=won.findIndex((v,k)=>v&&!(T.parts||[])[k]);if(i<0)return;if(mode==='play')givePart(i);later(pay,900)};
    later(pay,1200);
  }
}
const validNote=n=>n&&typeof n.title==='string'&&typeof n.text==='string';
function validSnapshot(d){
  return !!(d&&d.v===SAVE_VERSION&&Number.isInteger(d.c)&&d.c>=1&&d.c<=8&&
    typeof d.room==='string'&&Object.prototype.hasOwnProperty.call(ROOMS,d.room)&&
    d.player&&Number.isFinite(d.player.x)&&Number.isFinite(d.player.y)&&
    d.player.x>=32&&d.player.x<=608&&d.player.y>=64&&d.player.y<=352&&
    d.state&&typeof d.state==='object'&&!Array.isArray(d.state)&&
    d.stage&&typeof d.stage==='object'&&!Array.isArray(d.stage)&&
    Array.isArray(d.n)&&d.n.every(validNote)&&Array.isArray(d.lit)&&Array.isArray(d.seq));
}
function restoreSnapshot(d){
  if(!validSnapshot(d))return false;
  reset();
  chapter=d.c;roomId=d.room;S=d.state;T=d.stage;notes=d.n;
  hearts=Number.isInteger(d.hp)?Math.max(1,Math.min(3,d.hp)):3;
  lit=d.lit;seq=d.seq;redMode=!!d.red;
  player.x=d.player.x;player.y=d.player.y;
  player.dir=['up','down','left','right'].includes(d.player.dir)?d.player.dir:'down';
  player.step=0;player.moving=false;
  time=Number.isFinite(d.elapsed)?Math.max(0,d.elapsed):0;
  playTime=Number.isFinite(d.played)?Math.max(0,d.played):0;
  eventT=Number.isFinite(d.event)?d.event:30;
  beatT=Number.isFinite(d.beat)?d.beat:0;
  if(d.corridor&&Array.isArray(d.corridor.xs)&&d.corridor.xs.length===3&&
    d.corridor.xs.every(Number.isFinite)&&Number.isInteger(d.corridor.good)){
    corr={xs:d.corridor.xs.slice(),good:d.corridor.good};
  }
  dollSlots=Array.isArray(d.dolls)&&d.dolls.length===3?d.dolls.slice():[null,null,null];
  if(Number.isFinite(d.clock))clkH=d.clock;
  if(d.clock2){
    if(Number.isFinite(d.clock2.hour))C2CK.hour=d.clock2.hour;
    if(Number.isFinite(d.clock2.minute))C2CK.minute=d.clock2.minute;
  }
  JB=Array.isArray(d.jb)?d.jb.filter(validNote):null;
  if(chapter===5){if(!Array.isArray(T.h))T.h=[];T.h.push([time,player.x,player.y])}
  if(chapter>=6)T.hide=0;
  ghost.on=false;ghost.timer=GH.includes(roomId)?6:Infinity;
  invuln=2;fade=1;roomT=2.5;doorCool=.8;near=null;
  mode='play';initAudio();unstick();updateHUD();
  lastSaveJson='';autosaveClock=0;saveGame();
  say('Progress restored. You are back where you left off.',4);
  repairProgress();
  return true;
}
function cpLabel(c){return c===8?'The Maze':c===7?'Cycle 02':'Stage '+c+': '+STN[c-1]}
function readSave(){
  const d=JSON.parse(localStorage.getItem(SAVE_KEY));
  if(Array.isArray(d?.n))d.n=d.n.filter(validNote);
  if(Array.isArray(d?.jb))d.jb=d.jb.filter(validNote);
  return d;
}
function refreshContinue(){
  let label='';
  try{
    const d=readSave();
    if(validSnapshot(d))label=cpLabel(d.c)+(ROOMS[d.room].name?' — '+ROOMS[d.room].name:'');
    else if(d&&Number.isInteger(d.c)&&d.c>=2&&d.c<=8)label=cpLabel(d.c);
  }catch(e){}
  $('bContinue').hidden=!label;
  if(label)$('bContinue').textContent='Continue: '+label;
  refreshTitleExtras();
}
function continueGame(){
  let d=null;try{d=readSave()}catch(e){}
  if(validSnapshot(d)){
    ['title','over','win'].forEach(i=>$(i).classList.remove('on'));
    restoreSnapshot(d);return;
  }
  // Legacy checkpoints have only the stage number and journal.
  if(!d||!Number.isInteger(d.c)||d.c<2||d.c>8){start();return}
  ['title','over','win'].forEach(i=>$(i).classList.remove('on'));
  reset();notes=Array.isArray(d.n)?d.n:[];mode='play';initAudio();
  if(d.c===7){if(d.w){notes=Array.isArray(d.jb)?d.jb.slice():[];startCycle2(true)}else startCycle2();return}
  if(d.c===8){startMaze();return}
  beginStage(d.c);updateHUD();
}
function openMenu(){
  if(mode!=='play')return;
  $('vol').value=Math.round(vol*100);$('bSound').textContent='Sound: '+(muted?'off':'on');$('bVoice').textContent='Voice-over: '+(voiceOn?'on':'off');
  $('oBright').value=Math.round(OPT.bright*100);$('bCalm').textContent='Reduced effects: '+(OPT.calm?'on':'off');
  openModal('menu',c=>{if(c==='Escape'||c==='KeyP')closeModal()});
}
function restartStage(){
  closeModal();$('over').classList.remove('on');
  if(chapter===1)start(true);else if(chapter===7)startCycle2(!!T.wiped&&!T.jok,true);else if(chapter===8)startMaze(true);else{mode='play';beginStage(chapter)}
}
function quitToTitle(){
  saveGame();closeModal();['over','win'].forEach(i=>$(i).classList.remove('on'));$('msg').classList.remove('show');
  reset();mode='title';$('title').classList.add('on');
}
$('bMenu').onclick=e=>{e.currentTarget.blur();if(mode==='play')openMenu();else if(modal&&modal.id==='menu')closeModal()};
$('mResume').onclick=closeModal;$('mStage').onclick=restartStage;$('mQuit').onclick=quitToTitle;$('bQuit2').onclick=quitToTitle;
$('bVoice').onclick=e=>{e.currentTarget.blur();voiceOn=OPT.voice=!voiceOn;saveOpts();e.currentTarget.textContent='Voice-over: '+(voiceOn?'on':'off');if(!voiceOn)stopVoice()};
$('oBright').oninput=e=>{OPT.bright=e.target.value/100;saveOpts()};
$('bCalm').onclick=e=>{OPT.calm=!OPT.calm;e.currentTarget.textContent='Reduced effects: '+(OPT.calm?'on':'off');document.body.classList.toggle('calm',OPT.calm);saveOpts()};
document.body.classList.toggle('calm',OPT.calm);
$('bRetry').onclick=restartStage;$('bContinue').onclick=continueGame;
$('vol').oninput=e=>{vol=OPT.vol=e.target.value/100;saveOpts();if(master&&!muted)master.gain.value=vol};

/* ================= LOOP ================= */
reset();
let last=performance.now(),STILL='';
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;
  const view=modal&&modal.id==='hand'?'reveal':mode;if(document.body.dataset.mode!==view)document.body.dataset.mode=view;
  update(dt);stepFx(dt);soundscape(dt);
  /* a close-up that fills the screen is drawn by its own loop: the room behind it is drawn once, then left still */
  const cover=mode==='modal'&&modal&&modal.id&&(()=>{const e=document.getElementById(modal.id);return e&&e.querySelector('canvas.bench')?modal.id:''})();
  if(!cover||cover!==STILL)draw();STILL=cover||'';
  if(mode==='play'||mode==='modal'){
    autosaveClock+=dt;
    if(autosaveClock>=4){autosaveClock=0;saveGame()}
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
addEventListener('pagehide',saveGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame()});
})();
