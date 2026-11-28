import test from 'node:test';import assert from 'node:assert/strict';import {existsSync} from 'node:fs';
import {districts,personas,homeOf,spawnFor,walkable,nearby,gearOf,cleanName,personaById} from '../src/world.js';
test('every persona belongs to a district and spawns on walkable ground facing home',()=>{
 assert.equal(new Set(personas.map(p=>p.id)).size,personas.length);
 for(const p of personas){const d=homeOf(p);assert.ok(d,p.id);assert.ok(gearOf[d.id]);const s=spawnFor(p);assert.ok(walkable(s.x,s.z),p.id);assert.equal(nearby(s),null);
  const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw),tx=d.x-s.x,tz=d.z-s.z;assert.ok((fx*tx+fz*tz)/Math.hypot(tx,tz)>.99,p.id+' faces home');
  for(const c of [p.skin,p.hair,p.outfit])assert.match(c,/^#[0-9a-f]{6}$/i);
  if(p.portrait)assert.ok(existsSync(new URL('../assets/portraits/'+p.portrait,import.meta.url)),p.portrait)}
 for(const d of districts)assert.ok(personas.some(p=>p.district===d.id),d.id+' has a persona')});
test('pseudo is cleaned and unknown ids are ignored',()=>{assert.equal(cleanName('  <Neo>\n '),'Neo');assert.equal(cleanName('x'.repeat(30)).length,16);assert.equal(personaById('inconnu'),null)});
import {plaza,trees} from '../src/world.js';
test('fountain and trees block movement but never an entrance or a spawn',()=>{assert.ok(!walkable(0,0));assert.ok(walkable(0,12));for(const t of trees)assert.ok(!walkable(t.x,t.z));for(const d of districts){const e={x:d.x+(d.x===0?0:-Math.sign(d.x)*6),z:d.z+(d.x===0?6:0)};assert.ok(trees.every(t=>Math.hypot(t.x-e.x,t.z-e.z)>3),d.id)}});
import {SECRETS,LORE} from '../src/world.js';import {tutoWalkable} from '../src/tutorial.js';
test('every discovery is unique and reachable',()=>{assert.equal(new Set(SECRETS.map(s=>s.id)).size,SECRETS.length);assert.ok(LORE.length>=3);
 for(const s of SECRETS){if(s.where==='hub'&&s.kind==='fragment')assert.ok(walkable(s.x,s.z),s.id);if(s.where==='tuto')assert.ok(tutoWalkable(s.x,s.z,4),s.id);assert.ok(s.title&&s.hint)}});
