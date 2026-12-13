const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const auth = require('../middleware/authMiddleware');
const Requirement = require('../models/Requirement');
const Analysis = require('../models/Analysis');
const PricePrediction = require('../models/PricePrediction');
const ArtisanProduct = require('../models/ArtisanProduct');
const { presentForArtisan, artisanRestriction, artisanViewer } = require('../utils/requestData');
const { displayName } = require('../services/profiles');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

// ── Defect repair suggestions dictionary ──────────────────────────────────
const REPAIR_SUGGESTIONS = {
  Crack: [
    'Mix sodium silicate with paper clay slip and press firmly into the hairline fissure.',
    'Allow the filled crack to dry completely (24–48 hrs) before bisque re-firing.',
    'Slow down the kiln cooling ramp to below 100°C/hr through the quartz inversion zone (573°C).',
    'For future prevention: ensure even wall thickness and avoid rapid temperature changes during drying.',
    'Consider a low-fire bisque at cone 06 before the final glaze firing to stabilise the body.'
  ],
  Scratch: [
    'Lightly sand the scratched surface with 400-grit wet/dry sandpaper after bisque firing.',
    'Apply a thin layer of matching underglaze over the scratch and blend with a soft brush.',
    'Re-fire to the original cone temperature; the glaze will flow and self-heal minor surface scratches.',
    'For deep scratches: fill with a slip of the same clay body, dry, and re-bisque before glazing.',
    'Prevention: handle greenware with clean, dry hands and store pieces with foam separators.'
  ],
  'Broken Edge': [
    'Use a food-safe epoxy or pottery repair adhesive (e.g., Araldite) for non-functional display pieces.',
    'For functional ware: rebuild the broken edge with fresh clay slip, score both surfaces, and press firmly.',
    'Wrap the repaired area with plastic wrap and dry slowly to prevent differential shrinkage.',
    'Re-bisque the repaired piece at a lower temperature (cone 010) before full glaze firing.',
    'Prevention: thicken rims during throwing and avoid sharp impacts during leather-hard stage.'
  ],
  'Glaze Defect': [
    'Sand pinholes and crawling areas lightly with fine-grit sandpaper after the first firing.',
    'Apply a thin secondary glaze coat over defective areas using a soft fan brush.',
    'Re-fire to full cone maturity; ensure the kiln reaches target temperature evenly.',
    'For crawling: clean the bisqueware thoroughly to remove dust/oils before glazing.',
    'For pinholes: slow down the firing ramp between 900–1100°C to allow gases to escape before the glaze seals.',
    'Check glaze specific gravity (1.40–1.45 for most dipping glazes) and adjust water content.'
  ],
  Normal: [
    'No structural defects detected — piece is ready for waxing the foot ring.',
    'Apply wax resist to the base, clean any glaze drips, and prepare for customer packaging.',
    'Recommend a final quality check under bright light at a 45° angle before dispatch.',
    'Document the firing cone, clay body, and glaze recipe for reproducibility.'
  ]
};

// ── Stub: plug in YOLO11 best.pt here ────────────────────────────────────
function runDefectAnalysis(imagePath, requirement) {
  const defects = ['Normal', 'Crack', 'Scratch', 'Broken Edge', 'Glaze Defect'];
  const defect_status = defects[Math.floor(Math.random() * defects.length)];
  const defect_confidence = parseFloat((0.70 + Math.random() * 0.29).toFixed(2));
  const quality_score = parseFloat((1 + Math.random() * 9).toFixed(1));
  const requirement_match_pct = parseFloat((65 + Math.random() * 35).toFixed(1));
  return { defect_status, defect_confidence, quality_score, requirement_match_pct };
}

// ── Stub: plug in XGBoost price_model.pkl here ───────────────────────────
function runPricePrediction({ labour_cost_inr, production_cost_inr, design_complexity, quality_score }) {
  const multiplier = { Low: 1.2, Medium: 1.5, High: 1.9, Intricate: 2.4 }[design_complexity] || 1.5;
  const qualityBonus = (quality_score / 10) * 0.3;
  const base = (Number(labour_cost_inr) + Number(production_cost_inr)) * multiplier;
  const predicted_market_price_inr = parseFloat((base * (1 + qualityBonus)).toFixed(2));
  const estimated_profit_inr = parseFloat((predicted_market_price_inr - Number(labour_cost_inr) - Number(production_cost_inr)).toFixed(2));
  return { predicted_market_price_inr, estimated_profit_inr };
}

// ── CraftAI: multilingual requirement simplifier ─────────────────────────
// Stub: replace translateText() with LLM API call (OpenAI / Gemini) when key is available
const TRANSLATIONS = {
  Hindi: {
    clay_prep: 'मिट्टी की तैयारी', wheel: 'चाक', glaze: 'ग्लेज़', firing: 'भट्टी', dimensions: 'आयाम',
    summary_prefix: 'कारीगर सारांश:', steps_prefix: 'कार्यशाला चरण:'
  },
  Telugu: {
    clay_prep: 'మట్టి తయారీ', wheel: 'చక్రం', glaze: 'గ్లేజ్', firing: 'కిల్న్', dimensions: 'కొలతలు',
    summary_prefix: 'కళాకారుడి సారాంశం:', steps_prefix: 'వర్క్‌షాప్ దశలు:'
  },
  Tamil: {
    clay_prep: 'களிமண் தயாரிப்பு', wheel: 'சக்கரம்', glaze: 'கிளேஸ்', firing: 'சூளை', dimensions: 'அளவுகள்',
    summary_prefix: 'கலைஞர் சுருக்கம்:', steps_prefix: 'பட்டறை படிகள்:'
  },
  Kannada: {
    clay_prep: 'ಮಣ್ಣಿನ ತಯಾರಿ', wheel: 'ಚಕ್ರ', glaze: 'ಗ್ಲೇಜ್', firing: 'ಕಿಲ್ನ್', dimensions: 'ಆಯಾಮಗಳು',
    summary_prefix: 'ಕಲಾವಿದ ಸಾರಾಂಶ:', steps_prefix: 'ಕಾರ್ಯಾಗಾರ ಹಂತಗಳು:'
  },
  Bengali: {
    clay_prep: 'মাটি প্রস্তুতি', wheel: 'চাকা', glaze: 'গ্লেজ', firing: 'ভাটি', dimensions: 'মাপ',
    summary_prefix: 'কারিগর সারসংক্ষেপ:', steps_prefix: 'কর্মশালার ধাপ:'
  },
  Marathi: {
    clay_prep: 'माती तयारी', wheel: 'चाक', glaze: 'ग्लेझ', firing: 'भट्टी', dimensions: 'परिमाण',
    summary_prefix: 'कारागीर सारांश:', steps_prefix: 'कार्यशाळा पायऱ्या:'
  }
};

function simplifyRequirement(text) {
  const lower = text.toLowerCase();
  const size = lower.includes('large') ? '30–35 cm height' : lower.includes('small') ? '10–15 cm height' : '20–25 cm height';
  const material = lower.includes('terracotta') ? 'Terracotta (low-fire, cone 06–04)'
    : lower.includes('stoneware') ? 'Stoneware (high-fire, cone 6–10)'
    : lower.includes('black clay') ? 'Black Clay (Longpi/Manipuri, hand-built)'
    : 'Standard earthenware clay (cone 06)';
  const glaze = lower.includes('blue') ? 'Cobalt oxide wash + clear overglaze'
    : lower.includes('matte') ? 'Matte white or satin glaze'
    : lower.includes('glossy') ? 'High-gloss transparent glaze'
    : 'Natural terracotta finish or oxide wash';

  const summary = `Craft a hand-thrown pottery piece using ${material}. Target dimensions: ${size}. Finish: ${glaze}.`;
  const steps = [
    `Clay Prep: Wedge ${material} thoroughly (10 min) to remove air pockets. Weigh out appropriate amount for ${size}.`,
    `Wheel/Hand-build: Centre clay on wheel. Open and pull walls to target ${size}. Maintain even wall thickness (6–8 mm).`,
    `Drying: Allow to reach leather-hard stage (12–24 hrs under plastic). Trim foot ring. Dry fully (48–72 hrs).`,
    `Bisque Firing: Fire to cone 06 (999°C). Slow ramp: 60°C/hr to 600°C, then 100°C/hr to peak. Hold 10 min.`,
    `Glazing: Apply ${glaze} by dipping or brushing (2–3 coats). Wax foot ring. Allow to dry completely.`,
    `Glaze Firing: Fire to cone maturity. Cool slowly through 573°C quartz inversion. Do not open kiln below 200°C.`
  ];
  return { summary, steps };
}

function translateContent(summary, steps, targetLanguage) {
  if (targetLanguage === 'English' || !TRANSLATIONS[targetLanguage]) return { summary, steps };
  const t = TRANSLATIONS[targetLanguage];
  // Translate key pottery terms in summary and steps
  const translate = (str) => str
    .replace(/Clay Prep/gi, t.clay_prep)
    .replace(/Wheel/gi, t.wheel)
    .replace(/glaze/gi, t.glaze)
    .replace(/firing/gi, t.firing)
    .replace(/dimensions/gi, t.dimensions);
  return {
    summary: `${t.summary_prefix} ${translate(summary)}`,
    steps: steps.map((s, i) => `${i + 1}. ${translate(s)}`)
  };
}

// ── Routes ────────────────────────────────────────────────────────────────

router.get('/requirements', auth(['artisan']), async (req, res) => {
  try {
    const [requirements, viewer] = await Promise.all([
      Requirement.find().sort({ createdAt: -1 }),
      artisanViewer(req.user.id)
    ]);
    res.json(requirements.map(r => presentForArtisan(r, viewer)));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/requirements/:id/status', auth(['artisan']), async (req, res) => {
  try {
    const viewer = await artisanViewer(req.user.id);
    const existing = await Requirement.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Requirement not found' });
    if (artisanRestriction(existing, viewer) === 'demo')
      return res.status(403).json({ message: "The demo account cannot update a real customer's request" });
    // Accepting a request assigns it (once); only that artisan then sees contact details.
    if (req.body.status === 'In Progress')
      await Requirement.updateOne({ _id: existing._id, artisanId: null }, { artisanId: req.user.id });
    const requirement = await Requirement.findByIdAndUpdate(
      req.params.id, { status: req.body.status }, { new: true }
    );
    res.json(presentForArtisan(requirement, viewer));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/analyze/:requirementId', auth(['artisan']), upload.single('image'), async (req, res) => {
  try {
    const requirement = await Requirement.findById(req.params.requirementId);
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });
    if (artisanRestriction(requirement, await artisanViewer(req.user.id)) === 'demo')
      return res.status(403).json({ message: "The demo account cannot analyse a real customer's request" });

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    const analysisResult = runDefectAnalysis(req.file?.path, requirement);
    const repair_suggestions = REPAIR_SUGGESTIONS[analysisResult.defect_status] || REPAIR_SUGGESTIONS.Normal;

    const analysis = await Analysis.create({
      requirementId: requirement._id,
      artisanId: req.user.id,
      image_url,
      notes: req.body.notes || '',
      repair_suggestions,
      ...analysisResult
    });

    await Requirement.findByIdAndUpdate(requirement._id, { status: 'Analysed' });
    await Requirement.updateOne({ _id: requirement._id, artisanId: null }, { artisanId: req.user.id });
    res.json(analysis);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/predict-price', auth(['artisan']), async (req, res) => {
  try {
    const { craft_type, product_type, material, size, design_complexity, labour_cost_inr, production_cost_inr, quality_score } = req.body;
    const { predicted_market_price_inr, estimated_profit_inr } = runPricePrediction({
      labour_cost_inr, production_cost_inr, design_complexity, quality_score
    });
    const prediction = await PricePrediction.create({
      artisanId: req.user.id, craft_type, product_type, material, size, design_complexity,
      labour_cost_inr: Number(labour_cost_inr), production_cost_inr: Number(production_cost_inr),
      quality_score: Number(quality_score), predicted_market_price_inr, estimated_profit_inr
    });
    res.json(prediction);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/price-history', auth(['artisan']), async (req, res) => {
  try {
    const history = await PricePrediction.find({ artisanId: req.user.id }).sort({ createdAt: -1 });
    res.json(history);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Craft Catalog (ArtisanProduct) ────────────────────────────────────────
router.post('/products', auth(['artisan']), upload.single('image'), async (req, res) => {
  try {
    const { title, product_type, material, colour, pattern, style, size, price_inr, description } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    const product = await ArtisanProduct.create({
      artisanId: req.user.id,
      artisanName: await displayName(req.user.id),
      title, product_type, material, colour, pattern, style, size,
      price_inr: Number(price_inr),
      description, image_url
    });
    res.json(product);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/products', auth(['artisan']), async (req, res) => {
  try {
    const products = await ArtisanProduct.find({ artisanId: req.user.id }).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── CraftAI Assistant ─────────────────────────────────────────────────────
router.post('/craft-ai/assist', auth(['artisan']), async (req, res) => {
  try {
    const { requirementText, targetLanguage = 'English' } = req.body;
    if (!requirementText) return res.status(400).json({ message: 'requirementText is required' });

    // TODO: Replace simplifyRequirement() with LLM API call:
    // const response = await openai.chat.completions.create({ model: 'gpt-4o', messages: [...] });
    const { summary, steps } = simplifyRequirement(requirementText);
    const translated = translateContent(summary, steps, targetLanguage);

    res.json({
      original: requirementText,
      targetLanguage,
      summary: translated.summary,
      steps: translated.steps,
      note: targetLanguage !== 'English'
        ? 'Key pottery terms translated. Connect an LLM API for full fluent translation.'
        : 'Connect an LLM API key in backend/.env for AI-powered simplification.'
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
