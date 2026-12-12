// Chat engine. One entry point for both roles: load the conversation, route the language,
// check authorisation, run the flow, store the reply, and render it in the user's language.
const crypto = require('crypto');
const { detectIntent } = require('./intents');
const { checkIntent } = require('./authz');
const { LANGUAGES, CODES, isSupported } = require('./languages');
const customerFlow = require('./customerFlow');
const artisanFlow = require('./artisanFlow');

const MAX_INPUT = 1000;
// Commands that interrupt a flow in progress. Anything else is treated as the flow's answer.
const COMMAND_INTENTS = new Set([
  'show_new', 'summarise', 'missing', 'next', 'read_aloud', 'accept', 'reject', 'ask_customer',
  'request', 'status', 'send_update', 'cancel', 'change_language',
]);

const HELP = {
  customer: {
    text: 'I can help you make a pottery request, check its status, or send a message to your artisan. Try "new request" or "status of my request".',
    quickReplies: [{ label: 'New request', value: 'new request' }, { label: 'Status of my request', value: 'status of my request' }],
  },
  artisan: {
    text: 'Try "show new requests", "summarise request #12", "what is missing in request #12?", "next request", "read it aloud", "accept request #12", "reject request #12", or "ask customer for more info #12".',
    quickReplies: [{ label: 'Show new requests', value: 'show new requests' }, { label: 'Next request', value: 'next request' }],
  },
};

const newId = () => crypto.randomUUID();

function languageReply() {
  return {
    text: 'Which language would you like? Choose one.',
    quickReplies: CODES.filter(c => c !== 'en').map(c => ({ label: LANGUAGES[c].name, value: `change language to ${LANGUAGES[c].name}` })),
  };
}

// Result shapes: { reply: {text, bullets, quickReplies, notice?, speak?}, flow?, draft?, setLanguage?, requestId? }
async function dispatch(ctx) {
  const { user, intent } = ctx;

  if (intent === 'cancel') {
    return { reply: { text: 'Okay, I stopped that. What would you like to do next?', bullets: [], quickReplies: HELP[user.role].quickReplies }, flow: { name: 'idle' }, draft: user.role === 'customer' ? {} : undefined };
  }
  if (intent === 'change_language') {
    if (!ctx.args.lang) return { ...languageReply(), bullets: [], flow: ctx.conv.flow };
    return {
      reply: { text: `Language changed to ${LANGUAGES[ctx.args.lang].name}.`, bullets: [], quickReplies: [] },
      flow: ctx.conv.flow,
      setLanguage: ctx.args.lang,
    };
  }
  if (intent === 'help' || intent === 'empty') {
    return { reply: { text: HELP[user.role].text, bullets: [], quickReplies: HELP[user.role].quickReplies }, flow: ctx.conv.flow };
  }

  const denied = checkIntent(user.role, intent);
  if (denied) return { reply: { text: denied, bullets: [], quickReplies: HELP[user.role].quickReplies }, flow: ctx.conv.flow };

  // A flow in progress gets the input first, unless the user gave a command.
  const inFlow = ctx.conv.flow && ctx.conv.flow.name && ctx.conv.flow.name !== 'idle';
  if (inFlow && !COMMAND_INTENTS.has(intent)) {
    const flowResult = user.role === 'customer'
      ? await customerFlow.continueFlow(ctx)
      : await artisanFlow.continueFlow(ctx);
    if (flowResult) return flowResult;
  }
  if (inFlow && COMMAND_INTENTS.has(intent)) {
    // Leave the flow, but keep the customer's draft so their answers are not lost.
    ctx.conv = { ...ctx.conv, flow: { name: 'idle' } };
  }

  if (user.role === 'customer') {
    const handled = await customerFlow.handle(ctx);
    if (handled) return handled;
    // The artisan may have asked a question. An unrecognised message is taken as the answer.
    if (!COMMAND_INTENTS.has(intent) && !['help', 'empty'].includes(intent)) {
      const open = await ctx.deps.repo.openQuestionsForCustomer(user.id);
      if (open.length > 0) return customerFlow.answerQuestion(ctx, open);
    }
  } else {
    const handled = await artisanFlow.handle(ctx);
    if (handled) return handled;
    if (inFlow) {
      const flowResult = await artisanFlow.continueFlow(ctx);
      if (flowResult) return flowResult;
    }
  }

  return { reply: { text: 'Sorry, I did not understand that. Type "help" to see what I can do.', bullets: [], quickReplies: HELP[user.role].quickReplies }, flow: ctx.conv.flow };
}

// Turns a stored (English) message into the viewer's language.
async function renderStored(msg, lang, i18n, isLast) {
  if (msg.sender === 'user') {
    return { id: msg.id, sender: 'user', text: msg.original || msg.text, original: msg.text, originalLang: msg.originalLang || 'en', createdAt: msg.createdAt };
  }
  const rendered = await i18n.renderReply({
    text: msg.text || '',
    bullets: msg.bullets || [],
    quickReplies: isLast ? (msg.quickReplies || []) : [],
  }, lang);
  return {
    id: msg.id,
    sender: msg.sender,
    text: rendered.text,
    reply_bullets: rendered.bullets,
    quick_replies: rendered.quickReplies,
    // Original text: the sender's own words when another party wrote them, otherwise the English text.
    original: msg.original || msg.text,
    originalLang: msg.originalLang || 'en',
    requestId: msg.requestId || null,
    speak: !!msg.speak,
    notice: rendered.notice,
    createdAt: msg.createdAt,
  };
}

async function renderConversation(messages, lang, i18n, limit = 50) {
  const recent = messages.slice(-limit);
  const lastBotIndex = recent.map(m => m.sender).lastIndexOf('bot');
  const out = [];
  for (let i = 0; i < recent.length; i++) {
    out.push(await renderStored(recent[i], lang, i18n, i === lastBotIndex));
  }
  return out;
}

// Main entry: user is the authenticated user from the JWT (role never comes from the body).
async function handleMessage({ user, body, deps }) {
  const { repo, i18n } = deps;
  let lang = user.language || 'en';
  if (body.language && isSupported(body.language) && body.language !== lang) {
    await repo.setLanguage(user.id, body.language);
    lang = body.language;
  }

  const rawText = String(body.message || '').trim().slice(0, MAX_INPUT);
  const conv = await repo.getConversation(user.id, user.role);
  const fromChip = body.chip === true;

  let english = rawText;
  let translationNotice = null;
  if (!fromChip && rawText && lang !== 'en') {
    const t = await i18n.toEnglish(rawText, lang);
    english = t.text;
    translationNotice = t.notice;
  }

  if (rawText) {
    conv.messages.push({
      id: newId(), sender: 'user', text: english, original: rawText, originalLang: lang, createdAt: new Date(),
    });
  }

  const { intent, args } = detectIntent(english);
  const ctx = { user: { ...user, language: lang }, role: user.role, conv, intent, args, text: english, rawText, deps };
  let result = await dispatch(ctx);
  if (!result) result = { reply: { text: 'Sorry, something went wrong with that request.', bullets: [], quickReplies: [] }, flow: conv.flow };

  if (result.setLanguage) {
    await repo.setLanguage(user.id, result.setLanguage);
    lang = result.setLanguage;
  }
  const flow = result.flow !== undefined ? result.flow : conv.flow;
  const draft = result.draft !== undefined ? result.draft : conv.draft;

  const botMsg = {
    id: newId(),
    sender: 'bot',
    text: result.reply.text,
    bullets: result.reply.bullets || [],
    quickReplies: result.reply.quickReplies || [],
    requestId: result.requestId || null,
    speak: !!result.reply.speak,
    createdAt: new Date(),
  };
  conv.messages.push(botMsg);
  await repo.saveConversation(user.id, user.role, { flow, draft, messages: conv.messages });

  const rendered = await renderStored(botMsg, lang, i18n, true);
  const notices = [translationNotice, result.reply.notice, rendered.notice].filter(Boolean);
  return {
    message_id: botMsg.id,
    text: rendered.text,
    reply_bullets: rendered.reply_bullets,
    quick_replies: rendered.quick_replies,
    actions: botMsg.speak ? [{ type: 'speak', message_id: botMsg.id }] : [],
    original: { text: botMsg.text, lang: 'en' },
    notice: [...new Set(notices)].join(' ') || null,
    language: lang,
    flow: flow.name,
  };
}

module.exports = { handleMessage, renderConversation, COMMAND_INTENTS, HELP };
