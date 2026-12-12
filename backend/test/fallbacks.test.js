const test = require('node:test');
const assert = require('node:assert/strict');
const { memoryRepo, fakeClient, makeDeps, seedUsers } = require('./helpers');
const { handleMessage } = require('../chatbot/engine');
const { createI18n } = require('../chatbot/i18n');

const CUST_EN = { id: 'cust-a', role: 'customer', name: 'Asha', language: 'en' };
const say = (deps, user, message, extra = {}) =>
  handleMessage({ user, body: { message, language: user.language, ...extra }, deps });

const ANSWERS = ['Pot', '18 inch tall', 'Terracotta', 'Cobalt blue', 'Rustic', 'skip', '0', '1500', '20 December 2026', 'Jaipur', 'Rajasthan'];

test('summariser down: the recap still works, with template bullets and a visible notice', async () => {
  const repo = memoryRepo({ users: seedUsers() });
  const deps = makeDeps(repo, fakeClient({ summariserDown: true }));
  await say(deps, CUST_EN, 'new request');
  let last;
  for (const a of ANSWERS) last = await say(deps, CUST_EN, a);
  assert.match(last.notice, /unavailable/);
  assert.equal(last.reply_bullets.length, 11);
  assert.ok(last.reply_bullets.some(b => /Size$/.test(b.label) && b.text === '18 inch tall'));
});

test('translation down for a Hindi user: the reply stays readable in English with a visible notice', async () => {
  const repo = memoryRepo({ users: { ...seedUsers(), cust: { _id: 'cust-a', name: 'Asha', role: 'customer', language: 'hi' } } });
  const deps = makeDeps(repo, fakeClient({ translateFail: true }));
  const user = { id: 'cust-a', role: 'customer', name: 'Asha', language: 'hi' };
  const res = await say(deps, user, 'new request');
  assert.match(res.text, /Which product|What would you like/);
  assert.match(res.notice, /Translation is unavailable/);
});

test('language routing: input is translated to English, the reply goes back in the user language', async () => {
  const client = fakeClient({ dict: { 'पॉट': 'Pot' } });
  const repo = memoryRepo({ users: { ...seedUsers(), cust: { _id: 'cust-a', name: 'Asha', role: 'customer', language: 'hi' } } });
  const deps = makeDeps(repo, client);
  const user = { id: 'cust-a', role: 'customer', name: 'Asha', language: 'hi' };
  await say(deps, user, 'new request');
  const res = await say(deps, user, 'पॉट');
  const conv = await repo.getConversation('cust-a', 'customer');
  assert.equal(conv.draft.product, 'Pot');
  assert.ok(client.translateCalls.some(c => c.source === 'hi' && c.target === 'en'), 'input translated hi -> en');
  assert.ok(client.translateCalls.some(c => c.source === 'en' && c.target === 'hi'), 'reply translated en -> hi');
  assert.match(res.text, /^\[hi\]/);
});

test('translated bullets that lose a number are shown in English, with a notice', async () => {
  const lying = {
    translateCalls: [],
    async translate(texts) { return texts.map(t => t.replace(/\d+/g, '999')); },
  };
  const i18n = createI18n(lying);
  const out = await i18n.renderBullets([{ label: 'Budget', text: '₹1500' }], 'hi');
  assert.equal(out.bullets[0].text, '₹1500', 'kept the English text');
  assert.match(out.notice, /shown in English/);
});

test('changing language with a chat command saves it to the profile and replies in the new language', async () => {
  const repo = memoryRepo({ users: seedUsers() });
  const deps = makeDeps(repo, fakeClient());
  const res = await say(deps, CUST_EN, 'change language to Telugu');
  assert.equal(repo.users.get('cust-a').language, 'te');
  assert.match(res.text, /^\[te\]/);
  assert.equal(res.language, 'te');
});

test('a language sent with a message is saved to the profile for both roles', async () => {
  const repo = memoryRepo({ users: seedUsers() });
  const deps = makeDeps(repo, fakeClient());
  await handleMessage({ user: { id: 'art-1', role: 'artisan', name: 'Ravi', language: 'en' }, body: { message: 'help', language: 'ta' }, deps });
  assert.equal(repo.users.get('art-1').language, 'ta');
});

test('an artisan question without a request number asks which request, and never invents one', async () => {
  const repo = memoryRepo({ users: seedUsers() });
  const deps = makeDeps(repo, fakeClient());
  const res = await say(deps, { id: 'art-1', role: 'artisan', name: 'Ravi', language: 'en' }, 'summarise request #99');
  assert.match(res.text, /could not find request #99/);
});
