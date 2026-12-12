const test = require('node:test');
const assert = require('node:assert/strict');
const { memoryRepo, fakeClient, makeDeps, seedUsers } = require('./helpers');
const { handleMessage, renderConversation } = require('../chatbot/engine');

const CUST = { id: 'cust-a', role: 'customer', name: 'Asha', language: 'en' };
const CUST_B = { id: 'cust-b', role: 'customer', name: 'Bela', language: 'en' };
const ART = { id: 'art-1', role: 'artisan', name: 'Ravi', language: 'en' };
const ART2 = { id: 'art-2', role: 'artisan', name: 'Meena', language: 'en' };

const say = (deps, user, message, extra = {}) => handleMessage({ user, body: { message, language: user.language, ...extra }, deps });

function setup(client) {
  const repo = memoryRepo({ users: seedUsers() });
  return { repo, deps: makeDeps(repo, client || fakeClient()) };
}

// Seeds a request straight into the repo (the customer flow is tested separately).
async function seedRequest(repo, customer, overrides = {}) {
  return repo.createRequest(customer, {
    product_type: 'Planter', size: '18 inch tall', material: 'Terracotta', colour: 'Burnt orange',
    style: 'Rustic', budget_inr: 1500, deadline: '20 December 2026', delivery_city: 'Jaipur',
    delivery_state: 'Rajasthan', customer_language: 'en', craft_type: 'Pottery', reference_images_count: 2,
    ...overrides,
  });
}

test('customer completes a request step by step, confirms the recap, and it is stored with the existing fields', async () => {
  const { repo, deps } = setup();
  await say(deps, CUST, 'new request');
  const answers = ['Pot', '18 inch tall', 'Terracotta', 'Cobalt blue', 'Rustic', 'skip', '0', '1500', '20 December 2026', 'Jaipur', 'Rajasthan'];
  let last;
  for (const a of answers) last = await say(deps, CUST, a);
  assert.match(last.text, /Is this correct/);
  assert.equal(last.reply_bullets.length, 11);
  assert.equal(last.reply_bullets[0].label, '1. Product');

  const done = await say(deps, CUST, 'yes, submit');
  assert.match(done.text, /submitted/);
  const [req] = [...repo.reqs.values()];
  assert.equal(req.seq, 1);
  assert.equal(req.product_type, 'Pot');
  assert.equal(req.colour, 'Cobalt blue');
  assert.equal(req.budget_inr, 1500);
  assert.equal(req.delivery_city, 'Jaipur');
  assert.equal(req.status, 'Pending');
  assert.equal(String(req.customerId), 'cust-a');
});

test('a bad answer is rejected with the same question, and the draft survives a refresh', async () => {
  const { repo, deps } = setup();
  await say(deps, CUST, 'new request');
  const bad = await say(deps, CUST, 'Spaceship');
  assert.match(bad.text, /Please choose one of/);
  assert.equal((await repo.getConversation('cust-a', 'customer')).flow.step, 0);
  await say(deps, CUST, 'Pot');
  await say(deps, CUST, '18 inch tall');
  const badBudget = await say(deps, CUST, 'Terracotta');
  assert.match(badBudget.text, /Which colours|colour/i);
  const conv = await repo.getConversation('cust-a', 'customer');
  assert.equal(conv.flow.name, 'request');
  assert.equal(conv.draft.product, 'Pot');
  // Refresh: the stored conversation is rendered again with the same flow state.
  const view = await renderConversation(conv.messages, 'en', deps.i18n);
  assert.ok(view.length >= 4);
});

test('editing a recap bullet by number updates only that field', async () => {
  const { repo, deps } = setup();
  await say(deps, CUST, 'new request');
  for (const a of ['Pot', '18 inch tall', 'Terracotta', 'Cobalt blue', 'Rustic', 'skip', '0', '1500', '20 December 2026', 'Jaipur', 'Rajasthan']) {
    await say(deps, CUST, a);
  }
  await say(deps, CUST, 'edit 8');
  const after = await say(deps, CUST, '2500');
  assert.match(after.text, /Is this correct/);
  assert.equal((await repo.getConversation('cust-a', 'customer')).draft.budget, '2500');
});

test('a customer is refused artisan commands, and an artisan is refused customer commands', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST);
  const denied = await say(deps, CUST, 'accept request #1');
  assert.match(denied.text, /Artisan Portal/);
  assert.equal([...repo.reqs.values()][0].assignedArtisanId, undefined);
  const denied2 = await say(deps, ART, 'new request');
  assert.match(denied2.text, /Customer Portal/);
});

test('an artisan lists, summarises and accepts requests; the customer is told', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST);
  const list = await say(deps, ART, 'show new requests');
  assert.equal(list.reply_bullets[0].label, '#1');

  const summary = await say(deps, ART, 'summarise request #1');
  assert.match(summary.text, /Summary of request #1/);
  assert.ok(summary.reply_bullets.some(b => b.label === 'Size' && b.text === '18 inch tall'));

  const accepted = await say(deps, ART, 'accept request #1');
  assert.match(accepted.text, /In Progress/);
  const stored = [...repo.reqs.values()][0];
  assert.equal(String(stored.assignedArtisanId), 'art-1');
  assert.equal(stored.status, 'In Progress');

  const custConv = await repo.getConversation('cust-a', 'customer');
  assert.ok(custConv.messages.some(m => /accepted your request #1/.test(m.text)));
});

test('a rejected request disappears for that artisan only; another artisan still sees it', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST);
  await say(deps, ART, 'reject request #1');
  const mine = await say(deps, ART, 'show new requests');
  assert.match(mine.text, /no new requests/);
  const theirs = await say(deps, ART2, 'show new requests');
  assert.equal(theirs.reply_bullets[0].label, '#1');
});

test('an artisan cannot open a request accepted by someone else', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST, { assignedArtisanId: 'art-1', status: 'In Progress' });
  const res = await say(deps, ART2, 'summarise request #1');
  assert.match(res.text, /could not find request #1/);
});

test('a customer cannot see another customer\'s request', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST);
  const res = await say(deps, CUST_B, 'status of request #1');
  assert.match(res.text, /could not find request #1/);
});

test('artisan asks for missing info; customer answers; artisan gets the answer and the request is updated', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST, { deadline: undefined });
  const req = [...repo.reqs.values()][0];
  req.deadline = undefined;

  await say(deps, ART, 'accept request #1');
  const draft = await say(deps, ART, 'ask customer for more info #1');
  assert.match(draft.text, /Could you please share: deadline/);
  const sent = await say(deps, ART, 'send');
  assert.match(sent.text, /Question sent/);

  const custConv = await repo.getConversation('cust-a', 'customer');
  assert.ok(custConv.messages.some(m => /Your artisan asks about request #1/.test(m.text)));

  const answer = await say(deps, CUST, '20 December 2026');
  assert.match(answer.text, /Thank you/);
  const updated = [...repo.reqs.values()][0];
  assert.equal(updated.deadline, '20 December 2026');
  assert.equal(updated.thread.find(t => t.type === 'question').status, 'answered');

  const artConv = await repo.getConversation('art-1', 'artisan');
  const note = artConv.messages.find(m => /Customer answered about request #1/.test(m.text));
  assert.ok(note, 'artisan receives the customer answer');
  assert.equal(note.original, '20 December 2026');
});

test('asking for info on a complete request says there is nothing to ask', async () => {
  const { repo, deps } = setup();
  await seedRequest(repo, CUST);
  const res = await say(deps, ART, 'ask customer for more info #1');
  assert.match(res.text, /nothing is missing/i);
});
