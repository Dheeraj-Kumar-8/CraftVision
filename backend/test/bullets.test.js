const test = require('node:test');
const assert = require('node:assert/strict');
const b = require('../chatbot/bullets');

test('number guardrail: thousands separators and date formats', () => {
  assert.equal(b.numbersMatch('Budget ₹1,500', '1500'), true);
  assert.equal(b.numbersMatch('Deadline 12 March 2026', '12/03/2026'), true);
  assert.equal(b.numbersMatch('Deadline 13 March 2026', '12/03/2026'), false);
  assert.equal(b.numbersMatch('Size 20 inch', '18 inch'), false);
  assert.equal(b.numbersMatch('Colours cream and blue', ''), true);
});

test('templated bullets cover all eleven fields in order, with Not specified for blanks', () => {
  const out = b.templatedBullets({ product: 'Planter', size: '18 inch tall', budget: '1500', reference_images: '0' });
  assert.equal(out.length, 11);
  assert.deepEqual(out[0], { label: 'Product', text: 'Planter' });
  assert.deepEqual(out[1], { label: 'Size', text: '18 inch tall' });
  assert.deepEqual(out[2], { label: 'Not specified', text: 'material' });
  assert.equal(out.find(x => x.label === 'Budget').text, '₹1500');
  assert.equal(out.find(x => x.label === 'Reference images').text, 'None');
});

test('bullets are clipped to twelve words including the label', () => {
  const long = { label: 'Instructions', text: Array.from({ length: 30 }, (_, i) => `w${i}`).join(' ') };
  const clipped = b.clipToWords(long);
  assert.ok((clipped.label + ' ' + clipped.text).split(/\s+/).length <= 12);
});

test('missing info lists exactly the blank fields', () => {
  assert.deepEqual(b.missingInfo({ product: 'Pot' }).slice(0, 2), ['Not specified: size', 'Not specified: material']);
});
