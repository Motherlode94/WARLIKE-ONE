import * as T from 'three';
import {SECRETS,LORE} from './world.js';
import {loadModel,place} from './models.js';
import {textSprite,makeFigure} from './figure.js';
import {sfx} from './sfx.js';

// Mémoire des découvertes, partagée entre l'entraînement et le hub.
const KEY='warlike-one:found';
export const found=new Set((()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...found]))}catch{}};
const listeners=new Set();export const onFound=f=>listeners.add(f);
function discover(id,hud){if(found.has(id))return false;found.add(id);save();const s=SECRETS.find(x=>x.id===id);sfx.secret();hud.toast('Découverte : '+s.title+' ('+found.size+'/'+SECRETS.length+')');listeners.forEach(f=>f(id));return true}

function glowPillar(color){const m=new T.Mesh(new T.CylinderGeometry(.5,.5,6,16,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}));m.position.y=3;return m}

// Construit les découvertes d'un monde ('hub' ou 'tuto') et renvoie la mise à jour par image.
export function createSecrets(scene,where,{hud,extra={}}){const items=[],anim=[];
 for(const s of SECRETS.filter(x=>x.where===where)){const g=new T.Group();g.position.set(s.x,0,s.z);scene.add(g);const it={s,g,done:found.has(s.id)};items.push(it);
  if(s.kind==='fragment'){const holder=new T.Group();holder.position.y=1.2;g.add(holder,glowPillar(0xffc35a));
   loadModel('tuto/'+(s.id==='tuto-board'?'collectible-board':'collectible-gear')+'.glb').then(gl=>{if(!gl)return;const w=gl.scene.clone(true);const b=new T.Box3().setFromObject(w),sz=b.getSize(new T.Vector3());w.scale.setScalar(.8/Math.max(sz.x,sz.y,sz.z));holder.add(w)});
   anim.push(t=>{holder.rotation.y=t/500;holder.position.y=1.2+Math.sin(t/300+s.x)*.15});g.visible=!it.done}
  else if(s.id==='crate-business'||s.id==='tuto-crate'){if(s.id==='tuto-crate')place(g,'warlike/armored-supply-crate.glb',{fit:1.2});it.r=s.r}
  else if(s.id==='tuto-note'){const paper=new T.Mesh(new T.PlaneGeometry(.5,.65),new T.MeshBasicMaterial({color:0xf4ecd8,side:T.DoubleSide}));paper.rotation.x=-Math.PI/2;paper.rotation.z=.4;paper.position.y=.06;g.add(paper)}
  else if(s.id==='concert-studio'){const stage=new T.Mesh(new T.CylinderGeometry(1.8,2,.3,32),new T.MeshStandardMaterial({color:0x2a1030,emissive:0xee44bb,emissiveIntensity:.4}));stage.position.y=.15;g.add(stage);
   const mic=new T.Mesh(new T.CylinderGeometry(.03,.03,1.4),new T.MeshStandardMaterial({color:0x222233}));mic.position.y=1;g.add(mic);
   const notes=[];for(let i=0;i<6;i++){const n=textSprite('♪',{w:128,h:128,font:'bold 100px sans-serif',bg:null,fg:'#ff8ae0'});n.scale.set(.6,.6,1);n.visible=false;g.add(n);notes.push(n)}it.notes=notes;it.party=0}
  else if(s.id==='pug'){const f=makeFigure({id:'pug',name:'Monsieur Carlin',district:'heart',skin:'#c8a27a',hair:'#3a2a1c',outfit:'#2a2d33',model:'pug'});f.scale.setScalar(.85);g.add(f);it.fig=f;it.home={x:s.x,z:s.z};it.follow=false;it.r=s.r;
   const name=textSprite('Monsieur Carlin',{w:512,h:128,font:'bold 50px sans-serif',bg:null,fg:'#ffe7a8'});name.scale.set(2.2,.55,1);name.position.y=2.4;g.add(name)}
  if(it.done&&s.kind==='fragment')g.visible=false}

 let loreIndex=0;
 function update(dt,t,player,use){let prompt='',used=false;
  for(const it of items){const s=it.s,g=it.g,d=Math.hypot(player.x-g.position.x,player.z-g.position.z);
   if(s.kind==='fragment'){if(!it.done&&d<1.3){it.done=true;g.visible=false;discover(s.id,hud)}continue}
   // Monsieur Carlin se promène, puis suit le joueur après l'avoir salué
   if(s.id==='pug'){const f=it.fig;let tx,tz;if(it.follow){tx=player.x+1.6;tz=player.z+1.6}else{tx=it.home.x+Math.cos(t/4000)*5;tz=it.home.z+Math.sin(t/4000)*3}
    const dx=tx-g.position.x,dz=tz-g.position.z,dd=Math.hypot(dx,dz);if(dd>.3){const sp=Math.min(dd,it.follow?(dd>4?6.5:3):1.6)*dt;g.position.x+=dx/dd*sp;g.position.z+=dz/dd*sp;f.rotation.y=Math.atan2(-dx,-dz);f.userData.setMotion(dd>3&&it.follow?'Run':'Walk')}else f.userData.setMotion(it.follow?'Idle':'Idle');
    if(d<it.r){prompt=it.follow?'E · Dire au revoir à Monsieur Carlin':s.label;if(use&&!used){used=true;it.follow=!it.follow;f.userData.setMotion('Victory');hud.toast(it.follow?'Monsieur Carlin décide de te suivre. On ne sait pas d’où il vient.':'Monsieur Carlin retourne à sa promenade.');discover(s.id,hud)}}continue}
   if(d>(s.r||2))continue;
   if(s.id==='concert-studio'){prompt=it.party>0?'':s.label;if(use&&!used&&it.party<=0){used=true;it.party=4;sfx.concert();extra.onConcert?.();discover(s.id,hud)||hud.toast('Encore un rappel pour SEVEN !')}continue}
   if(s.id==='fountain-lore'){prompt=s.label;if(use&&!used){used=true;sfx.open();hud.toast(LORE[loreIndex++%LORE.length]);discover(s.id,hud)}continue}
   if(s.id==='tuto-note'){prompt=s.label;if(use&&!used){used=true;sfx.open();hud.toast('Note froissée : « Ne pas confondre guérison et certitude. » Signé N.K.');discover(s.id,hud)}continue}
   if(s.id==='crate-business'||s.id==='tuto-crate'){prompt=it.opened?'':s.label;if(use&&!used&&!it.opened){used=true;it.opened=true;sfx.open();
     const burst=new T.Mesh(new T.SphereGeometry(.4,12,8),new T.MeshBasicMaterial({color:0xffc35a,transparent:true,opacity:.8}));burst.position.y=1;g.add(burst);it.burst=burst;
     if(!discover(s.id,hud))hud.toast('La caisse est vide. Quelqu’un est passé avant toi.');else extra.onCrate?.(s.id)}}}
  for(const it of items){if(it.party>0){it.party-=dt;it.notes.forEach((n,i)=>{n.visible=it.party>0;const a=t/400+i;n.position.set(Math.cos(a)*1.4,1.5+((t/600+i*.3)%1.6),Math.sin(a)*1.4)});if(it.party<=0)extra.onConcertEnd?.()}
   if(it.burst){it.burst.scale.multiplyScalar(1+dt*3);it.burst.material.opacity-=dt*1.6;if(it.burst.material.opacity<=0){it.g.remove(it.burst);it.burst=null}}}
  anim.forEach(f=>f(t));return {prompt,used}}
 return {update,items}}
