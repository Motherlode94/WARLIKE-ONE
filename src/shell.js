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

export function startShell({doc=globalThis.document,win=globalThis.window}={}){
  const frame=doc.getElementById('game'),loading=doc.getElementById('loading'),message=doc.getElementById('loadingText');
  const live=isLive(win.location.search);
  if(live&&message)message.textContent=win.opener?'Réception de la scène depuis WarLike Engine…':'Ouvre le jeu depuis WarLike Engine (◈ Jouer dans WARLIKE ONE) pour recevoir ta scène. Scène officielle chargée.';
  const relay=relayEditorGame({win,frame});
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
  return {relay,stop(){clearTimeout(slow);relay.stop()}};
}
if(globalThis.document?.getElementById('game'))startShell();
