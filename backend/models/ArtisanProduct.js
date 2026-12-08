const mongoose = require('mongoose');

const ArtisanProductSchema = new mongoose.Schema({
  artisanId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  artisanName:  String,
  title:        String,
  product_type: { type: String, enum: ['Pot', 'Vase', 'Diya', 'Planter', 'Pitcher', 'Bowl', 'Wall Plate', 'Cup Set'] },
  material:     String,
  colour:       String,
  pattern:      String,
  style:        String,
  size:         String,
  price_inr:    Number,
  description:  String,
  image_url:    String,
  createdAt:    { type: Date, default: Date.now }
});

module.exports = mongoose.model('ArtisanProduct', ArtisanProductSchema);
