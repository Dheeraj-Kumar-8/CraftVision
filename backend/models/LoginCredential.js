const mongoose = require('mongoose');

// Login identity only: email, password or Google link, and the portal (role) the account belongs to.
// The role is set when the account is created and cannot be changed afterwards.
const LoginCredentialSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: {
    type: String,
    default: null,                                              // bcrypt hash; null for Google-only accounts
    required: function () { return this.authProvider === 'local'; }
  },
  role: { type: String, enum: ['customer', 'artisan'], required: true, immutable: true },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  googleId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
}, { collection: 'login_credentials' });

module.exports = mongoose.model('LoginCredential', LoginCredentialSchema);
