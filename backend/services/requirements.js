// Shared request-creation logic. Used by the existing customer route and by the chatbot,
// so both paths store requests the same way.
const Requirement = require('../models/Requirement');
const Counter = require('../models/Counter');

// Fields a customer may set. Anything else (status, assignedArtisanId, thread, summary...) is
// server-controlled and is dropped here.
const CUSTOMER_WRITABLE = [
  'craft_type', 'product_type', 'colour', 'material', 'pattern', 'style', 'size', 'budget_inr',
  'special_instructions', 'reference_images_count', 'deadline', 'delivery_city', 'delivery_state',
  'customer_language',
];

async function nextSeq() {
  const c = await Counter.findByIdAndUpdate('requirement', { $inc: { seq: 1 } }, { upsert: true, new: true });
  return c.seq;
}

async function createCustomerRequirement(user, body) {
  const data = {};
  for (const key of CUSTOMER_WRITABLE) {
    if (body[key] !== undefined && body[key] !== '') data[key] = body[key];
  }
  return Requirement.create({
    ...data,
    customerId: user.id,
    customerName: user.name,
    status: 'Pending',
    seq: await nextSeq(),
  });
}

module.exports = { createCustomerRequirement, nextSeq, CUSTOMER_WRITABLE };
