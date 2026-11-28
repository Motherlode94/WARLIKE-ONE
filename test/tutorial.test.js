import test from 'node:test';import assert from 'node:assert/strict';
import {tutoWalkable,pickTarget,GATES,STEPS,BOUNDS} from '../src/tutorial.js';
test('closed energy gates block the way until opened, one by one',()=>{assert.ok(tutoWalkable(0,0,0));assert.ok(!tutoWalkable(0,GATES[0]-1,0));assert.ok(tutoWalkable(0,GATES[0]-1,1));assert.ok(!tutoWalkable(0,GATES[1]-1,1));assert.ok(tutoWalkable(0,-60,4));assert.ok(!tutoWalkable(BOUNDS.maxX+1,0,4));assert.equal(STEPS.length,6);assert.equal(STEPS.at(-1).id,'portal')});
test('aim assist picks the nearest target inside the cone in front',()=>{const from={x:0,z:0},ts=[{x:0,z:-10,id:'far'},{x:.5,z:-5,id:'near'},{x:8,z:0,id:'side'},{x:0,z:5,id:'behind'}];assert.equal(pickTarget(from,0,ts).id,'near');assert.equal(pickTarget(from,Math.PI,ts).id,'behind');assert.equal(pickTarget(from,0,[{x:8,z:0}]),null)});
test('arena cover blocks movement',()=>{assert.ok(!tutoWalkable(0,-41.5,4,[{x:0,z:-41.5,w:2.6,d:1}]))});
