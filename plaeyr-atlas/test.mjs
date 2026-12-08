import assert from 'node:assert/strict';
import fs from 'node:fs';
import {adapters,prepare,format,check} from './connect.mjs';
const {nodes}=JSON.parse(fs.readFileSync('atlas.json','utf8'));
assert.equal(nodes.length,102);
assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);
const wasm=await WebAssembly.instantiate(fs.readFileSync('atlas.wasm'));
const e=wasm.instance.exports;
const p=(c,s)=>{const v=e.project(1,1,0,.5,c,s,1,0,1,0);return [...new Float32Array(e.memory.buffer,v,3)];};
assert.notDeepEqual(p(1,0),p(0,1));
const seen=new Set();
for(const agent of Object.keys(adapters)){
 const packet=await prepare(agent,'Review the atlas label.',nodes[0],{yaw:0,axis:0,pitch:0});assert.equal(packet.authority,'HUMAN://ROOT');assert.deepEqual(packet.permissions,[]);
 assert.equal(Object.hasOwn(packet.node,'url'),false);assert.deepEqual(packet.node.address,nodes[0].xyz);seen.add(packet.id);
 const reply={schema:'plaeyr.atlas.reply/1',agent,handoff:packet.id,summary:'Sample review'};
 assert.ok(format(packet).includes(packet.id));assert.equal(check(JSON.stringify(reply),packet),'Sample review');assert.throws(()=>check(JSON.stringify({...reply,handoff:'bad'}),packet));assert.throws(()=>check(JSON.stringify({...reply,action:'unrequested'}),packet));
}
assert.equal(seen.size,4);
console.log('102 nodes, 4D projection, all four adapters, and invalid replies passed');
