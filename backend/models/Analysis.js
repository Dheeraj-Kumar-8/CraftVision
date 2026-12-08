const mongoose = require('mongoose');

const AnalysisSchema = new mongoose.Schema({
  requirementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  image_url: String,
  defect_status: {
    type: String,
    enum: ['Normal', 'Crack', 'Scratch', 'Broken Edge', 'Glaze Defect'],
    default: 'Normal'
  },
  defect_confidence: Number,
  quality_score: { type: Number, min: 1, max: 10 },
  requirement_match_pct: Number,
  notes: String,
  repair_suggestions: [String],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Analysis', AnalysisSchema);
