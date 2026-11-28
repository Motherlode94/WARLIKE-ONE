import * as T from 'three';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {makeFigure,textSprite,mat} from './figure.js';
import {loadModel,place} from './models.js';
import {createSecrets} from './discoveries.js';
import {sfx} from './sfx.js';

// Monde tutoriel de WARLIKE ONE : un couloir suspendu en cinq zones, fermées par des barrières
// d'énergie qui s'ouvrent quand l'objectif de la zone est atteint.
export const STEPS=[
 {id:'move',title:'Se déplacer',hint:'Avance jusqu’à la balise avec ZQSD, WASD ou les flèches. Clique dans la vue pour tourner avec la souris.'},
 {id:'weapon',title:'Récupérer une arme',hint:'Approche-toi de la caisse et appuie sur E pour prendre le blaster.'},
 {id:'aim',title:'Viser et tirer',hint:'Vise les trois cibles et tire : clic gauche ou F.'},
 {id:'fight',title:'Se défendre',hint:'Des drones arrivent. Élimine-les et esquive leurs tirs en bougeant.'},
 {id:'heal',title:'Se soigner',hint:'Ramasse la trousse verte pour récupérer ta santé.'},
 {id:'portal',title:'Entrer dans le hub',hint:'Passe la porte WARLIKE ONE pour rejoindre la ville.'}];
export const GATES=[-12,-27,-47,-57];
export const BOUNDS={minX:-8.4,maxX:8.4,minZ:-67,maxZ:4.5};

// Collisions du tutoriel : bords, barrières encore fermées, obstacles.
export function tutoWalkable(x,z,open=0,blocks=[]){if(x<BOUNDS.minX||x>BOUNDS.maxX||z<BOUNDS.minZ||z>BOUNDS.maxZ)return false;
 for(let i=open;i<GATES.length;i++)if(z<GATES[i]+.6)return false;return !blocks.some(b=>Math.abs(x-b.x)<b.w/2+.4&&Math.abs(z-b.z)<b.d/2+.4)}

// Choix de la cible : la plus proche dans un cône de visée devant le joueur.
export function pickTarget(from,yaw,targets,{cone=.24,range=32}={}){const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let best=null,bd=Infinity;
 for(const t of targets){const dx=t.x-from.x,dz=t.z-from.z,d=Math.hypot(dx,dz);if(d>range||d<.2)continue;const ang=Math.acos(Math.max(-1,Math.min(1,(dx*fx+dz*fz)/d)));if(ang<cone&&d<bd){bd=d;best=t}}return best}

const ARENA_BLOCKS=[{x:-4.5,z:-35,w:2.6,d:1},{x:4.5,z:-38,w:2.6,d:1},{x:0,z:-41.5,w:2.6,d:1}];

export function createTutorial({persona,name,hud,onDone,qa=0}){
 const scene=new T.Scene();scene.background=new T.Color(0x0b0c1c);scene.fog=new T.Fog(0x16123a,30,120);const anim=[];
 scene.add(new T.HemisphereLight(0xa9b8ff,0x1a1430,1.7));const sun=new T.DirectionalLight(0xffc9e8,1.5);sun.position.set(10,25,8);scene.add(sun);
 // Ciel : dégradé, étoiles et silhouette lointaine de la ville WARLIKE ONE
 const c=document.createElement('canvas');c.width=8;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#04051a');gr.addColorStop(.55,'#1e1648');gr.addColorStop(.7,'#6a2a6a');gr.addColorStop(.78,'#1a1433');gr.addColorStop(1,'#07081a');g.fillStyle=gr;g.fillRect(0,0,8,256);
 const skyT=new T.CanvasTexture(c);skyT.colorSpace=T.SRGBColorSpace;scene.add(new T.Mesh(new T.SphereGeometry(200,32,16),new T.MeshBasicMaterial({map:skyT,side:T.BackSide,fog:false,depthWrite:false})));
 const st=[];for(let i=0;i<600;i++){const a=Math.random()*6.283,e=Math.random()*1.4,R=190;st.push(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R)}const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(st,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.7,fog:false})));
 for(let i=0;i<40;i++){const x=-90+i*4.6+Math.random()*2,h=10+Math.random()*45;const b=new T.Mesh(new T.BoxGeometry(4,h,4),new T.MeshBasicMaterial({color:i%5===0?0x2a1d55:0x141432,fog:false}));b.position.set(x,h/2-30,-150);scene.add(b)}
 const city=textSprite('WARLIKE ONE',{w:1024,h:192,font:'bold 120px sans-serif',bg:null,fg:'#c9b8ff'});city.position.set(0,28,-150);city.scale.set(40,7.5,1);city.material.fog=false;scene.add(city);

 // Sol : plateformes du kit cyberpunk, rambardes et lumières
 const base=new T.Mesh(new T.BoxGeometry(18,.6,74),mat(0x22253d));base.position.set(0,-.35,-31);scene.add(base);
 const under=new T.Mesh(new T.ConeGeometry(9,16,6),mat(0x15172a,0x3a1d6a,{emissiveIntensity:.3}));under.rotation.x=Math.PI;under.position.set(0,-8.6,-31);under.scale.set(1,1,4);scene.add(under);
 for(let z=1;z>=-65;z-=6)for(const x of[-6,0,6])place(scene,'tuto/platform-4x4.glb',{x,z,fit:6.02});
 for(let z=1;z>=-65;z-=6)for(const x of[-9.2,9.2])place(scene,'tuto/rail-long.glb',{x,z,ry:Math.PI/2,fit:6});
 for(let z=-4;z>=-64;z-=12)for(const x of[-8.6,8.6])place(scene,'tuto/light-square.glb',{x,z,height:.6});

 // Barrières d'énergie entre les zones
 const gates=GATES.map((z,i)=>{const m=new T.Mesh(new T.PlaneGeometry(17,4),new T.MeshBasicMaterial({color:0x8a6bff,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false}));m.position.set(0,2,z);scene.add(m);
  const l=textSprite('Objectif suivant verrouillé',{w:1024,h:128,font:'bold 64px sans-serif',bg:null,fg:'#e6dcff'});l.scale.set(7,.9,1);l.position.set(0,4.6,z);scene.add(l);return {m,l,open:false}});
 let opened=0;const openGate=()=>{const gt=gates[opened];if(!gt)return;gt.open=true;opened++};
 anim.push((t,dt)=>gates.forEach((gt,i)=>{if(gt.open){gt.m.material.opacity=Math.max(0,gt.m.material.opacity-dt*.8);gt.l.material.opacity=gt.m.material.opacity*2;gt.m.visible=gt.l.visible=gt.m.material.opacity>0}else gt.m.material.opacity=.28+Math.sin(t/300+i)*.08}));

 // Joueur
 const player=makeFigure(persona);player.position.set(0,26,2);scene.add(player);
 const tag=textSprite(name||persona.name,{w:512,h:128,font:'bold 54px sans-serif',bg:null,fg:'#ffffff'});tag.scale.set(2.6,.65,1);scene.add(tag);
 let hp=100,landed=false,step=0,shootCd=0,shootAnim=0,hurtAnim=0,pickAnim=0,hasWeapon=false,dead=0;
 const weapon=new T.Group();weapon.visible=false;
 loadModel('tuto/blaster-b.glb').then(gl=>{if(!gl)return;const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(.62/Math.max(sz.x,sz.y,sz.z));weapon.add(w)});
 const attachWeapon=root=>{let hand=null;root.traverse(o=>{if(o.name==='Fist.R')hand=o});if(hand){hand.add(weapon);weapon.position.set(0,.0,.0);weapon.rotation.set(-Math.PI/2,0,0);weapon.scale.setScalar(1/root.scale.x)}else{player.add(weapon);weapon.position.set(.32,1.25,-.45)}};
 if(player.userData.root)attachWeapon(player.userData.root);else player.userData.onModel=attachWeapon;

 // Zone 1 : balise
 const beacon=new T.Mesh(new T.CylinderGeometry(1.4,1.4,.12,40),new T.MeshBasicMaterial({color:0x45d8ce,transparent:true,opacity:.7}));beacon.position.set(0,.08,-8);scene.add(beacon);
 const beam=new T.Mesh(new T.CylinderGeometry(1.4,1.4,14,24,1,true),new T.MeshBasicMaterial({color:0x45d8ce,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));beam.position.set(0,7,-8);scene.add(beam);
 // Zone 2 : caisse avec l'arme, et cibles
 const crate={x:0,z:-16};place(scene,'tuto/lootbox.glb',{x:crate.x,z:crate.z,fit:1.4});const gunShow=new T.Group();gunShow.position.set(0,1.7,-16);scene.add(gunShow);
 loadModel('tuto/blaster-b.glb').then(gl=>{if(gl){const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(.9/Math.max(sz.x,sz.y,sz.z));gunShow.add(w)}});
 anim.push(t=>{gunShow.rotation.y=t/700;gunShow.position.y=1.7+Math.sin(t/400)*.1});
 const targets=[[-5,-24.5],[0,-25.2],[5,-24.5]].map(([x,z])=>{const o={x,z,y:1.6,hp:1,alive:true,kind:'target',obj:new T.Group()};o.obj.position.set(x,0,z);scene.add(o.obj);
  loadModel('tuto/target-large.glb').then(gl=>{if(gl){const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w);w.scale.setScalar(2.2/(b.max.y-b.min.y||1));o.obj.add(w)}});return o});
 // Zone 3 : arène, abris WarLike Originals, ennemis du kit cyberpunk
 place(scene,'warlike/tactical-checkpoint.glb',{x:-6.5,z:-29.5,ry:Math.PI/2,height:2.4});
 for(const b of ARENA_BLOCKS)place(scene,'warlike/concrete-road-block.glb',{x:b.x,z:b.z,fit:2.6});
 place(scene,'tuto/sign-corner-hazard.glb',{x:7.6,z:-28,ry:-Math.PI/2,height:2});
 const enemies=[],orbs=[];let fightStarted=false;
 async function spawnEnemy(kind,x,z){const gl=await loadModel('tuto/'+(kind==='drone'?'enemy-flying-gun':'enemy-2legs')+'.glb');const root=gl?cloneSkinned(gl.scene):new T.Mesh(new T.SphereGeometry(.6),mat(0xff3355,0xff3355));
  if(gl){const b=new T.Box3().setFromObject(root);root.scale.setScalar((kind==='drone'?1.4:2)/(b.max.y-b.min.y||1));root.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.frustumCulled=false}})}
  const holder=new T.Group();holder.add(root);holder.position.set(x,kind==='drone'?1.2:0,z);scene.add(holder);
  const mixer=gl?new T.AnimationMixer(root):null,acts={};if(gl)for(const cl of gl.animations)acts[cl.name]=mixer.clipAction(cl);let cur=null;const play=n=>{const a=acts[n];if(!a||a===cur)return;a.reset().fadeIn(.15).play();cur?.fadeOut(.15);cur=a};play(kind==='drone'?'Idle':'Walk');
  const e={kind,holder,root,mixer,play,x,z,y:kind==='drone'?1.8:1.2,hp:kind==='drone'?3:4,alive:true,cd:1.5+Math.random(),flash:0,dying:0};enemies.push(e);return e}
 // Zone 4 : trousse de soin
 const kit=new T.Group();kit.position.set(0,1,-52);scene.add(kit);let kitTaken=false;
 loadModel('tuto/pickup-health.glb').then(gl=>{if(gl){const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(1.1/Math.max(sz.x,sz.y,sz.z));kit.add(w)}});
 const kitGlow=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.08,32),new T.MeshBasicMaterial({color:0x5dff9a,transparent:true,opacity:.5}));kitGlow.position.set(0,.08,-52);scene.add(kitGlow);
 anim.push(t=>{kit.rotation.y=t/600;kit.position.y=1+Math.sin(t/350)*.15});
 // Zone 5 : la porte WARLIKE ONE
 const portalZ=-64.5;place(scene,'tuto/door.glb',{x:0,z:portalZ-.2,height:5.2});
 const portal=new T.Mesh(new T.PlaneGeometry(3.6,4.4),new T.MeshBasicMaterial({color:0xc9b8ff,transparent:true,opacity:.55,side:T.DoubleSide}));portal.position.set(0,2.3,portalZ+.2);scene.add(portal);
 const pl=textSprite('WARLIKE ONE · HUB',{w:1024,h:160,font:'bold 90px sans-serif',bg:null,fg:'#ffffff'});pl.scale.set(6,.95,1);pl.position.set(0,6.4,portalZ);scene.add(pl);
 const plight=new T.PointLight(0xc9b8ff,25,14,1.5);plight.position.set(0,3,portalZ+2);scene.add(plight);
 anim.push(t=>{portal.material.opacity=.45+Math.sin(t/250)*.15});

 // Tirs : traçante, éclair, impacts
 const tracerMat=new T.LineBasicMaterial({color:0xffe08a,transparent:true});const tracers=[];
 function fire(yaw){if(!hasWeapon||shootCd>0)return;shootCd=.28;shootAnim=.35;sfx.shoot();
  const from=new T.Vector3(player.position.x-Math.cos(yaw)*.3,1.35,player.position.z+Math.sin(yaw)*.3),live=[...targets.filter(t=>t.alive),...enemies.filter(e=>e.alive)];
  const hit=pickTarget(from,yaw,live);const to=hit?new T.Vector3(hit.x,hit.y,hit.z):from.clone().add(new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)).multiplyScalar(30));
  const geo=new T.BufferGeometry().setFromPoints([from,to]);const line=new T.Line(geo,tracerMat.clone());scene.add(line);tracers.push({line,life:.09});
  const spark=new T.Mesh(new T.SphereGeometry(.18,8,6),new T.MeshBasicMaterial({color:0xffd27a}));spark.position.copy(to);scene.add(spark);tracers.push({line:spark,life:.12});
  if(hit){hit.hp--;sfx.hit();if(hit.kind==='target'){if(hit.hp<=0){hit.alive=false;hit.fall=0}}else{hit.flash=.12;if(hit.hp<=0){hit.alive=false;hit.dying=1.4;hit.play(hit.kind==='drone'?'Dead':'Death')}}}}

 function damage(n){if(dead>0)return;hp=Math.max(0,hp-n);hurtAnim=.4;hud.hurt();sfx.hurt();hud.hp(hp);if(hp<=0){dead=1.5;hud.toast('Tu es tombé·e. Retour à l’entrée de l’arène, santé restaurée.')}}
 function setStep(i){step=i;hud.steps(STEPS,step);if([1,3,4,5].includes(i)){openGate();sfx.gate()}}
 const secrets=createSecrets(scene,'tuto',{hud});
 hud.steps(STEPS,0);hud.hp(hp);hud.weapon(false);
 // Vérification visuelle : #qa=N démarre directement à l'étape N (outil de développement).
 if(qa>0){landed=true;player.position.y=0;beam.visible=beacon.visible=false;if(qa>=2){hasWeapon=true;weapon.visible=true;gunShow.visible=false;hud.weapon(true)}
  for(let i=1;i<=qa;i++)setStep(i);if(qa>=4)targets.forEach(tg=>{tg.alive=false;tg.fall=1;tg.obj.rotation.x=-Math.PI/2});player.position.set(0,0,[2,-10,-20,-30,-45,-55][qa]??0)}

 function update(dt,t,input){const p=player.position;
  // Atterrissage
  if(!landed){p.y=Math.max(0,p.y-dt*14);if(p.y===0){landed=true;hud.toast('Bienvenue dans WARLIKE ONE. Termine l’entraînement pour ouvrir la porte du hub.')}}
  if(dead>0){dead-=dt;if(dead<=0){hp=100;hud.hp(hp);p.set(0,0,-29);orbs.forEach(o=>scene.remove(o.m));orbs.length=0}}
  // Déplacement
  const blocks=step>=3?ARENA_BLOCKS:[];const v=new T.Vector3(input.s,0,-input.f);if(v.lengthSq()>0)v.normalize();v.applyAxisAngle(new T.Vector3(0,1,0),input.yaw).multiplyScalar(6.5*dt);
  if(landed&&dead<=0){if(tutoWalkable(p.x+v.x,p.z,opened,blocks))p.x+=v.x;if(tutoWalkable(p.x,p.z+v.z,opened,blocks))p.z+=v.z}
  player.rotation.y=input.yaw;tag.position.set(p.x,p.y+2.85,p.z);
  shootCd-=dt;shootAnim-=dt;hurtAnim-=dt;pickAnim-=dt;if(input.shoot)fire(input.yaw);
  const moving=(input.f||input.s)&&landed;player.userData.setMotion(pickAnim>0?'PickUp':hurtAnim>0?'RecieveHit':shootAnim>0?'Shoot_OneHanded':moving?'Run':'Idle');
  // Objectifs
  if(step===0&&landed&&Math.hypot(p.x-0,p.z+8)<1.6){setStep(1);beam.visible=beacon.visible=false}
  const nearCrate=step===1&&Math.hypot(p.x-crate.x,p.z-crate.z)<2.4;const sec=secrets.update(dt,t,p,input.use&&!nearCrate);hud.prompt(nearCrate?'E · Prendre le blaster':sec.prompt||(dist2Portal()<4&&step===5?'Avance dans la porte':''));
  if(nearCrate&&input.use){sfx.pickup();hasWeapon=true;weapon.visible=true;gunShow.visible=false;pickAnim=.9;hud.weapon(true);hud.toast('Blaster équipé. Tire avec clic gauche ou F.');setStep(2)}
  for(const tg of targets)if(!tg.alive&&tg.fall!==undefined&&tg.fall<1){tg.fall=Math.min(1,tg.fall+dt*3);tg.obj.rotation.x=-tg.fall*Math.PI/2}
  if(step===2&&targets.every(tg=>!tg.alive)){setStep(3);hud.toast('Bien visé ! L’arène est ouverte.')}
  if(step===3&&!fightStarted&&p.z<-29.5){fightStarted=true;spawnEnemy('drone',-5,-44);spawnEnemy('drone',5,-44);spawnEnemy('walker',0,-45.5);hud.toast('Attention : deux drones et un marcheur !')}
  if(step===3&&fightStarted&&enemies.length===3&&enemies.every(e=>!e.alive)){setStep(4);hud.toast(hp<100?'Arène nettoyée. Va te soigner.':'Arène nettoyée sans une égratignure ! Prends quand même la trousse.')}
  if(step===4&&!kitTaken&&Math.hypot(p.x-0,p.z+52)<1.4){kitTaken=true;kit.visible=kitGlow.visible=false;hp=100;sfx.heal();hud.hp(hp);hud.healed();hud.toast('Santé restaurée.');setStep(5)}
  if(step===5&&Math.abs(p.x)<1.8&&p.z<portalZ+1.2){step=6;hud.steps(STEPS,6);player.userData.setMotion('Victory');onDone()}
  // Ennemis
  for(const e of enemies){e.mixer?.update(dt);const h=e.holder;
   if(!e.alive){e.dying-=dt;if(e.dying<.6)h.position.y-=dt*2;if(e.dying<=0&&h.parent)scene.remove(h);continue}
   if(e.flash>0){e.flash-=dt;e.root.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.setHex(e.flash>0?0xff4444:0x000000)})}
   const dx=p.x-h.position.x,dz=p.z-h.position.z,d=Math.hypot(dx,dz);h.rotation.y=Math.atan2(dx,dz);e.cd-=dt;
   if(e.kind==='drone'){const want=d>8?1:d<5.5?-1:0,side=Math.sin(t/900+h.position.x);h.position.x+=(dx/d*want+(-dz/d)*side*.6)*2.4*dt;h.position.z+=(dz/d*want+(dx/d)*side*.6)*2.4*dt;h.position.y=1.2+Math.sin(t/400+h.position.x)*.25;e.play(want?'Run':'Idle');
    if(e.cd<=0&&d<16&&dead<=0){e.cd=2.2;e.play('Shoot');const m=new T.Mesh(new T.SphereGeometry(.2,10,8),new T.MeshBasicMaterial({color:0xff3d7a}));m.position.set(h.position.x,h.position.y+.6,h.position.z);scene.add(m);const dir=new T.Vector3(p.x,1.3,p.z).sub(m.position).normalize();orbs.push({m,dir,life:3})}}
   else{if(d>1.5){h.position.x+=dx/d*2.5*dt;h.position.z+=dz/d*2.5*dt;e.play('Walk')}else if(e.cd<=0&&dead<=0){e.cd=1.3;e.play('Attack');damage(12)}}
   h.position.x=Math.max(-8,Math.min(8,h.position.x));h.position.z=Math.max(-46,Math.min(-28,h.position.z));e.x=h.position.x;e.z=h.position.z;e.y=h.position.y+(e.kind==='drone'?.5:1)}
  for(let i=orbs.length-1;i>=0;i--){const o=orbs[i];o.m.position.addScaledVector(o.dir,9*dt);o.life-=dt;const hitMe=o.m.position.distanceTo(new T.Vector3(p.x,1.3,p.z))<.75;if(hitMe)damage(15);if(hitMe||o.life<=0){scene.remove(o.m);orbs.splice(i,1)}}
  for(let i=tracers.length-1;i>=0;i--){const tr=tracers[i];tr.life-=dt;if(tr.life<=0){scene.remove(tr.line);tracers.splice(i,1)}}
  anim.forEach(f=>f(t,dt))}
 const dist2Portal=()=>Math.hypot(player.position.x,player.position.z-portalZ);
 return {scene,player,update,get step(){return step},dispose(){player.userData.dispose?.();for(const e of enemies)e.mixer?.stopAllAction()}}}
