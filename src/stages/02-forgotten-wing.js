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

