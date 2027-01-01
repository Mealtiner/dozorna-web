// Projde složku web/ a ohlásí nefunkční odkazy, chybějící nebo opakované titulky a popisy, chybné nadpisy, JSON-LD a cizí skripty.
// Použití: node nastroje/kontrola_webu.js
const fs = require('fs'), path = require('path');
const chyby = [], tit = {}, pop = {}; let n = 0, odk = 0;
const vse = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? vse(d + '/' + x.name) : [d + '/' + x.name]);
const soubory = vse('web'), str = soubory.filter(f => f.endsWith('.html')), idcka = {};
const canon = (fs.readFileSync('web/index.html', 'utf8').match(/rel="canonical" href="([^"]+)"/) || [])[1], zaklad = canon ? new URL(canon).pathname : '/';
const ids = f => idcka[f] = idcka[f] || new Set([...fs.readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
global.window = {}; for (const f of ['mista.js', 'mista-dalsi.js']) eval(fs.readFileSync(f, 'utf8'));
const mista = new Set(window.JE_MISTA.map(m => m.id));
for (const f of str) {
  const s = fs.readFileSync(f, 'utf8'), ch = t => chyby.push(f + ': ' + t); n++;
  const t = (s.match(/<title>(.*?)<\/title>/) || [])[1], p = (s.match(/<meta name="description" content="(.*?)">/) || [])[1];
  if (!t) ch('chybí titulek'); else if (tit[t]) ch('titulek je i v ' + tit[t]); else tit[t] = f;
  if (!p || p.length < 20) ch('chybí popis'); else if (pop[p]) ch('popis je i v ' + pop[p]); else pop[p] = f;
  if ((s.match(/<h1[\s>]/g) || []).length !== 1) ch('počet h1 není 1');
  if (/undefined|NaN|\[object|\{\{/.test(s.replace(/<script[\s\S]*?<\/script>/g, ''))) ch('v textu je undefined, NaN nebo nevyplněná značka');
  for (const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { ch('vadné JSON-LD'); }
  for (const m of s.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:[^"]+)"/g)) if (!/rel="canonical"/.test(m[0])) ch('cizí soubor ' + m[1]);
  for (const m of s.matchAll(/<img(?![^>]*\salt=)[^>]*>/g)) ch('obrázek bez alt');
  if (/\son[a-z]+="/.test(s)) ch('skript v atributu, CSP ho zablokuje');
  for (const m of s.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
    let u = m[1]; if (/^(https?:|mailto:|data:)/.test(u)) continue; odk++;
    const [c, h] = u.split('#'); let cil = c === '' ? f : c.startsWith('/') ? 'web/' + c.slice(zaklad.length) : path.posix.join(path.posix.dirname(f), c);
    if (cil.endsWith('/') || cil === 'web') cil = path.posix.join(cil, 'index.html');
    if (!fs.existsSync(cil)) ch('nefunkční odkaz ' + u); else if (h && cil.endsWith('.html') && !ids(cil).has(h) && !(cil === 'web/index.html' && mista.has(h))) ch('chybí kotva ' + u);
  }
}
console.log(n, 'stránek,', odk, 'místních odkazů,', chyby.length, 'chyb'); chyby.slice(0, 40).forEach(c => console.log(' -', c)); process.exitCode = chyby.length ? 1 : 0;
