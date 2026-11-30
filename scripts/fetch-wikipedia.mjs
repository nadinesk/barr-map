#!/usr/bin/env node
// Find the English Wikipedia article about each listed work, if there is one,
// and write data/wikipedia.json. Run once by hand (Node 18+, no dependencies):
//
//   node scripts/fetch-wikipedia.mjs
//
// Links only, never images (CLAUDE.md). An article counts only if its title
// matches the work's title and its opening paragraph names the artist. Generic
// titles ("The Dream", "Column") are easy to get wrong, so check the printed list
// by eye and put any bad match in REJECT below, with the reason.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const API = 'https://en.wikipedia.org/w/api.php';
const UA = 'barr-map-fetch-wikipedia/1.0 (educational static site; no contact given)';
// Wikipedia rate-limits anonymous scripts (HTTP 429 after a few quick requests),
// so go slowly and back off when told to.
const DELAY = 1500;

// node|work title → the wrong article an automatic search picked, and why.
// Only that article is blocked; a correct one can still match.
const REJECT = {
  'relational|"Untitled" (Portrait of Ross in L.A.)': ['"Untitled" (Perfect Lovers)', 'a different work'],
  'bauhaus|Bauhaus building, Dessau': ['Bauhaus', 'the article on the school, not the building'],
  'video|Electronic Superhighway': ['Electronic superhighway', 'the article on the phrase, not the artwork'],
};

// Works whose article has a different name from ours. Only add entries you are sure of.
// The article must still exist and its opening must name the artist.
const ARTICLE = {
  'A Sunday on La Grande Jatte': 'A Sunday Afternoon on the Island of La Grande Jatte',
  'The Joy of Life': 'Le Bonheur de Vivre',
  'Surprised!': 'Tiger in a Tropical Storm',
  'The Large Bathers': 'The Large Bathers',
  'The Large Blue Horses': 'The Large Blue Horses',
  'Monument to the Third International (model)': "Tatlin's Tower",
  'Cut with the Kitchen Knife': 'Cut with the Kitchen Knife',
  'Suprematist Composition: White on White': 'Suprematist Composition: White on White',
  'Cut Piece': 'Cut Piece',
  'Sun Tunnels': 'Sun Tunnels',
  'Untitled (Your body is a battleground)': 'Untitled (Your Body Is a Battleground)',
  'The Weather Project': 'The Weather Project',
  'teamLab Borderless': 'teamLab Borderless',
  'Portrait of Edmond de Belamy': 'Edmond de Belamy',
  'Electronic Superhighway': 'Electronic Superhighway: Continental U.S., Alaska, Hawaii',
  'Bauhaus building, Dessau': 'Bauhaus Building',
};

const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/\((series|model|film|shows the influence)\)/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '');
// Article title without a disambiguation suffix: "The Dream (Rousseau)" → "dream"
const core = t => norm(t.replace(/\s*\([^)]*\)\s*$/, ''));
const surname = a => norm(a.split(/,| and /)[0]).split(' ').pop();

async function api(params) {
  const url = API + '?' + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status === 429) {
      const wait = (+res.headers.get('retry-after') || 30) * 1000 * (attempt + 1);
      console.warn(`  … rate limited, waiting ${wait / 1000}s`);
      await sleep(wait); continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    await sleep(DELAY);
    return res.json();
  }
  throw new Error('still rate limited: ' + url);
}

async function intro(title) {
  const j = await api({ action: 'query', prop: 'extracts|info', exintro: '1', explaintext: '1',
    inprop: 'url', redirects: '1', titles: title });
  const p = j.query?.pages?.[0];
  return p && !p.missing ? { title: p.title, url: p.fullurl, text: p.extract || '' } : null;
}

async function find(work, people) {
  const [title, artist] = work;
  const names = new Set(norm(people.join(' ')).split(' '));
  const key = norm(title), who = surname(artist);
  const named = ARTICLE[title];
  const candidates = named ? [named] : (await api({ action: 'query', list: 'search',
    srsearch: `${title.replace(/\(.*?\)/g, '')} ${artist}`, srlimit: '6' })).query.search.map(s => s.title);
  for (const c of candidates) {
    const t = core(c);
    if (!named && !(t === key || (key.split(' ').length >= 3 && (t.startsWith(key) || key.startsWith(t))))) continue;
    const page = await intro(c);
    if (!page) continue;
    const text = norm(page.text.slice(0, 600));
    if (!text.split(' ').includes(who)) continue; // opening must name the artist
    if (norm(page.title).split(' ').every(w => names.has(w))) continue; // a biography, not the work
    return { article: page.title, url: page.url, opening: page.text.slice(0, 160).replace(/\s+/g, ' ') };
  }
  return null;
}

const { nodes } = JSON.parse(await readFile(`${root}data/nodes.json`, 'utf8'));
// --aliases-only: keep the earlier results and redo only the works listed in ARTICLE
const aliasesOnly = process.argv.includes('--aliases-only');
const prev = aliasesOnly ? new Map(JSON.parse(await readFile(`${root}data/wikipedia.json`, 'utf8')).works.map(o => [o.node + '|' + o.title, o])) : null;
const out = [];
for (const n of nodes) {
  for (const w of n.works) {
    const k = `${n.id}|${w[0]}`;
    if (aliasesOnly && !ARTICLE[w[0]]) {
      const o = prev.get(k) || { node: n.id, title: w[0], article: null };
      out.push(REJECT[k] && o.article === REJECT[k][0] ? { node: n.id, title: w[0], article: null } : o);
      continue;
    }
    let m = null;
    try { m = await find(w, n.artists); } catch (e) { console.warn(`  ! ${w[0]}: ${e.message}`); }
    if (m && REJECT[k] && m.article === REJECT[k][0]) { console.log(`REJECT ${w[0]} ← ${m.article} (${REJECT[k][1]})`); m = null; }
    out.push(m ? { node: n.id, title: w[0], ...m } : { node: n.id, title: w[0], article: null });
    console.log(m ? `ok     ${w[0]} (${w[1]}) ← ${m.article} | ${m.opening}` : `none   ${w[0]} (${w[1]})`);
  }
}
await writeFile(`${root}data/wikipedia.json`, JSON.stringify({
  generated: new Date().toISOString().slice(0, 10),
  note: 'Written by scripts/fetch-wikipedia.mjs. Links to the English Wikipedia article about each work, where one exists. Links only, no images.',
  works: out,
}, null, 2) + '\n');
console.log(`\n${out.filter(o => o.article).length} of ${out.length} works have an article`);
