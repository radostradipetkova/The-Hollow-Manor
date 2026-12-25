// Regression tests for room autosaves and legacy checkpoint compatibility.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/core/06-intro-and-menu.js', import.meta.url), 'utf8');
const begin = source.indexOf('/* ===== AUTOSAVE V2:');
const end = source.indexOf('function openMenu(', begin);
assert.ok(begin !== -1 && end > begin, 'Autosave implementation could not be found');
const implementation = source.slice(begin, end);

function harness() {
  const storage = new Map();
  let writes = 0;
  const controls = new Map();
  const state = {
    chapter:3,roomId:'lab',player:{x:340,y:220,dir:'left'},mode:'play',
    S:{brass:true,clock:true},T:{pk:[1,1,1],ink:true,mix:[0,2]},
    notes:[{title:'Experiment log',text:'A + C'}],hearts:2,
    lit:[true,false,false,false],seq:['red','blue'],redMode:true,
    time:123,playTime:42,eventT:12,beatT:3,
    corr:{xs:[90,310,530],good:1},dollSlots:['wardrobe',null,null],
    clkH:7,C2CK:{hour:40,minute:120},JB:[{title:'Old Journal',text:'Memory'}],
    ghost:{on:true,timer:1},GH:['lab'],invuln:0,fade:0,roomT:0,doorCool:0,near:{label:'Object'},
    ROOMS:{
      foyer:{name:'Entrance Hall'},lab:{name:'The Laboratory'},
      corr:{name:'Corridor'},hallM:{name:'The Mirror Hall'},
      foyer2:{name:'Changed Entrance Hall'},m4:{name:'Maze Room'}
    },
    STN:['The Hollow Manor','Forgotten Wing','Underground Laboratory','Nursery','Mirror Realm','Heart'],
    localStorage:{
      getItem(key){return storage.get(key)??null},
      setItem(key,value){writes++;storage.set(key,value)},
      removeItem(key){storage.delete(key)}
    },
    $(id){
      if(!controls.has(id))controls.set(id,{hidden:false,textContent:'',classList:{remove(){}}});
      return controls.get(id);
    },
    refreshTitleExtras(){},updateHUD(){},scrubC2Notes(){state.scrubs=(state.scrubs||0)+1},initAudio(){},unstick(){},say(){},
    calls:[],ROUND6:'six',SQ_TEXT:'symbol',UW2:'instructions',setTimeout(f){state.timers.push(f)},timers:[],
    addNote(title,text){state.notes.push({title,text})},
    stageEnd(){state.calls.push('stageEnd')},afterFifth(){state.calls.push('afterFifth')},
    sqStartDemo(){state.calls.push('seance')},givePart(i){state.calls.push('part'+i);(state.T.parts||=[])[i]=1},
    reset(){
      state.chapter=1;state.roomId='foyer';state.player={x:320,y:250,dir:'up'};
      state.S={};state.T={};state.notes=[];state.hearts=3;
      state.lit=[];state.seq=[];state.redMode=false;state.mode='title';
    },
    start(){state.started=true},startCycle2(){state.legacyCycle=true},
    startMaze(){state.legacyMaze=true},beginStage(n){state.legacyStage=n}
  };
  const api = new Function('state','with(state){'+implementation+
    '\nreturn {saveGame,validSnapshot,restoreSnapshot,continueGame,refreshContinue}}')(state);
  return {state,storage,controls,api,writes:()=>writes};
}

test('autosave persists room, position, inventory, lighting and puzzle progress',()=>{
  const h=harness();
  assert.equal(h.api.saveGame(),true);
  const data=JSON.parse(h.storage.get('hm'));
  assert.equal(data.v,2);
  assert.equal(data.room,'lab');
  assert.equal(data.player.x,340);
  assert.equal(data.stage.ink,true);
  assert.deepEqual(data.stage.pk,[1,1,1]);
  assert.equal(data.state.brass,true);
  assert.equal(data.red,true);
  assert.equal(data.hp,2);
  assert.equal(data.elapsed,123);
  assert.deepEqual(data.corridor.xs,[90,310,530]);
});

test('Continue restores the same puzzle and location after a reset',()=>{
  const h=harness();
  h.api.saveGame();
  h.state.T={ink:false};h.state.roomId='foyer';h.state.S={};
  h.state.player={x:80,y:90,dir:'up'};
  h.api.continueGame();
  assert.equal(h.state.chapter,3);
  assert.equal(h.state.roomId,'lab');
  assert.equal(h.state.player.x,340);
  assert.equal(h.state.player.y,220);
  assert.equal(h.state.T.ink,true);
  assert.equal(h.state.S.brass,true);
  assert.equal(h.state.redMode,true);
  assert.equal(h.state.ghost.on,false);
  assert.equal(h.state.mode,'play');
});

test('Stage 1 snapshots make Continue available',()=>{
  const h=harness();h.state.chapter=1;h.state.roomId='foyer';
  h.api.saveGame();h.api.refreshContinue();
  const b=h.controls.get('bContinue');
  assert.equal(b.hidden,false);
  assert.match(b.textContent,/Stage 1/);
});

test('unchanged snapshots are not written twice',()=>{
  const h=harness();h.api.saveGame();h.api.saveGame();
  assert.equal(h.writes(),1);
  h.state.T.ink=false;h.api.saveGame();
  assert.equal(h.writes(),2);
});

test('legacy checkpoints still load through their stage path',()=>{
  const h=harness();h.storage.set('hm',JSON.stringify({c:2,n:[{title:'Legacy',text:'Note'}]}));
  h.api.continueGame();
  assert.equal(h.state.legacyStage,2);
  assert.equal(h.state.notes[0].title,'Legacy');
});

/* reload the given stage progress and run whatever the game scheduled */
function reloadWith(chapter,stage){
  const h=harness();h.state.chapter=chapter;h.state.T=stage;
  h.api.saveGame();h.api.continueGame();
  for(let i=0;i<20&&h.state.timers.length;i++)h.state.timers.shift()();
  return h.state;
}

test('a reload while a stage is ending still reaches the next stage',()=>{
  for(const [chapter,stage] of [[2,{door:true}],[3,{tape:true}],[4,{done:true}],[5,{truth:true}]])
    assert.deepEqual(reloadWith(chapter,stage).calls,['stageEnd'],'stage '+chapter);
  assert.deepEqual(reloadWith(3,{ink:true}).calls,[]);
});

test('a reload in the middle of a scripted scene does not trap the player',()=>{
  const shut=reloadWith(4,{dollsDone:true,thud:true,doorShut:true});
  assert.equal(shut.T.doorShut,false);
  assert.ok(shut.notes.some(n=>n.title==='Round 6'));
  assert.deepEqual(reloadWith(4,{dollsDone:true}).calls,['afterFifth']);
  assert.deepEqual(reloadWith(4,{sqp:1}).calls,['seance']);
});

test('finishing the seance first no longer closes the sixth hiding place',()=>{
  assert.equal(reloadWith(4,{sixth:true,sqp:3,doorShut:false}).T.sixth,false);
  assert.equal(reloadWith(4,{sixth:true,doorShut:true}).T.sixth,true);
});

test('maze parts that were earned but never handed over are granted once',()=>{
  assert.deepEqual(reloadWith(8,{parts:[1],p1:1,p3:1,cranked:1}).calls,['part2','part6']);
});

test('invalid or stale snapshots cannot restore arbitrary rooms',()=>{
  const h=harness();h.api.saveGame();
  const bad=JSON.parse(h.storage.get('hm'));bad.room='no-such-room';
  assert.equal(h.api.validSnapshot(bad),false);
  bad.room='lab';bad.player={x:Infinity,y:100};
  assert.equal(h.api.validSnapshot(bad),false);
});

test('autosave never overwrites the game from the title or ending',()=>{
  const h=harness();h.api.saveGame();const first=h.storage.get('hm');
  h.state.mode='title';h.state.T.ink=false;
  assert.equal(h.api.saveGame(),false);
  assert.equal(h.storage.get('hm'),first);
});

test('a Cycle 02 or maze reload cleans old answers out of the journal',()=>{
  assert.equal(reloadWith(7,{}).scrubs,1);
  assert.equal(reloadWith(8,{}).scrubs,1);
  assert.equal(reloadWith(4,{}).scrubs,undefined);
});

test('Continue restores rewards saved between the final input and its animation',()=>{
  const seance=reloadWith(4,{sqp:3});
  assert.ok(seance.notes.some(n=>n.title==='Seance symbol'));
  const relay=reloadWith(8,{ss:[1,0,1,1],mc:[1,0,1,0]});
  assert.deepEqual(relay.T.mc,[1,0,1,1]);
  const parts={asmP:[1,1,1,1],asmN:[1,1,1,1,1,1]};
  const complete=reloadWith(8,parts);
  assert.equal(complete.T.asm,true);
  assert.ok(complete.notes.some(n=>n.title==='The Unwinder'));
  assert.ok(!reloadWith(8,{...parts,asmN:[1,1,1,0,1,1]}).T.asm);
});

test('a malformed journal entry does not discard the room or other notes',()=>{
  const h=harness();
  h.state.notes.push(null,{title:42},{text:'no title'});
  h.api.saveGame();h.api.continueGame();
  assert.equal(h.state.roomId,'lab');
  assert.equal(h.state.T.ink,true);
  assert.deepEqual(h.state.notes,[{title:'Experiment log',text:'A + C'}]);
});

test('a delayed advance waits for Resume and is discarded if the stage was restarted',()=>{
  for(const restart of [true,false]){
    const h=harness();
    h.state.T.tape=true;
    h.api.saveGame();h.api.continueGame();
    h.state.mode='modal';
    h.state.timers.shift()();
    assert.deepEqual(h.state.calls,[]);
    if(restart)h.state.T={};
    h.state.mode='play';h.state.timers.shift()();
    assert.deepEqual(h.state.calls,restart?[]:['stageEnd']);
  }
});

test('Continue releases a hidden player and lets an interrupted lab scene play again',()=>{
  assert.equal(reloadWith(8,{hide:1,parts:[]}).T.hide,0);
  assert.equal(reloadWith(3,{saw:true}).T.saw,false);
  assert.equal(reloadWith(3,{saw:true,flick:true}).T.saw,true);
});
