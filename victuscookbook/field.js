'use strict';
(async () => {
  const $ = id => document.getElementById(id);
  const svg = $('field'), NS = 'http://www.w3.org/2000/svg';
  const copy = $('copy');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('brief').textContent); $('copy-status').textContent = 'Agent brief copied.'; }
    catch { $('copy-status').textContent = 'Copy the brief from the text below.'; }
  });
  function shape(tag, attrs, parent = svg) {
    const el = document.createElementNS(NS, tag);
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    parent.append(el);
    return el;
  }
  let rows;
  try {
    const response = await fetch('./signals.json');
    if (!response.ok) throw Error('Guide unavailable');
    rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 3 || new Set(rows.map(x=>x.id)).size !== rows.length || !rows.every(x=>Number.isSafeInteger(x.id)&&x.id>0&&typeof x.title==='string'&&/^#[a-f\d]{6}$/i.test(x.color))) throw Error('Guide invalid');
  } catch {
    $('selected').textContent = 'Guide unavailable. Open the original field above.';
    $('turn').disabled = true;
    return;
  }
  let active = Number(new URL(location.href).searchParams.get('ch'));
  if (!rows.some(x => x.id === active)) active = rows[0].id;
  const buttons = rows.map(row => {
    const b = document.createElement('button');
    b.textContent = 'CH ' + row.id + ' · ' + row.title;
    b.addEventListener('click', () => select(row.id));
    $('signals').append(b);
    return b;
  });
  function render() {
    svg.replaceChildren();
    for (let i=1;i<=3;i++) shape('ellipse',{cx:280,cy:146,rx:67*i,ry:31*i,fill:'none',stroke:'#365244'});
    let seed = 1927;
    for(let i=0;i<96;i++) {
      seed=(seed*1664525+1013904223)>>>0; const x=(seed>>>8)%550+5;
      seed=(seed*1664525+1013904223)>>>0; const y=(seed>>>8)%270+5;
      shape('circle',{cx:x,cy:y,r:i%7===0?1.2:.65,fill:'#719789',opacity:.46});
    }
    rows.forEach((row,i) => {
      const angle=Number($('turn').value)*Math.PI/180+[-1.7,.45,2.7][i];
      const x=280+Math.cos(angle)*201, y=146+Math.sin(angle)*93, on=row.id===active;
      const g=shape('g',{transform:'translate('+x+' '+y+')'});
      const title=shape('title',{},g); title.textContent=row.title;
      shape('circle',{cx:0,cy:0,r:24,fill:'transparent',cursor:'pointer'},g);
      shape('circle',{cx:0,cy:0,r:on?18:13,fill:'#0b1711',stroke:row.color,'stroke-width':on?2:1},g);
      shape('path',{d:'M0 -7 7 0 0 7 -7 0Z',fill:row.color},g);
      const t=shape('text',{x:0,y:-27,fill:on?'#fff4ce':'#b9d4c9','text-anchor':'middle','font-size':15,'font-family':'monospace'},g);
      t.textContent='CH '+row.id;
      g.addEventListener('click',()=>select(row.id));
    });
  }
  function select(id, update=true) {
    active=id;
    if(update){ const u=new URL(location.href); u.searchParams.set('ch',id); history.replaceState(null,'',u); }
    const row=rows.find(x=>x.id===id);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed', String(rows[i].id===id)));
    $('selected').textContent='Selected · '+row.title;
    $('tune').textContent='Tune CH '+id+' ↗';
    $('tune').href='https://commandprompt-ae.static.hf.space/tv.html?ch='+id;
    render();
  }
  $('turn').addEventListener('input',render);
  select(active,false);
})();
