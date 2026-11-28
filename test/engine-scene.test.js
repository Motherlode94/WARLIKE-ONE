import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {layout,toWorld,validScene,saveImportedScene,LOCAL_KEY,loadEngineScene,modelUrl} from '../src/engine-scene.js';
const scene=JSON.parse(readFileSync(new URL('../assets/scene/warlike-one.scene.json',import.meta.url)));
const entities=validScene(scene);

test('la scène officielle WarLike Engine décrit le hub et l’entraînement',()=>{
  const l=layout(entities);
  assert.equal(l.districts.length,6);assert.equal(l.personas.length,17);
  assert.ok(l.tuto.length>40&&l.hub.length>100);assert.ok(l.platform);
  assert.ok(l.decor.hub.length>0&&l.decor.tuto.length>0);
});
test('les WarLike Originals sont des boîtes étiquetées wlo:<id> dans l’Engine',()=>{
  const ids=layout(entities).hub.flatMap(o=>o.tags.filter(t=>t.startsWith('wlo:')));
  for(const id of ['mars-habitat','industrial-warehouse','radar-station','guard-tower','concrete-road-block'])assert.ok(ids.includes('wlo:'+id),id);
});
test('un objet déplacé ou ajouté dans l’Engine apparaît dans le jeu',()=>{
  const edited=structuredClone(entities);
  const fountain=edited.find(e=>e.name==='Fontaine');fountain.x+=5*64;
  edited.push({id:9999,type:'mesh3d',name:'Statue ajoutée',assetId:'primitive-cube',x:40*64,y:30*64,w:128,h:192,depth3d:128,color:'#ff0000',collision3d:true,solid3d:true});
  const l=layout(edited),before=layout(entities);
  assert.equal(l.find('hub',/^Fontaine$/).x,before.find('hub',/^Fontaine$/).x+5);
  const added=l.find('hub',/^Statue ajoutée$/);assert.ok(added);assert.ok(l.decor.hub.includes(added));assert.ok(l.obstacles.hub.includes(added));
  assert.deepEqual([added.x,added.z],[1,-9]);
});
test('un objet supprimé dans l’Engine disparaît du jeu',()=>{
  const l=layout(entities.filter(e=>e.name!=='Fontaine'));assert.equal(l.find('hub',/^Fontaine$/),null);
});
test('une scène exportée par l’éditeur est importée puis prioritaire',async()=>{
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const n=saveImportedScene(JSON.stringify({version:5,entities,camera:{}}),storage);
  assert.equal(n,entities.length);assert.ok(store.has(LOCAL_KEY));
  const got=await loadEngineScene(storage);assert.equal(got.source,'import');assert.equal(got.entities.length,entities.length);
  assert.throws(()=>saveImportedScene('{"foo":1}',storage));
});
test('les modèles du catalogue Engine pointent vers l’Asset Store',()=>{
  const withModel=entities.map(toWorld).filter(o=>o.model);assert.ok(withModel.length>50);
  for(const o of withModel)assert.match(modelUrl(o.model),/^https:\/\/warlike-asset-stores\.pages\.dev\/assets\/free\/.+\.glb$/);
});
