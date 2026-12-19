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

