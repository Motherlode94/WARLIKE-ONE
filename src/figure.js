import * as T from 'three';
import {homeOf,gearOf} from './world.js';
import {characterModel} from './models.js';

export const mixers=new Set();

export const mat=(color,emissive=0,extra={})=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity:.8,...extra});

export function textSprite(text,{w=1024,h=256,font='bold 96px sans-serif',bg='#101526',fg='#fff'}={}){
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)}ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';
 if(!bg){ctx.lineWidth=10;ctx.strokeStyle='#0b0d1cdd';ctx.strokeText(text,w/2,h/2+4)}
 ctx.fillStyle=fg;ctx.fillText(text,w/2,h/2+4);
 return new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}))}

function gear(kind,color){const g=new T.Group(),m=mat(color,color,{emissiveIntensity:.35});
 if(kind==='helmet'){const dome=new T.Mesh(new T.SphereGeometry(.33,20,10,0,Math.PI*2,0,Math.PI/2),mat(0xf2c14e));dome.position.y=2.02;const brim=new T.Mesh(new T.CylinderGeometry(.42,.42,.04,24),mat(0xf2c14e));brim.position.y=2.02;g.add(dome,brim)}
 if(kind==='cube'){const c=new T.Mesh(new T.BoxGeometry(.22,.22,.22),m);c.position.set(.6,2.25,0);c.userData.orbit=true;g.add(c)}
 if(kind==='book'){const b=new T.Mesh(new T.BoxGeometry(.5,.62,.14),m);b.position.set(0,1.25,.42);g.add(b)}
 if(kind==='halo'){const h=new T.Mesh(new T.TorusGeometry(.32,.035,8,32),mat(color,color,{emissiveIntensity:1.4}));h.rotation.x=Math.PI/2;h.position.y=2.42;g.add(h)}
 if(kind==='headset'){const band=new T.Mesh(new T.TorusGeometry(.31,.04,8,24,Math.PI),mat(0x222233));band.position.y=1.98;const l=new T.Mesh(new T.SphereGeometry(.1),m),r=l.clone();l.position.set(-.3,1.92,0);r.position.set(.3,1.92,0);const mic=new T.Mesh(new T.CylinderGeometry(.02,.02,.32),mat(0x222233));mic.rotation.z=Math.PI/2.6;mic.position.set(-.2,1.78,-.2);g.add(band,l,r,mic)}
 if(kind==='case'){const c=new T.Mesh(new T.BoxGeometry(.42,.3,.12),mat(0x5a3a22));c.position.set(.55,.75,0);const h=new T.Mesh(new T.TorusGeometry(.08,.02,6,12,Math.PI),mat(0x222222));h.position.set(.55,.92,0);g.add(c,h)}
 return g}

// Personnage : silhouette immédiate, remplacée par le modèle animé de l'Asset Store dès son chargement.
export function makeFigure(p){const g=new T.Group(),home=homeOf(p),kind=gearOf[p.district];
 const stand=new T.Group();g.add(stand);
 const body=new T.Mesh(new T.CapsuleGeometry(.38,.95),mat(p.outfit));body.position.y=1;
 const head=new T.Mesh(new T.SphereGeometry(.29,24,16),mat(p.skin));head.position.y=1.95;
 const hair=new T.Mesh(new T.SphereGeometry(.305,24,12,0,Math.PI*2,0,Math.PI*.55),mat(p.hair));hair.position.y=1.97;hair.rotation.x=.25;
 stand.add(body,head,hair);
 const ring=new T.Mesh(new T.RingGeometry(.48,.6,32),new T.MeshBasicMaterial({color:home.color,transparent:true,opacity:.85,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;
 const shadow=new T.Mesh(new T.CircleGeometry(.5,24),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.03;
 const acc=gear(kind,home.color);g.add(shadow,ring,acc);
 g.userData.motion='Idle';g.userData.setMotion=name=>{g.userData.motion=name;g.userData.play?.(name)};
 characterModel(p,home.color).then(m=>{if(!m)return;stand.clear();stand.add(m.root);g.userData.root=m.root;g.userData.onModel?.(m.root);mixers.add(m.mixer);g.userData.mixer=m.mixer;g.userData.play=m.play;m.play(g.userData.motion);
  if(kind==='helmet'||kind==='headset')acc.visible=false;if(kind==='halo')acc.position.y=-.05});
 g.userData.dispose=()=>{if(g.userData.mixer)mixers.delete(g.userData.mixer)};
 return g}

export function animateGear(group,t){group.traverse(o=>{if(o.userData.orbit){o.position.set(Math.cos(t/500)*.6,2.25+Math.sin(t/300)*.06,Math.sin(t/500)*.6);o.rotation.y=t/400}})}
