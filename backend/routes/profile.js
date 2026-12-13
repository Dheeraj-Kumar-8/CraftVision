// /api/profile: the signed-in user's extended profile (user_details), linked to login_credentials.
// Uploaded photos are stored in MongoDB (user_details.photo), not on disk.
const router = require('express').Router();
const mongoose = require('mongoose');
const multer = require('multer');
const auth = require('../middleware/authMiddleware');
const LoginCredential = require('../models/LoginCredential');
const UserDetail = require('../models/UserDetail');

const ALLOWED_IMAGE = /^image\/(jpeg|png|webp|gif)$/;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(
    ALLOWED_IMAGE.test(file.mimetype) ? null : new Error('Only JPG, PNG, WEBP or GIF images are allowed'),
    ALLOWED_IMAGE.test(file.mimetype)
  )
});

// Runs multer for the photo field and turns upload errors into a 400 response.
function uploadPhoto(req, res, next) {
  upload.single('profilePhoto')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message || 'Photo upload failed' });
    next();
  });
}

const PERSONAL_FIELDS = ['phone', 'city', 'state', 'address', 'bio'];
const ARTISAN_FIELDS = ['workshopName', 'craftSpecialty'];
const CUSTOMER_FIELDS = ['preferredPotteryStyle'];

// Text fields the request included. A non-empty value is saved; an empty value removes the stored
// key, so the document only ever holds values the user actually entered.
function applyText(set, unset, body, fields) {
  for (const f of fields) {
    if (body[f] === undefined) continue;
    const value = String(body[f]).trim();
    if (value) set[f] = value;
    else unset[f] = '';
  }
}

function publicProfile(cred, profile) {
  return { ...profile.toObject(), role: cred.role, email: cred.email, authProvider: cred.authProvider };
}

// GET /api/profile/me
router.get('/me', auth(['customer', 'artisan']), async (req, res) => {
  try {
    const cred = await LoginCredential.findById(req.user.id);
    const profile = cred && await UserDetail.findOne({ credentialId: cred._id });
    if (!cred || !profile) return res.status(404).json({ message: 'Account not found' });
    res.json(publicProfile(cred, profile));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/profile/me  (JSON, or multipart/form-data with an optional `profilePhoto` file)
// Only the fields sent are changed. Optional text field `useGooglePhoto=true` switches the photo
// back to the saved Google picture.
router.put('/me', auth(['customer', 'artisan']), uploadPhoto, async (req, res) => {
  try {
    const cred = await LoginCredential.findById(req.user.id);
    const profile = cred && await UserDetail.findOne({ credentialId: cred._id });
    if (!cred || !profile) return res.status(404).json({ message: 'Account not found' });

    const body = req.body || {};
    const set = { isProfileComplete: true, updatedAt: new Date() };
    const unset = {};

    if (body.fullName !== undefined) {
      const fullName = String(body.fullName).trim();
      if (!fullName) return res.status(400).json({ message: 'Full name is required' });
      set.fullName = fullName;
    }
    applyText(set, unset, body, PERSONAL_FIELDS);

    if (cred.role === 'artisan') {
      applyText(set, unset, body, ARTISAN_FIELDS);
      if (body.experienceYears !== undefined) {
        const raw = String(body.experienceYears).trim();
        if (raw === '') {
          unset.experienceYears = '';
        } else {
          const years = Number(raw);
          if (!Number.isFinite(years) || years < 0 || years > 80) {
            return res.status(400).json({ message: 'Years of experience must be between 0 and 80' });
          }
          set.experienceYears = Math.floor(years);
        }
      }
    } else {
      applyText(set, unset, body, CUSTOMER_FIELDS);
    }

    if (req.file) {
      set.photo = req.file.buffer;
      set.photoType = req.file.mimetype;
      // The version query changes on each upload, so browsers never show an old photo.
      set.profilePhoto = `/api/profile/photo/${cred._id}?v=${Date.now()}`;
    } else if (body.useGooglePhoto === 'true' && profile.googlePhoto) {
      set.profilePhoto = profile.googlePhoto;
      unset.photo = '';
      unset.photoType = '';
    }

    const update = { $set: set };
    if (Object.keys(unset).length) update.$unset = unset;
    const saved = await UserDetail.findByIdAndUpdate(profile._id, update, { new: true });
    res.json(publicProfile(cred, saved));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/profile/photo/:credentialId  (no login: <img> tags cannot send the token)
router.get('/photo/:credentialId', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.credentialId)) return res.status(404).end();
    const profile = await UserDetail.findOne({ credentialId: req.params.credentialId }).select('+photo +photoType');
    if (!profile || !profile.photo) return res.status(404).end();
    res.set('Content-Type', profile.photoType || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=86400');
    res.send(profile.photo);
  } catch (err) {
    res.status(500).end();
  }
});

module.exports = router;
