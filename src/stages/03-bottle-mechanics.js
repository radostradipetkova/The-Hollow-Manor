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
