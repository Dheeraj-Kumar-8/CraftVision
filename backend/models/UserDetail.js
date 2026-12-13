const mongoose = require('mongoose');

// Extended profile for a login credential. Linked to LoginCredential by credentialId (same id as the
// JWT's `id`). Only values the user actually provides are stored: there are no empty-string or zero
// defaults, so a missing key means "not filled in yet". Artisan-only and customer-only fields are
// ignored for the other role.
const UserDetailSchema = new mongoose.Schema({
  credentialId: { type: mongoose.Schema.Types.ObjectId, ref: 'LoginCredential', unique: true, required: true },
  email: { type: String, required: true },
  role: { type: String, enum: ['customer', 'artisan'], required: true },
  fullName: { type: String, required: true },
  phone: String,
  city: String,
  state: String,
  address: String,
  bio: String,
  profilePhoto: String,   // Google picture URL, or /api/profile/photo/<id> for an uploaded photo
  googlePhoto: String,    // last Google picture seen, so the user can switch back to it
  // Uploaded photo bytes, kept in MongoDB. select:false keeps them out of normal profile queries,
  // so profile responses stay small; they are read only by GET /api/profile/photo/:credentialId.
  photo: { type: Buffer, select: false },
  photoType: { type: String, select: false },

  // Artisan-specific
  workshopName: String,
  craftSpecialty: String,
  experienceYears: Number,

  // Customer-specific
  preferredPotteryStyle: String,

  // Chatbot UI language (one of the codes in chatbot/languages.js). Missing means 'en'.
  language: String,

  isProfileComplete: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now }
}, { collection: 'user_details', versionKey: false });

module.exports = mongoose.model('UserDetail', UserDetailSchema);
