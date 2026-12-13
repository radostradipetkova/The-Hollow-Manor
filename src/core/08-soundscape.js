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
