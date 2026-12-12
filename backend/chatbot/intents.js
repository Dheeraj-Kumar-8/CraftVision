// Keyword intent detection on English text (input is translated first). Simple on purpose: no LLM.
const { NAME_TO_CODE } = require('./languages');

const CUSTOMER_FIELD_WORDS = {
  product: 'product', size: 'size', material: 'material', colour: 'colours', colours: 'colours',
  color: 'colours', style: 'style', motif: 'style', motifs: 'style', instruction: 'special_instructions',
  instructions: 'special_instructions', reference: 'reference_images', budget: 'budget',
  deadline: 'deadline', city: 'delivery_city', state: 'delivery_state',
};

// Returns the first request number in the text: "#12", "request 12", or a bare number.
function requestNumber(text) {
  const m = /#\s*(\d+)|request\s+(\d+)|\b(\d{1,7})\b/i.exec(text || '');
  if (!m) return null;
  return Number(m[1] || m[2] || m[3]);
}

function languageFrom(text) {
  const m = /(?:language|lang)\s*(?:to|as|=)?\s*([a-z]+)|(?:switch|change|set)\s+(?:the\s+)?(?:language\s+)?(?:to\s+)?([a-z]+)/i.exec(text || '');
  const word = (m && (m[1] || m[2] || '')).toLowerCase();
  if (word && NAME_TO_CODE[word]) return NAME_TO_CODE[word];
  // A bare language name ("Telugu") is also accepted once the user is in a language mood
  const bare = Object.keys(NAME_TO_CODE).find(name => new RegExp(`\\b${name}\\b`, 'i').test(text || ''));
  return bare && /language|lang/i.test(text) ? NAME_TO_CODE[bare] : null;
}

// Returns { intent, args }. Intents are role-neutral here; authz.js decides who may use them.
function detectIntent(rawText) {
  const t = (rawText || '').trim().toLowerCase();
  const id = requestNumber(t);

  if (!t) return { intent: 'empty', args: {} };
  if (/^(cancel|stop|start over|reset)\b/.test(t)) return { intent: 'cancel', args: {} };
  if (/^(help|what can you do|commands|menu)\b/.test(t)) return { intent: 'help', args: {} };
  if (/^(hi|hello|hey|namaste|namaskar)\b/.test(t)) return { intent: 'help', args: {} };
  if (/\b(change|switch|set)\b.*\blanguage\b|\blanguage\s+(to|as)\b/.test(t)) {
    return { intent: 'change_language', args: { lang: languageFrom(t) } };
  }
  if (/\b(read|speak|play)\b.*\b(aloud|out|it|this|them)\b|^(read|speak)\s*$/.test(t)) {
    return { intent: 'read_aloud', args: {} };
  }

  // Artisan commands
  if (/\b(show|list|see|view|any)\b.*\b(new|pending|open)\b|^(new|pending) requests\b/.test(t)) {
    return { intent: 'show_new', args: {} };
  }
  if (/\bnext\b(\s+request)?$|^next\b/.test(t)) return { intent: 'next', args: {} };
  if (/\bask\b.*\b(customer|client|buyer)\b|\bmore info(rmation)?\b/.test(t)) {
    return { intent: 'ask_customer', args: { id } };
  }
  if (/\bwhat('?s| is)?\s+missing\b|\bmissing\b|\bincomplete\b/.test(t)) return { intent: 'missing', args: { id } };
  if (/\bsumm(a)?ri[sz]e\b|\bsummary\b/.test(t)) return { intent: 'summarise', args: { id } };
  if (/^accept\b|\baccept\b.*request/.test(t)) return { intent: 'accept', args: { id } };
  if (/^(reject|decline)\b|\b(reject|decline)\b.*request/.test(t)) return { intent: 'reject', args: { id } };

  // Customer commands
  if (/\b(update|message|tell|inform)\b.*\b(artisan|craftsman|potter)\b|\bsend (an? )?update\b/.test(t)) {
    return { intent: 'send_update', args: {} };
  }

  const edit = /\b(?:change|edit|update|correct)\b.*\b(size|material|colou?r|style|motifs?|instructions?|reference|budget|deadline|city|state|product)\b/.exec(t);
  if (edit) return { intent: 'edit_field', args: { field: CUSTOMER_FIELD_WORDS[edit[1]] } };
  if (/\b(new|start|place|create|make)\b.*\b(request|order|design)\b|\b(request|order)\b.*\b(pottery|design|pot|vase|planter|diya)\b|\bcustom(ise|ize)\b/.test(t)) {
    return { intent: 'request', args: {} };
  }
  if (/\bstatus\b|\btrack\b|\bmy requests?\b|\bwhere is my\b/.test(t)) return { intent: 'status', args: { id } };
  // Short confirmations, used inside flows
  if (/^(yes|yeah|yep|correct|confirm|submit|send|ok|okay|sure|right|haan|ha)\b/.test(t)) return { intent: 'yes', args: {} };
  if (/^(no|nope|nah|edit|change|wrong)\b/.test(t)) return { intent: 'no', args: {} };
  if (/^(skip|none|not needed|nothing)\b/.test(t)) return { intent: 'skip', args: {} };

  return { intent: 'unknown', args: { id } };
}

module.exports = { detectIntent, requestNumber, languageFrom, CUSTOMER_FIELD_WORDS };
