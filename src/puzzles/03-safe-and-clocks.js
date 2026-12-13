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
  if(RD.step>=3){rdStatus('Click. The handle turns.');sfx.solve();setTimeout(()=>{if(modal&&modal.id==='rotary'){closeModal();RD.ok()}},700)}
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
