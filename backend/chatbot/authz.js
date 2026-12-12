// Role-based authorisation for the chatbot. The role always comes from the signed JWT
// (req.user.role), never from the request body.

const ARTISAN_INTENTS = new Set([
  'show_new', 'summarise', 'missing', 'next', 'read_aloud', 'accept', 'reject', 'ask_customer',
]);
const CUSTOMER_INTENTS = new Set(['request', 'status', 'send_update', 'edit_field']);
const SHARED_INTENTS = new Set(['cancel', 'help', 'change_language', 'yes', 'no', 'skip', 'empty', 'unknown']);

const ROLE_LABEL = { customer: 'Customer Portal', artisan: 'Artisan Portal' };

// Returns null when allowed, or a message to show the user when not.
function checkIntent(role, intent) {
  if (role === 'customer' && ARTISAN_INTENTS.has(intent)) {
    return 'That command is only available in the Artisan Portal.';
  }
  if (role === 'artisan' && CUSTOMER_INTENTS.has(intent)) {
    return 'That command is only available in the Customer Portal.';
  }
  return null;
}

const sameId = (a, b) => Boolean(a && b) && String(a) === String(b);

// A customer may only touch requests they created.
function customerOwns(req, customerId) {
  return sameId(req.customerId, customerId);
}

// An artisan sees open requests (no artisan accepted yet) and the ones they accepted,
// except requests they rejected. Anything else is "not found" for them.
function artisanCanSee(req, artisanId) {
  if (!req) return false;
  const rejected = (req.rejectedBy || []).some(id => sameId(id, artisanId));
  if (rejected) return false;
  return !req.assignedArtisanId || sameId(req.assignedArtisanId, artisanId);
}

module.exports = { checkIntent, customerOwns, artisanCanSee, ROLE_LABEL, ARTISAN_INTENTS, CUSTOMER_INTENTS, SHARED_INTENTS };
