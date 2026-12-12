const mongoose = require('mongoose');

const RequirementSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerName: { type: String, required: true },
  craft_type: String,
  product_type: String,
  colour: String,
  material: String,
  pattern: String,
  style: String,
  size: String,
  budget_inr: Number,
  status: { type: String, enum: ['Pending', 'In Progress', 'Analysed'], default: 'Pending' },
  createdAt: { type: Date, default: Date.now },

  // ── Chatbot fields (all optional; the existing request form does not set them) ──
  seq: { type: Number, index: true, sparse: true },           // human-facing number, "#12"
  special_instructions: String,
  reference_images_count: { type: Number, default: 0 },
  deadline: String,
  delivery_city: String,
  delivery_state: String,
  customer_language: String,                                  // language code, e.g. "hi"
  assignedArtisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  rejectedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  summary: { type: mongoose.Schema.Types.Mixed, default: null },   // cached English summary
  summaryHash: { type: String, default: null },
  // Customer<->artisan thread: { type: 'question'|'answer'|'message', from, fields, textEn, original, originalLang, status, askedBy, createdAt }
  thread: { type: [mongoose.Schema.Types.Mixed], default: [] }
});

module.exports = mongoose.model('Requirement', RequirementSchema);
