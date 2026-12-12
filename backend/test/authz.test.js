const test = require('node:test');
const assert = require('node:assert/strict');
const { checkIntent, customerOwns, artisanCanSee } = require('../chatbot/authz');

test('a customer cannot use artisan commands, and an artisan cannot use customer commands', () => {
  assert.match(checkIntent('customer', 'accept'), /Artisan Portal/);
  assert.match(checkIntent('customer', 'show_new'), /Artisan Portal/);
  assert.match(checkIntent('artisan', 'request'), /Customer Portal/);
  assert.match(checkIntent('artisan', 'status'), /Customer Portal/);
  assert.equal(checkIntent('artisan', 'show_new'), null);
  assert.equal(checkIntent('customer', 'status'), null);
});

test('customers only own their own requests', () => {
  assert.equal(customerOwns({ customerId: 'c1' }, 'c1'), true);
  assert.equal(customerOwns({ customerId: 'c1' }, 'c2'), false);
});

test('artisans see open requests and their own accepted ones, never others or rejected ones', () => {
  assert.equal(artisanCanSee({ assignedArtisanId: null, rejectedBy: [] }, 'a1'), true);
  assert.equal(artisanCanSee({ assignedArtisanId: 'a1', rejectedBy: [] }, 'a1'), true);
  assert.equal(artisanCanSee({ assignedArtisanId: 'a2', rejectedBy: [] }, 'a1'), false);
  assert.equal(artisanCanSee({ assignedArtisanId: null, rejectedBy: ['a1'] }, 'a1'), false);
  assert.equal(artisanCanSee(null, 'a1'), false);
});
