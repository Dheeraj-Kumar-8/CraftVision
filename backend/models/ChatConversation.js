const mongoose = require('mongoose');

// One chatbot conversation per user. Holds the in-progress request draft and the flow state,
// so a page refresh does not lose them.
const ChatConversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['customer', 'artisan'], required: true },
  flow: { type: mongoose.Schema.Types.Mixed, default: { name: 'idle' } },
  draft: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Each message: { id, sender: 'user'|'bot'|'system', text (English), original, originalLang,
  //                 translations: {lang: text}, bullets: [{label,text}], quickReplies: [{label,value}],
  //                 requestId, createdAt }
  messages: { type: [mongoose.Schema.Types.Mixed], default: [] },
  updatedAt: { type: Date, default: Date.now }
});

ChatConversationSchema.index({ userId: 1, role: 1 }, { unique: true });

module.exports = mongoose.model('ChatConversation', ChatConversationSchema);
