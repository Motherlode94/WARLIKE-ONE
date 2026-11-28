import * as T from 'three';
import {districts,entrance,plaza} from './world.js';
import {renderObjects} from './scene-render.js';
import {textSprite} from './figure.js';

// Générateur pseudo-aléatoire stable : la ville est identique à chaque visite.
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
const hex=n=>'#'+n.toString(16).padStart(6,'0');

// Sol peint : asphalte, routes, trottoirs, place centrale, jardins.
function groundTexture(){const S=2048,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),k=S/80,P=v=>(v+40)*k,r=rng(7);
 g.fillStyle='#1b1d33';g.fillRect(0,0,S,S);
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(255,255,255,${r()*.025})`;g.fillRect(r()*S,r()*S,2,2)}
 // jardins
 g.fillStyle='#173430';g.fillRect(P(-39),P(29.5),78*k,9.5*k);for(const[x,z,w,h]of[[-39,-39,10,10],[29,-39,10,10],[29,-12,10,24],[-39,5,8,8]]){g.fillRect(P(x),P(z),w*k,h*k)}
 g.fillStyle='rgba(120,255,200,.05)';for(let i=0;i<2500;i++){const x=r()*78-39,z=29.5+r()*9.5;g.fillRect(P(x),P(z),3,3)}
 // routes : boucle autour de la place, rayons vers chaque entrée, avenue nord-sud
 const roads=[[-13,-22,-13,26],[13,-22,13,26],[-13,-22,13,-22],[-13,26,13,26],[0,-22,0,-9],[0,9,0,39],[-13,0,-9,0],[9,0,13,0]];
 for(const d of districts){const e=entrance(d);if(d.x!==0)roads.push([e.x,e.z,Math.sign(e.x)*13,e.z])}
 const W=5;g.lineCap='square';
 g.strokeStyle='#3a3e5e';g.lineWidth=(W+1.2)*k;for(const[a,b,c2,d]of roads){g.beginPath();g.moveTo(P(a),P(b));g.lineTo(P(c2),P(d));g.stroke()}
 g.strokeStyle='#24273f';g.lineWidth=W*k;for(const[a,b,c2,d]of roads){g.beginPath();g.moveTo(P(a),P(b));g.lineTo(P(c2),P(d));g.stroke()}
 g.strokeStyle='rgba(201,184,255,.55)';g.lineWidth=.18*k;g.setLineDash([1.4*k,1.6*k]);g.lineCap='butt';for(const[a,b,c2,d]of roads){g.beginPath();g.moveTo(P(a),P(b));g.lineTo(P(c2),P(d));g.stroke()}g.setLineDash([]);
 // passages piétons devant les entrées
 g.fillStyle='rgba(230,230,255,.35)';for(const d of districts){const e=entrance(d);for(let i=-2;i<=2;i++){if(d.x===0)g.fillRect(P(e.x+i*.9-.3),P(e.z+2),.6*k,2.4*k);else g.fillRect(P(e.x+Math.sign(d.x)*-3.2),P(e.z+i*.9-.3),2.4*k,.6*k)}}
 // place centrale : dallage et anneaux
 const cx=P(plaza.x),cz=P(plaza.z);g.fillStyle='#34375a';g.beginPath();g.arc(cx,cz,plaza.r*k,0,7);g.fill();
 g.strokeStyle='rgba(255,255,255,.08)';g.lineWidth=2;for(let a=0;a<24;a++){g.beginPath();g.moveTo(cx,cz);g.lineTo(cx+Math.cos(a/24*6.283)*plaza.r*k,cz+Math.sin(a/24*6.283)*plaza.r*k);g.stroke()}
 for(const[rad,col,w]of[[plaza.r,'#c9b8ff',.25],[6.5,'rgba(201,184,255,.35)',.12],[4.2,'rgba(255,68,218,.5)',.15]]){g.strokeStyle=col;g.lineWidth=w*k;g.beginPath();g.arc(cx,cz,rad*k,0,7);g.stroke()}
 // bordure lumineuse de la zone jouable
 g.strokeStyle='rgba(130,118,183,.6)';g.lineWidth=.3*k;g.strokeRect(P(-39.5),P(-39.5),79*k,79*k);
 const t=new T.CanvasTexture(c);t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t}

// Façade : fenêtres éclairées au hasard, utilisée en emissiveMap.
function windowTexture(seed,tint){const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),r=rng(seed);g.fillStyle='#000';g.fillRect(0,0,128,256);
 for(let y=6;y<256;y+=12)for(let x=6;x<128;x+=11){const v=r();if(v<.42){g.fillStyle=v<.08?tint:v<.3?'#ffd9a0':'#8fb7ff';g.globalAlpha=.35+r()*.6;g.fillRect(x,y,6,7)}}
 g.globalAlpha=1;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t}

function skyTexture(){const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);
 gr.addColorStop(0,'#05061a');gr.addColorStop(.45,'#14123a');gr.addColorStop(.62,'#3a1d5a');gr.addColorStop(.72,'#7a2f6e');gr.addColorStop(.8,'#1a1733');gr.addColorStop(1,'#0c0d1e');g.fillStyle=gr;g.fillRect(0,0,16,512);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

export function buildCity(scene,lay){const anim=[];const add=(m,x,y,z)=>{m.position.set(x,y,z);scene.add(m);return m};

 // Ciel, étoiles, lune et brume (ambiance propre au jeu)
 scene.background=new T.Color(0x0c0d1e);scene.fog=new T.Fog(0x1a1733,45,150);
 const sky=new T.Mesh(new T.SphereGeometry(180,32,16),new T.MeshBasicMaterial({map:skyTexture(),side:T.BackSide,fog:false,depthWrite:false}));scene.add(sky);
 const r=rng(3),star=[];for(let i=0;i<700;i++){const a=r()*6.283,e=.15+r()*1.3,R=170;star.push(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R)}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(star,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.7,fog:false,transparent:true,opacity:.8})));
 const moon=new T.Mesh(new T.CircleGeometry(9,40),new T.MeshBasicMaterial({color:0xffd6f2,fog:false}));moon.position.set(-60,70,-130);moon.lookAt(0,0,0);scene.add(moon);
 scene.add(new T.HemisphereLight(0x9fb0ff,0x1a1530,1.6));const key=new T.DirectionalLight(0xffb9df,1.6);key.position.set(15,30,10);scene.add(key);
 const outer=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:0x111226,roughness:1}));outer.rotation.x=-Math.PI/2;outer.position.y=-.3;scene.add(outer);

 // Tout le décor du hub vient de la scène WarLike Engine (ajouts, déplacements, couleurs, suppressions)
 const ground=groundTexture(),facades=new Map(),pads=[];
 const style=o=>{
  if(o.name==='Sol · hub')return {map:ground};
  if(o.tags.includes('warlike-one-district')){const k=o.name;if(!facades.has(k)){const t=windowTexture(11+facades.size,o.color==='#1c1f36'?'#ff44da':o.color);t.repeat.set(2,Math.max(1,o.h/6));facades.set(k,t)}return {emissiveMap:facades.get(k)}}
  if(/^(Bandeau néon|Nexus · flèche)/.test(o.name))return {emissive:o.color,emissiveIntensity:1};
  if(o.name==='Eau')return {emissive:'#1a7fb0',emissiveIntensity:.8};
  if(o.name==='Rambarde lumineuse')return {emissive:'#8276b7',emissiveIntensity:.6};
  if(o.tags.includes('warlike-one-entrance')){pads.push(o);return {emissive:o.color,emissiveIntensity:.7}}
  return {};
 };
 const world=renderObjects(lay.decor.hub,{style});scene.add(world);
 anim.push(t=>world.traverse(m=>{if(m.isMesh&&m.material?.emissive&&pads.some(p=>m.parent?.userData.engineId===p.id))m.material.emissiveIntensity=.55+Math.sin(t/350)*.3}));

 // Noms des districts au-dessus des tours (positions et hauteurs de la scène)
 for(const d of lay.districts){const label=textSprite(d.name);label.position.set(d.x,d.y+d.h+(d.name==='HEART NEXUS'?16.5:2.2),d.z);label.scale.set(11,2.75,1);scene.add(label)}

 // Hologramme WARLIKE animé à l'emplacement prévu dans la scène
 const holoAt=lay.find('hub',/^Hologramme WARLIKE/)||{x:0,y:2.4,z:0,w:2};
 const holo=add(new T.Mesh(new T.OctahedronGeometry(holoAt.w*.55),new T.MeshStandardMaterial({color:0xff44da,emissive:0xff44da,emissiveIntensity:1.1,wireframe:true})),holoAt.x,holoAt.y+1,holoAt.z);
 const ring1=add(new T.Mesh(new T.TorusGeometry(1.9,.04,8,64),new T.MeshStandardMaterial({color:0xc9b8ff,emissive:0xc9b8ff,emissiveIntensity:1.4})),holoAt.x,holoAt.y+1,holoAt.z),ring2=ring1.clone();scene.add(ring2);
 const logo=textSprite('WARLIKE ONE',{w:1024,h:192,font:'bold 110px sans-serif',bg:null,fg:'#f4eaff'});logo.position.set(holoAt.x,holoAt.y+3.3,holoAt.z);logo.scale.set(6,1.1,1);scene.add(logo);
 anim.push(t=>{holo.rotation.y=t/900;holo.position.y=holoAt.y+1+Math.sin(t/700)*.15;ring1.rotation.set(Math.PI/2+Math.sin(t/1300)*.4,t/1500,0);ring2.rotation.set(Math.PI/2.4,-t/1100,Math.cos(t/1600)*.3)});

 // Arrière-plan lointain (hors scène) et drones lumineux
 const sk=rng(21),bg=new T.BoxGeometry(1,1,1),skylineMats=[0x39bfff,0xff44da,0x45d8ce,0xffb55c].map((c,i)=>{const t=windowTexture(40+i,hex(c));t.repeat.set(3,6);return new T.MeshStandardMaterial({color:0x14162a,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.7})});
 for(let i=0;i<70;i++){const a=i/70*6.283+sk()*.05,R=70+sk()*40,h=10+sk()*sk()*55,w=6+sk()*9,b=new T.Mesh(bg,skylineMats[i%4]);b.scale.set(w,h,w);b.position.set(Math.cos(a)*R,h/2,Math.sin(a)*R);b.rotation.y=-a;scene.add(b)}
 const drones=[0,1,2,3].map(i=>add(new T.Mesh(new T.SphereGeometry(.25,10,8),new T.MeshBasicMaterial({color:[0x39bfff,0xff44da,0x45d8ce,0xffb55c][i]})),0,0,0));
 anim.push(t=>drones.forEach((dr,i)=>{const a=t/(6000+i*1500)+i*1.6,R=18+i*5;dr.position.set(Math.cos(a)*R,14+i*2+Math.sin(t/800+i),Math.sin(a)*R)}));
 return {update:t=>anim.forEach(f=>f(t))}}
