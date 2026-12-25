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

