import * as T from 'three';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {makeFigure,textSprite,mat} from './figure.js';
import {loadModel,place} from './models.js';
import {createSecrets} from './discoveries.js';
import {renderObjects} from './scene-render.js';
import {sfx} from './sfx.js';

// Monde tutoriel de WARLIKE ONE : un couloir suspendu en cinq zones, fermées par des barrières
// d'énergie qui s'ouvrent quand l'objectif de la zone est atteint.
export const STEPS=[
 {id:'move',title:'Se déplacer',hint:'Avance jusqu’à la balise avec ZQSD, WASD ou les flèches. Clique dans la vue pour tourner avec la souris.'},
 {id:'weapon',title:'Récupérer une arme',hint:'Approche-toi de la caisse et appuie sur E pour prendre le blaster.'},
 {id:'aim',title:'Viser et tirer',hint:'Vise les trois cibles et tire : clic gauche ou F.'},
 {id:'fight',title:'Se défendre',hint:'Des drones arrivent. Élimine-les, esquive leurs tirs en bougeant ou avec un dash (C), saute (Espace) par-dessus les obstacles.'},
 {id:'heal',title:'Se soigner',hint:'Ramasse la trousse verte pour récupérer ta santé.'},
 {id:'boss',title:'Vaincre le gardien',hint:'Un gardien bloque la porte. Esquive ses salves avec un dash (C) et abats-le.'},
 {id:'portal',title:'Entrer dans le hub',hint:'Passe la porte WARLIKE ONE pour rejoindre la ville.'}];
export const GATES=[-12,-27,-47,-57];
export const BOUNDS={minX:-8.4,maxX:8.4,minZ:-67,maxZ:4.5};

// Collisions du tutoriel : bords, barrières encore fermées, obstacles.
export function tutoWalkable(x,z,open=0,blocks=[],gates=GATES,bounds=BOUNDS){if(x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ)return false;
 for(let i=open;i<gates.length;i++)if(z<gates[i]+.6)return false;return !blocks.some(b=>Math.abs(x-b.x)<b.w/2+.4&&Math.abs(z-b.z)<b.d/2+.4)}

// Visée par le viseur : rayon de la caméra contre la sphère de chaque cible, avec une petite aide
// angulaire. Renvoie la cible la plus proche le long du rayon.
export function rayTarget(origin,dir,targets,{assist=.045,range=45}={}){let best=null,bt=Infinity;
 for(const t of targets){const ox=t.x-origin.x,oy=t.y-origin.y,oz=t.z-origin.z,along=ox*dir.x+oy*dir.y+oz*dir.z;if(along<.5||along>range)continue;
  const px=ox-dir.x*along,py=oy-dir.y*along,pz=oz-dir.z*along,miss=Math.hypot(px,py,pz);if(miss<=(t.r||.8)+along*assist&&along<bt){bt=along;best=t}}return best}
// Choix de la cible : la plus proche dans un cône de visée devant le joueur.
export function pickTarget(from,yaw,targets,{cone=.24,range=32}={}){const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null,bd=Infinity;
 for(const t of targets){const dx=t.x-from.x,dz=t.z-from.z,d=Math.hypot(dx,dz);if(d>range||d<.2)continue;const ang=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/d)));if(ang<cone&&d<bd){bd=d;best=t}}return best}

const ARENA_BLOCKS=[{x:-4.5,z:-35,w:2.6,d:1},{x:4.5,z:-38,w:2.6,d:1},{x:0,z:-41.5,w:2.6,d:1}];

export function createTutorial({persona,name,hud,onDone,qa=0,lay=null}){
 // Positions lues dans la scène WarLike Engine (repli sur la disposition d'origine si un objet a été supprimé)
 const P=(re,x,z)=>{const o=lay?.find('tuto',re);return o?{x:o.x,z:o.z,y:o.y,o}:{x,z,y:0,o:null}};
 const sceneGates=lay?lay.named('tuto',/^Barrière d’énergie/).sort((a,b)=>b.z-a.z).map(o=>o.z):[];
 const gatesZ=sceneGates.length===4?sceneGates:GATES;
 const pf=lay?.platform,bounds=pf?{minX:pf.x-pf.w/2+.6,maxX:pf.x+pf.w/2-.6,minZ:pf.z-pf.d/2+.5,maxZ:pf.z+pf.d/2-.5}:BOUNDS;
 const arenaBlocks=lay?lay.obstacles.tuto.filter(o=>/^Abri/.test(o.name)).map(o=>({x:o.x,z:o.z,w:o.w,d:o.d})):ARENA_BLOCKS;
 const otherSolids=lay?lay.obstacles.tuto.filter(o=>!/^(Abri|Barrière|Plateforme)/.test(o.name)).map(o=>({x:o.x,z:o.z,w:o.w,d:o.d})):[];
 const pBeacon=P(/^Balise d’arrivée/,0,-8),pCrate=P(/^Caisse · blaster/,0,-16),pKit=P(/^Trousse de soin/,0,-52),pPortal=P(/^Porte WARLIKE ONE/,0,-64.7),pShield=P(/^Barrière · porte gardée/,0,-63.4),pArena=P(/^Déclencheur · arène/,0,-30.5),pBoss=P(/^Gardien de la porte/,0,-63),pStart=P(/^Joueur/,0,2);
 const enemySpots=['Drone 1','Drone 2','Marcheur'].map((n,i)=>P(new RegExp('^'+n+'$'),[-5,5,0][i],[-44,-44,-45.5][i]));
 const targetSpots=lay?.tuto.filter(o=>o.tags.includes('warlike-one-target')).map(o=>[o.x,o.z]);
 const scene=new T.Scene();scene.background=new T.Color(0x0b0c1c);scene.fog=new T.Fog(0x16123a,30,120);const anim=[];
 scene.add(new T.HemisphereLight(0xa9b8ff,0x1a1430,1.7));const sun=new T.DirectionalLight(0xffc9e8,1.5);sun.position.set(10,25,8);scene.add(sun);
 // Ciel : dégradé, étoiles et silhouette lointaine de la ville WARLIKE ONE
 const c=document.createElement('canvas');c.width=8;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#04051a');gr.addColorStop(.55,'#1e1648');gr.addColorStop(.7,'#6a2a6a');gr.addColorStop(.78,'#1a1433');gr.addColorStop(1,'#07081a');g.fillStyle=gr;g.fillRect(0,0,8,256);
 const skyT=new T.CanvasTexture(c);skyT.colorSpace=T.SRGBColorSpace;scene.add(new T.Mesh(new T.SphereGeometry(200,32,16),new T.MeshBasicMaterial({map:skyT,side:T.BackSide,fog:false,depthWrite:false})));
 const st=[];for(let i=0;i<600;i++){const a=Math.random()*6.283,e=Math.random()*1.4,R=190;st.push(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(st,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.7,fog:false})));
 for(let i=0;i<40;i++){const x=-90+i*4.6+Math.random()*2,h=10+Math.random()*45;const b=new T.Mesh(new T.BoxGeometry(4,h,4),new T.MeshBasicMaterial({color:i%5===0?0x2a1d55:0x141432,fog:false}));b.position.set(x,h/2-30,-150);scene.add(b)}
 const city=textSprite('WARLIKE ONE',{w:1024,h:192,font:'bold 120px sans-serif',bg:null,fg:'#c9b8ff'});city.position.set(0,28,-150);city.scale.set(40,7.5,1);city.material.fog=false;scene.add(city);

 // Sol : plateformes du kit cyberpunk, rambardes et lumières
 if(lay){scene.add(renderObjects(lay.decor.tuto,{style:o=>/^Rambarde/.test(o.name)?{emissive:'#8276b7',emissiveIntensity:.5}:{}}))}else{const base=new T.Mesh(new T.BoxGeometry(18,.6,74),mat(0x22253d));base.position.set(0,-.35,-31);scene.add(base)}
 const under=new T.Mesh(new T.ConeGeometry(9,16,6),mat(0x15172a,0x3a1d6a,{emissiveIntensity:.3}));under.rotation.x=Math.PI;under.position.set(0,-8.6,-31);under.scale.set(1,1,4);scene.add(under);
 if(!lay)for(let z=1;z>=-65;z-=6)for(const x of[-6,0,6])place(scene,'tuto/platform-4x4.glb',{x,z,fit:6.02});
 if(!lay)for(let z=1;z>=-65;z-=6)for(const x of[-9.2,9.2])place(scene,'tuto/rail-long.glb',{x,z,ry:Math.PI/2,fit:6});
 if(!lay)for(let z=-4;z>=-64;z-=12)for(const x of[-8.6,8.6])place(scene,'tuto/light-square.glb',{x,z,height:.6});

 // Barrières d'énergie entre les zones
 const gates=gatesZ.map((z,i)=>{const m=new T.Mesh(new T.PlaneGeometry(17,4),new T.MeshBasicMaterial({color:0x8a6bff,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false}));m.position.set(0,2,z);scene.add(m);
  const l=textSprite('Objectif suivant verrouillé',{w:1024,h:128,font:'bold 64px sans-serif',bg:null,fg:'#e6dcff'});l.scale.set(7,.9,1);l.position.set(0,4.6,z);scene.add(l);return {m,l,open:false}});
 let opened=0;const openGate=()=>{const gt=gates[opened];if(!gt)return;gt.open=true;opened++};
 anim.push((t,dt)=>gates.forEach((gt,i)=>{if(gt.open){gt.m.material.opacity=Math.max(0,gt.m.material.opacity-dt*.8);gt.l.material.opacity=gt.m.material.opacity*2;gt.m.visible=gt.l.visible=gt.m.material.opacity>0}else gt.m.material.opacity=.28+Math.sin(t/300+i)*.08}));

 // Joueur
 const player=makeFigure(persona);player.position.set(pStart.x,26,pStart.z);scene.add(player);
 const tag=textSprite(name||persona.name,{w:512,h:128,font:'bold 54px sans-serif',bg:null,fg:'#ffffff'});tag.scale.set(2.6,.65,1);scene.add(tag);
 let hp=100,vy=0,dashT=0,dashCd=0,dashDir=new T.Vector3(),landed=false,step=0,shootCd=0,shootAnim=0,hurtAnim=0,pickAnim=0,hasWeapon=false,dead=0;
 const weapon=new T.Group();weapon.visible=false;
 loadModel('tuto/blaster-b.glb').then(gl=>{if(!gl)return;const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(.8/Math.max(sz.x,sz.y,sz.z));weapon.add(w)});
 scene.add(weapon);let hand=null;const findHand=root=>root.traverse(o=>{if(o.name==='Fist.R')hand=o});if(player.userData.root)findHand(player.userData.root);else player.userData.onModel=findHand;
 // L'arme suit la main droite du personnage et pointe toujours vers le viseur.
 const aimQ=new T.Quaternion(),aimE=new T.Euler(0,0,0,'YXZ'),handPos=new T.Vector3();
 function holdWeapon(yaw,pitch){aimE.set(pitch,yaw,0);aimQ.setFromEuler(aimE);weapon.quaternion.copy(aimQ);
  if(hand){hand.getWorldPosition(handPos);weapon.position.copy(handPos)}else weapon.position.copy(player.position).add(new T.Vector3(.4,1.1,-.3).applyAxisAngle(new T.Vector3(0,1,0),yaw))}

 // Zone 1 : balise
 const beacon=new T.Mesh(new T.CylinderGeometry(1.4,1.4,.12,40),new T.MeshBasicMaterial({color:0x45d8ce,transparent:true,opacity:.7}));beacon.position.set(pBeacon.x,.08,pBeacon.z);scene.add(beacon);
 const beam=new T.Mesh(new T.CylinderGeometry(1.4,1.4,14,24,1,true),new T.MeshBasicMaterial({color:0x45d8ce,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));beam.position.set(pBeacon.x,7,pBeacon.z);scene.add(beam);
 // Zone 2 : caisse avec l'arme, et cibles
 const crate={x:pCrate.x,z:pCrate.z};if(!lay||!pCrate.o)place(scene,'tuto/lootbox.glb',{x:crate.x,z:crate.z,fit:1.4});else scene.add(renderObjects([pCrate.o]));const gunShow=new T.Group();gunShow.position.set(crate.x,1.7,crate.z);scene.add(gunShow);
 loadModel('tuto/blaster-b.glb').then(gl=>{if(gl){const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(.9/Math.max(sz.x,sz.y,sz.z));gunShow.add(w)}});
 anim.push(t=>{gunShow.rotation.y=t/700;gunShow.position.y=1.7+Math.sin(t/400)*.1});
 const targets=(targetSpots?.length?targetSpots:[[-5,-24.5],[0,-25.2],[5,-24.5]]).map(([x,z])=>{const o={x,z,y:1.4,r:.9,hp:1,alive:true,kind:'target',obj:new T.Group()};o.obj.position.set(x,0,z);scene.add(o.obj);
  loadModel('tuto/target-large.glb').then(gl=>{if(gl){const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w);w.scale.setScalar(2.2/(b.max.y-b.min.y||1));o.obj.add(w)}});return o});
 // Zone 3 : arène, abris WarLike Originals, ennemis du kit cyberpunk
 if(!lay){place(scene,'warlike/tactical-checkpoint.glb',{x:-6.5,z:-29.5,ry:Math.PI/2,height:2.4});for(const b of ARENA_BLOCKS)place(scene,'warlike/concrete-road-block.glb',{x:b.x,z:b.z,fit:2.6});place(scene,'tuto/sign-corner-hazard.glb',{x:7.6,z:-28,ry:-Math.PI/2,height:2})}
 const enemies=[],orbs=[];let fightStarted=false,bossSpawned=false,boss=null;
 async function spawnEnemy(kind,x,z){const gl=await loadModel('tuto/'+({drone:'enemy-flying-gun',walker:'enemy-2legs',boss:'enemy-large-gun'})[kind]+'.glb');const root=gl?cloneSkinned(gl.scene):new T.Mesh(new T.SphereGeometry(.6),mat(0xff3355,0xff3355));
  if(gl){const b=new T.Box3().setFromObject(root);root.scale.setScalar(({drone:1.4,walker:2,boss:3.4})[kind]/(b.max.y-b.min.y||1));root.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.frustumCulled=false}})}
  const holder=new T.Group();holder.add(root);holder.position.set(x,kind==='drone'?1.2:0,z);scene.add(holder);
  const mixer=gl?new T.AnimationMixer(root):null,acts={};if(gl)for(const cl of gl.animations)acts[cl.name]=mixer.clipAction(cl);let cur=null;const play=n=>{const a=acts[n];if(!a||a===cur)return;a.reset().fadeIn(.15).play();cur?.fadeOut(.15);cur=a};play(kind==='drone'?'Idle':'Walk');
  const hp0=({drone:3,walker:4,boss:14})[kind],e={kind,holder,root,mixer,play,x,z,y:({drone:1.8,walker:1.2,boss:2})[kind],hp:hp0,max:hp0,r:({drone:.8,walker:.9,boss:1.7})[kind],alive:true,cd:1.5+Math.random(),flash:0,dying:0};
  const bg=new T.Sprite(new T.SpriteMaterial({color:0x1a1430,depthTest:false})),fg=new T.Sprite(new T.SpriteMaterial({color:0xff4d6d,depthTest:false}));const top=({drone:1.6,walker:2.6,boss:4})[kind];
  for(const sp of[bg,fg]){sp.center.set(0,.5);sp.position.set(-.6,top,0);sp.scale.set(1.2,.12,1);holder.add(sp)}bg.renderOrder=9;fg.renderOrder=10;bg.scale.set(1.24,.17,1);bg.position.x=-.62;e.bar={bg,fg};
  enemies.push(e);return e}
 // Zone 4 : trousse de soin
 const kit=new T.Group();kit.position.set(pKit.x,1,pKit.z);scene.add(kit);let kitTaken=false;
 loadModel('tuto/pickup-health.glb').then(gl=>{if(gl){const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(1.1/Math.max(sz.x,sz.y,sz.z));kit.add(w)}});
 const kitGlow=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.08,32),new T.MeshBasicMaterial({color:0x5dff9a,transparent:true,opacity:.5}));kitGlow.position.set(pKit.x,.08,pKit.z);scene.add(kitGlow);
 anim.push(t=>{kit.rotation.y=t/600;kit.position.y=1+Math.sin(t/350)*.15});
 // Zone 5 : la porte WARLIKE ONE
 const portalZ=pPortal.z+.2,portalX=pPortal.x;if(!lay||!pPortal.o)place(scene,'tuto/door.glb',{x:portalX,z:portalZ-.2,height:5.2});else scene.add(renderObjects([pPortal.o]));
 const portal=new T.Mesh(new T.PlaneGeometry(3.6,4.4),new T.MeshBasicMaterial({color:0xc9b8ff,transparent:true,opacity:.55,side:T.DoubleSide}));portal.position.set(portalX,2.3,portalZ+.2);scene.add(portal);
 const pl=textSprite('WARLIKE ONE · HUB',{w:1024,h:160,font:'bold 90px sans-serif',bg:null,fg:'#ffffff'});pl.scale.set(6,.95,1);pl.position.set(portalX,6.4,portalZ);scene.add(pl);
 const plight=new T.PointLight(0xc9b8ff,25,14,1.5);plight.position.set(portalX,3,portalZ+2);scene.add(plight);
 const barrier=new T.Mesh(new T.PlaneGeometry(17,4.5),new T.MeshBasicMaterial({color:0xff3d7a,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false}));barrier.position.set(pShield.x,2.2,pShield.z);scene.add(barrier);
 anim.push(t=>{portal.material.opacity=.45+Math.sin(t/250)*.15;barrier.material.opacity=.22+Math.sin(t/200)*.08});

 // Tirs : traçante, éclair, impacts
 const tracerMat=new T.LineBasicMaterial({color:0xffe08a,transparent:true});const tracers=[];
 const live=()=>[...targets.filter(t=>t.alive),...enemies.filter(e=>e.alive)];
 function fire(ray,yaw){if(!hasWeapon||shootCd>0)return;shootCd=.22;shootAnim=.35;sfx.shoot();
  const from=new T.Vector3(0,.06,-.36).applyQuaternion(weapon.quaternion).add(weapon.position);
  const hit=ray?rayTarget(ray.origin,ray.direction,live()):pickTarget(from,yaw,live());
  const to=hit?new T.Vector3(hit.x,hit.y,hit.z):ray?ray.origin.clone().addScaledVector(ray.direction,40):from.clone().add(new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)).multiplyScalar(30));
  const geo=new T.BufferGeometry().setFromPoints([from,to]);const line=new T.Line(geo,tracerMat.clone());scene.add(line);tracers.push({line,life:.09});
  const spark=new T.Mesh(new T.SphereGeometry(hit?.22:.12,8,6),new T.MeshBasicMaterial({color:hit?0xffd27a:0x8fb7ff}));spark.position.copy(to);scene.add(spark);tracers.push({line:spark,life:.12});
  const muzzle=new T.Mesh(new T.SphereGeometry(.14,8,6),new T.MeshBasicMaterial({color:0xfff2b0}));muzzle.position.copy(from);scene.add(muzzle);tracers.push({line:muzzle,life:.05});
  if(hit){hit.hp--;sfx.hit();hud.hitmark?.(hit.hp<=0);if(hit.kind==='target'){if(hit.hp<=0){hit.alive=false;hit.fall=0}}else{hit.flash=.12;if(hit.hp<=0){hit.alive=false;hit.dying=1.4;hit.play(hit.kind==='drone'?'Dead':'Death')}}}}

 function ghost(){for(let i=0;i<3;i++){const r=new T.Mesh(new T.RingGeometry(.35,.55,24),new T.MeshBasicMaterial({color:0xc9b8ff,transparent:true,opacity:.7,side:T.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.set(player.position.x,player.position.y+.1+i*.6,player.position.z);scene.add(r);tracers.push({line:r,life:.25+i*.05,grow:true})}}
 function damage(n){if(dead>0||dashT>0)return;hp=Math.max(0,hp-n);hurtAnim=.4;hud.hurt();sfx.hurt();hud.hp(hp);if(hp<=0){dead=1.5;hud.toast('Tu es tombé·e. Retour à l’entrée de l’arène, santé restaurée.')}}
 function setStep(i){step=i;hud.steps(STEPS,step);if([1,3,4,5].includes(i)){openGate();sfx.gate()}if(i===5)hud.toast('La porte est gardée. Prépare-toi.')}
 const secrets=createSecrets(scene,'tuto',{hud});
 hud.steps(STEPS,0);hud.hp(hp);hud.weapon(false);
 // Vérification visuelle : #qa=N démarre directement à l'étape N (outil de développement).
 if(qa>0){landed=true;player.position.y=0;beam.visible=beacon.visible=false;if(qa>=2){hasWeapon=true;weapon.visible=true;gunShow.visible=false;hud.weapon(true)}
  for(let i=1;i<=qa;i++)setStep(i);if(qa>=4)targets.forEach(tg=>{tg.alive=false;tg.fall=1;tg.obj.rotation.x=-Math.PI/2});player.position.set(0,0,[2,-10,-20,-30,-45,-58.5,-60][qa]??0)}

 function update(dt,t,input){const p=player.position;
  // Atterrissage
  if(!landed){p.y=Math.max(0,p.y-dt*14);if(p.y===0){vy=0;landed=true;hud.toast('Bienvenue dans WARLIKE ONE. Termine l’entraînement pour ouvrir la porte du hub.')}}
  if(dead>0){dead-=dt;if(dead<=0){hp=100;hud.hp(hp);p.set(pArena.x,0,pArena.z+1.5);orbs.forEach(o=>scene.remove(o.m));orbs.length=0}}
  // Déplacement
  const blocks=[...otherSolids,...(step>=3?arenaBlocks:[]),...(step<6?[{x:pShield.x,z:pShield.z,w:17,d:.4}]:[])];const v=new T.Vector3(input.s,0,-input.f);if(v.lengthSq()>0)v.normalize();v.applyAxisAngle(new T.Vector3(0,1,0),input.yaw).multiplyScalar((input.sprint?9:6.5)*dt);
  dashCd-=dt;if(input.dash&&dashCd<=0&&landed&&dead<=0){dashT=.2;dashCd=.9;dashDir.set(input.s,0,-input.f);if(dashDir.lengthSq()===0)dashDir.set(0,0,-1);dashDir.normalize().applyAxisAngle(new T.Vector3(0,1,0),input.yaw);sfx.dash();ghost()}
  if(dashT>0){dashT-=dt;v.copy(dashDir).multiplyScalar(24*dt)}
  if(landed){if(input.jump&&p.y===0)vy=7.2;vy-=20*dt;p.y=Math.max(0,p.y+vy*dt);if(p.y===0)vy=Math.max(0,vy)}
  if(landed&&dead<=0){if(tutoWalkable(p.x+v.x,p.z,opened,blocks,gatesZ,bounds))p.x+=v.x;if(tutoWalkable(p.x,p.z+v.z,opened,blocks,gatesZ,bounds))p.z+=v.z}
  player.rotation.y=input.yaw;tag.position.set(p.x,p.y+2.85,p.z);
  shootCd-=dt;shootAnim-=dt;holdWeapon(input.yaw,input.pitch||0);hurtAnim-=dt;pickAnim-=dt;if(input.shoot)fire(input.ray,input.yaw);if(hasWeapon&&input.ray)hud.aim?.(!!rayTarget(input.ray.origin,input.ray.direction,live()));
  const moving=(input.f||input.s)&&landed;player.userData.setMotion(pickAnim>0?'PickUp':hurtAnim>0?'RecieveHit':shootAnim>0?'Shoot_OneHanded':moving?'Run':hasWeapon?'Aim':'Idle');
  // Objectifs
  if(step===0&&landed&&Math.hypot(p.x-pBeacon.x,p.z-pBeacon.z)<1.6){setStep(1);beam.visible=beacon.visible=false}
  const nearCrate=step===1&&Math.hypot(p.x-crate.x,p.z-crate.z)<2.4;const sec=secrets.update(dt,t,p,input.use&&!nearCrate);hud.prompt(nearCrate?'E · Prendre le blaster':sec.prompt||(dist2Portal()<4&&step===6?'Avance dans la porte':''));
  if(nearCrate&&input.use){sfx.pickup();hasWeapon=true;weapon.visible=true;gunShow.visible=false;pickAnim=.9;hud.weapon(true);hud.toast('Blaster équipé. Tire avec clic gauche ou F.');setStep(2)}
  for(const tg of targets)if(!tg.alive&&tg.fall!==undefined&&tg.fall<1){tg.fall=Math.min(1,tg.fall+dt*3);tg.obj.rotation.x=-tg.fall*Math.PI/2}
  if(step===2&&targets.every(tg=>!tg.alive)){setStep(3);hud.toast('Bien visé ! L’arène est ouverte.')}
  if(step===3&&!fightStarted&&p.z<pArena.z+1){fightStarted=true;spawnEnemy('drone',enemySpots[0].x,enemySpots[0].z);spawnEnemy('drone',enemySpots[1].x,enemySpots[1].z);spawnEnemy('walker',enemySpots[2].x,enemySpots[2].z);hud.toast('Attention : deux drones et un marcheur !')}
  if(step===3&&fightStarted&&enemies.length===3&&enemies.every(e=>!e.alive&&e.kind!=='boss')){setStep(4);hud.toast(hp<100?'Arène nettoyée. Va te soigner.':'Arène nettoyée sans une égratignure ! Prends quand même la trousse.')}
  if(step===4&&!kitTaken&&Math.hypot(p.x-pKit.x,p.z-pKit.z)<1.4){kitTaken=true;kit.visible=kitGlow.visible=false;hp=100;sfx.heal();hud.hp(hp);hud.healed();setStep(5)}
  if(step===5&&!bossSpawned&&p.z<pShield.z+5.4){bossSpawned=true;spawnEnemy('boss',pBoss.x,pBoss.z).then(b=>{boss=b});hud.toast('Le gardien de la porte se réveille !')}
  if(step===5&&boss){hud.boss(boss.alive?boss.hp/boss.max:0,'Gardien de la porte');if(!boss.alive){setStep(6);barrier.visible=false;hud.boss(null);hud.toast('Le gardien est tombé. La porte WARLIKE ONE est ouverte.')}}
  if(step===6&&Math.abs(p.x-portalX)<1.8&&p.z<portalZ+1.2){step=7;hud.steps(STEPS,7);player.userData.setMotion('Victory');onDone()}
  // Ennemis
  for(const e of enemies){e.mixer?.update(dt);const h=e.holder;
   if(!e.alive){e.dying-=dt;if(e.dying<.6)h.position.y-=dt*2;if(e.dying<=0&&h.parent)scene.remove(h);continue}
   if(e.flash>0){e.flash-=dt;e.root.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.setHex(e.flash>0?0xff4444:0x000000)})}
   const dx=p.x-h.position.x,dz=p.z-h.position.z,d=Math.hypot(dx,dz);h.rotation.y=Math.atan2(dx,dz);e.cd-=dt;
   e.bar.fg.scale.x=1.2*Math.max(0,e.hp/e.max);e.bar.bg.visible=e.bar.fg.visible=e.alive;
   if(e.kind==='boss'){h.position.x=Math.sin(t/1400)*5;e.play(e.cd>1.2?'Shoot':'Walk');if(e.cd<=0&&dead<=0){e.cd=1.9;for(const a of[-.28,0,.28]){const m=new T.Mesh(new T.SphereGeometry(.26,10,8),new T.MeshBasicMaterial({color:0xff8a3d}));m.position.set(h.position.x,2.4,h.position.z);scene.add(m);const dir=new T.Vector3(p.x,1.3,p.z).sub(m.position).normalize().applyAxisAngle(new T.Vector3(0,1,0),a);orbs.push({m,dir,life:4,dmg:11})}}}
   else if(e.kind==='drone'){const want=d>8?1:d<5.5?-1:0,side=Math.sin(t/900+h.position.x);h.position.x+=(dx/d*want+(-dz/d)*side*.6)*2.4*dt;h.position.z+=(dz/d*want+(dx/d)*side*.6)*2.4*dt;h.position.y=1.2+Math.sin(t/400+h.position.x)*.25;e.play(want?'Run':'Idle');
    if(e.cd<=0&&d<16&&dead<=0){e.cd=2.7;e.play('Shoot');const m=new T.Mesh(new T.SphereGeometry(.2,10,8),new T.MeshBasicMaterial({color:0xff3d7a}));m.position.set(h.position.x,h.position.y+.6,h.position.z);scene.add(m);const dir=new T.Vector3(p.x,1.3,p.z).sub(m.position).normalize();orbs.push({m,dir,life:3})}}
   else{if(d>1.5){h.position.x+=dx/d*2.5*dt;h.position.z+=dz/d*2.5*dt;e.play('Walk')}else if(e.cd<=0&&dead<=0){e.cd=1.5;e.play('Attack');damage(8)}}
   h.position.x=Math.max(bounds.minX+.4,Math.min(bounds.maxX-.4,h.position.x));if(e.kind!=='boss')h.position.z=Math.max(gatesZ[2]+1,Math.min(gatesZ[1]-1,h.position.z));e.x=h.position.x;e.z=h.position.z;e.y=h.position.y+({drone:.5,walker:1,boss:1.8})[e.kind]}
  for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];o.m.position.addScaledVector(o.dir,9*dt);o.life-=dt;const hitMe=o.m.position.distanceTo(new T.Vector3(p.x,1.3,p.z))<.75;if(hitMe)damage(o.dmg||9);if(hitMe||o.life<=0){scene.remove(o.m);orbs.splice(i,1)}}
  for(let i=tracers.length-1;i>=0;i--){const tr=tracers[i];tr.life-=dt;if(tr.grow){tr.line.scale.multiplyScalar(1+dt*4);tr.line.material.opacity=Math.max(0,tr.line.material.opacity-dt*3)}if(tr.life<=0){scene.remove(tr.line);tracers.splice(i,1)}}
  anim.forEach(f=>f(t,dt))}
 const dist2Portal=()=>Math.hypot(player.position.x-portalX,player.position.z-portalZ);
 return {scene,player,update,get step(){return step},dispose(){player.userData.dispose?.();for(const e of enemies)e.mixer?.stopAllAction()}}}
