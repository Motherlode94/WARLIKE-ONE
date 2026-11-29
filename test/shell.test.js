import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {playerUrl,isLive,isEngineOrigin,validGame,relayEditorGame,ENGINE,keepPlayerSaves,readPlayerSaves,applyPlayerSave,savedKey,SAVE_STORE,SAVE_MAX_VALUE,SAVE_MAX_ENTRIES} from '../src/shell.js';

const game={format:'warlike.game.v1',mode:'3d',project:{scenes:[{id:'main',entities:[]}]}};
const origin=new URL(ENGINE).origin;
function setup({search='?engine=live',opener=true}={}){
  const listeners=new Set(),posted={opener:[],frame:[]};
  const openerWin=opener?{postMessage:m=>posted.opener.push(m)}:null,frameWin={postMessage:(m,o)=>posted.frame.push([m,o])};
  const win={opener:openerWin,location:{search},addEventListener:(t,f)=>listeners.add(f),removeEventListener:(t,f)=>listeners.delete(f)};
  return {win,frame:{contentWindow:frameWin},openerWin,frameWin,posted,emit:e=>{for(const f of [...listeners])f(e)}};
}

test('the game page embeds the Engine player, live only when asked',()=>{
  assert.equal(playerUrl(),'https://warlike-engine.pages.dev/play.html?game=warlike-one');
  assert.equal(playerUrl({search:'?engine=live'}),'https://warlike-engine.pages.dev/play.html?game=warlike-one&live=1');
  assert.equal(isLive('?x=1&engine=live'),true);assert.equal(isLive('?engine=lively'),false);assert.equal(isLive(''),false);
  assert.equal(isEngineOrigin('https://warlike-engine.pages.dev'),true);assert.equal(isEngineOrigin('https://evil.example'),false);
  assert.equal(validGame(game),true);assert.equal(validGame({format:'x'}),false);
});

test('editor scene is relayed to the player once both sides are ready, in any order',()=>{
  for(const order of ['editor-first','player-first']){
    const s=setup(),relay=relayEditorGame({win:s.win,frame:s.frame,timeout:1000});
    assert.deepEqual(s.posted.opener[0],{type:'warlike-one:ready'},'the editor is told the game is ready');
    const fromEditor={source:s.openerWin,origin,data:{type:'warlike-one:scene',scene:{entities:[]},game}};
    const fromPlayer={source:s.frameWin,origin,data:{type:'warlike-player:ready'}};
    for(const e of order==='editor-first'?[fromEditor,fromPlayer]:[fromPlayer,fromEditor])s.emit(e);
    assert.deepEqual(s.posted.frame,[[{type:'warlike-player:game',game},origin]],order);
    assert.equal(relay.state(),'live');s.emit(fromPlayer);assert.equal(s.posted.frame.length,1,'sent once');relay.stop();
  }
});

test('strangers are ignored and an old editor falls back to the official scene',()=>{
  let s=setup(),relay=relayEditorGame({win:s.win,frame:s.frame,timeout:1000});
  s.emit({source:s.frameWin,origin,data:{type:'warlike-player:ready'}});
  s.emit({source:s.openerWin,origin:'https://evil.example',data:{type:'warlike-one:scene',game}});
  s.emit({source:{},origin,data:{type:'warlike-one:scene',game}});
  assert.equal(s.posted.frame.length,0);relay.stop();
  s=setup();relay=relayEditorGame({win:s.win,frame:s.frame,timeout:1000});
  s.emit({source:s.openerWin,origin,data:{type:'warlike-one:scene',scene:{entities:[]}}});
  assert.deepEqual(s.posted.frame,[[{type:'warlike-player:none'},origin]]);assert.equal(relay.state(),'official');relay.stop();
  s=setup({opener:false});assert.equal(relayEditorGame({win:s.win,frame:s.frame}).state(),'official','no editor window: nothing to wait for');
  s=setup({search:''});assert.equal(relayEditorGame({win:s.win,frame:s.frame}).state(),'official');assert.equal(s.posted.opener.length,0);
});

test('index.html is the Engine shell; the three.js version stays reachable',()=>{
  const index=readFileSync(new URL('../index.html',import.meta.url),'utf8'),classic=readFileSync(new URL('../classic.html',import.meta.url),'utf8');
  assert.match(index,/<iframe id="game"[^>]*allow="[^"]*pointer-lock/);assert.match(index,/src="\.\/src\/shell\.js"/);assert.doesNotMatch(index,/src\/main\.js/);
  assert.match(index,/href="\.\/classic\.html"/);assert.match(classic,/src="\.\/src\/main\.js"/);
  assert.match(readFileSync(new URL('../vite.config.js',import.meta.url),'utf8'),/classic\.html/);
});

const memory=(initial={})=>{const data=new Map(Object.entries(initial));return {data,getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v))}};

test('saves of a player without storage are kept by this page and handed back',()=>{
  const s=setup({search:''}),storage=memory({'other.site.key':'untouched'}),keeper=keepPlayerSaves({win:s.win,frame:s.frame,storage});
  assert.equal(keeper.available,true);
  const from=(data,source=s.frameWin,o=origin)=>s.emit({source,origin:o,data});
  from({type:'warlike-player:storage-load'});
  assert.deepEqual(s.posted.frame.at(-1),[{type:'warlike-player:storage-data',entries:{}},origin],'first visit: nothing yet');
  from({type:'warlike-player:storage-set',key:'warlike.save.v1:slot1',value:'{"hp":77}'});
  from({type:'warlike-player:storage-set',key:'warlike.audio.volume',value:'0.4'});
  from({type:'warlike-player:storage-remove',key:'warlike.audio.volume'});
  assert.deepEqual(readPlayerSaves(storage),{'warlike.save.v1:slot1':'{"hp":77}'});
  assert.equal(storage.getItem('other.site.key'),'untouched','only its own store is written');
  // Next visit: the player asks again and gets its save back.
  from({type:'warlike-player:storage-load'});
  assert.deepEqual(s.posted.frame.at(-1)[0].entries,{'warlike.save.v1:slot1':'{"hp":77}'});
  keeper.stop();from({type:'warlike-player:storage-set',key:'warlike.late',value:'x'});assert.equal('warlike.late' in readPlayerSaves(storage),false);
});

test('only the Engine player can use the save store, within limits',()=>{
  const s=setup({search:''}),storage=memory();keepPlayerSaves({win:s.win,frame:s.frame,storage});
  const set={type:'warlike-player:storage-set',key:'warlike.save.v1:a',value:'1'};
  s.emit({source:{},origin,data:set});s.emit({source:s.frameWin,origin:'https://evil.example',data:set});s.emit({source:s.frameWin,origin:'https://evil.example',data:{type:'warlike-player:storage-load'}});
  assert.deepEqual(readPlayerSaves(storage),{},'another window or another site writes nothing');assert.equal(s.posted.frame.length,0,'and reads nothing');
  assert.equal(savedKey('warlike.save.v1:slot'),true);
  for(const key of ['token','__proto__','constructor','warlike one',SAVE_STORE+' ','',null,'w'.repeat(200)])assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-set',key,value:'x'}),false,String(key));
  assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-set',key:'warlike.a',value:42}),false,'values are text');
  assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-set',key:'warlike.a',value:'x'.repeat(SAVE_MAX_VALUE+1)}),false,'one value cannot be huge');
  assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-clear',key:'warlike.a'}),false,'unknown requests are ignored');
  assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-remove',key:'warlike.missing'}),false);
  for(let i=0;i<SAVE_MAX_ENTRIES;i++)assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-set',key:'warlike.k'+i,value:'v'}),true);
  assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-set',key:'warlike.one-too-many',value:'v'}),false);assert.equal(Object.keys(readPlayerSaves(storage)).length,SAVE_MAX_ENTRIES,'a refused write leaves the store intact');
  assert.equal(applyPlayerSave(storage,{type:'warlike-player:storage-set',key:'warlike.k0',value:'updated'}),true,'existing keys can still be updated');
  // A corrupted or foreign store is read as empty, never thrown on.
  assert.deepEqual(readPlayerSaves(memory({[SAVE_STORE]:'not json'})),{});assert.deepEqual(readPlayerSaves(memory({[SAVE_STORE]:'[1,2]'})),{});
  assert.deepEqual(readPlayerSaves(memory({[SAVE_STORE]:JSON.stringify({'warlike.ok':'1','bad key':'2','warlike.num':3})})),{'warlike.ok':'1'});
});

test('when this page has no storage either, the player is told there is nothing and the game goes on',()=>{
  const s=setup({search:''}),win={...s.win,get localStorage(){throw new Error('SecurityError')}};
  const keeper=keepPlayerSaves({win,frame:s.frame});assert.equal(keeper.available,false);
  s.emit({source:s.frameWin,origin,data:{type:'warlike-player:storage-load'}});assert.deepEqual(s.posted.frame.at(-1)[0],{type:'warlike-player:storage-data',entries:{}});
  s.emit({source:s.frameWin,origin,data:{type:'warlike-player:storage-set',key:'warlike.a',value:'1'}});
});
