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
