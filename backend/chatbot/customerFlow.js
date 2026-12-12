// Customer mode: step-by-step design request, recap and confirm, status, messages, and answers
// to the artisan's questions. One question per turn. Every answer is validated before it is kept.
const crypto = require('crypto');
const { FIELDS, FIELD_BY_KEY, PRODUCT_TYPES, MATERIALS, SIZE_CHIPS, STYLES } = require('./fields');
const summaries = require('./summaries');
const { detectIntent } = require('./intents');

const chips = list => list.map(v => ({ label: v, value: v }));

const STEPS = [
  { key: 'product', ask: 'What would you like made? Pick a product or type one.', chips: chips(PRODUCT_TYPES) },
  { key: 'size', ask: 'What size do you need? For example "18 inch tall", or pick a size.', chips: chips(SIZE_CHIPS) },
  { key: 'material', ask: 'Which material?', chips: chips(MATERIALS) },
  { key: 'colours', ask: 'Which colours would you like? For example "cobalt blue and cream".' },
  { key: 'style', ask: 'Which style or motifs? For example "Rustic, floral".', chips: chips(STYLES) },
  { key: 'special_instructions', ask: 'Any special instructions? Type "skip" if none.', chips: [{ label: 'Skip', value: 'skip' }] },
  { key: 'reference_images', ask: 'How many reference images will you share? Type 0 if none.', chips: [{ label: 'None', value: '0' }] },
  { key: 'budget', ask: 'What is your budget in rupees? For example 1500.' },
  { key: 'deadline', ask: 'When do you need it by? For example "20 December 2026".' },
  { key: 'delivery_city', ask: 'Which city should we deliver to?' },
  { key: 'delivery_state', ask: 'Which state is that city in?' },
];

// Keys that may be edited from the recap, plus the bullet "Location" which covers city and state.
const EDITABLE = new Set(['product', 'size', 'material', 'colours', 'style', 'special_instructions',
  'reference_images', 'budget', 'deadline', 'delivery_city', 'delivery_state', 'location']);

const ASK_BY_KEY = Object.fromEntries(STEPS.map(s => [s.key, s]));

// Validate one answer. Returns { ok: true, values: {key: value} } or { ok: false, error }.
function parseAnswer(key, rawText) {
  const text = (rawText || '').trim();
  switch (key) {
    case 'product': {
      const hit = PRODUCT_TYPES.find(p => p.toLowerCase() === text.toLowerCase())
        || PRODUCT_TYPES.find(p => text.toLowerCase().includes(p.toLowerCase()));
      if (!hit) return { ok: false, error: `Please choose one of: ${PRODUCT_TYPES.join(', ')}.` };
      return { ok: true, values: { product: hit } };
    }
    case 'reference_images': {
      if (/^(none|no|zero|0)$/i.test(text)) return { ok: true, values: { reference_images: '0' } };
      const n = Number(text);
      if (!/^\d{1,2}$/.test(text) || n > 20) return { ok: false, error: 'Please type a number from 0 to 20.' };
      return { ok: true, values: { reference_images: String(n) } };
    }
    case 'special_instructions':
      if (/^(skip|none|no|nothing|nope|not needed)$/i.test(text)) return { ok: true, values: { special_instructions: '' } };
      return text ? { ok: true, values: { special_instructions: text.slice(0, 1000) } } : { ok: false, error: 'Type your instructions, or "skip".' };
    case 'budget': {
      const digits = text.replace(/[₹,\s]|rs\.?|rupees?/gi, '');
      if (!/^\d{2,8}(\.\d{1,2})?$/.test(digits) || Number(digits) < 1) {
        return { ok: false, error: 'Please type the budget as a number in rupees, for example 1500.' };
      }
      return { ok: true, values: { budget: String(Math.round(Number(digits))) } };
    }
    case 'deadline':
      if (!/\d/.test(text)) return { ok: false, error: 'Please include a date, for example "20 December 2026".' };
      return { ok: true, values: { deadline: text.slice(0, 100) } };
    case 'location': {
      const [city, ...rest] = text.split(',').map(p => p.trim());
      if (!city || rest.length === 0 || !rest.join(',').trim()) {
        return { ok: false, error: 'Please type the city and state, for example "Jaipur, Rajasthan".' };
      }
      return { ok: true, values: { delivery_city: city, delivery_state: rest.join(', ') } };
    }
    default: {
      // size, material, colours, style, delivery_city, delivery_state: required, free text
      if (!text) return { ok: false, error: 'This one is needed, so please type an answer.' };
      return { ok: true, values: { [key]: text.slice(0, 200) } };
    }
  }
}

function draftFields(draft, user) {
  return { ...draft, customer_language: user.language };
}

// Build the recap reply. Bullets are numbered so "edit 3" works.
async function recapReply(ctx) {
  const summary = await ctx.deps.summaries.summariseFields(draftFields(ctx.conv.draft, ctx.user), '');
  const bullets = summary.bullets.map((b, i) => ({ label: `${i + 1}. ${b.label}`, text: b.text }));
  return {
    reply: {
      notice: summary.notice || null,
      text: 'Here is your request. Is this correct? Reply yes to submit, or type "edit" and a bullet number to change one.',
      bullets,
      quickReplies: [
        { label: 'Yes, submit', value: 'yes, submit' },
        { label: 'Edit a bullet', value: 'edit' },
        { label: 'Start over', value: 'start over' },
      ],
    },
    flow: { name: 'recap' },
  };
}

function askStep(index) {
  const step = STEPS[index];
  return {
    reply: { text: step.ask, bullets: [], quickReplies: step.chips || [] },
    flow: { name: 'request', step: index },
  };
}

async function startRequest() {
  const next = askStep(0);
  next.reply.text = `Let us make your pottery request. I will ask one question at a time. ${next.reply.text}`;
  return { ...next, draft: {} };
}

// Answer the current step.
async function answerStep(ctx) {
  const index = ctx.conv.flow.step;
  const step = STEPS[index];
  const isSkipAllowed = step.key === 'special_instructions';
  if (!ctx.text && !isSkipAllowed) {
    return { reply: { text: step.ask, bullets: [], quickReplies: step.chips || [] }, flow: ctx.conv.flow };
  }
  const parsed = parseAnswer(step.key, ctx.text);
  if (!parsed.ok) {
    return { reply: { text: parsed.error, bullets: [], quickReplies: step.chips || [] }, flow: ctx.conv.flow };
  }
  const draft = { ...ctx.conv.draft, ...parsed.values };
  const nextIndex = index + 1;
  if (nextIndex >= STEPS.length) {
    return { ...(await recapReply({ ...ctx, conv: { ...ctx.conv, draft } })), draft };
  }
  return { ...askStep(nextIndex), draft };
}

// Submit using the same creation logic as the existing customer route.
async function submit(ctx) {
  const d = ctx.conv.draft;
  const body = {
    craft_type: 'Pottery',
    product_type: d.product,
    size: d.size,
    material: d.material,
    colour: d.colours,
    style: d.style,
    special_instructions: d.special_instructions || '',
    reference_images_count: Number(d.reference_images || 0),
    budget_inr: Number(d.budget),
    deadline: d.deadline,
    delivery_city: d.delivery_city,
    delivery_state: d.delivery_state,
    customer_language: ctx.user.language,
  };
  const doc = await ctx.deps.repo.createRequest(ctx.user, body);
  // Summarise in the background so the artisan's first view is already cached.
  Promise.resolve()
    .then(() => ctx.deps.summaries.summariseRequirement(doc, ctx.deps.repo))
    .catch(() => {});
  return {
    reply: {
      text: `Your request #${doc.seq} has been submitted. Artisans will review it, and you can ask me for its status at any time.`,
      bullets: [],
      quickReplies: [{ label: 'Check status', value: 'status of my request' }],
    },
    flow: { name: 'idle' },
    draft: {},
    requestId: String(doc._id),
  };
}

// Edit one bullet. `key` is a FIELDS key or 'location'.
async function editValue(ctx) {
  const key = ctx.conv.flow.key;
  if (key === 'customer_language') {
    return { reply: { text: 'Your chat language is set with the language selector. The request uses that language.', bullets: [], quickReplies: [] }, flow: { name: 'recap' } };
  }
  const parsed = parseAnswer(key, ctx.text);
  if (!parsed.ok) return { reply: { text: parsed.error, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  const draft = { ...ctx.conv.draft, ...parsed.values };
  return { ...(await recapReply({ ...ctx, conv: { ...ctx.conv, draft } })), draft };
}

function pickBulletKey(n) {
  const field = FIELDS[n - 1];
  return field ? field.key : null;
}

// Recap state: yes / edit / start over.
async function recapStep(ctx) {
  const intent = detectIntent(ctx.text);
  if (intent.intent === 'yes') return submit(ctx);
  if (intent.intent === 'edit_field' && intent.args.field) {
    return { reply: { text: `What should the new ${FIELD_BY_KEY[intent.args.field].label.toLowerCase()} be?`, bullets: [], quickReplies: [] }, flow: { name: 'edit_value', key: intent.args.field } };
  }
  const n = Number((ctx.text.match(/\d+/) || [])[0]);
  if (/\bedit\b|\bchange\b|\bcorrect\b/i.test(ctx.text) || intent.intent === 'no') {
    if (n) {
      const key = pickBulletKey(n);
      if (!key) return { reply: { text: `Please choose a bullet number from 1 to ${FIELDS.length}.`, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
      if (!EDITABLE.has(key)) return { reply: { text: 'That bullet cannot be edited here.', bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
      return { reply: { text: `What should bullet ${n} (${FIELD_BY_KEY[key].label}) be?`, bullets: [], quickReplies: [] }, flow: { name: 'edit_value', key } };
    }
    return { reply: { text: `Which bullet number do you want to change? Type a number from 1 to ${FIELDS.length}.`, bullets: [], quickReplies: [] }, flow: { name: 'edit_pick' } };
  }
  if (n) {
    const key = pickBulletKey(n);
    if (key && EDITABLE.has(key)) return { reply: { text: `What should bullet ${n} (${FIELD_BY_KEY[key].label}) be?`, bullets: [], quickReplies: [] }, flow: { name: 'edit_value', key } };
  }
  return { reply: { text: 'Reply "yes" to submit, or "edit" and a bullet number to change one.', bullets: [], quickReplies: [{ label: 'Yes, submit', value: 'yes, submit' }, { label: 'Edit a bullet', value: 'edit' }] }, flow: ctx.conv.flow };
}

async function status(ctx) {
  const id = ctx.args && ctx.args.id;
  let reqs;
  if (id) {
    const req = await ctx.deps.repo.findRequestBySeq(id);
    if (!req || String(req.customerId) !== String(ctx.user.id)) {
      return { reply: { text: `I could not find request #${id} in your account.`, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
    }
    reqs = [req];
  } else {
    reqs = await ctx.deps.repo.listForCustomer(ctx.user.id, 5);
  }
  if (reqs.length === 0) {
    return { reply: { text: 'You have no requests yet. Say "new request" to start one.', bullets: [], quickReplies: [{ label: 'New request', value: 'new request' }] }, flow: ctx.conv.flow };
  }
  const bullets = reqs.map(r => {
    const open = (r.thread || []).filter(t => t.type === 'question' && t.status === 'open').length;
    const extra = open ? ` · ${open} question(s) waiting for you` : '';
    return { label: `#${r.seq || '-'}`, text: `${r.product_type || r.craft_type || 'Request'} · ${r.status}${extra}` };
  });
  return { reply: { text: 'Here is the status of your requests.', bullets, quickReplies: [] }, flow: ctx.conv.flow };
}

async function sendUpdate(ctx) {
  return { reply: { text: 'What would you like the artisan to know? Type your message now.', bullets: [], quickReplies: [] }, flow: { name: 'update' } };
}

async function finishUpdate(ctx) {
  const [latest] = await ctx.deps.repo.listForCustomer(ctx.user.id, 1);
  if (!latest) {
    return { reply: { text: 'You have no requests yet, so there is nobody to send this to.', bullets: [], quickReplies: [] }, flow: { name: 'idle' } };
  }
  await ctx.deps.repo.pushThread(latest._id, {
    id: crypto.randomUUID(), type: 'message', from: 'customer',
    textEn: ctx.text, original: ctx.rawText, originalLang: ctx.user.language,
    status: 'open', createdAt: new Date(),
  });
  let text;
  if (latest.assignedArtisanId) {
    await ctx.deps.repo.pushSystemMessage(latest.assignedArtisanId, 'artisan', {
      id: crypto.randomUUID(), sender: 'system', text: `Customer message about request #${latest.seq}: ${ctx.text}`,
      original: ctx.rawText, originalLang: ctx.user.language, requestId: latest._id, createdAt: new Date(),
    });
    text = `Sent to the artisan on request #${latest.seq}.`;
  } else {
    text = `Saved on request #${latest.seq}. The artisan will see it once they accept the request.`;
  }
  return { reply: { text, bullets: [], quickReplies: [] }, flow: { name: 'idle' } };
}

// A customer's reply to the artisan's question. Oldest open question first.
async function answerQuestion(ctx, open) {
  const { request, item } = open[0];
  const fields = item.fields || [];
  const fieldWord = fields.map(k => (FIELD_BY_KEY[k] || { label: k }).label.toLowerCase()).join(', ');

  let set = {};
  let note = null;
  if (fields.length === 1 && fields[0] !== 'customer_language') {
    const parsed = parseAnswer(fields[0], ctx.text);
    if (!parsed.ok) {
      return { reply: { text: `${parsed.error} (The artisan asked about: ${fieldWord}.)`, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
    }
    set = mapToRequest(parsed.values);
  } else {
    note = `Customer note: ${ctx.text}`;
  }

  if (note) {
    const current = request.special_instructions ? `${request.special_instructions}; ` : '';
    set.special_instructions = `${current}${note}`.slice(0, 1000);
  }
  // Clearing the cached summary makes the next summary include the new answer.
  set.summary = null;
  set.summaryHash = null;
  await ctx.deps.repo.updateRequest(request._id, set);
  await ctx.deps.repo.updateThreadItem(request._id, item.id, { status: 'answered', answerEn: ctx.text, answeredAt: new Date() });
  await ctx.deps.repo.pushThread(request._id, {
    id: crypto.randomUUID(), type: 'answer', from: 'customer',
    textEn: ctx.text, original: ctx.rawText, originalLang: ctx.user.language,
    status: 'answered', createdAt: new Date(),
  });
  if (item.askedBy) {
    await ctx.deps.repo.pushSystemMessage(item.askedBy, 'artisan', {
      id: crypto.randomUUID(), sender: 'system',
      text: `Customer answered about request #${request.seq} (${fieldWord || 'notes'}): ${ctx.text}`,
      original: ctx.rawText, originalLang: ctx.user.language, requestId: request._id, createdAt: new Date(),
    });
  }
  const more = open.length - 1;
  return {
    reply: {
      text: `Thank you. Your answer about request #${request.seq} was sent to the artisan.${more > 0 ? ` You have ${more} more question(s) to answer.` : ''}`,
      bullets: [],
      quickReplies: [],
    },
    flow: { name: 'idle' },
  };
}

// Map summariser keys to Requirement fields.
function mapToRequest(values) {
  const out = {};
  const MAP = {
    product: 'product_type', size: 'size', material: 'material', colours: 'colour', style: 'style',
    special_instructions: 'special_instructions', reference_images: 'reference_images_count',
    budget: 'budget_inr', deadline: 'deadline', delivery_city: 'delivery_city', delivery_state: 'delivery_state',
  };
  for (const [k, v] of Object.entries(values)) {
    if (!MAP[k]) continue;
    out[MAP[k]] = (k === 'budget' || k === 'reference_images') ? Number(v) : v;
  }
  return out;
}

// Entry point for customer messages once the intent is known.
async function handle(ctx) {
  switch (ctx.intent) {
    case 'request': return startRequest(ctx);
    case 'status': return status(ctx);
    case 'send_update': return sendUpdate(ctx);
    case 'edit_field':
      if (!ctx.args.field) return { reply: { text: 'Which part would you like to change?', bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
      return { reply: { text: `What should the new ${FIELD_BY_KEY[ctx.args.field].label.toLowerCase()} be?`, bullets: [], quickReplies: [] }, flow: { name: 'edit_value', key: ctx.args.field } };
    default: return null;
  }
}

// Continue an in-progress customer flow. Returns null when the flow does not own this input.
async function continueFlow(ctx) {
  const name = ctx.conv.flow.name;
  if (name === 'request') return answerStep(ctx);
  if (name === 'recap') return recapStep(ctx);
  if (name === 'edit_pick') {
    const n = Number((ctx.text.match(/\d+/) || [])[0]);
    const key = n ? pickBulletKey(n) : null;
    if (!key || !EDITABLE.has(key)) return { reply: { text: `Please type a bullet number from 1 to ${FIELDS.length}.`, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
    return { reply: { text: `What should bullet ${n} (${FIELD_BY_KEY[key].label}) be?`, bullets: [], quickReplies: [] }, flow: { name: 'edit_value', key } };
  }
  if (name === 'edit_value') return editValue(ctx);
  if (name === 'update') return finishUpdate(ctx);
  return null;
}

module.exports = { STEPS, EDITABLE, parseAnswer, mapToRequest, handle, continueFlow, answerQuestion, recapReply, submit };
