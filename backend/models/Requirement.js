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
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Requirement', RequirementSchema);
