import * as T from 'three';
export function buildCity(scene,districts,entrance){
 const mats=new Map();function mat(color,glow=false){const k=color+':'+glow;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:glow?.4:.7,metalness:.25,emissive:glow?color:0,emissiveIntensity:glow?1.4:0}));return mats.get(k)}
 function mesh(geometry,color,x,y,z,glow=false){const m=new T.Mesh(geometry,mat(color,glow));m.position.set(x,y,z);scene.add(m);return m}
 const box=(w,h,d,x,y,z,c,g=false)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,g);
 box(80,.2,80,0,-.1,0,0x202333);
 // Walkable plaza and roads stay below the collision surface.
 box(14,.025,78,0,.015,0,0x393c51);box(78,.025,8,0,.016,0,0x393c51);
 for(const x of [-6,6])box(.12,.03,78,x,.035,0,0x7469ff,true);
 for(let z=-36;z<=36;z+=4)box(.1,.03,1.5,0,.035,z,0xc2b7e9);
 for(const d of districts){
 const h={engine:13,modeliser:11,library:9,heart:24,studio:12,business:17}[d.id]??10;
 const x=d.x,z=d.z,p=entrance(d);
 box(10,.5,10,x,.25,z,0x43485e);
 box(9.6,h,9.6,x,h/2+.5,z,0x252a40);
 for(let y=2;y<h;y+=2.5){box(9.7,.13,9.7,x,y,z,d.color,true);
 for(let j=-3;j<=3;j+=2){box(.85,1.4,.04,x+j,y+.9,z+4.82,d.color,true);box(.85,1.4,.04,x+j,y+.9,z-4.82,d.color,true);box(.04,1.4,.85,x+4.82,y+.9,z+j,d.color,true);box(.04,1.4,.85,x-4.82,y+.9,z+j,d.color,true)}}
 for(const a of [-4.7,4.7])for(const b of [-4.7,4.7])box(.35,h,.35,x+a,h/2,z+b,0x69738d);
 if(d.id==='heart'){mesh(new T.ConeGeometry(3,7,8),d.color,x,h+4,z,true);for(const y of [h+1,h+3]){const ring=mesh(new T.TorusGeometry(4,.13,8,48),d.color,x,y,z,true);ring.rotation.x=Math.PI/2}}
 else if(d.id==='studio'){mesh(new T.CylinderGeometry(3.5,4.5,2,32),d.color,x,h+1,z);}
 else if(d.id==='library'){for(let i=-3;i<=3;i+=2)box(.65,5,.65,x+i,3,z+4.45,0xd5bf99);box(9.8,.5,9.8,x,h+.75,z,0xd5bf99)}
 else if(d.id==='modeliser'){const roof=mesh(new T.OctahedronGeometry(2.5),d.color,x,h+2.5,z,true);roof.rotation.y=.5}
 else if(d.id==='business'){box(5,4,5,x,h+2,z,0x495b79);box(.15,3,.15,x,h+5,z,d.color,true)}
 else {box(8,1,8,x,h+1,z,0x66748d)}
 box(3,.06,3,p.x,.05,p.z,d.color,true);
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#101526';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#a8b9ef';ctx.lineWidth=8;ctx.strokeRect(8,8,1008,240);ctx.font='bold 88px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(d.name,512,155);const label=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));label.position.set(x,h+(d.id==='heart'?9:5),z);label.scale.set(10,2.5,1);scene.add(label);
 }
 // Decorative lighting is deliberately outside player-height collision space.
 for(const x of [-8,8])for(let z=-32;z<=32;z+=8){box(.18,5,.18,x,2.5,z,0x525b78);box(.8,.15,.8,x,5,z,0xb8d9ff,true)}
}
