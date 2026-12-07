export const FILM_URL = 'https://commandprompt-ae.static.hf.space/tv.html?ch=23';
export const FILM_KEY = 'ver/filmreel-001';
export function resolveIntent(raw) {
  if (typeof raw !== 'string' || raw.length > 120) return null;
  const s = raw.trim().normalize('NFC');
  return s === FILM_KEY || s === 'æ:///'+FILM_KEY ? {key:FILM_KEY,url:FILM_URL,title:'Watch Film Reel 001'} : null;
}
if (typeof document !== 'undefined') boot();
function boot(){
  const $=id=>document.getElementById(id);
  const form=$('ih-code'),input=$('ih-command'),result=$('ih-result'),watch=$('ih-watch');
  const cushion=$('ih-cushion'),select=$('ih-language'),player=$('ih-audio'),track=$('ih-track'),rail=$('ih-rail'),quiet=$('ih-note'),voice=$('ih-recite'),motion=$('ih-motion'),source=$('ih-source'),verses=$('ih-verses');
  if(!form||!cushion)return;
  let data=null, loading=null, selected=null, idx=-1, animate=true;
  watch.href=FILM_URL;
  function show(route, error){
    result.hidden=false;
    result.textContent=route?'Resolved · Film Reel 001 · æ TV channel 23. Open it to start playback.':error;
    watch.hidden=!route;
  }
  function hash(){
    const h=new URLSearchParams(location.hash.slice(1));
    if(!h.has('intent'))return;
    const route=h.getAll('intent').length===1?resolveIntent(h.get('intent')):null;
    show(route,'This intention is not in the public route list.');
    if(route) input.value='æ:///'+route.key;
  }
  hash(); addEventListener('hashchange',hash);
  form.addEventListener('submit',e=>{
    e.preventDefault();const route=resolveIntent(input.value);
    if(!route){show(null,'Unknown command. Try æ:///ver/filmreel-001.');return;}
    history.replaceState(null,'','#intent='+route.key);
    show(route);
  });
  const asset=new URL('./faithful-cushion/',import.meta.url);
  function stop(){player.pause();if(player.readyState)player.currentTime=0;rail.classList.remove('rolling');}
  function selectText(k){
    const row=data?.find(x=>x.lang===k);
    if(!row)return;
    stop(); selected=row; idx=-1;
    source.textContent=row.edition+' · Matthew 6:9–13';source.href=row.source;
    rail.lang=row.lang;rail.dir='auto';verses.lang=row.lang;verses.dir='auto';
    verses.replaceChildren(...row.verses.map(t=>{const p=document.createElement('p');p.textContent=t;return p;}));
    player.src=new URL(row.audio,asset).href;
    draw(0); quiet.textContent='Ready to recite. '+row.edition+'.';
  }
  function draw(t){
    if(!selected)return;
    let i=0;for(let n=1;n<selected.starts.length;n++){if(selected.starts[n]<=t)i=n;}if(i===idx)return;
    idx=i; track.textContent=selected.verses[i];
    if(!player.paused&&animate){rail.classList.remove('rolling');void rail.offsetWidth;rail.classList.add('rolling');}
  }
  function init(){
    if(data||loading)return;
    loading=fetch(new URL('prayers.json',asset))
      .then(r=>{if(!r.ok)throw Error();return r.json();})
      .then(rows=>{
        if(!Array.isArray(rows)||rows.length!==6||rows.some(x=>!/^(de|en|es|pt|fr|zh-Hans)\.mp3$/.test(x.audio)||!Array.isArray(x.verses)||x.verses.length!==5||!Array.isArray(x.starts)||x.starts.length!==5||new URL(x.source).protocol!=='https:'))throw Error();
        data=rows;select.replaceChildren(...data.map(x=>new Option(x.label,x.lang)));select.disabled=false;voice.disabled=false;selectText('de');
      })
      .catch(()=>{quiet.textContent='The prayer could not load. Read Matthew 6:9–13 at the source below.';})
      .finally(()=>{loading=null;});
  }
  cushion.addEventListener('toggle',()=>{if(cushion.open)init();else stop();});
  if(cushion.open)init();
  select.addEventListener('change',()=>selectText(select.value));
  voice.addEventListener('click',()=>{if(selected){player.volume=1;player.muted=false;player.play().catch(()=>{quiet.textContent='Audio did not start. Use the player below or read the prayer.';});}});
  $('ih-stop').addEventListener('click',()=>{stop();draw(0);quiet.textContent='Recitation stopped.';});
  motion.addEventListener('click',()=>{animate=!animate;motion.setAttribute('aria-pressed',String(!animate));rail.classList.toggle('rolling',animate&&!player.paused);motion.textContent=animate?'Freeze ticker':'Resume ticker';});
  player.addEventListener('timeupdate',()=>draw(player.currentTime));
  player.addEventListener('playing',()=>{quiet.textContent='Reciting '+selected.label+'.';rail.classList.toggle('rolling',animate);});
  player.addEventListener('pause',()=>rail.classList.remove('rolling'));
  player.addEventListener('ended',()=>{rail.classList.remove('rolling');quiet.textContent='Recitation complete.';});
  player.addEventListener('error',()=>{if(selected)quiet.textContent='Audio unavailable. You can still read the prayer below.';});
  addEventListener('pagehide',stop);
}
