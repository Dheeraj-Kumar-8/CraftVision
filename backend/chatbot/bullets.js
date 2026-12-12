// Bullet helpers: templated fallback (used when the summariser is down), 12-word clip,
// and the number guardrail that checks translated bullets. Mirrors summariser/app/formatter.py
// and guardrail.py, so the rules stay the same when the service is unavailable.
const { FIELDS } = require('./fields');

const MAX_WORDS = 12;

function clipToWords(bullet, limit = MAX_WORDS) {
  const labelWords = bullet.label.split(/\s+/).filter(Boolean).length;
  const room = Math.max(limit - labelWords, 1);
  const text = bullet.text.split(/\s+/).filter(Boolean).slice(0, room).join(' ');
  return { label: bullet.label, text };
}

function displayText(key, value) {
  if (key === 'reference_images') return value === '0' || value === '' ? 'None' : `${value} image(s)`;
  if (key === 'budget' && /^\d+(\.\d+)?$/.test(value)) return `₹${value}`;
  return value;
}

function templatedBullets(fields) {
  return FIELDS.map(f => {
    const value = (fields[f.key] || '').toString().trim();
    if (!value) return { label: 'Not specified', text: f.label.toLowerCase() };
    return clipToWords({ label: f.label, text: displayText(f.key, value) });
  });
}

function missingInfo(fields) {
  return FIELDS.filter(f => !(fields[f.key] || '').toString().trim())
    .map(f => `Not specified: ${f.label.toLowerCase()}`);
}

// ── number guardrail (same rule as the Python service) ─────────────────────
const NUM_RE = /\d+(?:[.,]\d+)*/g;
const THOUSANDS_RE = /^\d{1,3}(?:,\d{2,3})*,\d{3}$/;

function normaliseToken(tok) {
  if (THOUSANDS_RE.test(tok)) return [String(Number(tok.replace(/,/g, '')))];
  const out = [];
  for (const part of tok.split(',')) {
    if (/^\d+$/.test(part)) out.push(String(Number(part)));
    else if (part) out.push(part);
  }
  return out;
}

function extractNumbers(text) {
  const found = new Set();
  for (const tok of (text || '').match(NUM_RE) || []) normaliseToken(tok).forEach(n => found.add(n));
  return found;
}

// True when every number in `translated` also appears in `source`.
function numbersMatch(translated, source) {
  const src = extractNumbers(source);
  for (const n of extractNumbers(translated)) if (!src.has(n)) return false;
  return true;
}

module.exports = {
  MAX_WORDS, clipToWords, templatedBullets, missingInfo, extractNumbers, numbersMatch,
};
