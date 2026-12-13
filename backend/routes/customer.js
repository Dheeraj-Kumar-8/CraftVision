const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const Requirement = require('../models/Requirement');
const Analysis = require('../models/Analysis');
const ArtisanProduct = require('../models/ArtisanProduct');
const { buildRequirement, presentForCustomer } = require('../utils/requestData');
const { receiveReferenceImages, saveReferenceImages, removeReferenceImages } = require('../utils/referenceImages');
const { displayName } = require('../services/profiles');

router.post('/requirements', auth(['customer']), receiveReferenceImages, async (req, res) => {
  let images = [];
  try {
    const data = buildRequirement(req.body);
    images = await saveReferenceImages(req.files);
    const requirement = await Requirement.create({
      ...data,
      ...(images.length ? { referenceImages: images } : {}),
      customerId: req.user.id,
      customerName: await displayName(req.user.id)
    });
    res.json(presentForCustomer(requirement));
  } catch (err) {
    await removeReferenceImages(images);
    if (err.status === 400) return res.status(400).json({ message: err.message, errors: err.errors });
    console.error('Request submission failed:', err.name); // no request body: it holds personal data
    res.status(500).json({ message: 'Failed to submit your request' });
  }
});

router.get('/requirements', auth(['customer']), async (req, res) => {
  try {
    const requirements = await Requirement.find({ customerId: req.user.id }).sort({ createdAt: -1 });
    const result = await Promise.all(requirements.map(async (r) => {
      const analysis = await Analysis.findOne({ requirementId: r._id }).select(
        'image_url defect_status defect_confidence quality_score requirement_match_pct notes createdAt'
      );
      return { ...presentForCustomer(r), analysis };
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── CraftAI Assistant (customer) ────────────────────────────────────────
router.post('/craft-ai/assist', auth(['customer']), async (req, res) => {
  try {
    const { requirementText, targetLanguage = 'English' } = req.body;
    if (!requirementText) return res.status(400).json({ message: 'requirementText is required' });

    const lower = requirementText.toLowerCase();
    const size = lower.includes('large') ? '30–35 cm height'
      : lower.includes('small') ? '10–15 cm height' : '20–25 cm height';
    const material = lower.includes('terracotta') ? 'Terracotta (low-fire, cone 06–04)'
      : lower.includes('stoneware') ? 'Stoneware (high-fire, cone 6–10)'
      : lower.includes('black clay') ? 'Black Clay (hand-built)'
      : 'Standard earthenware clay (cone 06)';
    const glaze = lower.includes('blue') ? 'Cobalt oxide wash + clear overglaze'
      : lower.includes('matte') ? 'Matte white or satin glaze'
      : lower.includes('glossy') ? 'High-gloss transparent glaze'
      : 'Natural terracotta finish or oxide wash';

    const summary = `Your idea: a hand-crafted pottery piece using ${material}. Target size: ${size}. Finish: ${glaze}. Our artisans will bring this to life for you.`;
    const steps = [
      `Material: ${material} will be used — known for durability and beauty.`,
      `Size & Shape: The piece will be crafted to ${size} with balanced proportions.`,
      `Design: ${glaze} finish will be applied to match your vision.`,
      `Crafting Time: Expect 5–7 days for throwing, drying, and firing.`,
      `Quality Check: Every piece is inspected for defects before dispatch.`,
      `Delivery: Carefully packed to prevent damage during shipping.`
    ];

    const PREFIXES = {
      Hindi: 'आपका विचार:', Telugu: 'మీ ఆలోచన:', Tamil: 'உங்கள் யோசனை:',
      Kannada: 'ನಿಮ್ಮ ಆಲೋಚನೆ:', Bengali: 'আপনার ধারণা:', Marathi: 'तुमची कल्पना:'
    };
    const prefix = PREFIXES[targetLanguage];
    res.json({
      original: requirementText,
      targetLanguage,
      summary: prefix ? summary.replace('Your idea:', prefix) : summary,
      steps,
      note: 'Connect an LLM API for full fluent translation and AI-powered suggestions.'
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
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
