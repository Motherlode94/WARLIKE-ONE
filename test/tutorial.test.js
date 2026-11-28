import test from 'node:test';import assert from 'node:assert/strict';
import {tutoWalkable,pickTarget,GATES,STEPS,BOUNDS} from '../src/tutorial.js';
test('closed energy gates block the way until opened, one by one',()=>{assert.ok(tutoWalkable(0,0,0));assert.ok(!tutoWalkable(0,GATES[0]-1,0));assert.ok(tutoWalkable(0,GATES[0]-1,1));assert.ok(!tutoWalkable(0,GATES[1]-1,1));assert.ok(tutoWalkable(0,-60,4));assert.ok(!tutoWalkable(BOUNDS.maxX+1,0,4));assert.equal(STEPS.length,7);assert.ok(STEPS.some(x=>x.id==='boss'));assert.equal(STEPS.at(-1).id,'portal')});
test('aim assist picks the nearest target inside the cone in front',()=>{const from={x:0,z:0},ts=[{x:0,z:-10,id:'far'},{x:.5,z:-5,id:'near'},{x:8,z:0,id:'side'},{x:0,z:5,id:'behind'}];assert.equal(pickTarget(from,0,ts).id,'near');assert.equal(pickTarget(from,Math.PI,ts).id,'behind');assert.equal(pickTarget(from,0,[{x:8,z:0}]),null)});
test('arena cover blocks movement',()=>{assert.ok(!tutoWalkable(0,-41.5,4,[{x:0,z:-41.5,w:2.6,d:1}]))});
import {rayTarget} from '../src/tutorial.js';
test('crosshair ray hits the enemy it points at, nearest first, with a little assist',()=>{const o={x:0,y:1.6,z:0},d={x:0,y:0,z:-1};const a={x:0,y:1.6,z:-10,r:.8,id:'a'},b={x:0,y:1.6,z:-20,r:.8,id:'b'},c={x:3,y:1.6,z:-10,r:.8,id:'c'};
 assert.equal(rayTarget(o,d,[b,a,c]).id,'a');assert.equal(rayTarget(o,d,[c]),null);assert.equal(rayTarget(o,d,[{x:1.1,y:1.6,z:-10,r:.8,id:'edge'}]).id,'edge');assert.equal(rayTarget(o,d,[{x:0,y:1.6,z:10,r:.8}]),null)});
