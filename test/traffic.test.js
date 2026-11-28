import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {layout,validScene} from '../src/engine-scene.js';
import {registerModels} from '../src/engine-scene.js';
import {along,project,PERIMETER,LOOP} from '../src/traffic.js';
const data=JSON.parse(readFileSync(new URL('../assets/scene/warlike-one.scene.json',import.meta.url)));registerModels(data.models);const lay=layout(validScene(data));
test('la scène contient des véhicules garés, un bus, une navette et de la circulation',()=>{
  assert.equal(lay.vehicles.length,8);assert.equal(lay.traffic.length,4);
  assert.ok(lay.vehicles.some(o=>/^Bus/.test(o.name)));assert.ok(lay.tuto.some(o=>o.name==='Navette de largage'));
  for(const o of [...lay.vehicles,...lay.traffic])assert.ok(o.model,o.name+' a un modèle');
  assert.ok(lay.obstacles.hub.some(o=>o.name==='Voiture garée'),'les voitures garées bloquent le joueur');
  assert.ok(lay.traffic.every(o=>!lay.decor.hub.includes(o)),'la circulation est animée par le jeu');
});
test('les voitures en circulation partent sur la boucle de routes',()=>{
  assert.equal(PERIMETER,2*24+2*46);
  for(const o of lay.traffic){const p=along(project(o.x,o.z));assert.ok(Math.hypot(p.x-o.x,p.z-o.z)<.6,o.name)}
  const a=along(0),b=along(1);assert.deepEqual([a.x,a.z],LOOP[0]);assert.ok(b.x>a.x);
});
