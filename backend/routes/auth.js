const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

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
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(400).json({ message: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, role: user.role, name: user.name });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// TODO: Google OAuth endpoint — plug in Google ID token verification here
// Steps to activate:
//   1. Add VITE_GOOGLE_CLIENT_ID=<your_client_id> to frontend/.env
//   2. Add GOOGLE_CLIENT_ID=<your_client_id> to backend/.env
//   3. npm install google-auth-library in backend
//   4. Replace the stub below with: const { OAuth2Client } = require('google-auth-library');
//      const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
//      const ticket = await client.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
//      const { name, email, picture } = ticket.getPayload();
router.post('/google', async (req, res) => {
  try {
    const { credential, role } = req.body;
    if (!credential) return res.status(400).json({ message: 'No Google credential provided' });

    // TODO: Verify Google ID token here
    // const payload = await verifyGoogleToken(credential);
    // const { name, email } = payload;

    // Stub response until OAuth is wired
    res.status(501).json({
      message: 'Google OAuth not yet configured. Add GOOGLE_CLIENT_ID to backend/.env to activate.',
      hint: 'See TODO comments in backend/routes/auth.js'
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
