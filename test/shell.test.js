import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {playerUrl,isLive,isEngineOrigin,validGame,relayEditorGame,ENGINE} from '../src/shell.js';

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
