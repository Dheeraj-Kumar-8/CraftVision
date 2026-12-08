const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const Requirement = require('../models/Requirement');
const Analysis = require('../models/Analysis');
const ArtisanProduct = require('../models/ArtisanProduct');

router.post('/requirements', auth(['customer']), async (req, res) => {
  try {
    const req_data = { ...req.body, customerId: req.user.id, customerName: req.user.name };
    const requirement = await Requirement.create(req_data);
    res.json(requirement);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/requirements', auth(['customer']), async (req, res) => {
  try {
    const requirements = await Requirement.find({ customerId: req.user.id }).sort({ createdAt: -1 });
    const result = await Promise.all(requirements.map(async (r) => {
      const analysis = await Analysis.findOne({ requirementId: r._id }).select(
        'image_url defect_status defect_confidence quality_score requirement_match_pct notes createdAt'
      );
      return { ...r.toObject(), analysis };
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public gallery — artisan-published products for the Explore Pottery view
router.get('/gallery', auth(['customer']), async (req, res) => {
  try {
    const products = await ArtisanProduct.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
