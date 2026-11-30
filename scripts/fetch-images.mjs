#!/usr/bin/env node
// Look up every work in data/nodes.json in two open-access museum APIs and write
// data/artworks.json. Run once by hand (Node 18+, no dependencies):
//
//   node scripts/fetch-images.mjs
//
// Sources (see CLAUDE.md):
//   - Art Institute of Chicago: https://api.artic.edu/api/v1/artworks/search
//   - The Met: https://collectionapi.metmuseum.org/public/collection/v1.1/search
//     (the old v1/search was retired on 2026-10-01)
//
// A museum record counts as a match only if the artist surname, the title and the
// date all agree with our data. An image is recorded only when the museum marks the
// object public domain. Everything else gets at most a link to the museum's page.
// Check the printed report by eye before committing: a wrong match puts the wrong
// picture under a real title.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const UA = 'barr-map-fetch-images (educational static site)';
const AIC = 'https://api.artic.edu/api/v1/artworks/search';
const MET = 'https://collectionapi.metmuseum.org/public/collection/v1.1';
const AIC_DELAY = 1100; // anonymous AIC limit is 60 requests a minute
// The Met's API sits behind a firewall (Imperva) that answers 403 to fast bursts,
// well below its documented 80 requests a second, so go slowly.
const MET_DELAY = 1000;
const MET_CANDIDATES = 10;

// Works with no single named artist: a title search can't be checked against a
// maker, so we don't try (a generic title like "reliquary figure" would match
// hundreds of objects).
const NO_NAMED_ARTIST = new Set([
  'Safavid court artists', 'Safavid Iran', 'Fang peoples, Gabon', 'Obvious',
  'teamLab', 'Larva Labs', 'Guerrilla Girls', 'JODI',
]);

// Our title → the title the museums use, where they differ. Only add entries
// you are sure of.
const ALIASES = {
  'The Great Wave off Kanagawa': ['Under the Wave off Kanagawa'],
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\((series|model|film|shows the influence)\)/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '');
const surname = artist => norm(artist).split(' ').pop();

// Years our date string allows. Returns null if it has none. No slack for exact
// dates (the Met has a different 1887 "Sunflowers"), 3 for "c.", and 40 at the top for
// open-ended dates like "from 1919" or "1923 onward".
function yearRange(date) {
  const ys = [...String(date).matchAll(/\b(1[0-9]{3}|20[0-9]{2})(s)?\b/g)].map(m => [+m[1], m[2] ? 9 : 0]);
  // "1897–98", "1919–20": expand a two-digit end year
  const short = String(date).match(/\b(1[0-9]{3}|20[0-9]{2})\s*[–-]\s*([0-9]{2})\b/);
  if (short) ys.push([+(short[1].slice(0, 2) + short[2]), 0]);
  if (!ys.length) return null;
  const lo = Math.min(...ys.map(y => y[0])), hi = Math.max(...ys.map(([y, d]) => y + d));
  const open = /\bfrom\b|onward/.test(date);
  const slack = /\bc\./.test(date) ? 3 : 0;
  return [lo - slack, open ? hi + 40 : hi + slack];
}

function titleMatches(ours, theirs) {
  const a = norm(ours), b = norm(theirs);
  if (!a || !b) return false;
  if (a === b) return true;
  // "A Sunday on La Grande Jatte" vs "A Sunday on La Grande Jatte — 1884": allow a
  // prefix only for titles of 3+ words, so "Flag" never matches "White Flag ..."
  if (a.split(' ').length >= 3 && (b.startsWith(a + ' '))) return true;
  return (ALIASES[ours] || []).some(al => b.startsWith(norm(al)));
}

function accept(work, rec) {
  const [title, artist, date] = work;
  if (!rec.artist || !norm(rec.artist).split(' ').includes(surname(artist))) return false;
  if (!titleMatches(title, rec.title)) return false;
  // The museum's dates must sit inside ours, not just overlap: overlap let through
  // the Met's 1887 Sunflowers for the 1888 series, and a 1896–98 Cézanne print for
  // the 1898–1905 Large Bathers painting.
  const r = yearRange(date);
  if (!r || !rec.start || !rec.end) return false;
  if (rec.start >= r[0] && rec.end <= r[1]) return true;
  // "c." dates: museums often give prints a broad edition range (AIC dates its
  // Great Wave impressions 1825–38), so allow an overlap if that range is narrow.
  return /\bc\./.test(date) && rec.end - rec.start <= 15 && rec.start <= r[1] && rec.end >= r[0];
}

async function getJSON(url, headers = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, ...headers } });
    // 429 is a rate limit; the Met's firewall sends 403 instead. Back off and retry.
    if (res.status === 429 || res.status === 403) { await sleep(30000 * (attempt + 1)); continue; }
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.json();
  }
  throw new Error('rate limited: ' + url);
}

async function searchAIC(work) {
  const fields = 'id,title,artist_title,date_display,date_start,date_end,image_id,is_public_domain';
  const q = encodeURIComponent(`${norm(work[0])} ${surname(work[1])}`);
  const json = await getJSON(`${AIC}?q=${q}&limit=10&fields=${fields}`, { 'AIC-User-Agent': UA });
  await sleep(AIC_DELAY);
  return (json?.data || []).map(d => ({
    source: 'Art Institute of Chicago',
    title: d.title, artist: d.artist_title, date: d.date_display, start: d.date_start, end: d.date_end,
    url: `https://www.artic.edu/artworks/${d.id}`,
    publicDomain: d.is_public_domain === true,
    image: d.is_public_domain === true && d.image_id
      ? `https://www.artic.edu/iiif/2/${d.image_id}/full/843,/0/default.jpg` : null,
  }));
}

const metCache = new Map();
async function searchMet(work) {
  const q = encodeURIComponent(`${norm(work[0])} ${surname(work[1])}`);
  const json = await getJSON(`${MET}/search?q=${q}&limit=${MET_CANDIDATES}`);
  await sleep(MET_DELAY);
  const out = [];
  for (const id of json?.objectIDs || []) {
    if (!metCache.has(id)) {
      metCache.set(id, await getJSON(`${MET.replace('v1.1', 'v1')}/objects/${id}`));
      await sleep(MET_DELAY);
    }
    const o = metCache.get(id);
    if (!o) continue;
    out.push({
      source: 'The Metropolitan Museum of Art',
      title: o.title, artist: o.artistDisplayName, date: o.objectDate,
      start: o.objectBeginDate, end: o.objectEndDate,
      url: o.objectURL || `https://www.metmuseum.org/art/collection/search/${id}`,
      publicDomain: o.isPublicDomain === true,
      image: o.isPublicDomain === true && o.primaryImageSmall ? o.primaryImageSmall : null,
    });
  }
  return out;
}

async function lookUp(work) {
  const found = [], failed = [];
  for (const search of [searchAIC, searchMet]) {
    try { found.push(...(await search(work)).filter(rec => accept(work, rec))); }
    catch (err) { failed.push(search.name); console.warn(`  ! ${search.name} failed for "${work[0]}": ${err.message}`); }
    if (found.some(f => f.image)) break; // AIC image found: no need to ask the Met
  }
  return { match: found.find(f => f.image) || found[0] || null, failed };
}

// ---- Representative works ------------------------------------------------------
// One picture per movement, for the visual overviews. Prefer one of the node's own
// listed works; otherwise a public-domain work by one of the node's listed artists,
// dated inside the node's own years. These are real museum records, but they are
// our choice, not Barr's: review the printed list before committing.

const cleanName = s => s.replace(/\(.*?\)/g, '').trim();
const NOT_A_PERSON = /workshops|makers|court artists/i;

async function artistAIC(name, range) {
  const fields = 'id,title,artist_title,date_display,date_start,date_end,image_id,is_public_domain,artwork_type_title';
  const q = encodeURIComponent(name);
  // No is_public_domain filter in the query: it wrecks relevance ("Juan Gris" matched other Juans).
  const json = await getJSON(`${AIC}?q=${q}&limit=50&fields=${fields}`,
    { 'AIC-User-Agent': UA });
  await sleep(AIC_DELAY);
  return (json?.data || [])
    .filter(d => d.is_public_domain === true && d.image_id && norm(d.artist_title || '') === norm(name)
      && d.date_start >= range[0] && d.date_end <= range[1])
    .map(d => ({
      source: 'Art Institute of Chicago', title: d.title, artist: d.artist_title, date: d.date_display,
      url: `https://www.artic.edu/artworks/${d.id}`,
      image: `https://www.artic.edu/iiif/2/${d.image_id}/full/843,/0/default.jpg`,
      painting: d.artwork_type_title === 'Painting',
    }));
}

async function artistMet(name, range) {
  const json = await getJSON(`${MET}/search?q=${encodeURIComponent(name)}&limit=20`);
  await sleep(MET_DELAY);
  const out = [];
  for (const id of json?.objectIDs || []) {
    if (!metCache.has(id)) {
      metCache.set(id, await getJSON(`${MET.replace('v1.1', 'v1')}/objects/${id}`));
      await sleep(MET_DELAY);
    }
    const o = metCache.get(id);
    if (!o || o.isPublicDomain !== true || !o.primaryImageSmall) continue;
    if (norm(o.artistDisplayName || '') !== norm(name)) continue;
    if (!(o.objectBeginDate >= range[0] && o.objectEndDate <= range[1])) continue;
    out.push({
      source: 'The Metropolitan Museum of Art', title: o.title, artist: o.artistDisplayName, date: o.objectDate,
      url: o.objectURL, image: o.primaryImageSmall, painting: o.classification === 'Paintings',
    });
  }
  return out;
}

async function representative(n, works) {
  const listed = works.find(w => w.node === n.id && w.status === 'image');
  if (listed) return { node: n.id, status: 'listed', title: listed.museumTitle, artist: listed.museumArtist,
    date: listed.museumDate, source: listed.source, url: listed.url, image: listed.image, credit: listed.credit };
  if (n.post) return { node: n.id, status: 'none', reason: 'after 1935: works still in copyright' };
  const range = yearRange(n.when) || yearRange(n.kind);
  if (!range) return { node: n.id, status: 'none', reason: 'no dates to search within' };
  const names = n.artists.map(cleanName).filter(a => !NOT_A_PERSON.test(a)).slice(0, 4);
  for (const name of names) {
    for (const search of [artistAIC, artistMet]) {
      let found = [];
      try { found = await search(name, range); }
      catch (err) { console.warn(`  ! ${search.name} failed for ${name}: ${err.message}`); }
      const pick = found.find(f => f.painting) || found[0];
      if (pick) return { node: n.id, status: 'artist', title: pick.title, artist: pick.artist, date: pick.date,
        source: pick.source, url: pick.url, image: pick.image, credit: `${pick.source}, public domain` };
    }
  }
  return { node: n.id, status: 'none', reason: 'no public-domain work by the listed artists found' };
}

// ---- Run ---------------------------------------------------------------------

const { nodes } = JSON.parse(await readFile(`${root}data/nodes.json`, 'utf8'));
// --reps-only: keep the listed-work results already in data/artworks.json
const repsOnly = process.argv.includes('--reps-only');
const works = repsOnly ? JSON.parse(await readFile(`${root}data/artworks.json`, 'utf8')).works : [];
for (const n of repsOnly ? [] : nodes) {
  for (const w of n.works) {
    const [title, artist, date] = w;
    const entry = { node: n.id, title, artist, date };
    if (NO_NAMED_ARTIST.has(artist)) {
      works.push({ ...entry, status: 'skipped', reason: 'no single named artist to match on' });
      console.log(`skip   ${title}`);
      continue;
    }
    const { match: m, failed } = await lookUp(w);
    if (!m && failed.length) {
      works.push({ ...entry, status: 'failed', reason: `lookup failed: ${failed.join(', ')}; run again` });
      console.log(`FAILED ${title}`); continue;
    }
    if (!m) { works.push({ ...entry, status: 'not-found' }); console.log(`none   ${title}`); continue; }
    // Keep our title/artist/date (the page looks works up by them); the museum's own
    // record goes in museum* fields and is what the credit line and alt text show.
    const match = { source: m.source, url: m.url, museumTitle: m.title, museumArtist: m.artist, museumDate: m.date };
    if (m.image) {
      works.push({ ...entry, status: 'image', ...match, image: m.image, credit: `${m.source}, public domain` });
      console.log(`IMAGE  ${title}  ←  ${m.title} | ${m.artist} | ${m.date} | ${m.source}`);
    } else {
      works.push({ ...entry, status: 'link', ...match, publicDomain: m.publicDomain });
      console.log(`link   ${title}  ←  ${m.title} | ${m.artist} | ${m.date} | ${m.source}${m.publicDomain ? ' (PD, no image)' : ' (in copyright)'}`);
    }
  }
}

console.log('\nRepresentative work per node:');
const representatives = [];
for (const n of nodes) {
  const r = await representative(n, works);
  representatives.push(r);
  console.log(r.image ? `${r.status === 'listed' ? 'LISTED' : 'ARTIST'} ${n.id}: ${r.title} | ${r.artist} | ${r.date} | ${r.source}`
    : `none   ${n.id}: ${r.reason}`);
}

const out = {
  generated: new Date().toISOString().slice(0, 10),
  note: 'Written by scripts/fetch-images.mjs. Images only for works the museum marks public domain. ' +
    '"representatives" are one picture per node: a listed work, or another public-domain work by a listed artist.',
  works,
  representatives,
};
await writeFile(`${root}data/artworks.json`, JSON.stringify(out, null, 2) + '\n');
const count = s => works.filter(w => w.status === s).length;
console.log(`\n${works.length} works: ${count('image')} images, ${count('link')} museum links only, ` +
  `${count('not-found')} not found, ${count('skipped')} skipped, ${count('failed')} failed`);
