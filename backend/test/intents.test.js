const test = require('node:test');
const assert = require('node:assert/strict');
const { detectIntent, languageFrom } = require('../chatbot/intents');

test('artisan commands are recognised with request numbers', () => {
  assert.deepEqual(detectIntent('show new requests'), { intent: 'show_new', args: {} });
  assert.deepEqual(detectIntent('summarise request #12'), { intent: 'summarise', args: { id: 12 } });
  assert.deepEqual(detectIntent('what is missing in request #12?'), { intent: 'missing', args: { id: 12 } });
  assert.deepEqual(detectIntent('next request'), { intent: 'next', args: {} });
  assert.deepEqual(detectIntent('read it aloud'), { intent: 'read_aloud', args: {} });
  assert.deepEqual(detectIntent('accept request #12'), { intent: 'accept', args: { id: 12 } });
  assert.deepEqual(detectIntent('reject 7'), { intent: 'reject', args: { id: 7 } });
  assert.equal(detectIntent('ask customer for more info #3').intent, 'ask_customer');
});

test('change language resolves the language name', () => {
  assert.deepEqual(detectIntent('change language to Telugu'), { intent: 'change_language', args: { lang: 'te' } });
  assert.equal(languageFrom('switch language to hindi'), 'hi');
});

test('customer commands and ordering: "new request" is not "show new requests"', () => {
  assert.equal(detectIntent('I want a new request').intent, 'request');
  assert.equal(detectIntent('what is the status of my request?').intent, 'status');
  assert.equal(detectIntent('update the artisan about my deadline').intent, 'send_update');
  assert.deepEqual(detectIntent('change the budget to 2000'), { intent: 'edit_field', args: { field: 'budget' } });
});

test('short confirmations and skip', () => {
  assert.equal(detectIntent('yes, submit').intent, 'yes');
  assert.equal(detectIntent('skip').intent, 'skip');
  assert.equal(detectIntent('20 December 2026').intent, 'unknown');
});
