// Rendu des objets d'une scène WarLike Engine dans Three.js : primitives, modèles du catalogue et lumières.
import * as T from 'three';
import {modelUrl} from './engine-scene.js';
import {loadUrl,loadModel} from './models.js';

const geo={cube:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(.5,.5,1,32),sphere:new T.SphereGeometry(.5,24,16),cone:new T.ConeGeometry(.5,1,24)};
const mats=new Map();
function material(o,style={}){const key=o.color+o.rough+o.metal+(style.emissive||'')+(style.map?.uuid||'');if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:o.color,roughness:o.rough,metalness:o.metal,
  ...(style.emissive?{emissive:style.emissive,emissiveIntensity:style.emissiveIntensity??.8}:{}),...(style.map?{map:style.map}:{}),...(style.emissiveMap?{emissive:0xffffff,emissiveMap:style.emissiveMap,emissiveIntensity:.9}:{})}));return mats.get(key)}

// Ajuste un modèle à la boîte de l'objet Engine (largeur, hauteur, profondeur), posé au sol de la boîte.
function fit(root,o){const b=new T.Box3().setFromObject(root),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  const g=new T.Group();root.position.set(-c.x,-b.min.y,-c.z);g.add(root);g.scale.set(o.w/(s.x||1),o.h/(s.y||1),o.d/(s.z||1));return g}

// Modèles WarLike Originals : l'Engine ne les possède pas encore, il garde une boîte nommée ; le jeu affiche le vrai modèle.
const ORIGINAL=/^wlo:(.+)$/;

export function renderObjects(list,{style=()=>({}),onModel}={}){
  const group=new T.Group();
  for(const o of list){
    const holder=new T.Group();holder.position.set(o.x,o.y,o.z);holder.rotation.y=o.rot;holder.userData.engineId=o.id;holder.name=o.name;group.add(holder);
    if(o.light){const l=new T.PointLight(o.light.color,o.light.intensity*14,o.light.range*1.6,1.6);l.position.y=.2;holder.add(l)}
    const st=style(o)||{};if(st.skip)continue;
    const original=o.tags.map(t=>t.match(ORIGINAL)?.[1]).find(Boolean);
    const url=original?null:o.model?modelUrl(o.model):null;
    if(url||original){
      // Pendant le chargement rien n'apparaît ; si le modèle est inaccessible, la boîte colorée de l'Engine le remplace.
      const solid=()=>{const mesh=new T.Mesh(geo.cube,material({...o,color:'#'+new T.Color(o.color).multiplyScalar(.45).getHexString()},st));mesh.scale.set(o.w,o.h,o.d);mesh.position.y=o.h/2;holder.add(mesh)};
      Promise.resolve(original?loadModel('warlike/'+original+'.glb'):loadUrl(url)).then(gl=>{if(!gl)return solid();const m=fit(gl.scene.clone(true),o);holder.add(m);onModel?.(o,m)},solid);
      continue;
    }
    const shape=geo[o.shape]?o.shape:'cube',mesh=new T.Mesh(geo[shape],material(o,st));mesh.scale.set(o.w,o.h,o.d);mesh.position.y=o.h/2;holder.add(mesh);
  }
  return group;
}
