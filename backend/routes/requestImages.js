const router = require('express').Router();
const mongoose = require('mongoose');
const auth = require('../middleware/authMiddleware');
const Requirement = require('../models/Requirement');
const { artisanRestriction, artisanViewer } = require('../utils/requestData');
const { referenceImagePath } = require('../utils/referenceImages');

// Owner customer, or an artisan who is allowed to see this request. Everything else is a 404 so
// that request ids cannot be probed.
router.get('/:id/images/:imageId', auth(['customer', 'artisan']), async (req, res) => {
  const notFound = () => res.status(404).json({ message: 'Image not found' });
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound();
    const doc = await Requirement.findById(req.params.id);
    const image = doc?.referenceImages?.find((i) => String(i._id) === req.params.imageId);
    if (!image) return notFound();

    if (req.user.role === 'customer') {
      if (String(doc.customerId) !== req.user.id) return notFound();
    } else if (artisanRestriction(doc, await artisanViewer(req.user.id))) {
      return notFound();
    }

    res.set({
      'Content-Type': image.mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
      'Content-Disposition': 'inline',
    });
    res.sendFile(referenceImagePath(image.filename), (err) => { if (err && !res.headersSent) notFound(); });
  } catch {
    res.status(500).json({ message: 'Could not load the image' });
  }
});

module.exports = router;
