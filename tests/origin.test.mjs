import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
const legacy=await readFile(new URL('../origin/index.html',import.meta.url),'utf8');
const home=await readFile(new URL('../origin2/index.html',import.meta.url),'utf8');
test('preserved terminal retains its atlas, controls and original destinations',()=>{for(const needle of ['base href="../"','id="mesh"','id="cmd"','id="theme-toggle"','id="env-toggle"','ae-atlas.js','webmcp.js','./mcp/agents/','./mcp/kinetic/'])assert.ok(legacy.includes(needle),needle);});
test('legacy helper is initialized before its first call and script parses',()=>{const script=[...legacy.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes('function resolve(q)'));new Script(script);assert.ok(script.indexOf('function $(id)')<script.indexOf("$('theme-toggle')"));});
test('origin2 preserves the estate, direct workshop doorway, and the film source',()=>{
  for(const needle of ['id="plaeyr-banner"','id="plaeyr-frame"','/plaeyr-chat/','llm-store.html','estate.json','molt-photos%2Fexperiments%2Fplaeyr-film19%2Ffilm19.mp4'])assert.ok(home.includes(needle),needle);
  assert.ok(!home.includes('http-equiv="refresh"'));
});
test('origin2 væwport keeps one frame and gates tune events by origin and source',()=>{
  assert.equal([...home.matchAll(/id="plaeyr-frame"/g)].length,1);
  for(const needle of ['data-view="watch"','data-view="tune"','data-view="copy"','/channel-launch/index.html','?duplicate=true','e.origin!==hf','e.source!==frame.contentWindow','Number.isInteger(packet.channel)',"'ae-tv-tune/v1'","frame.removeAttribute('src')"])assert.ok(home.includes(needle),needle);
  const script=[...home.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes('ae-tv-tune/v1'));
  new Script(script);
});
test('Work retains the glass workspace and links to the separate origin and original Site',async()=>{
  const work=await readFile(new URL('../work/index.html',import.meta.url),'utf8');
  for(const needle of ['id="intent-form"','data-lane="build"','data-lane="inspect"','data-lane="review"','id="contributions"','../origin/','https://yael-mendez.teologia-7508.chatgpt.site/','No AI model or external runtime connected'])assert.ok(work.includes(needle),needle);
  assert.ok(!work.includes('http-equiv="refresh"'));
});

test('exact prior root is retained and the new global landing passes its checks',async()=>{
  const archived=await readFile(new URL('../origin2/index.original.html.txt',import.meta.url));
  assert.equal(createHash('sha256').update(archived).digest('hex'),'706efcafd23b94d6b2d9d3282a80fdc8db3ff130bdd4ff1c235c6e8b7dfcfec6');
  await import('../origin2/check-global.mjs');
});

test('Vos opens the first-copy lesson and its local practice checks pass',async()=>{
  const global=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const you=global.split('<section id="you">')[1].split('</section>')[0];
  assert.ok(you.includes('href="/mi-primera-copia/"'));
  await import('../mi-primera-copia/check.mjs');
});
