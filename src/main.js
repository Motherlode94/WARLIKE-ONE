import * as T from 'three';
import {districts,entrance,nearby,walkable,destination,personas,personaById,homeOf,spawnFor,cleanName} from './world.js';
import {makeFigure,textSprite,animateGear,mixers} from './figure.js';
import {buildCity} from './city.js';

const $=s=>document.querySelector(s);
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const hex=n=>'#'+n.toString(16).padStart(6,'0');

// Scène
const scene=new T.Scene();
const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,400);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;$('#world').append(renderer.domElement);
const city=buildCity(scene);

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
  const slots=[2.6,-2.6,3.9,-3.9,5.2,-5.2,6.5];list.forEach((p,i)=>{const k=slots[i],f=makeFigure(p);f.position.set(e.x+out.x*.4+side.x*k,0,e.z+out.z*.4+side.z*k);f.rotation.y=Math.atan2(-out.x,-out.z);Object.assign(f.userData,{base:f.rotation.y,phase:i*1.7+d.x});
   const name=textSprite(p.name,{w:512,h:128,font:'bold 50px sans-serif',bg:null,fg:'#e6e0ff'});name.scale.set(2.2,.55,1);name.position.y=2.75;name.material.opacity=0;f.add(name);f.userData.name=name;npcs.add(f)})}}

// État
const keys=new Set(),dialog=$('#directory'),select=$('#select'),enter=$('#enter'),near=$('#near');
let yaw=0,fps=false,current=null,persona=personaById(store.get('warlike-one:persona')),pseudo=cleanName(store.get('warlike-one:pseudo'));
const movement=['KeyW','KeyZ','KeyA','KeyQ','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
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
addEventListener('keydown',e=>{if(dialog.open||select.open)return;if(movement.includes(e.code)){e.preventDefault();keys.add(e.code)}if(e.repeat)return;if(e.code==='KeyE')open(current);if(e.code==='KeyV')toggleCamera();if(e.code==='KeyM')toggleMap();if(e.code==='KeyH')goHome();if(e.code==='KeyP')openSelect()});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
renderer.domElement.onclick=()=>renderer.domElement.requestPointerLock?.();
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement)yaw-=e.movementX*.003});
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

// Démarrage : personnage mémorisé, sinon écran de sélection
avatar.position.set(0,0,12);
if(persona)applyPersona(persona,pseudo);else{buildAvatar(personas[0],'');avatar.visible=false;tag.visible=false;beacon.visible=false;openSelect()}
select.addEventListener('close',()=>{if(persona&&!fps){avatar.visible=true;tag.visible=true}});

// Mini-carte
const mini=$('#minimap'),mctx=mini.getContext('2d');
function drawMinimap(p){const S=mini.width,k=S/84,X=x=>(x+42)*k,Z=z=>(z+42)*k;mctx.clearRect(0,0,S,S);mctx.fillStyle='#0d1024cc';mctx.fillRect(0,0,S,S);
 mctx.strokeStyle='#3a3e5e';mctx.lineWidth=5*k;mctx.strokeRect(X(-13),Z(-22),26*k,48*k);mctx.beginPath();mctx.moveTo(X(0),Z(-22));mctx.lineTo(X(0),Z(39));mctx.stroke();
 mctx.fillStyle='#34375a';mctx.beginPath();mctx.arc(X(0),Z(0),9*k,0,7);mctx.fill();
 for(const d of districts){const mine=persona&&d.id===persona.district;mctx.fillStyle=hex(d.color);mctx.globalAlpha=mine?1:.7;mctx.fillRect(X(d.x-5),Z(d.z-5),10*k,10*k);mctx.globalAlpha=1;if(mine){mctx.strokeStyle='#fff';mctx.lineWidth=2;mctx.strokeRect(X(d.x-5)-2,Z(d.z-5)-2,10*k+4,10*k+4)}}
 mctx.save();mctx.translate(X(p.x),Z(p.z));mctx.rotate(-yaw);mctx.fillStyle='#fff';mctx.beginPath();mctx.moveTo(0,-7);mctx.lineTo(5,5);mctx.lineTo(0,2);mctx.lineTo(-5,5);mctx.closePath();mctx.fill();mctx.restore()}

let last=performance.now();
function frame(t){const dt=Math.min((t-last)/1000,.05);last=t;const has=(...a)=>a.some(x=>keys.has(x));
 const f=Number(has('KeyW','KeyZ','ArrowUp'))-Number(has('KeyS','ArrowDown')),s=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','KeyQ','ArrowLeft'));
 const v=new T.Vector3(s,0,-f).normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(7*dt);const p=avatar.position;
 if(!dialog.open&&!select.open){if(walkable(p.x+v.x,p.z))p.x+=v.x;if(walkable(p.x,p.z+v.z))p.z+=v.z}
 avatar.rotation.y=yaw;animateGear(avatar,t);city.update(t);
 for(const n of npcs.children){const u=n.userData,dist=Math.hypot(n.position.x-p.x,n.position.z-p.z);n.rotation.y=dist<6?Math.atan2(n.position.x-p.x,n.position.z-p.z):u.base+Math.sin(t/2500+u.phase)*.35;u.name.material.opacity+=((dist<7?1:0)-u.name.material.opacity)*.12;animateGear(n,t+u.phase*300)}
 drawMinimap(p);
 if(tag)tag.position.set(p.x,2.85,p.z);const moving=(f||s)&&!dialog.open&&!select.open;avatar.children[0]?.userData.setMotion?.(moving?'Run':'Idle');for(const m of mixers)m.update(dt);beacon.material.opacity=.12+Math.sin(t/600)*.06;
 const offset=new T.Vector3(0,fps?1.9:4.5,fps?0:8).applyAxisAngle(new T.Vector3(0,1,0),yaw);camera.position.copy(p).add(offset);camera.lookAt(p.clone().add(new T.Vector3(0,fps?1.9:1.2,-5).applyAxisAngle(new T.Vector3(0,1,0),yaw)));
 current=nearby(p);near.textContent=current?(persona&&current.id===persona.district?'Chez toi : ':'Entrée : ')+current.name:'Explore la ville';enter.disabled=!current;
 renderer.render(scene,camera);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
