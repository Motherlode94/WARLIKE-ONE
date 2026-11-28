// Circulation du hub : les voitures « Circulation » de la scène WarLike Engine partent de leur position
// et suivent la boucle de routes. Elles freinent devant le joueur (et klaxonnent) et entre elles.
import * as T from 'three';
import {renderObjects} from './scene-render.js';

export const LOOP=[[-12,-21],[12,-21],[12,25],[-12,25]];
const segs=LOOP.map((a,i)=>{const b=LOOP[(i+1)%LOOP.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len}});
export const PERIMETER=segs.reduce((n,s)=>n+s.len,0);

// Position et cap sur la boucle pour une abscisse curviligne s (mètres).
export function along(s){s=((s%PERIMETER)+PERIMETER)%PERIMETER;for(const g of segs){if(s<=g.len)return {x:g.a[0]+g.dx*s,z:g.a[1]+g.dz*s,yaw:Math.atan2(g.dx,g.dz)};s-=g.len}const g=segs[0];return {x:g.a[0],z:g.a[1],yaw:Math.atan2(g.dx,g.dz)}}
// Abscisse du point de la boucle le plus proche de (x, z).
export function project(x,z){let best=0,dist=Infinity,start=0;for(const g of segs){const t=Math.max(0,Math.min(g.len,(x-g.a[0])*g.dx+(z-g.a[1])*g.dz)),px=g.a[0]+g.dx*t,pz=g.a[1]+g.dz*t,d=Math.hypot(x-px,z-pz);if(d<dist){dist=d;best=start+t}start+=g.len}return best}

export function createTraffic(scene,list,{obstacles=[],horn}={}){
  const cars=list.map((o,i)=>{const g=renderObjects([{...o,x:0,z:0,y:0,rot:0}]);scene.add(g);
    const ob={x:o.x,z:o.z,hw:1.3,hd:1.3,round:true};obstacles.push(ob);
    const s=project(o.x,o.z),p=along(s);g.position.set(p.x,0,p.z);g.rotation.y=p.yaw;
    return {g,ob,s,v:0,max:6+(i%3)*1.2,honked:0}});
  function update(dt,player){
    for(const c of cars){
      const ahead=along(c.s+3.2);
      // Freine si le joueur ou une autre voiture est devant.
      const blockedByPlayer=player&&Math.hypot(player.x-ahead.x,player.z-ahead.z)<2.4;
      const blockedByCar=cars.some(o=>o!==c&&((o.s-c.s+PERIMETER)%PERIMETER)<7);
      const target=blockedByPlayer||blockedByCar?0:c.max;
      c.v+=(target-c.v)*Math.min(1,dt*(target<c.v?6:1.2));
      if(blockedByPlayer&&c.honked<=0){horn?.();c.honked=4}c.honked-=dt;
      c.s=(c.s+c.v*dt)%PERIMETER;const p=along(c.s);
      c.g.position.set(p.x,0,p.z);
      // Virage doux : le cap se tourne progressivement vers la direction de la route.
      let d=p.yaw-c.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));c.g.rotation.y+=d*Math.min(1,dt*6);
      c.ob.x=p.x;c.ob.z=p.z;
    }
  }
  return {cars,update};
}
