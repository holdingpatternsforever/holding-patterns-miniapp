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
let inFarcaster = false;
window.addEventListener('load',async()=>{
  const sdk = window.miniapp?.sdk;
  if (!sdk) return;
  try {
    await sdk.actions.ready();
    inFarcaster = await sdk.isInMiniApp();
  } catch { inFarcaster = false; }
});

// Ask the Farcaster host to handle external destinations. Ordinary browsers keep native links.
document.addEventListener('click',async event=>{
  const link = event.target.closest('a[href^="https://"]');
  if (!link || !inFarcaster) return;
  event.preventDefault();
  try {
    await window.miniapp.sdk.actions.openUrl({url:link.href});
  } catch {
    window.location.href = link.href;
  }
});

// A short flight board of the eight animations included in the site.
const exampleNames = {KBOS:'BOS · Boston',EHAM:'AMS · Amsterdam',VQPR:'PBH · Paro',KSFO:'SFO · San Francisco',LTFM:'IST · Istanbul',SAWH:'USH · Ushuaia',KJFK:'JFK · New York',LXGB:'GIB · Gibraltar'};
const picks = $('example-picks');
for (const [ident,label] of Object.entries(exampleNames)) {
  const button = document.createElement('button');
  button.type = 'button'; button.setAttribute('aria-pressed',String(ident === 'KBOS'));
  button.setAttribute('aria-label',`Watch ${label} draw`);
  const image = document.createElement('img'); image.src = `media/live/${ident}.jpg`; image.alt = ''; image.loading = 'lazy';
  const name = document.createElement('span'); name.textContent = label;
  button.append(image,name);
  button.addEventListener('click',() => {
    $('example-frame').src = `media/live/${ident}.html`;
    $('example-frame').title = `${label} live generative drawing`;
    $('example-label').textContent = label;
    for (const pick of picks.children) pick.setAttribute('aria-pressed',String(pick === button));
  });
  picks.append(button);
}

// Times are published on the official collection website. Availability still comes from OpenSea.
const phases = [
  {at:Date.parse('2027-01-01T16:11:00Z'),text:'Allowlist mint opens'},
  {at:Date.parse('2027-01-03T18:23:00Z'),text:'Public mint opens'},
  {at:Date.parse('2027-01-31T18:23:00Z'),text:'Scheduled public mint closes'}
];
function updateMintBoard() {
  const now = Date.now();
  const next = phases.find(phase => phase.at > now);
  if (!next) { $('mint-state').textContent = 'Scheduled mint window has ended · check OpenSea'; return; }
  const minutes = Math.ceil((next.at-now)/60000);
  const days = Math.floor(minutes/1440);
  const hours = Math.floor((minutes%1440)/60);
  const mins = minutes%60;
  $('mint-state').textContent = `${next.text} in ${days ? `${days}d ` : ''}${hours}h ${mins}m`;
}
updateMintBoard();
setInterval(updateMintBoard,60000);
