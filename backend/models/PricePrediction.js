const mongoose = require('mongoose');

const PricePredictionSchema = new mongoose.Schema({
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  craft_type: String,
  product_type: String,
  material: String,
  size: String,
  design_complexity: { type: String, enum: ['Low', 'Medium', 'High', 'Intricate'] },
  labour_cost_inr: Number,
  production_cost_inr: Number,
  quality_score: Number,
  predicted_market_price_inr: Number,
  estimated_profit_inr: Number,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PricePrediction', PricePredictionSchema);
