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
    el.innerHTML='<div class="card"><h2></h2><p class="small" style="text-align:center;color:var(--muted)"></p><div class="seals" id="sealRow"></div><div id="sealMsg" role="status" aria-live="polite" style="min-height:1.6em;text-align:center;color:var(--muted);font-family:var(--ui);font-size:14px"></div><div class="row"><button class="btn primary" id="sealTry" type="button">Try the code</button><button class="btn" id="sealX" type="button">Step back</button></div><p class="small" style="text-align:center">Type a number under each seal. Backspace goes back. Enter tries. Esc closes.</p></div>';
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
  setTimeout(()=>{const f=row.querySelector('input');if(f)f.focus()},50);
}
function trySealCode(){
  if(!sealCfg||sealCfg.busy)return;
  const row=$('sealRow'),ins=[...row.querySelectorAll('input')],seals=[...row.querySelectorAll('.seal')],code=ins.map(x=>x.value).join('');
  if(code.length<ins.length){sfx.bad();$('sealMsg').textContent='Every seal needs a number.';const e=ins.find(x=>!x.value);if(e)e.focus();return}
  if(code===sealCfg.target){
    sealCfg.busy=true;ins.forEach(x=>x.disabled=true);$('sealMsg').textContent='The seals drink the numbers in.';
    seals.forEach((s,i)=>setTimeout(()=>{s.classList.add('lit');sfx.light()},i*260));
    setTimeout(()=>{const f=sealCfg.ok;closeSeal();f()},seals.length*260+700);return}
  sfx.bad();row.classList.remove('shake');void row.offsetWidth;row.classList.add('shake');
  seals.forEach(s=>s.classList.add('bad'));setTimeout(()=>seals.forEach(s=>s.classList.remove('bad')),700);
  $('sealMsg').textContent='The symbols flare red, then go dark. Nothing moves.';setTimeout(()=>{ins.forEach(x=>x.value='');ins[0].focus()},450);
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
    ch.innerHTML='<div class="card" style="text-align:center"><h2>The Final Choice</h2><p style="color:var(--muted)">The machine hums. From a glass cylinder, your friend\u2019s voice: "Please. Choose."</p><div class="row" style="flex-direction:column;align-items:stretch"></div></div>';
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
  if(!f){f=document.createElement('div');f.id='fin';f.style.cssText='position:absolute;inset:0;background:#000;color:#4cff7a;font:700 clamp(12px,2.6vw,20px)/1.9 "Courier New",monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;z-index:9;letter-spacing:.08em';$('view').appendChild(f)}
  f.innerHTML='';f.style.display='flex';f.style.background='#fff';setTimeout(()=>{f.style.background='#000'},90);
  const L=kind==='together'?['SUBJECT 07','SUBJECTS 07-A TO 07-D: REINTEGRATED','CHOICE ORIGIN: SUBJECT','OBSERVATION CYCLE: TERMINATED','Nobody is watching.']:kind==='remember'?['SUBJECT 07','MEMORY RESTORATION: INCOMPLETE','Physical escape: SUCCESSFUL','Simulated escape: NOT REQUIRED','Observation cycle terminated.','\u00a0','Subject 08 has woken up.']:kind==='destroy'?['SUBJECT 07','MEMORY WIPES: TERMINATED','CONTAINMENT: FAILED','The thing the machine was holding is awake.']:['SUBJECT 07','MEMORY RESTORATION COMPLETE','Simulated escape: SUCCESSFUL','Physical escape: FAILED','Beginning next observation cycle...'];
  L.forEach((t,i)=>setTimeout(()=>{const d=document.createElement('div');d.textContent=t;f.appendChild(d);if(i===0)sfx.scare()},500+i*650));
  setTimeout(()=>{f.style.display='none';f.innerHTML='';reset();mode='title';$('title').classList.add('on')},500+L.length*650+2400);
}
Object.assign(ROOMS,STAGE2,STAGE3,STAGE4,STAGE5,STAGE6);
