export const districts=[
{id:'engine',name:'ENGINE',x:-24,z:-18,color:0x39bfff,repo:'WarLike-Engine'},
{id:'modeliser',name:'MODELISER',x:-24,z:0,color:0x658cff,repo:'WarLike-Modeliser'},
{id:'library',name:'LIBRARY',x:-24,z:18,color:0xffb55c,repo:'WarLike-Library'},
{id:'heart',name:'HEART NEXUS',x:0,z:-28,color:0xff44da,repo:'WarLike-Heart'},
{id:'studio',name:'STUDIO',x:24,z:-18,color:0xee44bb,repo:'WarLike-Studio'},
{id:'business',name:'BUSINESS',x:24,z:18,color:0x45d8ce,repo:'WarLike-Business'}];
export const entrance=d=>({x:d.x+(d.x===0?0:-Math.sign(d.x)*6),z:d.z+(d.x===0?6:0)});
export function nearby(p,r=4){return districts.map(d=>({d,dist:Math.hypot(p.x-entrance(d).x,p.z-entrance(d).z)})).filter(x=>x.dist<=r).sort((a,b)=>a.dist-b.dist)[0]?.d??null}
export function walkable(x,z){return Math.abs(x)<=39&&Math.abs(z)<=39&&!districts.some(d=>Math.abs(x-d.x)<5.5&&Math.abs(z-d.z)<5.5)}
export const destination=d=>'https://github.com/Motherlode94/'+d.repo;
