const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (await User.findOne({ email }))
      return res.status(400).json({ message: 'Email already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, role });
    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, role: user.role, name: user.name });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.password || !(await bcrypt.compare(password, user.password)))
      return res.status(400).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, role: user.role, name: user.name });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Identity comes only from Google: the browser sends its access token and we ask Google who it belongs to.
async function verifyGoogleToken(accessToken) {
  const info = await googleClient.getTokenInfo(accessToken);
  // A token issued to some other app must not sign anyone in here.
  if (info.aud !== process.env.GOOGLE_CLIENT_ID) return null;

  const reply = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!reply.ok) return null;
  const profile = await reply.json();
  if (!profile.email || profile.email_verified !== true) return null;
  return { googleId: profile.sub, email: profile.email, name: profile.name || profile.email.split('@')[0] };
}

router.post('/google', async (req, res) => {
  try {
    const { credential, role } = req.body;
    if (typeof credential !== 'string' || !credential)
      return res.status(400).json({ message: 'No Google credential provided' });
    if (!process.env.GOOGLE_CLIENT_ID)
      return res.status(503).json({ message: 'Google sign-in is not configured on the server' });

    let identity;
    try {
      identity = await verifyGoogleToken(credential);
    } catch (err) {
      // Google answers 400/401 for a bad token; anything else means we could not reach it.
      if (![400, 401].includes(err.response?.status))
        return res.status(502).json({ message: 'Could not reach Google, please try again' });
    }
    if (!identity) return res.status(401).json({ message: 'Google sign-in could not be verified' });

    const { googleId, name, email } = identity;
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, googleId, role: role || 'customer' });
    }

    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, role: user.role, name: user.name });
  } catch (err) {
    res.status(500).json({ message: 'Google sign-in failed' });
  }
});

module.exports = router;
