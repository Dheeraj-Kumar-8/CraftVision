const mongoose = require('mongoose');

// Extended profile for a login credential. Linked to LoginCredential by credentialId (same id as the
// JWT's `id`). Artisan-only and customer-only fields are ignored for the other role.
const UserDetailSchema = new mongoose.Schema({
  credentialId: { type: mongoose.Schema.Types.ObjectId, ref: 'LoginCredential', unique: true, required: true },
  email: { type: String, required: true },
  role: { type: String, enum: ['customer', 'artisan'], required: true },
  fullName: { type: String, required: true },
  phone: { type: String, default: '' },
  city: { type: String, default: '' },
  state: { type: String, default: '' },
  address: { type: String, default: '' },
  bio: { type: String, default: '' },
  profilePhoto: { type: String, default: '' },     // Google picture URL, or /uploads/profiles/... for an upload
  googlePhoto: { type: String, default: '' },      // last Google picture seen, so the user can switch back to it

  // Artisan-specific
  workshopName: { type: String, default: '' },
  craftSpecialty: { type: String, default: 'Terracotta & Pottery' },
  experienceYears: { type: Number, default: 0 },

  // Customer-specific
  preferredPotteryStyle: { type: String, default: '' },

  // Chatbot UI language (one of the codes in chatbot/languages.js). Not in the original spec; the chatbot needs it.
  language: { type: String, default: 'en' },

  isProfileComplete: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now }
}, { collection: 'user_details' });

module.exports = mongoose.model('UserDetail', UserDetailSchema);
