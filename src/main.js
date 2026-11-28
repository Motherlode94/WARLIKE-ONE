import * as T from 'three';
import {districts,entrance,nearby,walkable,destination,personas,personaById,homeOf,spawnFor,cleanName} from './world.js';
import {makeFigure,textSprite,animateGear,mixers} from './figure.js';
import {buildCity} from './city.js';
import {loadEngineScene,layout,saveImportedScene,LOCAL_KEY,receiveFromEditor} from './engine-scene.js';
import {useSceneLayout,movingObstacles} from './world.js';
import {createTraffic} from './traffic.js';
import {createTutorial} from './tutorial.js';
import {createSecrets,found,onFound} from './discoveries.js';
import {SECRETS} from './world.js';
import {sfx} from './sfx.js';

const $=s=>document.querySelector(s);
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const hex=n=>'#'+n.toString(16).padStart(6,'0');

// Scène
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,400);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;$('#world').append(renderer.domElement);
// La scène WarLike Engine décrit le monde : décor, positions des districts, personnages, ennemis et découvertes.
const fromEditor=await receiveFromEditor();if(fromEditor){try{saveImportedScene(JSON.stringify(fromEditor))}catch(e){console.warn(e)}}
const engineScene=await loadEngineScene().catch(e=>{console.warn(e);return {entities:[],source:'indisponible'}});
const lay=layout(engineScene.entities);
if(lay.districts.length)useSceneLayout(lay);
{const alias={'concert-studio':/^Scène · concert SEVEN/,'crate-business':/^Caisse · BUSINESS/,'fountain-lore':/^Fontaine$/};
 for(const sct of SECRETS){const o=lay.find(sct.where,alias[sct.id]||new RegExp('^'+sct.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'));if(o){sct.x=o.x;sct.z=o.z}}}
const city=buildCity(scene,lay);
const traffic=createTraffic(scene,lay.traffic,{obstacles:movingObstacles,horn:()=>sfx.horn()});

// Balise du district d'origine
const beacon=new T.Mesh(new T.CylinderGeometry(1.2,1.2,40,24,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false}));beacon.visible=false;scene.add(beacon);

// Avatar du joueur
const avatar=new T.Group();scene.add(avatar);let tag=null;
function buildAvatar(p,name){avatar.children.forEach(c=>c.userData.dispose?.());avatar.clear();avatar.add(makeFigure(p));
 if(tag){scene.remove(tag);tag.material.map.dispose();tag.material.dispose()}
 tag=textSprite(name||p.name,{w:512,h:128,font:'bold 54px sans-serif',bg:null,fg:'#ffffff'});tag.scale.set(2.6,.65,1);scene.add(tag);
 const home=homeOf(p);beacon.material.color.setHex(home.color);const e=entrance(home);beacon.position.set(e.x,20,e.z);beacon.visible=true;placeNpcs(p)}

// Les autres personnages attendent devant leur district
const npcs=new T.Group();scene.add(npcs);
function placeNpcs(player){npcs.children.forEach(c=>c.userData.dispose?.());npcs.clear();const byDistrict={};for(const p of personas){if(p.id===player.id)continue;(byDistrict[p.district]??=[]).push(p)}
 for(const [id,list] of Object.entries(byDistrict)){const d=districts.find(x=>x.id===id),e=entrance(d),out=d.x===0?{x:0,z:1}:{x:-Math.sign(d.x),z:0},side={x:out.z,z:-out.x};
  const slots=[2.6,-2.6,3.9,-3.9,5.2,-5.2,6.5];list.forEach((p,i)=>{const k=slots[i],f=makeFigure(p),at=lay.personas.find(o=>o.name===p.name);if(at)f.position.set(at.x,0,at.z);else f.position.set(e.x+out.x*.4+side.x*k,0,e.z+out.z*.4+side.z*k);f.rotation.y=Math.atan2(-out.x,-out.z);Object.assign(f.userData,{base:f.rotation.y,phase:i*1.7+d.x,district:d.id});
   const name=textSprite(p.name,{w:512,h:128,font:'bold 50px sans-serif',bg:null,fg:'#e6e0ff'});name.scale.set(2.2,.55,1);name.position.y=2.75;name.material.opacity=0;f.add(name);f.userData.name=name;npcs.add(f)})}}

// État
const keys=new Set(),dialog=$('#directory'),select=$('#select'),enter=$('#enter'),near=$('#near');
let yaw=0,pitch=.12,vy=0,jumpEdge=false,dashEdge=false,dashT=0,dashCd=0,dashDir=new T.Vector3(),dragging=false,fps=false,current=null,persona=personaById(store.get('warlike-one:persona')),pseudo=cleanName(store.get('warlike-one:pseudo'));
const movement=['KeyW','KeyZ','KeyA','KeyQ','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
function open(d){if(d)window.open(destination(d),'_blank','noopener,noreferrer')}
function toggleMap(){keys.clear();if(dialog.open)dialog.close();else{document.exitPointerLock?.();renderMap();dialog.showModal()}}
function toggleCamera(){fps=!fps;avatar.visible=!fps;if(tag)tag.visible=!fps}
function goHome(){if(!persona)return;const s=spawnFor(persona);avatar.position.set(s.x,0,s.z);yaw=s.yaw}
function applyPersona(p,name,{respawn=true}={}){persona=p;pseudo=cleanName(name);store.set('warlike-one:persona',p.id);store.set('warlike-one:pseudo',pseudo);buildAvatar(p,pseudo);if(respawn)goHome();
 const home=homeOf(p);$('#whoName').textContent=pseudo?pseudo+' · '+p.name:p.name;$('#whoHome').textContent=p.from+' · district '+home.name;
 $('#whoImg').hidden=!p.portrait;if(p.portrait)$('#whoImg').src='./assets/portraits/'+p.portrait;$('#who').style.setProperty('--home',hex(home.color))}

// Carte des districts : le district d'origine est signalé
function renderMap(){const apps=$('#apps');apps.replaceChildren();for(const d of districts){const b=document.createElement('button');const mine=persona&&persona.district===d.id;b.textContent=d.name+(mine?' · ton district':'')+' · ouvrir le site';if(mine)b.className='mine';b.onclick=()=>open(d);apps.append(b)}}
$('#close').onclick=()=>dialog.close();$('#map').onclick=toggleMap;$('#camera').onclick=toggleCamera;$('#home').onclick=goHome;enter.onclick=()=>open(current);

// Écran de sélection
let tab='all',choice=persona;
const groups=[{id:'all',name:'Tous'},...districts.filter(d=>personas.some(p=>p.district===d.id)).map(d=>({id:d.id,name:d.name}))];
function card(p){const d=homeOf(p),b=document.createElement('button');b.type='button';b.className='card';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(choice?.id===p.id));b.style.setProperty('--home',hex(d.color));b.style.setProperty('--outfit',p.outfit);b.style.setProperty('--skin',p.skin);b.style.setProperty('--hair',p.hair);
 const pic=p.portrait?Object.assign(document.createElement('img'),{src:'./assets/portraits/'+p.portrait,alt:'',loading:'lazy'}):Object.assign(document.createElement('span'),{className:'token'});
 const txt=document.createElement('span');txt.className='txt';const n=document.createElement('b');n.textContent=p.name;const f=document.createElement('small');f.textContent=p.from;const r=document.createElement('small');r.className='district';r.textContent=d.name;txt.append(n,f,r);b.append(pic,txt);
 b.onclick=()=>{choice=p;renderRoster();$('#play').disabled=false};b.ondblclick=()=>{choice=p;select.close('play')};return b}
function renderRoster(){$('#tabs').replaceChildren(...groups.map(g=>{const b=document.createElement('button');b.type='button';b.role='tab';b.textContent=g.name;b.setAttribute('aria-selected',String(tab===g.id));b.onclick=()=>{tab=g.id;renderRoster()};return b}));
 $('#roster').replaceChildren(...personas.filter(p=>tab==='all'||p.district===tab).map(card));
 const pick=$('#pick');pick.textContent=choice?choice.name+' — '+choice.role+'. Apparaît devant '+homeOf(choice).name+'.':'Sélectionne un personnage.'}
function openSelect(){keys.clear();select.returnValue='';document.exitPointerLock?.();choice=persona;$('#pseudo').value=pseudo;$('#play').disabled=!choice;renderRoster();select.showModal()}
select.addEventListener('close',()=>{if(select.returnValue==='play'&&choice)applyPersona(choice,$('#pseudo').value,{respawn:choice!==persona||!persona})});
select.addEventListener('cancel',e=>{if(!persona)e.preventDefault()});
$('#who').onclick=openSelect;

// Contrôles
addEventListener('keydown',e=>{if(dialog.open||select.open)return;if(movement.includes(e.code)){e.preventDefault();keys.add(e.code)}if(e.repeat)return;if(e.code==='Space'){e.preventDefault();jumpEdge=true}if(e.code==='KeyC')dashEdge=true;if(e.code==='KeyE')useEdge=true;if(e.code==='KeyJ')openJournal();if(e.code==='KeyF'&&mode==='tuto')shootEdge=true;if(mode==='tuto'&&['KeyM','KeyH'].includes(e.code))return;if(e.code==='KeyV')toggleCamera();if(e.code==='KeyM')toggleMap();if(e.code==='KeyH')goHome();if(e.code==='KeyP')openSelect()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
renderer.domElement.onclick=()=>renderer.domElement.requestPointerLock?.();
// Regard : souris verrouillée, ou glisser avec le bouton droit / gauche maintenu, ou glisser au doigt
const look=(dx,dy,k=.003)=>{yaw-=dx*k;pitch=Math.max(-.75,Math.min(.65,pitch-dy*k))};
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement||dragging)look(e.movementX,e.movementY)});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===2)dragging=true});addEventListener('mouseup',e=>{if(e.button===2)dragging=false});
let touchLook=null;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchLook={id:e.pointerId,x:e.clientX,y:e.clientY}}});
renderer.domElement.addEventListener('pointermove',e=>{if(touchLook&&e.pointerId===touchLook.id){look(e.clientX-touchLook.x,e.clientY-touchLook.y,.006);touchLook.x=e.clientX;touchLook.y=e.clientY}});
addEventListener('pointerup',e=>{if(touchLook?.id===e.pointerId)touchLook=null});
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

// Entraînement : premier monde de WARLIKE ONE, avant la porte du hub
let mode='hub',tuto=null,shootEdge=false,useEdge=false,toastTimer=0;
const show=(id,on)=>{$(id).hidden=!on};
const hud={
 steps(list,i){$('#steps').replaceChildren(...list.map((st,k)=>Object.assign(document.createElement('li'),{textContent:st.title,className:k<i?'done':k===i?'now':''})));$('#stepHint').textContent=list[i]?.hint??'Entraînement terminé.'},
 hp(v){$('#hpfill').style.width=v+'%';$('#hpval').textContent=Math.round(v)},
 hurt(){const f=$('#flash');f.className='';f.style.opacity=1;setTimeout(()=>f.style.opacity=0,120)},
 healed(){const f=$('#flash');f.className='heal';f.style.opacity=1;setTimeout(()=>f.style.opacity=0,250)},
 toast(m){const el=$('#toast');el.textContent=m;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4200)},
 prompt(m){$('#prompt').hidden=!m;$('#prompt').textContent=m},
 aim(on){$('#crosshair').classList.toggle('lock',on)},
 hitmark(kill){const c=$('#crosshair');c.classList.remove('hit','kill');void c.offsetWidth;c.classList.add(kill?'kill':'hit')},
 boss(r,name){$('#bossbar').hidden=r===null||r===undefined;if(r!=null){$('#bossfill').style.width=(r*100)+'%';$('#bossname').textContent=name}},
 weapon(on){$('#weaponTag').textContent=on?'Blaster équipé · clic gauche ou F pour tirer':'Mains nues';show('#crosshair',on);show('#fireBtn',on)}};
function startTutorial(){if(!persona)return;tuto?.dispose();keys.clear();mode='tuto';yaw=0;document.body.classList.add('tuto');show('#tuto',true);show('#hpbar',true);show('#useBtn',true);show('#dashBtn',true);
 tuto=createTutorial({lay:lay.tuto.length?lay:null,persona,name:pseudo,hud,onDone:finishTutorial,qa:Number(((location.search+location.hash).match(/qa=(\d)/)||[])[1]||0)})}
function finishTutorial(){$('#fade').style.opacity=1;setTimeout(()=>{store.set('warlike-one:tuto-done','1');mode='hub';tuto?.dispose();tuto=null;document.body.classList.remove('tuto');for(const id of['#tuto','#hpbar','#crosshair','#prompt','#fireBtn','#useBtn','#dashBtn','#bossbar'])show(id,false);goHome();$('#fade').style.opacity=0;hud.toast('Bienvenue dans le hub WARLIKE ONE. Chaque porte ouvre une application.')},700)}
$('#replay').onclick=()=>{dialog.close();startTutorial()};
// Scène WarLike Engine : importer une scène exportée depuis l'éditeur, ou revenir à la scène officielle
$('#sceneSource').textContent=fromEditor?'Scène envoyée par l’éditeur WarLike Engine · '+engineScene.entities.length+' objets':({import:'Scène importée depuis WarLike Engine',engine:'Scène en direct de WarLike Engine',copie:'WarLike Engine injoignable : copie de secours de la scène'}[engineScene.source]||'Scène indisponible')+' · '+engineScene.entities.length+' objets';
$('#sceneReset').hidden=engineScene.source!=='import';
$('#sceneFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const n=saveImportedScene(await f.text());hud.toast(n+' objets importés depuis WarLike Engine. Rechargement…');setTimeout(()=>location.reload(),700)}catch(err){hud.toast('Import impossible : '+err.message)}};
$('#sceneReset').onclick=()=>{try{localStorage.removeItem(LOCAL_KEY)}catch{}location.reload()};
// Journal des découvertes
function renderFound(){$('#foundCount').textContent=found.size+'/'+SECRETS.length}
function openJournal(){keys.clear();document.exitPointerLock?.();const ul=$('#journalList');ul.replaceChildren(...SECRETS.map(s=>{const li=document.createElement('li'),ok=found.has(s.id);li.className=ok?'ok':'';li.innerHTML='';const b=document.createElement('b');b.textContent=ok?s.title:'???';const sm=document.createElement('small');sm.textContent=(s.where==='tuto'?'Entraînement · ':'Hub · ')+(ok?'trouvé':s.hint);li.append(b,sm);return li}));$('#journalTotal').textContent=found.size+' sur '+SECRETS.length;$('#journal').showModal()}
$('#foundBtn').onclick=openJournal;$('#journalClose').onclick=()=>$('#journal').close();
$('#sound').textContent=sfx.muted?'Son : coupé':'Son : activé';$('#sound').onclick=()=>{$('#sound').textContent=sfx.toggle()?'Son : coupé':'Son : activé'};
onFound(()=>{renderFound();if(found.size===SECRETS.length)setTimeout(()=>hud.toast('Toutes les découvertes de WARLIKE ONE sont à toi. Bravo, explorateur·rice !'),1500)});renderFound();
let concertUntil=0;
const hubSecrets=createSecrets(scene,'hub',{hud,extra:{onConcert:()=>{concertUntil=performance.now()+4200}}});
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0&&mode==='tuto'&&document.pointerLockElement===renderer.domElement)shootEdge=true});
$('#fireBtn').onpointerdown=e=>{e.preventDefault();shootEdge=true};$('#useBtn').onpointerdown=e=>{e.preventDefault();useEdge=true};$('#dashBtn').onpointerdown=e=>{e.preventDefault();dashEdge=true};$('#jumpBtn').onpointerdown=e=>{e.preventDefault();jumpEdge=true};

// Démarrage : personnage mémorisé, sinon écran de sélection
avatar.position.set(0,0,12);
const tutoDone=()=>store.get('warlike-one:tuto-done')==='1';
if(persona){applyPersona(persona,pseudo);if(!tutoDone())startTutorial()}else{buildAvatar(personas[0],'');avatar.visible=false;tag.visible=false;beacon.visible=false;openSelect()}
select.addEventListener('close',()=>{if(persona&&!fps){avatar.visible=true;tag.visible=true}if(persona&&select.returnValue==='play'&&(mode==='tuto'||!tutoDone()))startTutorial()});

// Mini-carte
const mini=$('#minimap'),mctx=mini.getContext('2d');
function drawMinimap(p){const S=mini.width,k=S/84,X=x=>(x+42)*k,Z=z=>(z+42)*k;mctx.clearRect(0,0,S,S);mctx.fillStyle='#0d1024cc';mctx.fillRect(0,0,S,S);
 mctx.strokeStyle='#3a3e5e';mctx.lineWidth=5*k;mctx.strokeRect(X(-13),Z(-22),26*k,48*k);mctx.beginPath();mctx.moveTo(X(0),Z(-22));mctx.lineTo(X(0),Z(39));mctx.stroke();
 mctx.fillStyle='#34375a';mctx.beginPath();mctx.arc(X(0),Z(0),9*k,0,7);mctx.fill();
 for(const d of districts){const mine=persona&&d.id===persona.district;mctx.fillStyle=hex(d.color);mctx.globalAlpha=mine?1:.7;mctx.fillRect(X(d.x-5),Z(d.z-5),10*k,10*k);mctx.globalAlpha=1;if(mine){mctx.strokeStyle='#fff';mctx.lineWidth=2;mctx.strokeRect(X(d.x-5)-2,Z(d.z-5)-2,10*k+4,10*k+4)}}
 mctx.save();mctx.translate(X(p.x),Z(p.z));mctx.rotate(-yaw);mctx.fillStyle='#fff';mctx.beginPath();mctx.moveTo(0,-7);mctx.lineTo(5,5);mctx.lineTo(0,2);mctx.lineTo(-5,5);mctx.closePath();mctx.fill();mctx.restore()}

// Caméra : orbite autour du personnage (TPS) ou vue à hauteur d'yeux (FPS), avec lissage
const camGoal=new T.Vector3(),camLook=new T.Vector3();
function placeCamera(target,dt,snap=false){const cp=Math.cos(pitch),dir=new T.Vector3(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp),head=target.clone().add(new T.Vector3(0,1.6,0));
 if(fps){camGoal.copy(target).add(new T.Vector3(0,1.75,0));camera.position.copy(camGoal);camera.lookAt(camGoal.clone().add(dir));return}
 const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(shoulder);camGoal.copy(head).addScaledVector(dir,-6.4).add(new T.Vector3(0,.7,0)).add(right);camGoal.y=Math.max(.4,camGoal.y);
 camera.position.lerp(camGoal,snap?1:1-Math.exp(-14*dt));camLook.copy(head).addScaledVector(dir,6).add(right);camera.lookAt(camLook)}
let shoulder=0;const aimRay=new T.Raycaster();

let last=performance.now();
function frame(t){if(dialog.open||select.open||$('#journal').open){shootEdge=useEdge=false}const dt=Math.min((t-last)/1000,.05);last=t;const has=(...a)=>a.some(x=>keys.has(x));
 const f=Number(has('KeyW','KeyZ','ArrowUp'))-Number(has('KeyS','ArrowDown')),s=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','KeyQ','ArrowLeft'));
 if(mode==='tuto'&&tuto){const busy=dialog.open||select.open;shoulder+=((tuto&&mode==='tuto'?.95:0)-shoulder)*Math.min(1,dt*6);aimRay.setFromCamera(new T.Vector2(0,0),camera);tuto.update(dt,t,{ray:aimRay.ray,f:busy?0:f,s:busy?0:s,yaw,pitch,sprint:has('ShiftLeft','ShiftRight'),jump:jumpEdge&&!busy,dash:dashEdge&&!busy,shoot:shootEdge&&!busy,use:useEdge&&!busy});shootEdge=useEdge=jumpEdge=dashEdge=false;for(const m of mixers)m.update(dt);
  placeCamera(tuto.player.position,dt);
  tuto.player.visible=!fps;renderer.render(tuto.scene,camera);requestAnimationFrame(frame);return}
 const sprint=has('ShiftLeft','ShiftRight'),v=new T.Vector3(s,0,-f).normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar((sprint?9.5:6.5)*dt);const p=avatar.position;
 if(jumpEdge&&p.y===0&&!dialog.open&&!select.open)vy=7.2;jumpEdge=false;dashCd-=dt;if(dashEdge&&dashCd<=0){dashT=.2;dashCd=.9;dashDir.set(s,0,-f);if(!dashDir.lengthSq())dashDir.set(0,0,-1);dashDir.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw);sfx.dash()}dashEdge=false;if(dashT>0){dashT-=dt;v.copy(dashDir).multiplyScalar(24*dt)}vy-=20*dt;p.y=Math.max(0,p.y+vy*dt);if(p.y===0)vy=Math.max(vy,0);
 if(!dialog.open&&!select.open){if(walkable(p.x+v.x,p.z))p.x+=v.x;if(walkable(p.x,p.z+v.z))p.z+=v.z}
 avatar.rotation.y=yaw;animateGear(avatar,t);city.update(t);traffic.update(dt,p);
 for(const n of npcs.children){if(n.userData.district==='studio')n.userData.setMotion?.(t<concertUntil?'Victory':'Idle');const u=n.userData,dist=Math.hypot(n.position.x-p.x,n.position.z-p.z);n.rotation.y=dist<6?Math.atan2(n.position.x-p.x,n.position.z-p.z):u.base+Math.sin(t/2500+u.phase)*.35;u.name.material.opacity+=((dist<7?1:0)-u.name.material.opacity)*.12;animateGear(n,t+u.phase*300)}
 drawMinimap(p);
 if(tag)tag.position.set(p.x,p.y+2.85,p.z);const moving=(f||s)&&!dialog.open&&!select.open;avatar.children[0]?.userData.setMotion?.(p.y>.05?'Idle':moving?(sprint?'Run':'Run'):'Idle');for(const m of mixers)m.update(dt);beacon.material.opacity=.12+Math.sin(t/600)*.06;
 placeCamera(p,dt);
 const sec=hubSecrets.update(dt,t,p,useEdge);hud.prompt(sec.prompt);if(useEdge&&!sec.used&&nearby(p))open(nearby(p));useEdge=false;
 current=nearby(p);near.textContent=current?(persona&&current.id===persona.district?'Chez toi : ':'Entrée : ')+current.name:'Explore la ville';enter.disabled=!current;
 renderer.render(scene,camera);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
