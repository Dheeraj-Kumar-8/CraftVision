const router = require('express').Router();
const mongoose = require('mongoose');
const auth = require('../middleware/authMiddleware');
const ArtisanProduct = require('../models/ArtisanProduct');
const Order = require('../models/Order');
const { startPayment } = require('../services/payments');
const { displayName } = require('../services/profiles');

const MAX_QTY = 10;

// Orders move forward one step at a time. Cancelling is allowed until the order ships.
const NEXT_STATUS = {
  Placed:    ['Confirmed', 'Cancelled'],
  Confirmed: ['Packed', 'Cancelled'],
  Packed:    ['Shipped', 'Cancelled'],
  Shipped:   ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);

function readDelivery(body = {}) {
  const d = {
    fullName:     clean(body.fullName, 120),
    phone:        clean(body.phone, 20).replace(/[\s-]/g, ''),
    addressLine1: clean(body.addressLine1),
    addressLine2: clean(body.addressLine2),
    city:         clean(body.city, 80),
    state:        clean(body.state, 80),
    postalCode:   clean(body.postalCode, 10),
  };
  if (!d.fullName) return { error: 'Full name is required' };
  if (!/^\+?\d{10,13}$/.test(d.phone)) return { error: 'Enter a valid phone number' };
  if (d.addressLine1.length < 5) return { error: 'Enter the full delivery address' };
  if (!d.city) return { error: 'City is required' };
  if (!d.state) return { error: 'State is required' };
  if (!/^\d{6}$/.test(d.postalCode)) return { error: 'Enter a 6-digit PIN code' };
  return { delivery: d };
}

// Customer: place an order for one artisan product. The price is read from the database.
router.post('/', auth(['customer']), async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    if (!mongoose.isValidObjectId(productId)) return res.status(400).json({ message: 'Choose a product to buy' });

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return res.status(400).json({ message: `Quantity must be between 1 and ${MAX_QTY}` });
    }

    const { delivery, error } = readDelivery(req.body.delivery);
    if (error) return res.status(400).json({ message: error });

    const product = await ArtisanProduct.findById(productId);
    if (!product) return res.status(404).json({ message: 'This product is no longer available' });
    if (!(product.price_inr > 0)) return res.status(400).json({ message: 'This product cannot be bought online yet' });

    const order = await Order.create({
      customerId: req.user.id,
      customerName: await displayName(req.user.id),
      items: [{
        productId: product._id,
        artisanId: product.artisanId,
        artisanName: product.artisanName || '',
        title: product.title || '',
        image_url: product.image_url || '',
        unitPrice: product.price_inr,
        quantity: qty,
      }],
      total: product.price_inr * qty,
      delivery,
      statusHistory: [{ status: 'Placed' }],
      payment: startPayment(),
    });
    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Customer: own orders, newest first.
router.get('/mine', auth(['customer']), async (req, res) => {
  try {
    const orders = await Order.find({ customerId: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Artisan: orders that include one of this artisan's products, newest first.
router.get('/artisan', auth(['artisan']), async (req, res) => {
  try {
    const orders = await Order.find({ 'items.artisanId': req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Artisan: move an order to its next status. Only an artisan who sold an item in the order may
// change it; other artisans get 404 so order ids cannot be probed.
router.patch('/:id/status', auth(['artisan']), async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Order not found' });

    const order = await Order.findById(id);
    const isSeller = order && order.items.some(i => String(i.artisanId) === String(req.user.id));
    if (!isSeller) return res.status(404).json({ message: 'Order not found' });

    const allowed = NEXT_STATUS[order.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: `An order that is ${order.status} cannot be changed to ${status}` });
    }

    // Conditional update: fails if another request changed the status in the meantime.
    const updated = await Order.findOneAndUpdate(
      { _id: id, status: order.status },
      { $set: { status }, $push: { statusHistory: { status } } },
      { new: true }
    );
    if (!updated) return res.status(409).json({ message: 'This order was just updated. Please refresh.' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
