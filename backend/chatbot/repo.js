// Mongo access for the chatbot. The flows receive this object as a dependency,
// so tests can pass an in-memory version with the same methods.
const mongoose = require('mongoose');
const LoginCredential = require('../models/LoginCredential');
const UserDetail = require('../models/UserDetail');
const Requirement = require('../models/Requirement');
const ChatConversation = require('../models/ChatConversation');
const { nextSeq, createCustomerRequirement } = require('../services/requirements');

const MAX_MESSAGES = 200;

const repo = {
  // Returns { _id, role, name, language } built from the login credential and its profile.
  async getUser(id) {
    const cred = await LoginCredential.findById(id).lean();
    if (!cred) return null;
    const profile = await UserDetail.findOne({ credentialId: cred._id }).lean();
    if (!profile) return null;
    return { _id: cred._id, role: cred.role, name: profile.fullName, language: profile.language || 'en' };
  },

  async setLanguage(userId, language) {
    await UserDetail.updateOne({ credentialId: userId }, { $set: { language } });
  },

  async getConversation(userId, role) {
    const doc = await ChatConversation.findOne({ userId, role }).lean();
    return doc || { flow: { name: 'idle' }, draft: {}, messages: [] };
  },

  async saveConversation(userId, role, conv) {
    await ChatConversation.updateOne(
      { userId, role },
      { $set: {
        flow: conv.flow,
        draft: conv.draft,
        messages: conv.messages.slice(-MAX_MESSAGES),
        updatedAt: new Date(),
      } },
      { upsert: true }
    );
  },

  // Adds a message to another user's conversation (for example, a customer's answer for the artisan).
  async pushSystemMessage(userId, role, message) {
    await ChatConversation.updateOne(
      { userId, role },
      { $push: { messages: { $each: [message], $slice: -MAX_MESSAGES } }, $set: { updatedAt: new Date() } },
      { upsert: true }
    );
  },

  nextSeq,

  async findRequestBySeq(seq) {
    return Requirement.findOne({ seq }).lean();
  },

  async findRequestById(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    return Requirement.findById(id).lean();
  },

  // Requests an artisan can see: open ones and the ones they accepted, minus rejected ones.
  async listVisibleForArtisan(artisanId, limit = 50) {
    return Requirement.find({
      $or: [{ assignedArtisanId: null }, { assignedArtisanId: artisanId }],
      rejectedBy: { $ne: artisanId },
    }).sort({ createdAt: -1 }).limit(limit).lean();
  },

  async listForCustomer(customerId, limit = 10) {
    return Requirement.find({ customerId }).sort({ createdAt: -1 }).limit(limit).lean();
  },

  // Same submission logic as POST /api/customer/requirements.
  async createRequest(user, body) {
    const doc = await createCustomerRequirement(user, body);
    return doc.toObject();
  },

  async updateRequest(id, set) {
    await Requirement.updateOne({ _id: id }, { $set: set });
  },

  async pushThread(id, item) {
    await Requirement.updateOne({ _id: id }, { $push: { thread: item } });
  },

  async updateThreadItem(id, itemId, set) {
    const prefixed = Object.fromEntries(Object.entries(set).map(([k, v]) => [`thread.$.${k}`, v]));
    await Requirement.updateOne({ _id: id, 'thread.id': itemId }, { $set: prefixed });
  },

  // Open questions asked to this customer, oldest first: [{ request, item }]
  async openQuestionsForCustomer(customerId) {
    const reqs = await Requirement.find({
      customerId,
      thread: { $elemMatch: { type: 'question', status: 'open' } },
    }).lean();
    const out = [];
    for (const request of reqs) {
      for (const item of request.thread) {
        if (item.type === 'question' && item.status === 'open') out.push({ request, item });
      }
    }
    return out.sort((a, b) => new Date(a.item.createdAt) - new Date(b.item.createdAt));
  },

  async addRejection(id, artisanId) {
    await Requirement.updateOne({ _id: id }, { $addToSet: { rejectedBy: artisanId } });
  },

  async saveSummary(id, summary, hash) {
    await Requirement.updateOne({ _id: id }, { $set: { summary, summaryHash: hash } });
  },
};

module.exports = repo;
