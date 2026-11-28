// Scène WarLike Engine → monde WARLIKE ONE.
// Comme un éditeur et son jeu : la scène créée dans WarLike Engine (examples/warlike-one) est la source
// de la disposition. Tout objet ajouté, déplacé, recoloré ou supprimé dans l'Engine apparaît ici.
import {CATALOG} from './catalog.js';

export const UNIT=64;                       // unités Engine par mètre
export const STORE='https://warlike-asset-stores.pages.dev/assets/free/'; // mêmes fichiers que l'Engine, CORS ouvert
export const SCENE_URL='./assets/scene/warlike-one.scene.json';
export const LOCAL_KEY='warlike-one:engine-scene';
// Zones de la scène Engine : le hub occupe 0..80 m, l'entraînement est au sud (y ≥ 95 m).
export const ZONES={hub:{ox:40,oz:40},tuto:{ox:40,oz:171}};

const index=new Map();
for(const [dir,[prefix,files,extra]] of Object.entries(CATALOG)){for(const f of files)index.set(prefix+f,dir+'/'+f);for(const [id,f] of Object.entries(extra))index.set(id,dir+'/'+f)}
export const modelPath=id=>index.get(id)||null;
export const modelUrl=id=>{const p=modelPath(id);return p?STORE+p+'.glb':null};

// Convertit une entité Engine (coin minimal, unités) en objet monde (centre, mètres) dans sa zone.
export function toWorld(e){
  const w=(e.w||64)/UNIT,h=(e.h||64)/UNIT,d=(e.depth3d||64)/UNIT,cx=(e.x||0)/UNIT+w/2,cz=(e.y||0)/UNIT+d/2;
  const zone=cz>=95?'tuto':'hub',o=ZONES[zone];
  return {id:e.id,name:e.name||'',zone,x:cx-o.ox,z:cz-o.oz,y:Number(e.elevation3d)||0,w,h,d,rot:-(Number(e.rotation)||0)*Math.PI/180,
    color:/^#[0-9a-f]{6}$/i.test(e.color||'')?e.color:'#888888',rough:Number.isFinite(e.materialRoughness)?e.materialRoughness:.8,metal:Number.isFinite(e.materialMetallic)?e.materialMetallic:0,
    model:e.model3dId&&modelPath(e.model3dId)?e.model3dId:(modelPath(e.assetId)?e.assetId:null),shape:String(e.meshShape||e.assetId||'cube').replace(/^primitive-/,''),
    visible:e.visible!==false,solid:e.collision3d!==false&&e.solid3d===true,walkable:(e.tags||[]).includes('ai-walkable'),tags:e.tags||[],group:e.hierarchyGroup||'',
    light:e.lightType&&e.lightEnabled!==false?{color:e.lightColor||e.color,intensity:Number(e.lightIntensity)||1,range:Number(e.lightRange)||10}:null,player:!!e.playable3d,raw:e}
}

export function validScene(data){
  const list=Array.isArray(data)?data:Array.isArray(data?.entities)?data.entities:null;
  if(!list||!list.length||list.length>10000)throw Error('Ce fichier ne contient pas de scène WarLike Engine.');
  if(!list.every(e=>e&&typeof e==='object'&&Number.isFinite(e.x)&&Number.isFinite(e.y)))throw Error('Objets de scène invalides.');
  return list;
}
// Scène importée depuis l'Engine (dans ce navigateur) prioritaire, sinon scène officielle du dépôt.
export async function loadEngineScene(storage=globalThis.localStorage){
  try{const raw=storage?.getItem(LOCAL_KEY);if(raw)return {entities:validScene(JSON.parse(raw)),source:'import'}}catch{}
  const res=await fetch(SCENE_URL);if(!res.ok)throw Error('Scène introuvable');return {entities:validScene(await res.json()),source:'officielle'};
}
export function saveImportedScene(text,storage=globalThis.localStorage){
  const list=validScene(JSON.parse(text));
  const keep=['id','name','type','assetId','model3dId','meshShape','x','y','w','h','depth3d','elevation3d','rotation','color','materialRoughness','materialMetallic','visible','collision3d','solid3d','tags','hierarchyGroup','lightType','lightEnabled','lightColor','lightIntensity','lightRange','playable3d'];
  const slim=list.map(e=>Object.fromEntries(keep.filter(k=>e[k]!==undefined).map(k=>[k,e[k]])));
  storage.setItem(LOCAL_KEY,JSON.stringify(slim));return slim.length;
}

// Répartition : objets pilotés par le jeu (joueur, personnages, ennemis, découvertes, logique) et décor rendu tel quel.
const GAMEPLAY_TAGS=['player','warlike-one-persona','warlike-one-enemy','warlike-one-target','warlike-one-fragment','warlike-one-secret','warlike-one-gate','warlike-one-traffic'];
const GAMEPLAY_NAMES=/^(Joueur|Contrôle|Déclencheur|Caisse · blaster|Blaster exposé|Trousse de soin|Balise d’arrivée|Portail · vers le hub|Barrière · porte gardée|Caisse d’atterrissage|Note de Nalia|Plan de WARLIKE ONE|Scène · concert SEVEN|Caisse · BUSINESS|Hologramme WARLIKE)/;
export const isGameplay=o=>o.player||o.tags.some(t=>GAMEPLAY_TAGS.includes(t))||GAMEPLAY_NAMES.test(o.name);

export function layout(entities){
  const all=entities.map(toWorld).filter(o=>o.visible||o.tags.includes('warlike-one-gate')||GAMEPLAY_NAMES.test(o.name));
  const zone=z=>all.filter(o=>o.zone===z);
  const named=(list,re)=>list.filter(o=>re.test(o.name));
  const hub=zone('hub'),tuto=zone('tuto');
  return {all,hub,tuto,
    decor:{hub:hub.filter(o=>!isGameplay(o)),tuto:tuto.filter(o=>!isGameplay(o))},
    obstacles:{hub:hub.filter(o=>o.solid&&!o.walkable&&o.h>.3&&!isGameplay(o)),tuto:tuto.filter(o=>o.solid&&!o.walkable&&o.h>.3&&!isGameplay(o)&&!/^Rambarde/.test(o.name))},
    districts:hub.filter(o=>o.tags.includes('warlike-one-district')),
    entrances:hub.filter(o=>o.tags.includes('warlike-one-entrance')),
    personas:hub.filter(o=>o.tags.includes('warlike-one-persona')),
    fragments:hub.filter(o=>o.tags.includes('warlike-one-fragment')),
    traffic:hub.filter(o=>o.tags.includes('warlike-one-traffic')),
    vehicles:all.filter(o=>o.tags.includes('warlike-one-vehicle')),
    find:(z,re)=>named(z==='hub'?hub:tuto,re)[0]||null,
    named:(z,re)=>named(z==='hub'?hub:tuto,re),
    platform:named(tuto,/^Plateforme · entraînement/)[0]||null};
}
