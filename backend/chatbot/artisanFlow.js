// Artisan mode: list and summarise requests, accept or reject them, and ask the customer for
// missing information. Every request is checked with artisanCanSee before it is shown or changed.
const crypto = require('crypto');
const summaries = require('./summaries');
const { FIELDS } = require('./fields');
const { artisanCanSee } = require('./authz');
const { missingInfo } = require('./bullets');

const NOT_FOUND = id => `I could not find request ${id ? `#${id}` : 'to work on'} among your requests.`;

// Looks up a request by number (or the current one) and checks the artisan can see it.
// Returns { ok, req } or { ok: false }.
async function loadVisible(ctx, id) {
  const repo = ctx.deps.repo;
  let req = null;
  if (id) {
    req = await repo.findRequestBySeq(id);
  } else if (ctx.conv.flow.currentId) {
    req = await repo.findRequestById(ctx.conv.flow.currentId);
  }
  if (!req || !artisanCanSee(req, ctx.user.id)) return { ok: false };
  return { ok: true, req };
}

function missingCount(req) {
  return missingInfo(summaries.fieldsFromRequirement(req)).length;
}

async function showNew(ctx) {
  const reqs = await ctx.deps.repo.listVisibleForArtisan(ctx.user.id);
  const pending = reqs.filter(r => r.status === 'Pending').slice(0, 10);
  if (pending.length === 0) {
    return { reply: { text: 'There are no new requests right now.', bullets: [], quickReplies: [] }, flow: { name: 'idle' } };
  }
  const bullets = pending.map(r => ({
    label: `#${r.seq || '-'}`,
    text: `${r.product_type || r.craft_type || 'Request'} · ${r.material || 'material?'} · ${r.budget_inr ? `₹${r.budget_inr}` : 'budget?'} · ${missingCount(r)} missing`,
  }));
  const first = pending[0];
  return {
    reply: {
      text: `You have ${pending.length} new request(s). Say "summarise request #${first.seq}" for details, or "next request".`,
      bullets,
      quickReplies: [
        { label: 'Next request', value: 'next request' },
        { label: `Summarise #${first.seq}`, value: `summarise request #${first.seq}` },
      ],
    },
    flow: { name: 'idle', listIds: pending.map(r => String(r._id)), cursor: 0, currentId: String(first._id), currentSeq: first.seq },
  };
}

async function summaryReply(ctx, req, extraFlow = {}) {
  const summary = await ctx.deps.summaries.summariseRequirement(req, ctx.deps.repo);
  const seq = req.seq || '-';
  return {
    reply: {
      text: `Summary of request #${seq}:`,
      bullets: summary.bullets,
      quickReplies: [
        { label: `Accept #${seq}`, value: `accept request #${seq}` },
        { label: `Reject #${seq}`, value: `reject request #${seq}` },
        { label: 'Ask customer for more info', value: `ask customer for more info #${seq}` },
        { label: 'Read it aloud', value: 'read it aloud' },
      ],
      notice: summary.notice || null,
    },
    flow: { ...ctx.conv.flow, name: 'idle', ...extraFlow, currentId: String(req._id), currentSeq: req.seq },
  };
}

async function summarise(ctx) {
  const id = ctx.args.id;
  const found = await loadVisible(ctx, id);
  if (!found.ok) return { reply: { text: NOT_FOUND(id), bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  return summaryReply(ctx, found.req);
}

async function next(ctx) {
  const flow = ctx.conv.flow;
  if (!flow.listIds) return showNew(ctx);
  const cursor = (flow.cursor || 0) + 1;
  if (cursor >= flow.listIds.length) {
    return { reply: { text: 'That was the last new request. Say "show new requests" to refresh the list.', bullets: [], quickReplies: [] }, flow };
  }
  const req = await ctx.deps.repo.findRequestById(flow.listIds[cursor]);
  if (!req || !artisanCanSee(req, ctx.user.id)) {
    return { reply: { text: 'That request is no longer available to you. Say "next request" to continue.', bullets: [], quickReplies: [] }, flow: { ...flow, cursor } };
  }
  return summaryReply(ctx, req, { listIds: flow.listIds, cursor });
}

async function missing(ctx) {
  const id = ctx.args.id;
  const found = await loadVisible(ctx, id);
  if (!found.ok) return { reply: { text: NOT_FOUND(id), bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  const summary = await ctx.deps.summaries.summariseRequirement(found.req, ctx.deps.repo);
  if (!summary.missing_info || summary.missing_info.length === 0) {
    return { reply: { text: `Nothing is missing in request #${found.req.seq}.`, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  }
  return {
    reply: {
      text: `Missing in request #${found.req.seq}:`,
      bullets: summary.missing_info.map(m => ({ label: 'Missing', text: m.replace(/^Not specified:\s*/i, '') })),
      quickReplies: [{ label: 'Ask customer for more info', value: `ask customer for more info #${found.req.seq}` }],
    },
    flow: ctx.conv.flow,
  };
}

async function readAloud(ctx) {
  const found = await loadVisible(ctx, null);
  if (!found.ok) return { reply: { text: 'Open a request first, for example "summarise request #12".', bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  const summary = await ctx.deps.summaries.summariseRequirement(found.req, ctx.deps.repo);
  return {
    reply: { text: `Reading request #${found.req.seq} aloud.`, bullets: summary.bullets, quickReplies: [], speak: true },
    flow: ctx.conv.flow,
  };
}

async function accept(ctx) {
  const id = ctx.args.id;
  const found = await loadVisible(ctx, id);
  if (!found.ok) return { reply: { text: NOT_FOUND(id), bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  const { req } = found;
  const status = req.status === 'Pending' ? 'In Progress' : req.status;
  await ctx.deps.repo.updateRequest(req._id, { assignedArtisanId: ctx.user.id, status });
  await ctx.deps.repo.pushSystemMessage(req.customerId, 'customer', {
    id: crypto.randomUUID(), sender: 'system',
    text: `An artisan accepted your request #${req.seq}. It is now in progress.`,
    requestId: req._id, createdAt: new Date(),
  });
  return {
    reply: { text: `You accepted request #${req.seq}. It is now In Progress.`, bullets: [], quickReplies: [{ label: 'Ask customer for more info', value: `ask customer for more info #${req.seq}` }] },
    flow: { ...ctx.conv.flow, currentId: String(req._id), currentSeq: req.seq },
  };
}

async function reject(ctx) {
  const id = ctx.args.id;
  const found = await loadVisible(ctx, id);
  if (!found.ok) return { reply: { text: NOT_FOUND(id), bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  await ctx.deps.repo.addRejection(found.req._id, ctx.user.id);
  return {
    reply: { text: `You rejected request #${found.req.seq}. It will no longer appear in your list.`, bullets: [], quickReplies: [] },
    flow: { ...ctx.conv.flow, currentId: null, currentSeq: null },
  };
}

// Draft a question from missing_info. The artisan confirms before anything is sent.
async function askCustomer(ctx) {
  const id = ctx.args.id;
  const found = await loadVisible(ctx, id);
  if (!found.ok) return { reply: { text: NOT_FOUND(id), bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  const { req } = found;
  const summary = await ctx.deps.summaries.summariseRequirement(req, ctx.deps.repo);
  // Ask only for required details. Optional notes (instructions, reference images) and the
  // customer's own language are never asked for.
  const OPTIONAL = new Set(['customer_language', 'special_instructions', 'reference_images']);
  const askable = FIELDS.filter(f => !OPTIONAL.has(f.key));
  const fields = askable.filter(f => summary.missing_info.includes(`Not specified: ${f.label.toLowerCase()}`));
  if (fields.length === 0) {
    return { reply: { text: `Nothing is missing in request #${req.seq}, so there is nothing to ask.`, bullets: [], quickReplies: [] }, flow: ctx.conv.flow };
  }
  const textEn = `Could you please share: ${fields.map(f => f.label.toLowerCase()).join(', ')}?`;
  return {
    reply: {
      text: `Draft question for the customer: "${textEn}" Reply "send" to deliver it, "edit" to change the wording, or "cancel".`,
      bullets: [],
      quickReplies: [{ label: 'Send', value: 'send' }, { label: 'Edit question', value: 'edit' }, { label: 'Cancel', value: 'cancel' }],
    },
    flow: { name: 'ask_draft', requestId: String(req._id), seq: req.seq, fields: fields.map(f => f.key), textEn },
  };
}

// Artisan flow states: ask_draft (confirm), ask_edit (new wording).
async function continueFlow(ctx) {
  const flow = ctx.conv.flow;
  if (flow.name === 'ask_draft') {
    if (ctx.intent === 'yes') {
      const repo = ctx.deps.repo;
      const req = await repo.findRequestById(flow.requestId);
      if (!req || !artisanCanSee(req, ctx.user.id)) {
        return { reply: { text: 'That request is no longer available to you.', bullets: [], quickReplies: [] }, flow: { name: 'idle' } };
      }
      await repo.pushThread(req._id, {
        id: crypto.randomUUID(), type: 'question', from: 'artisan', askedBy: ctx.user.id,
        fields: flow.fields, textEn: flow.textEn, status: 'open', createdAt: new Date(),
      });
      await repo.pushSystemMessage(req.customerId, 'customer', {
        id: crypto.randomUUID(), sender: 'system',
        text: `Your artisan asks about request #${req.seq}: ${flow.textEn} Reply here to answer.`,
        requestId: req._id, createdAt: new Date(),
      });
      return { reply: { text: 'Question sent. The customer will see it in their chat.', bullets: [], quickReplies: [] }, flow: { name: 'idle' } };
    }
    if (ctx.intent === 'no' || /^edit\b/i.test(ctx.text)) {
      return { reply: { text: 'Type the new question for the customer.', bullets: [], quickReplies: [] }, flow: { ...flow, name: 'ask_edit' } };
    }
    return { reply: { text: 'Reply "send" to deliver the question, "edit" to change it, or "cancel".', bullets: [], quickReplies: [] }, flow };
  }
  if (flow.name === 'ask_edit') {
    if (!ctx.text) return { reply: { text: 'Type the new question for the customer.', bullets: [], quickReplies: [] }, flow };
    return { reply: { text: `Updated. Reply "send" to deliver: "${ctx.text}"`, bullets: [], quickReplies: [{ label: 'Send', value: 'send' }] }, flow: { ...flow, name: 'ask_draft', textEn: ctx.text } };
  }
  return null;
}

async function handle(ctx) {
  switch (ctx.intent) {
    case 'show_new': return showNew(ctx);
    case 'next': return next(ctx);
    case 'summarise': return summarise(ctx);
    case 'missing': return missing(ctx);
    case 'read_aloud': return readAloud(ctx);
    case 'accept': return accept(ctx);
    case 'reject': return reject(ctx);
    case 'ask_customer': return askCustomer(ctx);
    default: return null;
  }
}

module.exports = { handle, continueFlow, showNew, summarise, askCustomer, accept, reject };
