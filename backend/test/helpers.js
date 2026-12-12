// In-memory repo and fake services for tests. No MongoDB or network is used.
const crypto = require('crypto');
const { createI18n } = require('../chatbot/i18n');
const summaries = require('../chatbot/summaries');
const { fieldsFromRequirement } = require('../chatbot/summaries');

const oid = () => crypto.randomBytes(12).toString('hex');

function memoryRepo(seed = {}) {
  const users = new Map(Object.values(seed.users || {}).map(u => [String(u._id), u]));
  const convs = new Map();
  const reqs = new Map();
  let seq = 0;
  const copy = o => JSON.parse(JSON.stringify(o));
  const key = (u, r) => `${u}:${r}`;

  const repo = {
    users, convs, reqs,
    async getUser(id) { return users.get(String(id)) ? copy(users.get(String(id))) : null; },
    async setLanguage(id, language) { const u = users.get(String(id)); if (u) u.language = language; },
    async getConversation(id, role) { return copy(convs.get(key(id, role)) || { flow: { name: 'idle' }, draft: {}, messages: [] }); },
    async saveConversation(id, role, conv) {
      convs.set(key(id, role), copy({ flow: conv.flow, draft: conv.draft, messages: conv.messages.slice(-200) }));
    },
    async pushSystemMessage(id, role, msg) {
      const c = convs.get(key(String(id), role)) || { flow: { name: 'idle' }, draft: {}, messages: [] };
      c.messages.push(copy(msg));
      convs.set(key(String(id), role), c);
    },
    async nextSeq() { seq += 1; return seq; },
    async findRequestBySeq(n) { const r = [...reqs.values()].find(x => x.seq === Number(n)); return r ? copy(r) : null; },
    async findRequestById(id) { const r = reqs.get(String(id)); return r ? copy(r) : null; },
    async listVisibleForArtisan(artisanId) {
      return [...reqs.values()].filter(r => (!r.assignedArtisanId || String(r.assignedArtisanId) === String(artisanId))
        && !(r.rejectedBy || []).map(String).includes(String(artisanId)))
        .sort((a, b) => b.createdAt - a.createdAt).map(copy);
    },
    async listForCustomer(customerId, limit = 10) {
      return [...reqs.values()].filter(r => String(r.customerId) === String(customerId)).slice(0, limit).map(copy);
    },
    async createRequest(user, body) {
      const doc = { _id: oid(), customerId: user.id, customerName: user.name, status: 'Pending',
        seq: await repo.nextSeq(), createdAt: new Date(), thread: [], rejectedBy: [], ...body };
      reqs.set(String(doc._id), doc);
      return copy(doc);
    },
    async updateRequest(id, set) { const r = reqs.get(String(id)); if (r) Object.assign(r, copy(set)); },
    async pushThread(id, item) { const r = reqs.get(String(id)); if (r) r.thread.push(copy(item)); },
    async updateThreadItem(id, itemId, set) {
      const r = reqs.get(String(id)); const it = r && r.thread.find(t => t.id === itemId);
      if (it) Object.assign(it, copy(set));
    },
    async openQuestionsForCustomer(customerId) {
      const out = [];
      for (const r of reqs.values()) {
        if (String(r.customerId) !== String(customerId)) continue;
        for (const item of r.thread) if (item.type === 'question' && item.status === 'open') out.push({ request: copy(r), item: copy(item) });
      }
      return out.sort((a, b) => new Date(a.item.createdAt) - new Date(b.item.createdAt));
    },
    async addRejection(id, artisanId) {
      const r = reqs.get(String(id)); if (r && !r.rejectedBy.map(String).includes(String(artisanId))) r.rejectedBy.push(String(artisanId));
    },
    async saveSummary(id, summary, hash) { const r = reqs.get(String(id)); if (r) { r.summary = copy(summary); r.summaryHash = hash; } },
  };
  return repo;
}

// Translator stub: prefixes the target code, so tests can see the routing. `fail` simulates an outage.
function fakeClient({ fail = false, summariserDown = false, translateFail = false, dict = {} } = {}) {
  return {
    translateCalls: [],
    async translate(texts, source, target) {
      this.translateCalls.push({ texts, source, target });
      if (fail || translateFail) throw new Error('translator down');
      return texts.map(t => (source === target ? t : (dict[t] !== undefined ? dict[t] : `[${target}] ${t}`)));
    },
    async summarize(fields) {
      if (summariserDown) throw new Error('service down');
      return { ...summaries.templateSummary(summaries.fieldsForSummary(fields), null), source: 't5' };
    },
    async tts() { return Buffer.from('mp3'); },
  };
}

function makeDeps(repo, client = fakeClient()) {
  const i18n = createI18n(client);
  return { repo, i18n, summaries: { ...summaries, summariseFields: (f, t) => summaries.summariseFields(f, t, client), summariseRequirement: (r, rp) => summaries.summariseRequirement(r, rp, client) } };
}

function seedUsers() {
  return {
    customerA: { _id: 'cust-a', name: 'Asha', role: 'customer', language: 'en' },
    customerB: { _id: 'cust-b', name: 'Bela', role: 'customer', language: 'en' },
    artisan1: { _id: 'art-1', name: 'Ravi', role: 'artisan', language: 'en' },
    artisan2: { _id: 'art-2', name: 'Meena', role: 'artisan', language: 'en' },
  };
}

module.exports = { memoryRepo, fakeClient, makeDeps, seedUsers, fieldsFromRequirement, oid };
