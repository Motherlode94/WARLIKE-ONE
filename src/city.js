import * as T from 'three';
import {districts,entrance,plaza,trees,landmarks} from './world.js';
import {place} from './models.js';
import {mat,textSprite} from './figure.js';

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

export function buildCity(scene){const anim=[];const add=(m,x,y,z)=>{m.position.set(x,y,z);scene.add(m);return m};

 // Ciel, étoiles et brume
 scene.background=new T.Color(0x0c0d1e);scene.fog=new T.Fog(0x1a1733,45,150);
 const sky=new T.Mesh(new T.SphereGeometry(180,32,16),new T.MeshBasicMaterial({map:skyTexture(),side:T.BackSide,fog:false,depthWrite:false}));scene.add(sky);
 const r=rng(3),star=[];for(let i=0;i<700;i++){const a=r()*6.283,e=.15+r()*1.3,R=170;star.push(Math.cos(a)*Math.cos(e)*R,Math.sin(e)*R,Math.sin(a)*Math.cos(e)*R)}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(star,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xffffff,size:.7,fog:false,transparent:true,opacity:.8})));
 const moon=new T.Mesh(new T.CircleGeometry(9,40),new T.MeshBasicMaterial({color:0xffd6f2,fog:false}));moon.position.set(-60,70,-130);moon.lookAt(0,0,0);scene.add(moon);

 // Lumières
 scene.add(new T.HemisphereLight(0x9fb0ff,0x1a1530,1.6));const key=new T.DirectionalLight(0xffb9df,1.6);key.position.set(15,30,10);scene.add(key);
 const plazaLight=new T.PointLight(0xc9b8ff,30,26,1.6);plazaLight.position.set(0,5,0);scene.add(plazaLight);

 // Sol
 const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({map:groundTexture(),roughness:.9}));ground.rotation.x=-Math.PI/2;scene.add(ground);
 const outer=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({color:0x111226,roughness:1}));outer.rotation.x=-Math.PI/2;outer.position.y=-.05;scene.add(outer);

 // Bordure de la zone jouable : rambarde lumineuse
 const rail=mat(0x2a2450,0x8276b7,{emissiveIntensity:1.2});for(const[x,z,w,d]of[[0,-39.6,79.4,.25],[0,39.6,79.4,.25],[-39.6,0,.25,79.4],[39.6,0,.25,79.4]]){add(new T.Mesh(new T.BoxGeometry(w,.12,d),rail),x,.75,z);add(new T.Mesh(new T.BoxGeometry(w,.9,d),mat(0x1a1733,0,{transparent:true,opacity:.6})),x,.45,z)}

 // Districts : tour à fenêtres, bandeaux néon, porte lumineuse, antenne
 districts.forEach((d,i)=>{const h=d.id==='heart'?24:12,col=hex(d.color);
  const facade=windowTexture(11+i,col);facade.repeat.set(2,h/12*2);
  const tower=mat(0x1c1f36,0xffffff,{emissiveMap:facade,emissiveIntensity:.9,roughness:.6,metalness:.2});
  add(new T.Mesh(new T.BoxGeometry(10,h,10),tower),d.x,h/2,d.z);
  if(d.id==='heart'){add(new T.Mesh(new T.BoxGeometry(7,8,7),tower),d.x,h+4,d.z);add(new T.Mesh(new T.ConeGeometry(2.6,6,4),mat(0x2a1030,d.color,{emissiveIntensity:.9})),d.x,h+11,d.z).rotation.y=Math.PI/4}
  else add(new T.Mesh(new T.BoxGeometry(10.6,.5,10.6),mat(0x15172a)),d.x,h+.25,d.z);
  for(let y=3;y<h;y+=4)add(new T.Mesh(new T.BoxGeometry(10.12,.12,10.12),mat(d.color,d.color)),d.x,y,d.z);
  const ant=add(new T.Mesh(new T.CylinderGeometry(.06,.06,4),mat(0x444a66)),d.x+3,h+(d.id==='heart'?14:2.5),d.z+3);
  const blink=add(new T.Mesh(new T.SphereGeometry(.22),new T.MeshBasicMaterial({color:0xff3355})),ant.position.x,ant.position.y+2.1,ant.position.z);anim.push(t=>blink.visible=Math.sin(t/400+i)>-.2);
  const e=entrance(d),face=d.x===0?{x:d.x,z:d.z+5.02,ry:0}:{x:d.x-Math.sign(d.x)*5.02,z:d.z,ry:Math.sign(d.x)*-Math.PI/2};
  const door=new T.Group();door.position.set(face.x,0,face.z);door.rotation.y=face.ry;scene.add(door);
  const fr=mat(d.color,d.color,{emissiveIntensity:1.3});for(const[x,y,w,hh]of[[-1.5,1.6,.2,3.2],[1.5,1.6,.2,3.2],[0,3.2,3.2,.2]]){const m=new T.Mesh(new T.BoxGeometry(w,hh,.15),fr);m.position.set(x,y,0);door.add(m)}
  const glass=new T.Mesh(new T.PlaneGeometry(2.8,3),new T.MeshBasicMaterial({color:d.color,transparent:true,opacity:.22}));glass.position.set(0,1.5,.08);door.add(glass);
  const canopy=new T.Mesh(new T.BoxGeometry(4.4,.15,1.6),mat(0x22253d));canopy.position.set(0,3.6,.8);door.add(canopy);
  const pad=add(new T.Mesh(new T.CylinderGeometry(1.5,1.5,.1,32),mat(d.color,d.color,{transparent:true,opacity:.75})),e.x,.06,e.z);anim.push(t=>{pad.material.emissiveIntensity=.6+Math.sin(t/350+i)*.35});
  const label=textSprite(d.name);label.position.set(d.x,(d.id==='heart'?h+18.5:h+2.2),d.z);label.scale.set(11,2.75,1);scene.add(label)});

 // Fontaine et hologramme WARLIKE au centre de la place
 add(new T.Mesh(new T.CylinderGeometry(plaza.fountain,plaza.fountain+.2,.6,40),mat(0x3a3d5c)),0,.3,0);
 const water=add(new T.Mesh(new T.CylinderGeometry(plaza.fountain-.25,plaza.fountain-.25,.08,40),new T.MeshStandardMaterial({color:0x3fd0ff,emissive:0x1a7fb0,emissiveIntensity:.8,transparent:true,opacity:.85})),0,.58,0);
 add(new T.Mesh(new T.CylinderGeometry(.35,.5,1.6,16),mat(0x2a2d48)),0,1.1,0);
 const holo=add(new T.Mesh(new T.OctahedronGeometry(1.1),new T.MeshStandardMaterial({color:0xff44da,emissive:0xff44da,emissiveIntensity:1.1,wireframe:true})),0,3.4,0);
 const ring1=add(new T.Mesh(new T.TorusGeometry(1.9,.04,8,64),mat(0xc9b8ff,0xc9b8ff,{emissiveIntensity:1.4})),0,3.4,0),ring2=ring1.clone();scene.add(ring2);
 const logo=textSprite('WARLIKE ONE',{w:1024,h:192,font:'bold 110px sans-serif',bg:null,fg:'#f4eaff'});logo.position.set(0,5.7,0);logo.scale.set(6,1.1,1);scene.add(logo);
 anim.push(t=>{holo.rotation.y=t/900;holo.position.y=3.4+Math.sin(t/700)*.15;ring1.rotation.set(Math.PI/2+Math.sin(t/1300)*.4,t/1500,0);ring2.rotation.set(Math.PI/2.4,-t/1100,Math.cos(t/1600)*.3);water.material.emissiveIntensity=.7+Math.sin(t/500)*.15});

 // Bancs autour de la place
 const bench=mat(0x4a3a5a);for(const a of [22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5]){const rad=a*Math.PI/180,b=new T.Group();b.position.set(Math.cos(rad)*7.4,0,Math.sin(rad)*7.4);b.rotation.y=-rad+Math.PI/2;const s=new T.Mesh(new T.BoxGeometry(2,.12,.6),bench);s.position.y=.5;const back=new T.Mesh(new T.BoxGeometry(2,.5,.1),bench);back.position.set(0,.8,-.28);for(const x of[-.85,.85]){const l=new T.Mesh(new T.BoxGeometry(.1,.5,.5),mat(0x222433));l.position.set(x,.25,0);b.add(l)}b.add(s,back);scene.add(b)}

 // Arbres stylisés (positions partagées avec les collisions)
 const trunkG=new T.CylinderGeometry(.14,.2,1.4,8),crownG=new T.IcosahedronGeometry(1,0),trunkM=mat(0x3a2a24),crownMs=[mat(0x1f6f5a,0x0e3a2e,{flatShading:true}),mat(0x2a5a7a,0x10304a,{flatShading:true}),mat(0x5a2a6a,0x2a1036,{flatShading:true})];
 trees.forEach((p,i)=>{add(new T.Mesh(trunkG,trunkM),p.x,.7,p.z);const c=add(new T.Mesh(crownG,crownMs[i%3]),p.x,2.1,p.z);c.scale.setScalar(1+((i*37)%10)/25);c.rotation.y=i})

 // Lampadaires le long de la boucle
 const lampPos=[];for(const z of[-10,6,14,24])lampPos.push([-16,z],[16,z]);for(let x=-8;x<=8;x+=8)lampPos.push([x,-25],[x,29]);
 const halo=new T.InstancedMesh(new T.CircleGeometry(1.8,24),new T.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.13,depthWrite:false}),lampPos.length);
 const m4=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),one=new T.Vector3(1,1,1);
 lampPos.forEach(([x,z],i)=>{halo.setMatrixAt(i,m4.compose(new T.Vector3(x,.05,z),q,one));place(scene,'city/light-street-'+(i%2?2:1)+'.glb',{x,z,height:4.4,ry:x<0?Math.PI/2:x>0&&Math.abs(x)>10?-Math.PI/2:z<0?0:Math.PI})});scene.add(halo);

 // Skyline au-delà de la zone jouable
 const sk=rng(21),bg=new T.BoxGeometry(1,1,1),skylineMats=[0x39bfff,0xff44da,0x45d8ce,0xffb55c].map((c,i)=>{const t=windowTexture(40+i,hex(c));t.repeat.set(3,6);return mat(0x14162a,0xffffff,{emissiveMap:t,emissiveIntensity:.7})});
 for(let i=0;i<90;i++){const a=i/90*6.283+sk()*.05,R=50+sk()*45,h=8+sk()*sk()*55,w=5+sk()*9,b=new T.Mesh(bg,skylineMats[i%4]);b.scale.set(w,h,w);b.position.set(Math.cos(a)*R,h/2,Math.sin(a)*R);b.rotation.y=-a;scene.add(b);
  if(sk()<.35)add(new T.Mesh(new T.BoxGeometry(w+.1,.15,w+.1),mat(0,[0x39bfff,0xff44da,0x45d8ce][i%3])),b.position.x,h*.8,b.position.z).rotation.y=-a}

 // Immeubles du kit ville de l'Asset Store, en premier rideau autour de la zone
 const kit=['building-skyscraper-a','building-skyscraper-b','building-skyscraper-c','building-skyscraper-d','building-skyscraper-e','low-detail-building-a','low-detail-building-c','low-detail-building-e','low-detail-building-g','low-detail-building-wide-a'],kr=rng(5);
 for(let i=0;i<34;i++){const a=i/34*6.283,R=46+kr()*4,sky=kr()<.55;place(scene,'city/'+kit[sky?Math.floor(kr()*5):5+Math.floor(kr()*5)]+'.glb',{x:Math.cos(a)*R,z:Math.sin(a)*R,ry:-a-Math.PI/2,height:sky?18+kr()*22:8+kr()*8})}

 // Drones lumineux qui tournent au-dessus de la ville
 const drones=[0,1,2,3].map(i=>add(new T.Mesh(new T.SphereGeometry(.25,10,8),new T.MeshBasicMaterial({color:[0x39bfff,0xff44da,0x45d8ce,0xffb55c][i]})),0,0,0));
 anim.push(t=>drones.forEach((dr,i)=>{const a=t/(6000+i*1500)+i*1.6,R=18+i*5;dr.position.set(Math.cos(a)*R,14+i*2+Math.sin(t/800+i),Math.sin(a)*R)}));

 // Modèles WarLike Originals : console devant ENGINE, caisses devant BUSINESS, radar sur HEART NEXUS,
 // habitat et entrepôt dans les angles, tours de garde hors de la zone, blocs en bout d'avenue.
 const fore=(d,side,out=1.2)=>{const e=entrance(d),o=d.x===0?{x:0,z:1}:{x:-Math.sign(d.x),z:0},sd={x:o.z,z:-o.x};return {x:e.x+o.x*out+sd.x*side,z:e.z+o.z*out+sd.z*side,ry:Math.atan2(o.x,o.z)}};
 const D=id=>districts.find(d=>d.id===id);
 place(scene,'warlike/scifi-command-console.glb',{...fore(D('engine'),-7.2,-.2),fit:1.6});place(scene,'city/computer-large.glb',{...fore(D('engine'),7.2,-.2),fit:1.6});
 place(scene,'warlike/armored-supply-crate.glb',{...fore(D('business'),7.2,-.2),fit:1.1});place(scene,'warlike/armored-supply-crate.glb',{...fore(D('business'),7.2,-1.4),fit:1});
 place(scene,'city/tv-1.glb',{...fore(D('modeliser'),-7.2,-.2),fit:1.8});place(scene,'city/tv-2.glb',{...fore(D('studio'),7.2,-.2),fit:1.8});
 for(const id of ['library'])for(const sd of[-7.2,7.2])place(scene,'city/prop-planter-single.glb',{...fore(D(id),sd,-.2),fit:1.4});
 place(scene,'warlike/radar-station.glb',{x:D("heart").x+4.2,y:24,z:D("heart").z-4.2,height:3});
 for(const l of landmarks)place(scene,'warlike/'+l.id+'.glb',{x:l.x,z:l.z,ry:Math.atan2(-l.x,-l.z),height:l.id==='mars-habitat'?4:5});
 for(const [x,z] of [[-43,-43],[43,-43],[-43,43],[43,43]])place(scene,'warlike/guard-tower.glb',{x,z,ry:Math.atan2(-x,-z),height:9});
 for(const x of[-3,0,3])place(scene,'warlike/concrete-road-block.glb',{x,z:38.4,height:.9});
 // Toits : climatiseurs et antennes du kit cyberpunk
 districts.forEach((d,i)=>{const h=d.id==='heart'?32:12.5;place(scene,'city/ac-stacked.glb',{x:d.x-2.5,y:h,z:d.z+2,height:1.6,ry:i});place(scene,'city/antenna-'+(i%2+1)+'.glb',{x:d.x-2,y:h,z:d.z-2.5,height:3})});
 for(let i=0;i<8;i++){const a=(i+.5)/8*6.283;place(scene,'city/prop-bollard.glb',{x:Math.cos(a)*plaza.r,z:Math.sin(a)*plaza.r,height:.8})}

 return {update:t=>anim.forEach(f=>f(t))}}
