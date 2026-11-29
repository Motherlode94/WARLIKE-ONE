// WARLIKE ONE = WarLike Engine runtime. This page only embeds the Engine player
// (play.html on the Engine site): the game is exactly the one « Tester » runs in
// the editor — same character, rules, HUD and physics — and it follows every
// Engine update without redeploying this site.
export const ENGINE='https://warlike-engine.pages.dev/';
export const GAME='warlike-one';
export const isEngineOrigin=o=>o===new URL(ENGINE).origin||/^https:\/\/[a-z0-9-]+\.warlike-engine\.pages\.dev$/.test(o)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
export const isLive=search=>/[?&]engine=live\b/.test(search||'');
export function playerUrl({search='',engine=ENGINE}={}){
  const url=new URL('play.html',engine);url.searchParams.set('game',GAME);
  if(isLive(search))url.searchParams.set('live','1');
  return url.href;
}
export const validGame=data=>!!data&&data.format==='warlike.game.v1'&&['2d','3d'].includes(data.mode)&&Array.isArray(data.project?.scenes)&&data.project.scenes.length>0;

// Editor → game: opened by « ◈ Jouer dans WARLIKE ONE » (?engine=live). The shell
// tells the editor it is ready, receives the game as it is in the editor, and
// hands it to the player as soon as the player asks for it.
export function relayEditorGame({win=globalThis.window,frame,timeout=20000}={}){
  if(!win?.opener||!isLive(win.location?.search))return {stop(){},state:()=>'official'};
  let game=null,playerReady=false,done=false,status='waiting';
  const ping=()=>{try{win.opener?.postMessage({type:'warlike-one:ready'},'*')}catch{}},repeat=setInterval(ping,1000);
  const finish=()=>{clearInterval(repeat);clearTimeout(timer)};
  const deliver=()=>{
    if(done||!playerReady)return;
    const target=frame?.contentWindow;if(!target)return;
    if(game){target.postMessage({type:'warlike-player:game',game},new URL(ENGINE).origin);done=true;status='live';finish()}
  };
  function on(event){
    if(event.source===win.opener&&isEngineOrigin(event.origin)&&event.data?.type==='warlike-one:scene'){
      // An editor too old to send a game definition: the player uses the official scene.
      if(validGame(event.data.game)){game=event.data.game;deliver()}
      else if(!done){frame?.contentWindow?.postMessage({type:'warlike-player:none'},new URL(ENGINE).origin);done=true;status='official';finish()}
    }else if(frame&&event.source===frame.contentWindow&&isEngineOrigin(event.origin)&&event.data?.type==='warlike-player:ready'){playerReady=true;deliver()}
  }
  const timer=setTimeout(()=>{if(!done){status='official';finish()}},timeout);
  win.addEventListener('message',on);ping();
  return {stop(){finish();win.removeEventListener('message',on)},state:()=>status};
}

// Saves for a player the browser refuses storage to. The game runs in an iframe
// of another site; with « block third-party cookies / site data » (Edge, Chrome,
// Firefox, Safari) it has no storage of its own. This page is first-party: it
// keeps the game's `warlike…` keys in its own storage and hands them back.
export const SAVE_STORE='warlike-one.player-storage.v1';
export const SAVE_MAX_VALUE=1_500_000,SAVE_MAX_TOTAL=4_000_000,SAVE_MAX_ENTRIES=200;
export const savedKey=key=>typeof key==='string'&&/^warlike[\w.:-]{0,120}$/i.test(key);
export function readPlayerSaves(storage){
  try{
    const value=JSON.parse(storage.getItem(SAVE_STORE)||'{}');
    if(!value||typeof value!=='object'||Array.isArray(value))return {};
    return Object.fromEntries(Object.entries(value).filter(([key,item])=>savedKey(key)&&typeof item==='string'));
  }catch{return {}}
}
// Applies one request of the player. Returns false, leaving the store as it was,
// for anything that is not a well-formed request within the limits.
export function applyPlayerSave(storage,message){
  const type=message?.type,key=message?.key;
  if(!savedKey(key))return false;
  const all=readPlayerSaves(storage);
  if(type==='warlike-player:storage-set'){
    if(typeof message.value!=='string'||message.value.length>SAVE_MAX_VALUE)return false;
    all[key]=message.value;
    if(Object.keys(all).length>SAVE_MAX_ENTRIES||Object.entries(all).reduce((n,[k,v])=>n+k.length+v.length,0)>SAVE_MAX_TOTAL)return false;
  }else if(type==='warlike-player:storage-remove'){
    if(!(key in all))return false;
    delete all[key];
  }else return false;
  try{storage.setItem(SAVE_STORE,JSON.stringify(all));return true}catch{return false}
}
export function keepPlayerSaves({win=globalThis.window,frame,storage}={}){
  // This page's own storage can be refused too (all cookies blocked): then nothing is kept.
  if(!storage){try{storage=win.localStorage;storage.getItem(SAVE_STORE)}catch{storage=null}}
  function on(event){
    if(!frame||event.source!==frame.contentWindow||!isEngineOrigin(event.origin))return;
    const type=event.data?.type;
    if(type==='warlike-player:storage-load')frame.contentWindow.postMessage({type:'warlike-player:storage-data',entries:storage?readPlayerSaves(storage):{}},event.origin);
    else if(storage&&(type==='warlike-player:storage-set'||type==='warlike-player:storage-remove'))applyPlayerSave(storage,event.data);
  }
  win.addEventListener('message',on);
  return {stop(){win.removeEventListener('message',on)},available:!!storage};
}

export function startShell({doc=globalThis.document,win=globalThis.window}={}){
  const frame=doc.getElementById('game'),loading=doc.getElementById('loading'),message=doc.getElementById('loadingText');
  const live=isLive(win.location.search);
  if(live&&message)message.textContent=win.opener?'Réception de la scène depuis WarLike Engine…':'Ouvre le jeu depuis WarLike Engine (◈ Jouer dans WARLIKE ONE) pour recevoir ta scène. Scène officielle chargée.';
  const relay=relayEditorGame({win,frame}),saves=keepPlayerSaves({win,frame});
  win.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||!isEngineOrigin(event.origin)||event.data?.type!=='warlike-player:started')return;
    loading.hidden=true;frame.focus();doc.title=event.data.live?'WARLIKE ONE · scène de l’éditeur':'WARLIKE ONE';
  });
  // Keyboard and pointer lock belong to the game: keep the focus inside it.
  frame.addEventListener('load',()=>frame.focus());
  win.addEventListener('focus',()=>{if(loading.hidden)frame.focus()});
  // If the Engine site cannot be reached, say so instead of a blank page.
  const slow=setTimeout(()=>{if(!loading.hidden)doc.getElementById('loadingHelp').hidden=false},15000);
  frame.src=playerUrl({search:win.location.search});
  return {relay,saves,stop(){clearTimeout(slow);relay.stop();saves.stop()}};
}
if(globalThis.document?.getElementById('game'))startShell();
