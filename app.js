const $ = id => document.getElementById(id);
// every airport that draws itself before the reveal (same 49 as the website)
const live = new Set(["KBOS", "EHAM", "VQPR", "KSFO", "LTFM", "SAWH", "KJFK", "LXGB", "HALA", "MMMM", "KIAH", "LFPG", "KMDW", "UUEE", "VHHH", "EDDK", "DNSO", "RJOT", "DAAV", "PLCH", "SLLP", "ZULS", "VIAR", "SLOR", "VTUK", "YBDV", "SPTU", "YLRE", "SBRP", "YHUG", "YPMH", "GMTN", "SCCI", "YSSY", "KMEM", "HLMS", "HECA", "KCOS", "CYSK", "KMKE", "KDEN", "CYYZ", "KATL", "KORD", "KDFW", "PHNL", "KDTW", "LLBG", "RJCM"]);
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
  const isLive = live.has(r[0]) && localStorage.getItem('hp-still') !== '1';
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
fetch('data/airports.json').then(r=>{if(!r.ok)throw Error('Airport list unavailable');return r.json();}).then(data=>{airports=data;quizAirports=data.filter(r=>quizCodes.includes(r[0]));$('quiz-next').disabled=false;$('status').textContent=`Search ${data.length.toLocaleString()} airports.`;const code=new URLSearchParams(location.search).get('airport');if(code){const r=data.find(r=>r[0].toUpperCase()===code.toUpperCase()||r[1].toUpperCase()===code.toUpperCase());if(r)select(r);}}).catch(()=>{$('status').textContent='Flight board unavailable. Please try again.';$('quiz-feedback').textContent='Trivia is unavailable while the flight board is offline.';});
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

// A short flight board of eight favourites; search reaches all 49 live airports.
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
  const liveNow = [{at:phases[0].at,end:phases[1].at,text:'Allowlist mint is live'},{at:phases[1].at,end:phases[2].at,text:'Public mint is live'}].find(p => now >= p.at && now < p.end);
  document.body.classList.toggle('minting', !!liveNow);
  $('mint-link').textContent = liveNow ? 'Mint now on OpenSea ↗' : 'Explore mint on OpenSea ↗';
  if (liveNow) {
    const m = Math.ceil(((next ? next.at : liveNow.end) - now) / 60000);
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    $('mint-state').textContent = `${liveNow.text} · ${next ? next.text.toLowerCase() : 'ends'} in ${d ? d + 'd ' : ''}${h}h ${mm}m`;
    return;
  }
  if (!next) { $('mint-state').textContent = 'Scheduled mint window has ended · check OpenSea'; return; }
  const minutes = Math.ceil((next.at-now)/60000);
  const days = Math.floor(minutes/1440);
  const hours = Math.floor((minutes%1440)/60);
  const mins = minutes%60;
  $('mint-state').textContent = `${next.text} in ${days ? `${days}d ` : ''}${hours}h ${mins}m`;
}
// A slim bar at the top: a countdown before each stage, and "Mint now" while one is live.
const OPENSEA = 'https://opensea.io/collection/holding-patterns/overview';
function updateTopbar() {
  const now = Date.now(), bar = $('topbar');
  const live = [{at:phases[0].at,end:phases[1].at,text:'Allowlist mint is live'},{at:phases[1].at,end:phases[2].at,text:'Public mint is live'}].find(p => now >= p.at && now < p.end);
  const next = phases.slice(0,2).find(p => p.at > now);
  if (!live && !next) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.classList.toggle('live', !!live);
  if (live) {
    $('topbar-text').textContent = live.text; $('topbar-cta').textContent = 'Mint now ↗';
    bar.href = OPENSEA; bar.target = '_blank'; bar.rel = 'noopener';
  } else {
    const ms = next.at - now, d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), sec = Math.floor(ms % 6e4 / 1e3);
    $('topbar-text').textContent = `${next.text.replace(' opens','')} in ${d ? d + 'd ' : ''}${String(h).padStart(2,'0')}h ${String(m).padStart(2,'0')}m ${String(sec).padStart(2,'0')}s`;
    $('topbar-cta').textContent = 'Details';
    bar.href = '#mint'; bar.removeAttribute('target');
  }
}
updateMintBoard(); updateTopbar();
setInterval(updateMintBoard,60000); setInterval(updateTopbar,1000);

// Three quick questions built from the same airport and trait index as search.
const quizCodes = ['KJFK','EHAM','VQPR','KSFO','LTFM','SAWH','KBOS','LXGB'];
let quizAirports = [], quizQuestions = [], quizIndex = 0, quizScore = 0, quizAnswered = false;
$('quiz-next').disabled = true;
const shuffle = values => {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
};
function buildQuiz() {
  const chosen = shuffle(quizAirports).slice(0,3);
  const countries = [...new Set(quizAirports.map(r=>r[4]))];
  const palettes = [...new Set(airports.map(r=>r[6]))];
  return chosen.map((r,i) => {
    const code = r[1] || r[0];
    if (i === 0) return {prompt:`Where is ${r[2]} (${code})?`,correct:r[4],options:shuffle([r[4],...shuffle(countries.filter(x=>x!==r[4])).slice(0,3)]),detail:`${code} is in ${r[4]}.`};
    if (i === 1) return {prompt:`Which palette did ${code} draw?`,correct:r[6],options:shuffle([r[6],...shuffle(palettes.filter(x=>x!==r[6])).slice(0,3)]),detail:`${code} rolled the ${r[6]} palette.`};
    const count = Number(r[12]);
    const others = shuffle([1,2,3,4,5,6].filter(x=>x!==count)).slice(0,3);
    return {prompt:`How many runways shape ${code}?`,correct:String(count),options:shuffle([count,...others].map(String)),detail:`${code} has ${count} runway${count===1?'':'s'} in the collection data.`};
  });
}
function showQuizQuestion() {
  const q = quizQuestions[quizIndex];
  quizAnswered = false;
  $('quiz-progress').textContent = `ROUND ${quizIndex+1} / ${quizQuestions.length} · SCORE ${quizScore}`;
  $('quiz-question').textContent = q.prompt;
  $('quiz-feedback').textContent = '';
  $('quiz-options').replaceChildren();
  $('quiz-next').hidden = true;
  for (const option of q.options) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = option;
    button.addEventListener('click',() => {
      if (quizAnswered) return;
      quizAnswered = true;
      if (option === q.correct) quizScore++;
      for (const choice of $('quiz-options').children) {
        choice.disabled = true;
        if (choice.textContent === q.correct) choice.classList.add('correct');
        else if (choice === button) choice.classList.add('wrong');
      }
      $('quiz-feedback').textContent = `${option === q.correct ? 'Cleared to land!' : 'Go-around!'} ${q.detail}`;
      $('quiz-progress').textContent = `ROUND ${quizIndex+1} / ${quizQuestions.length} · SCORE ${quizScore}`;
      $('quiz-next').textContent = quizIndex === quizQuestions.length-1 ? 'See your score →' : 'Next stop →';
      $('quiz-next').hidden = false;
    });
    $('quiz-options').append(button);
  }
}
$('quiz-next').addEventListener('click',() => {
  if (!quizQuestions.length || quizIndex >= quizQuestions.length) {
    if (quizAirports.length < 3) return;
    quizQuestions = buildQuiz(); quizIndex = 0; quizScore = 0;
    $('quiz-share').hidden = true;
    showQuizQuestion();
    return;
  }
  if (!quizAnswered) return;
  quizIndex++;
  if (quizIndex < quizQuestions.length) { showQuizQuestion(); return; }
  $('quiz-progress').textContent = 'FLIGHT COMPLETE';
  $('quiz-question').textContent = `${quizScore} / ${quizQuestions.length} correct. ${quizScore === quizQuestions.length ? 'Tower approved.' : 'The skies are full of surprises.'}`;
  $('quiz-options').replaceChildren();
  $('quiz-feedback').textContent = 'Find your airport next, or take another flight.';
  $('quiz-next').textContent = 'Play again →';
  $('quiz-share').hidden = false;
});
$('quiz-share').addEventListener('click',async()=>{
  const text=`I scored ${quizScore}/3 in the Holding Patterns airport challenge. Can you beat my flight? ✈️`;
  const url='https://holdingpatternz.vercel.app/#trivia';
  try {
    if (window.miniapp?.sdk?.actions?.composeCast) await window.miniapp.sdk.actions.composeCast({text,embeds:[url]});
    else if (navigator.share) await navigator.share({text,url});
    else await navigator.clipboard.writeText(`${text} ${url}`);
  } catch {}
});

// used by the profile: open an airport by its ICAO or IATA code
window.hpOpenAirport = code => {
  const c = String(code || '').trim().toUpperCase();
  const r = airports.find(x => x[0] === c) || airports.find(x => x[1] === c);
  if (r) { select(r); return true; }
  return false;
};
