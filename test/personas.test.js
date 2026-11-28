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
