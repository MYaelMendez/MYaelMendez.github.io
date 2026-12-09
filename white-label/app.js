'use strict';
const by=id=>document.getElementById(id);
const key='ae-label-v1', schema='ae-white-label/1';
const initial={glyph:'',name:'',accent:'#bad090'};
let storage=true;
function normalize(v){
  if(!v||typeof v.glyph!=='string'||typeof v.name!=='string'||typeof v.accent!=='string') return null;
  const glyph=v.glyph.trim(),name=v.name.trim(),accent=v.accent;
  if(!glyph||glyph.length>2||name.length>28||!/^#[0-9a-f]{6}$/i.test(accent)||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(glyph+name)) return null;
  return {glyph,name,accent};
}
function read(){try{return normalize(JSON.parse(localStorage.getItem(key)))||initial;}catch{return initial;}}
const status=s=>{by('status').textContent=s;};
function form(){return {glyph:by('glyph').value,name:by('name').value,accent:by('accent').value};}
function paint(){
  const d=form(),p=by('preview');by('mark').textContent=d.glyph.trim()||'æ';by('brand').textContent=d.name.trim()||'Your name here';
  p.style.setProperty('--accent',d.accent);
  const linear=i=>{const c=parseInt(d.accent.slice(i,i+2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
  p.style.setProperty('--mark-ink',.2126*linear(1)+.7152*linear(3)+.0722*linear(5)>.179?'#000':'#fff');
}
function load(v){for(const k of ['glyph','name','accent']) by(k).value=v[k];paint();}
function save(v){try{localStorage.setItem(key,JSON.stringify(v));storage=true;}catch{storage=false;}return storage;}
function valid(){const v=normalize(form());if(!v)status('Enter a glyph and a valid name and accent first.');return v;}
by('editor').addEventListener('input',paint);
by('editor').addEventListener('submit',e=>{e.preventDefault();const v=valid();if(v) status(save(v)?'Saved. Open your branded homepage below.':'This browser blocked storage. Export your profile to keep it.');});
by('reset').onclick=()=>{try{localStorage.removeItem(key);status('Branding reset in this browser.');}catch{status('Preview reset. This browser blocked changing storage.');}load(initial);};
by('export').onclick=()=>{const v=valid();if(!v)return;const u=URL.createObjectURL(new Blob([JSON.stringify({schema,...v},null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='ae-white-label.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);status('Profile ready. Import it in another browser or fork.');};
by('import').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>4096)throw Error();const o=JSON.parse(await f.text());const d=o?.schema===schema&&normalize(o);if(!d)throw Error();load(d);status('Profile loaded into the preview. Select Save to apply.');}catch{status('That file is not a valid æ white-label profile. Nothing changed.');}};
let promptEvent;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;by('install').hidden=false;});
by('install').onclick=async()=>{if(!promptEvent)return;const p=promptEvent;promptEvent=null;by('install').hidden=true;try{await p.prompt();}catch{status('Use your browser’s install menu.');}};
load(read());
if('serviceWorker' in navigator) addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

const copyStatus=s=>{by('copy-status').textContent=s;};
function copyProfile(){
  return normalize({...form(),glyph:form().glyph.trim()||'æ'});
}
by('open-plaeyr').onclick=()=>{
  const p=copyProfile();
  if(!p){copyStatus('Enter a valid name, glyph and color first.');return;}
  if(save(p)){location.assign('./ae.html');return;}
  copyStatus('Browser storage is blocked. Download your copy to take the profile with you.');
};
by('download-plaeyr').onclick=async()=>{
  const p=copyProfile();if(!p){copyStatus('Enter a valid name, glyph and color first.');return;}
  const btn=by('download-plaeyr');btn.disabled=true;
  try{
    const r=await fetch('./ae.html');if(!r.ok)throw Error();
    const template=await r.text(),marker='<script id="brand-profile" type="application/json">null</'+'script>';
    if(!template.includes(marker))throw Error();
    const json=JSON.stringify(p).replace(/[<>&]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
    const file=template.replace(marker,()=>marker.replace('>null<','>'+json+'<'));
    const u=URL.createObjectURL(new Blob([file],{type:'text/html'}));
    const a=document.createElement('a');a.href=u;a.download='ae.html';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
    copyStatus('Your copy is ready. No profile or video was uploaded.');
  }catch{copyStatus('Could not prepare the download. Try again.');}
  finally{btn.disabled=false;}
};
