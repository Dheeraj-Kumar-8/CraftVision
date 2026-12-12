const mongoose = require('mongoose');

// Simple named counter, used for chatbot request numbers (#12).
const CounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

module.exports = mongoose.model('Counter', CounterSchema);
