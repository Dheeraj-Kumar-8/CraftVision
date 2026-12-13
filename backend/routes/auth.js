const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const LoginCredential = require('../models/LoginCredential');
const UserDetail = require('../models/UserDetail');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const ROLES = ['customer', 'artisan'];

function signToken(cred) {
  return jwt.sign({ id: cred._id, email: cred.email, role: cred.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// { access_token, user: { ...credential, profile } } — the password hash is never sent back.
function sessionPayload(cred, profile) {
  const { password, ...safe } = cred.toObject();
  return { access_token: signToken(cred), user: { ...safe, profile: profile.toObject() } };
}

// Creates the credential and its profile together. If the profile write fails, the credential is removed.
async function createAccount({ cred, profileFields }) {
  const credential = await LoginCredential.create(cred);
  try {
    const profile = await UserDetail.create({ credentialId: credential._id, email: credential.email, role: credential.role, ...profileFields });
    return { cred: credential, profile };
  } catch (err) {
    await LoginCredential.deleteOne({ _id: credential._id });
    throw err;
  }
}

// POST /api/auth/login  { email, password }
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const cred = await LoginCredential.findOne({ email });
    if (!cred) {
      return res.status(404).json({
        code: 'ACCOUNT_NOT_FOUND',
        message: 'No account found with this email. Please create an account.'
      });
    }
    if (!cred.password) {
      return res.status(400).json({ code: 'GOOGLE_ACCOUNT', message: 'This account uses Google sign-in. Please continue with Google.' });
    }
    if (!(await bcrypt.compare(String(req.body.password || ''), cred.password))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const profile = await UserDetail.findOne({ credentialId: cred._id });
    if (!profile) return res.status(500).json({ message: 'Profile record is missing for this account' });
    res.json(sessionPayload(cred, profile));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/register  { fullName, email, password, role, phone, city, workshopName, craftSpecialty }
router.post('/register', async (req, res) => {
  try {
    const { fullName, password, role, phone, city, workshopName, craftSpecialty } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!fullName?.trim() || !email || !password || !ROLES.includes(role)) {
      return res.status(400).json({ message: 'Full name, email, password and a valid role are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (await LoginCredential.exists({ email })) {
      return res.status(400).json({ message: 'An account with this email already exists. Please sign in.' });
    }
    const { cred, profile } = await createAccount({
      cred: { email, password: await bcrypt.hash(String(password), 10), role, authProvider: 'local' },
      profileFields: {
        fullName: fullName.trim(),
        phone: phone || '',
        city: city || '',
        ...(role === 'artisan' ? {
          workshopName: workshopName || '',
          ...(craftSpecialty ? { craftSpecialty } : {})
        } : {})
      }
    });
    res.json(sessionPayload(cred, profile));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/google  { credential, role? }
// `credential` is the Google ID token from the sign-in button. It is verified on every call.
router.post('/google', async (req, res) => {
  try {
    const { credential, role } = req.body;
    if (!credential) return res.status(400).json({ message: 'Google credential is required' });

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ message: 'Google sign-in could not be verified. Please try again.' });
    }
    if (!payload.email_verified) return res.status(401).json({ message: 'This Google account email is not verified' });

    const email = payload.email.toLowerCase();
    const googlePhoto = payload.picture || '';

    // Returning user: log straight in with the saved role.
    const existing = await LoginCredential.findOne({ email });
    if (existing) {
      if (!existing.googleId) {
        existing.googleId = payload.sub;
        await existing.save();
      }
      let profile = await UserDetail.findOne({ credentialId: existing._id });
      if (!profile) {
        profile = await UserDetail.create({
          credentialId: existing._id, email, role: existing.role,
          fullName: payload.name || email, profilePhoto: googlePhoto, googlePhoto
        });
      } else {
        if (googlePhoto && profile.googlePhoto !== googlePhoto) profile.googlePhoto = googlePhoto;
        if (googlePhoto && !profile.profilePhoto) profile.profilePhoto = googlePhoto;
        await profile.save();
      }
      return res.json({ status: 'LOGGED_IN', ...sessionPayload(existing, profile) });
    }

    // New Google email without a role yet: the frontend asks Artisan or Customer, then resubmits.
    if (!ROLES.includes(role)) {
      return res.json({
        status: 'ROLE_REQUIRED',
        googleProfile: { email, name: payload.name || '', picture: googlePhoto }
      });
    }

    const { cred, profile } = await createAccount({
      cred: { email, role, authProvider: 'google', googleId: payload.sub },
      profileFields: { fullName: payload.name || email, profilePhoto: googlePhoto, googlePhoto }
    });
    res.json({ status: 'LOGGED_IN', ...sessionPayload(cred, profile) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
