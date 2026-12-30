const $ = id => document.getElementById(id);
const live = new Set(['KBOS','EHAM','VQPR','KSFO','LTFM','SAWH','KJFK','LXGB']);
let airports = [], selected = null;
const display = r => `${r[1] || r[0]} · ${r[2]}`;
function select(r) {
  selected = r;
  $('query').value = display(r);
  $('matches').replaceChildren();
  $('status').textContent = '';
  $('ticket').hidden = false;
  $('code').textContent = r[1] || r[0];
  $('name').textContent = r[2];
  $('place').textContent = [r[3],r[4]].filter(Boolean).join(', ');
  $('sky').textContent = r[8]; $('palette').textContent = r[6]; $('runways').textContent = r[12];
  const isLive = live.has(r[0]);
  $('animation').hidden = !isLive; $('still').hidden = isLive;
  $('animation').src = isLive ? `media/live/${encodeURIComponent(r[0])}.html` : 'about:blank';
  $('still').src = isLive ? '' : `https://www.holdingpatterns.xyz/previews/${encodeURIComponent(r[0])}.jpg`;
  $('still').onerror = () => { $('still').onerror = null; $('still').src = `thumbs/${encodeURIComponent(r[0])}.jpg`; };
  $('stage-note').textContent = isLive ? 'LIVE ANIMATION · TAP TO REDRAW' : 'AIRPORT ART PREVIEW';
  $('ticket').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function search() {
  const q = $('query').value.trim().toLocaleLowerCase();
  $('matches').replaceChildren();
  if (!q) { $('status').textContent = airports.length ? 'Search 3,235 airports.' : 'Loading flight board…'; return; }
  const found = airports.filter(r => [r[0],r[1],r[2],r[3],r[4]].some(v => String(v || '').toLocaleLowerCase().includes(q))).slice(0,8);
  $('status').textContent = found.length ? `${found.length} matching departure${found.length === 1 ? '' : 's'}${found.length === 8 ? ' shown' : ''}` : 'No airport found. Try a city or three-letter code.';
  found.forEach(r => { const b = document.createElement('button'); b.type='button'; b.setAttribute('role','option'); b.textContent=display(r); const small=document.createElement('small'); small.textContent=[r[3],r[4]].filter(Boolean).join(', '); b.append(small); b.onclick=()=>select(r); $('matches').append(b); });
}
$('query').addEventListener('input',search);
$('query').addEventListener('keydown',e=>{if(e.key==='Enter'){$('matches').querySelector('button')?.click();e.preventDefault();}});
$('go').onclick=()=>{const first=$('matches').querySelector('button');if(first)first.click();else search();};
$('share').onclick=async()=>{if(!selected)return;const text=`I found ${selected[2]} (${selected[1] || selected[0]}) in Holding Patterns ✈️ Find your airport:`;const url=`${location.origin}/api/share?airport=${encodeURIComponent(selected[0])}`;try{if(window.miniapp?.sdk?.actions?.composeCast)await window.miniapp.sdk.actions.composeCast({text,embeds:[url]});else if(navigator.share)await navigator.share({text,url});else await navigator.clipboard.writeText(`${text} ${url}`);}catch{}};
fetch('data/airports.json').then(r=>{if(!r.ok)throw Error('Airport list unavailable');return r.json();}).then(data=>{airports=data;$('status').textContent=`Search ${data.length.toLocaleString()} airports.`;const code=new URLSearchParams(location.search).get('airport');if(code){const r=data.find(r=>r[0].toUpperCase()===code.toUpperCase()||r[1].toUpperCase()===code.toUpperCase());if(r)select(r);}}).catch(()=>$('status').textContent='Flight board unavailable. Please try again.');
window.addEventListener('load',()=>{try{window.miniapp?.sdk?.actions?.ready();}catch{}});
