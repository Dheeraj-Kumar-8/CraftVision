// /api/chatbot: one chat API for both portals. The role comes from the JWT and is checked
// against the database. It is never read from the request body.
const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const repo = require('../chatbot/repo');
const summariserClient = require('../chatbot/summariserClient');
const summaries = require('../chatbot/summaries');
const { createI18n } = require('../chatbot/i18n');
const { handleMessage, renderConversation } = require('../chatbot/engine');
const { isSupported } = require('../chatbot/languages');

const i18n = createI18n(summariserClient);
const deps = { repo, i18n, summaries };
const MAX_TEXT = 1000;

// Loads the signed-in user and returns { id, role, name, language }, or null if the DB no longer matches.
async function currentUser(req) {
  const doc = await repo.getUser(req.user.id);
  if (!doc || doc.role !== req.user.role) return null;
  return { id: String(doc._id), role: doc.role, name: doc.name, language: doc.language || 'en' };
}

function fail(res, err, fallback) {
  console.error(`[chatbot] ${fallback}:`, err);
  res.status(500).json({ message: fallback });
}

// POST /api/chatbot/message  { message, language, conversation_id, chip }
router.post('/message', auth(['customer', 'artisan']), async (req, res) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(403).json({ message: 'Access denied' });
    const body = req.body || {};
    if (body.conversation_id !== undefined && String(body.conversation_id) !== user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (body.language !== undefined && !isSupported(body.language)) {
      return res.status(400).json({ message: 'Unsupported language' });
    }
    if (typeof body.message === 'string' && body.message.length > MAX_TEXT * 4) {
      return res.status(400).json({ message: 'Message too long' });
    }
    const result = await handleMessage({ user, body, deps });
    res.json({ conversation_id: user.id, ...result });
  } catch (err) { fail(res, err, 'Chat failed. Please try again.'); }
});

// GET /api/chatbot/conversation  -> messages in the user's language, with the flow state (refresh-safe)
router.get('/conversation', auth(['customer', 'artisan']), async (req, res) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(403).json({ message: 'Access denied' });
    const conv = await repo.getConversation(user.id, user.role);
    const messages = await renderConversation(conv.messages || [], user.language, i18n);
    res.json({
      conversation_id: user.id,
      role: user.role,
      language: user.language,
      flow: (conv.flow || {}).name || 'idle',
      draft: user.role === 'customer' ? conv.draft || {} : undefined,
      messages,
    });
  } catch (err) { fail(res, err, 'Could not load the conversation.'); }
});

// POST /api/chatbot/tts  { text, language } -> audio/mpeg, used when the browser has no voice
router.post('/tts', auth(['customer', 'artisan']), async (req, res) => {
  try {
    const { text, language } = req.body || {};
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT) {
      return res.status(400).json({ message: 'Text is required (max 1000 characters)' });
    }
    if (!isSupported(language)) return res.status(400).json({ message: 'Unsupported language' });
    const audio = await summariserClient.tts(text, language);
    res.set('Content-Type', 'audio/mpeg').send(audio);
  } catch (err) {
    res.status(503).json({ message: 'Server audio is unavailable for this language.', error: 'tts-unavailable' });
  }
});

// PUT /api/chatbot/language  { language }
router.put('/language', auth(['customer', 'artisan']), async (req, res) => {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(403).json({ message: 'Access denied' });
    const { language } = req.body || {};
    if (!isSupported(language)) return res.status(400).json({ message: 'Unsupported language' });
    await repo.setLanguage(user.id, language);
    res.json({ language });
  } catch (err) { fail(res, err, 'Could not save the language.'); }
});

module.exports = router;
