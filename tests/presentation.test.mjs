import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePalette,tickerItems,laneTicker} from '../work/presentation.mjs';
import {modelCards,validateRegistry,loadPublicModels,HF_MODELS} from '../work/store.mjs';
import {createWorkspace} from '../work/session.mjs';
import {readFile} from 'node:fs/promises';
test('appearance choices preserve the original glass palette and reject unknown saved values',()=>{for(const p of ['light','dark','glass'])assert.equal(normalizePalette(p),p);assert.equal(normalizePalette('forged'), 'light');});
test('tickers derive progress from real workspace returns and receipts',async()=>{const s=createWorkspace();let state=await s.snapshot();assert.ok(tickerItems(state).includes('0 / 3 contributions returned'));await s.begin('Test','Selected text');await s.prepare('build',{share:true});await s.approve('build');await s.run('build');state=await s.snapshot();assert.ok(tickerItems(state).includes('1 / 3 contributions returned'));assert.ok(laneTicker(state.workspaces[0]).includes('local receipt available'));assert.ok(!laneTicker(state.workspaces[1]).includes('local receipt available'));});
test('Hugging Face metadata never creates a runtime or executable link',()=>{const [card]=modelCards([{id:'org/model',pipeline_tag:'text-generation'}]);assert.equal(card.url,'https://huggingface.co/org/model');assert.equal(card.status,'metadata_only');for(const id of ['https://evil.test','../secret','x/<script>','org/model?token=secret'])assert.throws(()=>modelCards([{id}]));});
test('source registry has verified domains and independent categories',async()=>{const raw=JSON.parse(await readFile(new URL('../work/store-registry.json',import.meta.url)));const entries=validateRegistry(raw);assert.equal(entries.length,4);assert.throws(()=>validateRegistry({...raw,entries:[{...raw.entries[0],url:'https://evil.test'}]}));assert.deepEqual(new Set(entries.map(e=>e.category)),new Set(['models','datasets','spaces','indexes']));});
test('public index request contains no intent, credentials or inference request',async()=>{let called;const data=await loadPublicModels(async(url,options)=>{called={url,options};return new Response(JSON.stringify([{id:'org/model'}]));});assert.equal(called.url,HF_MODELS);assert.equal(called.options.credentials,'omit');assert.equal(called.options.body,undefined);assert.equal(data.length,1);});
test('public index failures and oversized payloads remain failures',async()=>{await assert.rejects(loadPublicModels(async()=>new Response('',{status:429})),/429/);await assert.rejects(loadPublicModels(async()=>new Response('x'.repeat(131073))),/large/);});
test('Work exposes the nested views and store',async()=>{
  const s=await readFile(new URL('../work/index.html',import.meta.url),'utf8');
  for(const id of ['store-title','store-grid','app-ticker','context-content','output-content','receipt-content'])assert.ok(s.includes(`id="${id}"`),id);
  for(const value of ['light','dark','glass'])assert.ok(s.includes(`data-palette-choice="${value}"`),value);
});
