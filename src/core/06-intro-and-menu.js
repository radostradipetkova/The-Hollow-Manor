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

