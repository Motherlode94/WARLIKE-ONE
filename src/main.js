import * as T from 'three';
import {districts,entrance,nearby,walkable,destination,personas,personaById,homeOf,spawnFor,gearOf,cleanName} from './world.js';

const $=s=>document.querySelector(s);
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const hex=n=>'#'+n.toString(16).padStart(6,'0');

// Scène
const scene=new T.Scene();scene.background=new T.Color(0x15152e);scene.fog=new T.FogExp2(0x15152e,.009);
const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,200);
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);$('#world').append(renderer.domElement);
scene.add(new T.HemisphereLight(0xb9caff,0x222039,2));const light=new T.DirectionalLight(0xffb9df,2);light.position.set(15,30,10);scene.add(light);
const mat=(color,emissive=0,extra={})=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.8,...extra});
function cube(w,h,d,x,y,z,color,emissive=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color,emissive));m.position.set(x,y,z);scene.add(m);return m}
cube(80,.2,80,0,-.1,0,0x272a42);const grid=new T.GridHelper(80,40,0x7755aa,0x39394f);grid.position.y=.02;scene.add(grid);
function textSprite(text,{w=1024,h=256,font='bold 96px sans-serif',bg='#101526',fg='#fff'}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)}ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.fillText(text,w/2,h/2+4);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));return s}
for(const d of districts){const h=d.id==='heart'?24:10;cube(10,h,10,d.x,h/2,d.z,0x24273d);for(let y=2;y<h;y+=3)cube(10.1,.13,10.1,d.x,y,d.z,d.color,d.color);const p=entrance(d);cube(3,.12,3,p.x,.1,p.z,d.color,d.color);const label=textSprite(d.name);label.position.set(d.x,h+1.5,d.z);label.scale.set(11,2.75,1);scene.add(label)}

// Balise du district d'origine
const beacon=new T.Mesh(new T.CylinderGeometry(1.2,1.2,40,24,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false}));beacon.visible=false;scene.add(beacon);

// Avatar construit à partir du personnage et de son district
const avatar=new T.Group();scene.add(avatar);let tag=null;
function gear(kind,color){const g=new T.Group(),m=mat(color,color,{emissiveIntensity:.35});
 if(kind==='helmet'){const dome=new T.Mesh(new T.SphereGeometry(.33,20,10,0,Math.PI*2,0,Math.PI/2),mat(0xf2c14e));dome.position.y=2.02;const brim=new T.Mesh(new T.CylinderGeometry(.42,.42,.04,24),mat(0xf2c14e));brim.position.y=2.02;g.add(dome,brim)}
 if(kind==='cube'){const c=new T.Mesh(new T.BoxGeometry(.22,.22,.22),m);c.position.set(.6,2.25,0);c.userData.orbit=true;g.add(c)}
 if(kind==='book'){const b=new T.Mesh(new T.BoxGeometry(.5,.62,.14),m);b.position.set(0,1.25,.42);g.add(b)}
 if(kind==='halo'){const h=new T.Mesh(new T.TorusGeometry(.32,.035,8,32),mat(color,color,{emissiveIntensity:1.4}));h.rotation.x=Math.PI/2;h.position.y=2.42;g.add(h)}
 if(kind==='headset'){const band=new T.Mesh(new T.TorusGeometry(.31,.04,8,24,Math.PI),mat(0x222233));band.position.y=1.98;const l=new T.Mesh(new T.SphereGeometry(.1),m),r=l.clone();l.position.set(-.3,1.92,0);r.position.set(.3,1.92,0);const mic=new T.Mesh(new T.CylinderGeometry(.02,.02,.32),mat(0x222233));mic.rotation.z=Math.PI/2.6;mic.position.set(-.2,1.78,-.2);g.add(band,l,r,mic)}
 if(kind==='case'){const c=new T.Mesh(new T.BoxGeometry(.42,.3,.12),mat(0x5a3a22));c.position.set(.55,.75,0);const h=new T.Mesh(new T.TorusGeometry(.08,.02,6,12,Math.PI),mat(0x222222));h.position.set(.55,.92,0);g.add(c,h)}
 return g}
function buildAvatar(p,pseudo){avatar.clear();const home=homeOf(p);
 const body=new T.Mesh(new T.CapsuleGeometry(.38,.95),mat(p.outfit));body.position.y=1;
 const trim=new T.Mesh(new T.TorusGeometry(.39,.04,8,32),mat(home.color,home.color));trim.rotation.x=Math.PI/2;trim.position.y=1.25;
 const head=new T.Mesh(new T.SphereGeometry(.29,24,16),mat(p.skin));head.position.y=1.95;
 const hair=new T.Mesh(new T.SphereGeometry(.305,24,12,0,Math.PI*2,0,Math.PI*.55),mat(p.hair));hair.position.y=1.97;hair.rotation.x=.25;
 avatar.add(body,trim,head,hair,gear(gearOf[p.district],home.color));
 if(tag){scene.remove(tag);tag.material.map.dispose();tag.material.dispose()}
 tag=textSprite(pseudo||p.name,{w:512,h:128,font:'bold 54px sans-serif',bg:null,fg:'#ffffff'});tag.scale.set(2.6,.65,1);scene.add(tag);
 beacon.material.color.setHex(home.color);const e=entrance(home);beacon.position.set(e.x,20,e.z);beacon.visible=true}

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
function renderMap(){const apps=$('#apps');apps.replaceChildren();for(const d of districts){const b=document.createElement('button');const mine=persona&&persona.district===d.id;b.textContent=d.name+(mine?' · ton district':'')+' · dépôt';if(mine)b.className='mine';b.onclick=()=>open(d);apps.append(b)}}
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

let last=performance.now();
function frame(t){const dt=Math.min((t-last)/1000,.05);last=t;const has=(...a)=>a.some(x=>keys.has(x));
 const f=Number(has('KeyW','KeyZ','ArrowUp'))-Number(has('KeyS','ArrowDown')),s=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','KeyQ','ArrowLeft'));
 const v=new T.Vector3(s,0,-f).normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(7*dt);const p=avatar.position;
 if(!dialog.open&&!select.open){if(walkable(p.x+v.x,p.z))p.x+=v.x;if(walkable(p.x,p.z+v.z))p.z+=v.z}
 avatar.rotation.y=yaw;avatar.children.at(-1)?.traverse(o=>{if(o.userData.orbit){o.position.set(Math.cos(t/500)*.6,2.25+Math.sin(t/300)*.06,Math.sin(t/500)*.6);o.rotation.y=t/400}});
 if(tag)tag.position.set(p.x,2.85,p.z);beacon.material.opacity=.12+Math.sin(t/600)*.06;
 const offset=new T.Vector3(0,fps?1.9:4.5,fps?0:8).applyAxisAngle(new T.Vector3(0,1,0),yaw);camera.position.copy(p).add(offset);camera.lookAt(p.clone().add(new T.Vector3(0,fps?1.9:1.2,-5).applyAxisAngle(new T.Vector3(0,1,0),yaw)));
 current=nearby(p);near.textContent=current?(persona&&current.id===persona.district?'Chez toi : ':'Entrée : ')+current.name:'Explore la ville';enter.disabled=!current;
 renderer.render(scene,camera);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
