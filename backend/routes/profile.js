// /api/profile: the signed-in user's extended profile (user_details), linked to login_credentials.
const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const multer = require('multer');
const auth = require('../middleware/authMiddleware');
const LoginCredential = require('../models/LoginCredential');
const UserDetail = require('../models/UserDetail');

const PROFILE_DIR = path.join(__dirname, '../uploads/profiles');
fs.mkdirSync(PROFILE_DIR, { recursive: true });

const ALLOWED_IMAGE = /^image\/(jpeg|png|webp|gif)$/;
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, PROFILE_DIR),
    filename: (req, file, cb) => cb(null, `${req.user.id}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`)
  }),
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

const PERSONAL_FIELDS = ['fullName', 'phone', 'city', 'state', 'address', 'bio'];
const ARTISAN_FIELDS = ['workshopName', 'craftSpecialty'];
const CUSTOMER_FIELDS = ['preferredPotteryStyle'];

function present(value) {
  return value !== undefined && value !== null;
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
// Optional text field `useGooglePhoto=true` switches the photo back to the saved Google picture.
router.put('/me', auth(['customer', 'artisan']), uploadPhoto, async (req, res) => {
  try {
    const cred = await LoginCredential.findById(req.user.id);
    const profile = cred && await UserDetail.findOne({ credentialId: cred._id });
    if (!cred || !profile) return res.status(404).json({ message: 'Account not found' });

    const body = req.body || {};
    for (const f of PERSONAL_FIELDS) {
      if (present(body[f])) profile[f] = String(body[f]).trim();
    }
    if (!profile.fullName) return res.status(400).json({ message: 'Full name is required' });

    if (cred.role === 'artisan') {
      for (const f of ARTISAN_FIELDS) {
        if (present(body[f])) profile[f] = String(body[f]).trim();
      }
      if (present(body.experienceYears) && body.experienceYears !== '') {
        const years = Number(body.experienceYears);
        if (!Number.isFinite(years) || years < 0 || years > 80) {
          return res.status(400).json({ message: 'Years of experience must be between 0 and 80' });
        }
        profile.experienceYears = Math.floor(years);
      }
    } else {
      for (const f of CUSTOMER_FIELDS) {
        if (present(body[f])) profile[f] = String(body[f]).trim();
      }
    }

    if (req.file) {
      profile.profilePhoto = `/uploads/profiles/${req.file.filename}`;
    } else if (body.useGooglePhoto === 'true' && profile.googlePhoto) {
      profile.profilePhoto = profile.googlePhoto;
    }

    profile.isProfileComplete = true;
    profile.updatedAt = new Date();
    await profile.save();
    res.json(publicProfile(cred, profile));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
