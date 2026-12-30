const airports = require('../data/airports.json');

const byCode = new Map(airports.map(row => [row[0].toUpperCase(), row]));
const base = 'https://holdingpatternz.vercel.app';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

module.exports = (req, res) => {
  const code = typeof req.query.airport === 'string' ? req.query.airport.toUpperCase() : '';
  const row = byCode.get(code);
  if (!row) return res.status(404).send('Airport not found');

  const [icao, iata, name, city, country] = row;
  const title = `${iata || icao} · ${name} | Holding Patterns`;
  const description = `Find ${name}${city ? ` in ${city}` : ''}, ${country}, in Holding Patterns.`;
  const image = `${base}/cards/${encodeURIComponent(icao)}.jpg`;
  const launch = `${base}/?airport=${encodeURIComponent(icao)}`;
  const miniapp = JSON.stringify({version:'1',imageUrl:image,button:{title:'Find your airport',action:{type:'launch_miniapp',url:launch,name:'Holding Patterns',splashImageUrl:`${base}/media/splash_200.png`,splashBackgroundColor:'#070a1f'}}});
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
  return res.status(200).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><meta property="og:type" content="website"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:image" content="${escapeHtml(image)}"><meta property="og:image:width" content="600"><meta property="og:image:height" content="400"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escapeHtml(image)}"><meta name="fc:miniapp" content="${escapeHtml(miniapp)}"><link rel="canonical" href="${escapeHtml(launch)}"><meta http-equiv="refresh" content="0;url=${escapeHtml(launch)}"></head><body><p>Opening ${escapeHtml(name)}… <a href="${escapeHtml(launch)}">View this airport</a></p></body></html>`);
};
