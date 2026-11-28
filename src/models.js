import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';

// Modèles venant de WarLike Asset Stores (voir assets/models/licenses).
export const manager=new T.LoadingManager();
const loader=new GLTFLoader(manager),cache=new Map();
export function loadModel(path){return loadUrl(/^https?:/.test(path)?path:'./assets/models/'+path)}
export function loadUrl(url){if(!cache.has(url))cache.set(url,loader.loadAsync(url).catch(err=>{console.warn('Modèle indisponible :',url,err);return null}));return cache.get(url)}

// Pose un modèle statique : copie, mise à l'échelle optionnelle et ombres douces.
export async function place(scene,path,{x=0,y=0,z=0,ry=0,scale=1,height=null,fit=null}={}){const g=await loadModel(path);if(!g)return null;const o=g.scene.clone(true);
 if(height||fit){const b=new T.Box3().setFromObject(o),sz=b.getSize(new T.Vector3());scale=height?height/(sz.y||1):fit/Math.max(sz.x,sz.y,sz.z)}o.scale.setScalar(scale);o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);return o}

// Matériaux des personnages : on recolore peau, cheveux et tenue avec les couleurs du personnage WarLike.
const OUTFIT=/^(Shirt|Clothes|Main|Armor|Vest|Robe|Body|Top|Jacket|Dress|Cloth)/i,DARK=/^(Pants|Black|Armor_Dark|DarkGreen|Legs|Pant|Helmet)/i,ACCENT=/^(Belt|Band|Details|Detail|Red|Hat)/i;
function recolor(root,p,accent){const shade=c=>new T.Color(c).multiplyScalar(.55);
 root.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const list=Array.isArray(o.material)?o.material:[o.material];
  const out=list.map(m=>{m=m.clone();const n=m.name||'';
   if(/^Skin/i.test(n))m.color.set(p.skin);else if(/^Hair|Eyebrow|Beard/i.test(n))m.color.set(p.hair);
   else if(OUTFIT.test(n))m.color.set(p.outfit);else if(DARK.test(n))m.color.copy(shade(p.outfit));else if(ACCENT.test(n))m.color.set(accent);
   return m});o.material=Array.isArray(o.material)?out:out[0]})}

// Personnage animé : se substitue à la silhouette dès que le modèle est chargé.
export async function characterModel(p,accent){const g=await loadModel('characters/'+p.model+'.glb');if(!g)return null;
 const root=cloneSkinned(g.scene);recolor(root,p,accent);
 const b=new T.Box3().setFromObject(root),h=b.max.y-b.min.y||1;root.scale.setScalar(2.05/h);root.rotation.y=Math.PI;
 const mixer=new T.AnimationMixer(root),actions={};for(const clip of g.animations)actions[clip.name]=mixer.clipAction(clip);
 // 'Aim' fige le bras tendu de l'animation de tir pour tenir l'arme en joue.
 let current=null,currentName='';const play=name=>{if(name===currentName)return;const aim=name==='Aim',a=actions[aim?'Shoot_OneHanded':name]||actions.Idle;if(!a)return;currentName=name;
  if(a===current){a.timeScale=aim?0:1;if(aim)a.time=.22;return}a.reset();a.timeScale=aim?0:1;if(aim)a.time=.22;a.fadeIn(.15).play();current?.fadeOut(.15);current=a};play('Idle');
 return {root,mixer,play}}
