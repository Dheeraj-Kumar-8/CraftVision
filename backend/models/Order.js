const mongoose = require('mongoose');
const { Schema } = mongoose;

const STATUSES = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

// One order holds the products a customer bought in one checkout. Prices are copied from
// the artisan product at purchase time, so later price edits do not change past orders.
const OrderSchema = new Schema({
  customerId:   { type: Schema.Types.ObjectId, required: true, index: true },
  customerName: { type: String, default: '' },
  items: [{
    productId:   { type: Schema.Types.ObjectId, ref: 'ArtisanProduct', required: true },
    artisanId:   { type: Schema.Types.ObjectId, required: true, index: true },
    artisanName: { type: String, default: '' },
    title:       { type: String, default: '' },
    image_url:   { type: String, default: '' },
    unitPrice:   { type: Number, required: true, min: 0 },
    quantity:    { type: Number, required: true, min: 1, max: 10 },
  }],
  total: { type: Number, required: true, min: 0 },
  delivery: {
    fullName:     { type: String, required: true },
    phone:        { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String, default: '' },
    city:         { type: String, required: true },
    state:        { type: String, required: true },
    postalCode:   { type: String, required: true },
  },
  status: { type: String, enum: STATUSES, default: 'Placed' },
  statusHistory: [{
    status: { type: String, enum: STATUSES },
    at:     { type: Date, default: Date.now },
  }],
  payment: {
    provider: { type: String, default: 'razorpay' },
    status:   { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    ref:      { type: String, default: '' },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Order', OrderSchema);
