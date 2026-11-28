#!/usr/bin/env node
/* Held-out evaluation on the hackathon voter FAQ (see tests/heldout/README.md). */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const A = require(path.join(root, 'engine'));
const { meta, provisions } = require(path.join(root, 'data', 'provisions'));
const rules = require(path.join(root, 'data', 'rules'));
const G = require(path.join(root, 'data', 'guidelines'));
const L = require(path.join(root, 'data', 'languages'));
const gold = require(path.join(__dirname, 'heldout', 'faq_gold.json'));
const engine = A.createEngine({ provisions, rules, meta, guidance: G, languagePack: L.pack });

function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const faqs = parseCsv(fs.readFileSync(path.join(__dirname, 'heldout', 'voter_info_faq_multilingual.csv'), 'utf8'));
const COLS = [['en', 'en'], ['pcm_draft', 'pcm'], ['ha', 'ha'], ['yo', 'yo'], ['ig', 'ig']];
const ok = (id, accept) => accept.some((a) => id === a || id.startsWith(a + '-') || (/^s\d/.test(a) && id.split('-')[0] === a));

const results = [];
for (const f of faqs) {
  const g = gold[f.faq_id];
  for (const [col, lang] of COLS) {
    const q = (f[col] || '').trim();
    if (!q) continue;
    const r = engine.ask(q, { lang });               // language as labelled in the dataset
    const auto = A.detectLanguage(q);               // what auto-detect would have chosen
    const cited = r.citations.map((c) => c.id).concat((r.guidance || []).map((c) => c.id));
    let grade;
    if (r.type === 'refused') grade = 'wrongly_refused';
    else if (r.type === 'not_covered') grade = g.expectNotCovered ? 'correct' : g.allowNotCovered ? 'safe_miss_ok' : 'safe_miss';
    else if (g.expectNotCovered) grade = 'unsupported';
    else if (ok(cited[0], g.accept)) grade = 'correct';
    else if (cited.some((c) => ok(c, g.accept))) grade = 'partial';
    else grade = 'unsupported';
    results.push({ faq: f.faq_id, topic: f.topic, lang, question: q, type: r.type, cited, grade, detected: auto });
  }
}

const langs = ['en', 'pcm', 'ha', 'yo', 'ig'];
const G2 = ['correct', 'partial', 'safe_miss_ok', 'safe_miss', 'unsupported', 'wrongly_refused'];
const tally = (rs) => Object.fromEntries(G2.map((k) => [k, rs.filter((x) => x.grade === k).length]));
const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '-');
console.log('\nHeld-out evaluation: hackathon voter FAQ (20 questions x 5 languages)\n');
console.log('lang  n   correct partial safe-miss(ok) safe-miss unsupported refused | useful  lang detected');
const rows = [];
for (const l of langs.concat(['ALL'])) {
  const rs = l === 'ALL' ? results : results.filter((x) => x.lang === l);
  const t = tally(rs), useful = t.correct + t.partial;
  const det = l === 'ALL' ? results.filter((x) => x.detected === x.lang).length : rs.filter((x) => x.detected === l).length;
  rows.push({ lang: l, n: rs.length, ...t, useful, det });
  console.log(l.padEnd(5), String(rs.length).padEnd(3), String(t.correct).padEnd(7), String(t.partial).padEnd(7), String(t.safe_miss_ok).padEnd(13), String(t.safe_miss).padEnd(9), String(t.unsupported).padEnd(11), String(t.wrongly_refused).padEnd(7), '|', pct(useful, rs.length).padEnd(7), pct(det, rs.length));
}
console.log('\nUnsupported answers (cited sources do not answer the question):');
results.filter((x) => x.grade === 'unsupported').forEach((x) => console.log('  ' + x.faq, x.lang.padEnd(3), x.cited.slice(0, 3).join(','), '|', x.question));
const out = process.argv.indexOf('--json');
if (out > 0) fs.writeFileSync(process.argv[out + 1], JSON.stringify({ ranAt: new Date().toISOString(), summary: rows, results }, null, 2));
