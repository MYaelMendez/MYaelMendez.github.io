import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const orig=readFileSync(new URL("./index.original.html.txt",import.meta.url),"utf8");
const moved=readFileSync(new URL("./index.html",import.meta.url),"utf8");
const script=html.match(/<script>([\s\S]+)<\/script>/)[1];
const translated=[...html.matchAll(/data-en="([^"]+)" data-es-419="([^"]+)" data-pt-br="([^"]+)"/g)].map(m=>({texts:{"data-en":m[1],"data-es-419":m[2],"data-pt-br":m[3]},textContent:m[2],getAttribute(k){return this.texts[k]}}));
assert.equal(translated.length,(html.match(/data-en="/g)||[]).length);
assert.ok(translated.length>=25);
function boot(hash="",stored=null){
 const calls=[], nav=[], state={lang:"es-419"}, btns=["en","es-419","pt-BR"].map(lang=>({dataset:{lang},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(_,fn){this.fn=fn}}));
 const ctx={location:{hash,search:"",replace(s){nav.push(s)}},document:{documentElement:state,querySelectorAll(s){return s==="[data-en]"?translated:btns}},localStorage:{getItem(){return stored},setItem(...a){calls.push(a)}}};
 vm.runInNewContext(script,ctx);return {state,nav,btns,calls};
}
let d=boot();assert.equal(d.state.lang,"es-419");
for(const [idx,key] of [[0,"en"],[2,"pt-BR"],[1,"es-419"]]){
 d.btns[idx].fn();assert.equal(d.state.lang,key);assert.equal(d.btns.filter(b=>b.attrs["aria-pressed"]==="true").length,1);
 for(const n of translated)assert.equal(n.textContent,n.texts["data-"+key.toLowerCase()]);
}
assert.equal(boot("","pt-BR").state.lang,"pt-BR");
assert.equal(boot("","not-real").state.lang,"es-419");
assert.deepEqual(boot("#intent=ver/filmreel-001").nav,["/origin2/#intent=ver/filmreel-001"]);
assert.deepEqual(boot("#root-tape-frame").nav,["/origin2/#root-tape-frame"]);
for(const target of ["you","store","agents"])assert.deepEqual(boot("#"+target).nav,[]);
const urls=x=>[...x.matchAll(/(?:href|src)="([^"]+)"/g)].map(m=>m[1]);
const normalized=(u,base)=>new URL(u,base).href;
const oldUrls=urls(orig),newUrls=urls(moved);assert.equal(oldUrls.length,newUrls.length);
for(let i=0;i<oldUrls.length;i++){
 const from=oldUrls[i];if(from.startsWith("#")){assert.equal(newUrls[i],from);continue;}
 if(from.includes("+s.url+")){assert.equal(from,newUrls[i]);continue;}
 if(i===1){assert.equal(newUrls[i],"https://myaelmendez.github.io/origin2/");continue;}
 assert.equal(normalized(from,"https://myaelmendez.github.io/"),normalized(newUrls[i],"https://myaelmendez.github.io/origin2/"));
}
assert.equal((moved.match(/fetch\('\/estate.json'/g)||[]).length,2);
assert.ok(!html.includes("fetch("));assert.ok(!html.includes("<iframe"));assert.ok(!html.includes("http://"));
console.log("PASS · 3 languages, persistence, invalid locale, 2 legacy redirects, 3 landing anchors, "+oldUrls.length+" archived href/src equivalence, estate fetch, no automatic external network.");
const css=readFileSync(new URL("../assets/brand/ae-global-cosmos.css",import.meta.url),"utf8");
assert.ok(html.includes('href="/assets/brand/ae-global-cosmos.css"'));
assert.ok(html.includes('class="cosmos" aria-hidden="true"'));
const artwork=Buffer.from(css.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/)[1],"base64");
assert.equal(artwork.subarray(0,4).toString(),"RIFF");
assert.equal(artwork.subarray(8,12).toString(),"WEBP");
assert.ok(artwork.length<180000);
assert.ok(css.includes("@media(prefers-reduced-motion:reduce)"));
assert.ok(css.includes("pointer-events:none"));
console.log("PASS · local 114 KB WebP backdrop, decorative layer, reduced motion.");
