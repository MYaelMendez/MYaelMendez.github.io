import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
const legacy=await readFile(new URL('../origin/index.html',import.meta.url),'utf8');
const home=await readFile(new URL('../index.html',import.meta.url),'utf8');
const work=await readFile(new URL('../work/index.html',import.meta.url),'utf8');
test('preserved terminal retains its atlas, controls and original destinations',()=>{for(const needle of ['base href="../"','id="mesh"','id="cmd"','id="theme-toggle"','id="env-toggle"','ae-atlas.js','webmcp.js','./mcp/agents/','./mcp/kinetic/'])assert.ok(legacy.includes(needle),needle);});
test('legacy helper is initialized before its first call and script parses',()=>{const script=[...legacy.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes('function resolve(q)'));new Script(script);assert.ok(script.indexOf('function $(id)')<script.indexOf("$('theme-toggle')"));});
test('homepage retains the estate entry without automatic redirection',()=>{for(const needle of ['rel="canonical" href="https://myaelmendez.github.io/"','id="atlas"','id="cmd"','href="./plaeyr-chat/"'])assert.ok(home.includes(needle),needle);assert.ok(!home.includes('http-equiv="refresh"'));});
test('work route retains local glass workspace with optional Site and origin links',()=>{for(const needle of ['id="intent-form"','data-lane="build"','data-lane="inspect"','data-lane="review"','id="contributions"','../origin/','https://yael-mendez.teologia-7508.chatgpt.site/','No AI model or external runtime connected'])assert.ok(work.includes(needle),needle);assert.ok(!work.includes('http-equiv="refresh"'));});
test('channel 26 embeds only while open and retains a direct provider link',()=>{
  const url='https://commandprompt-ae.static.hf.space/tv.html?ch=26';
  assert.ok(home.includes(`href="${url}"`));
  const script=[...home.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).find(x=>x.includes("ae-tv-channel-26-toggle"));
  assert.ok(script);
  let children=[];
  let listener;
  const toggle={open:false,addEventListener:(event,fn)=>{assert.equal(event,'toggle');listener=fn;}};
  const mount={get firstChild(){return children[0]||null;},appendChild:node=>children.push(node),removeChild:node=>{children=children.filter(child=>child!==node);}};
  const frame={attributes:{},setAttribute(name,value){this.attributes[name]=value;}};
  new Script(script).runInNewContext({document:{
    getElementById:id=>id==='ae-tv-channel-26-toggle'?toggle:id==='ae-tv-channel-26-frame'?mount:{href:url},
    createElement:tag=>{assert.equal(tag,'iframe');return frame;}
  }});
  assert.equal(children.length,0);
  toggle.open=true;listener();
  assert.equal(children[0],frame);
  assert.equal(frame.src,url);
  assert.equal(frame.title,'æ TV · channel 26');
  toggle.open=false;listener();
  assert.equal(children.length,0);
});
